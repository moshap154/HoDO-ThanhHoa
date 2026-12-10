import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import type { ClanMapPin, MigrationRouteSegment } from '../utils/clanMapUtils';
import { generateClanKml } from '../utils/googleMyMapsKml';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import {
  ALLOWED_EXTRACT_MIMES,
  computeBase64DecodedBytes,
  createFixedWindowRateLimiter,
  extractBearerToken,
  fetchUserRoleFromFirestore,
  MAX_EXTRACT_FILE_BYTES,
  verifyFirebaseIdToken,
  type AuthVerifyResult,
  type RoleLookupResult,
  type VerifiedFirebaseToken,
} from './apiSecurity';
import { ReviewStatus, ReviewPriority } from '../types/review';
import { getFirestore } from 'firebase/firestore';

export interface ApiAppDeps {
  verifyToken?: (rawToken: string) => Promise<AuthVerifyResult>;
  resolveUserRole?: (token: VerifiedFirebaseToken) => Promise<RoleLookupResult>;
  extractIpLimiter?: ReturnType<typeof createFixedWindowRateLimiter>;
  extractUserLimiter?: ReturnType<typeof createFixedWindowRateLimiter>;
  generateAiExtract?: (params: {
    fileName: string;
    mimeType: string;
    base64Data: string;
  }) => Promise<unknown[]>;
}

const EXTRACT_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx'];

function inferExtractMime(fileName: string, mimeType?: string): string | null {
  const lower = fileName.toLowerCase();
  const hasSupportedExt = EXTRACT_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (typeof mimeType === 'string' && mimeType.trim()) {
    const normalized = mimeType.trim().toLowerCase();
    if (!ALLOWED_EXTRACT_MIMES.includes(normalized as (typeof ALLOWED_EXTRACT_MIMES)[number])) {
      return null;
    }
    if (normalized !== 'application/octet-stream') return normalized;
  }
  if (!hasSupportedExt) return null;
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  return 'image/jpeg';
}

export function createApiApp(deps: ApiAppDeps = {}) {
  const app = express();
  const verifyToken = deps.verifyToken || ((raw) => verifyFirebaseIdToken(raw));
  const resolveUserRole = deps.resolveUserRole || ((tok) => fetchUserRoleFromFirestore(tok));
  const extractIpLimiter =
    deps.extractIpLimiter || createFixedWindowRateLimiter({ maxRequests: 30, windowMs: 60_000 });
  const extractUserLimiter =
    deps.extractUserLimiter || createFixedWindowRateLimiter({ maxRequests: 10, windowMs: 60_000 });

  async function authenticateRequest(req: Request, res: Response) {
    const rawToken = extractBearerToken(req.headers.authorization);
    if (!rawToken) {
      res.status(401).json({
        ok: false,
        status: 'unauthorized',
        message: 'Yêu cầu token đăng nhập Firebase hợp lệ.',
      });
      return null;
    }
    const authRes = await verifyToken(rawToken);
    if (!authRes.ok) {
      res.status(authRes.status).json({
        ok: false,
        status: authRes.code,
        message: authRes.message,
      });
      return null;
    }
    const roleRes = await resolveUserRole(authRes.token);
    if (!roleRes.ok) {
      res.status(roleRes.status).json({
        ok: false,
        status: roleRes.code,
        message: roleRes.message,
      });
      return null;
    }
    if (roleRes.revoked) {
      res.status(403).json({
        ok: false,
        status: 'role_revoked',
        message: 'Tài khoản đã bị thu hồi quyền truy cập.',
      });
      return null;
    }
    return { token: authRes.token, role: roleRes.role };
  }

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'gia-pha-do-tu-huy',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/kml/export', express.json({ limit: '4mb' }), async (req: Request, res: Response) => {
    const auth = await authenticateRequest(req, res);
    if (!auth) return;

    const serverRole = auth.role;
    if (serverRole === 'guest' || !ROLE_PERMISSIONS[serverRole]?.canExportData) {
      res.status(403).json({
        ok: false,
        status: 'forbidden',
        message: 'Vai trò hiện tại không có quyền xuất KML.',
      });
      return;
    }

    try {
      const body = (req.body || {}) as {
        familyName?: string;
        scope?: 'public' | 'member' | 'admin';
        exportedBy?: string;
        includePrivateResidences?: boolean;
        includeUnverified?: boolean;
        pins?: ClanMapPin[];
        routes?: MigrationRouteSegment[];
      };

      const requestedScope = body.scope || 'public';
      const isAdminRole = serverRole === 'super_admin' || serverRole === 'clan_admin';
      const isMemberRole =
        isAdminRole ||
        serverRole === 'branch_admin' ||
        serverRole === 'editor' ||
        serverRole === 'member';

      let effectiveScope: 'public' | 'member' | 'admin' = 'public';
      if (requestedScope === 'admin' && isAdminRole) {
        effectiveScope = 'admin';
      } else if (requestedScope === 'member' && isMemberRole) {
        effectiveScope = 'member';
      }

      const safePins = Array.isArray(body.pins) ? body.pins.slice(0, 2000) : [];
      const safeRoutes = Array.isArray(body.routes) ? body.routes.slice(0, 2000) : [];
      const fallbackExporter = auth.token.email || 'Thành viên';

      const result = generateClanKml({
        familyName:
          typeof body.familyName === 'string' && body.familyName.trim()
            ? body.familyName.trim().slice(0, 160)
            : 'Dòng họ Đỗ Tự Huy',
        pins: safePins,
        routes: safeRoutes,
        scope: effectiveScope,
        exportedBy:
          typeof body.exportedBy === 'string' && body.exportedBy.trim()
            ? body.exportedBy.trim().slice(0, 120)
            : fallbackExporter,
        includePrivateResidences:
          effectiveScope === 'admin' ? Boolean(body.includePrivateResidences) : false,
        includeUnverified: effectiveScope === 'admin' ? Boolean(body.includeUnverified) : false,
      });

      res.json({
        ok: true,
        serverFiltered: true,
        role: serverRole,
        scope: effectiveScope,
        exportedAt: new Date().toISOString(),
        ...result,
      });
    } catch (error) {
      res.status(400).json({
        ok: false,
        message: error instanceof Error ? error.message : 'Không thể xuất KML hợp lệ.',
      });
    }
  });

  app.post(
    '/api/extract-heritage',
    express.json({ limit: '9mb' }),
    async (req: Request, res: Response) => {
      const ipKey = req.ip || req.socket.remoteAddress || 'unknown';
      const ipLimit = extractIpLimiter.consume(ipKey);
      if (!ipLimit.allowed) {
        res.setHeader('Retry-After', String(ipLimit.retryAfterSeconds));
        res.status(429).json({
          ok: false,
          status: 'rate_limited',
          message: 'Quá nhiều yêu cầu bóc tách. Vui lòng thử lại sau.',
        });
        return;
      }

      const auth = await authenticateRequest(req, res);
      if (!auth) return;

      if (auth.role === 'guest') {
        res.status(403).json({
          ok: false,
          status: 'forbidden',
          message: 'Tài khoản chưa được cấp vai trò thành viên hợp lệ.',
        });
        return;
      }

      const userLimit = extractUserLimiter.consume(auth.token.uid);
      if (!userLimit.allowed) {
        res.setHeader('Retry-After', String(userLimit.retryAfterSeconds));
        res.status(429).json({
          ok: false,
          status: 'rate_limited',
          message: 'Bạn đã vượt giới hạn tần suất bóc tách tài liệu. Vui lòng chờ ít phút.',
        });
        return;
      }

      try {
        const { fileName, mimeType, base64Data } = (req.body || {}) as {
          fileName?: string;
          mimeType?: string;
          base64Data?: string;
        };

        if (
          !fileName ||
          typeof fileName !== 'string' ||
          !fileName.trim() ||
          fileName.trim().length > 255 ||
          !base64Data ||
          typeof base64Data !== 'string'
        ) {
          res.status(400).json({
            ok: false,
            status: 'invalid_request',
            message: 'Thiếu dữ liệu tệp hợp lệ để bóc tách.',
          });
          return;
        }

        const cleanName = fileName.trim();
        const cleanBase64 = base64Data.replace(/\s+/g, '');
        const decodedBytes = computeBase64DecodedBytes(cleanBase64);
        if (decodedBytes === null || decodedBytes <= 0) {
          res.status(400).json({
            ok: false,
            status: 'invalid_base64',
            message: 'Dữ liệu tệp mã hóa Base64 không hợp lệ.',
          });
          return;
        }

        if (decodedBytes > MAX_EXTRACT_FILE_BYTES) {
          res.status(413).json({
            ok: false,
            status: 'payload_too_large',
            message: 'Tệp vượt quá giới hạn an toàn 6MB.',
          });
          return;
        }

        const safeMime = inferExtractMime(cleanName, mimeType);
        if (!safeMime) {
          res.status(400).json({
            ok: false,
            status: 'unsupported_media_type',
            message: 'Định dạng tệp không được hỗ trợ để bóc tách.',
          });
          return;
        }

        if (deps.generateAiExtract) {
          const candidates = await deps.generateAiExtract({
            fileName: cleanName,
            mimeType: safeMime,
            base64Data: cleanBase64,
          });
          res.json({
            ok: true,
            status: 'extracted',
            candidates: Array.isArray(candidates) ? candidates : [],
          });
          return;
        }

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
          res.status(503).json({
            ok: false,
            status: 'adapter_missing_key',
            message:
              'Máy chủ chưa cấu hình biến môi trường GEMINI_API_KEY nên chưa thể phân tích ảnh scan/PDF/Hán Nôm. Bạn vẫn có thể nhập trực tiếp tệp JSON, CSV, Excel (.xlsx) hoặc GEDCOM.',
          });
          return;
        }

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: { 'User-Agent': 'aistudio-build' },
          },
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: [
                    'Bạn là chuyên gia phiên âm gia phả Việt Nam và Hán Nôm.',
                    `Hãy đọc tài liệu "${cleanName}" và trích xuất danh sách ứng viên thành viên gia phả ở trạng thái NHÁP (staging) để người dùng kiểm duyệt.`,
                    'Yêu cầu bắt buộc:',
                    '- Tuyệt đối không bịa đặt tên hay quan hệ nếu tài liệu không ghi.',
                    '- Ghi rõ extractionMode là "verbatim" nếu đọc nguyên văn hoặc "inferred" nếu suy đoán từ ngữ cảnh.',
                    '- Gán độ tin cậy confidence từ 0.1 đến 1.0.',
                  ].join('\n'),
                },
                {
                  inlineData: {
                    mimeType: safeMime,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                candidates: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      title: { type: Type.STRING },
                      generation: { type: Type.INTEGER },
                      parentHint: { type: Type.STRING },
                      deceased: { type: Type.BOOLEAN },
                      extractionMode: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                      sourceLocationHint: { type: Type.STRING },
                    },
                    required: ['name', 'extractionMode', 'confidence'],
                  },
                },
              },
              required: ['candidates'],
            },
          },
        });

        const rawText = response.text || '{}';
        const parsed = JSON.parse(rawText) as { candidates?: unknown[] };
        res.json({
          ok: true,
          status: 'extracted',
          candidates: Array.isArray(parsed.candidates) ? parsed.candidates : [],
        });
      } catch (error) {
        res.status(500).json({
          ok: false,
          status: 'extraction_error',
          message:
            error instanceof Error
              ? `Lỗi bóc tách tài liệu: ${error.message}`
              : 'Không thể xử lý tài liệu vào lúc này.',
        });
      }
    }
  );

  // API endpoints for review submissions
  app.get('/api/review/submissions', express.json(), async (req: Request, res: Response) => {
    const auth = await authenticateRequest(req, res);
    if (!auth) return;

    // Only allow admin to view review submissions
    if (auth.role !== 'super_admin' && auth.role !== 'clan_admin') {
      res.status(403).json({
        ok: false,
        status: 'forbidden',
        message: 'Chỉ admin có thể xem đề xuất chỉnh sửa.',
      });
      return;
    }

    try {
      // Fetch from Firestore
      const db = getFirestore();
      const submissionsQuery = await db.collection('review_submissions')
        .orderBy('submittedAt', 'desc')
        .get();
      const submissions = submissionsQuery.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      res.json({
        ok: true,
        submissions,
      });
    } catch (error) {
      res.status(500).json({
        ok: false,
        message: 'Không thể lấy danh sách đề xuất chỉnh sửa.',
      });
    }
  });

  app.post('/api/review/submit', express.json(), async (req: Request, res: Response) => {
    const auth = await authenticateRequest(req, res);
    if (!auth) return;

    try {
      const { position, note, priority, screenshotUrl } = (req.body || {}) as {
        position?: { x: number; y: number; element?: string };
        note?: string;
        priority?: ReviewPriority;
        screenshotUrl?: string;
      };

      // Validate required fields
      if (!position || !note || !priority) {
        res.status(400).json({
          ok: false,
          status: 'invalid_request',
          message: 'Thiếu dữ liệu cần thiết để gửi đề xuất.',
        });
        return;
      }

      // Generate unique ID for the review submission
      const reviewId = `rev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create review submission object
      const reviewSubmission = {
        id: reviewId,
        submittedAt: new Date().toISOString(),
        submittedBy: auth.token.uid,
        submittedByRole: auth.role,
        pageUrl: req.body.pageUrl || req.headers.referer || window.location.href,
        position,
        note,
        status: ReviewStatus.PENDING,
        priority,
        screenshotUrl,
        metadata: {
          userAgent: req.headers['user-agent'],
          viewportSize: req.body.viewportSize || { width: 1920, height: 1080 },
          timestamp: Date.now(),
        },
      };

      // Save to Firestore
      const db = getFirestore();
      await db.collection('review_submissions').add(reviewSubmission);
      console.log('Review submission saved to Firestore:', reviewSubmission);

      res.json({
        ok: true,
        submission: reviewSubmission,
        message: 'Đã gửi đề xuất chỉnh sửa thành công.',
      });
    } catch (error) {
      res.status(500).json({
        ok: false,
        message: 'Không thể gửi đề xuất chỉnh sửa.',
      });
    }
  });

  app.patch('/api/review/:id', express.json(), async (req: Request, res: Response) => {
    const auth = await authenticateRequest(req, res);
    if (!auth) return;

    // Only allow admin to update review submissions
    if (auth.role !== 'super_admin' && auth.role !== 'clan_admin') {
      res.status(403).json({
        ok: false,
        status: 'forbidden',
        message: 'Chỉ admin có thể cập nhật đề xuất chỉnh sửa.',
      });
      return;
    }

    try {
      const { id } = req.params;
      const { status, resolution, assignedTo } = (req.body || {}) as {
        status?: ReviewStatus;
        resolution?: string;
        assignedTo?: string;
      };

      if (!status) {
        res.status(400).json({
          ok: false,
          status: 'invalid_request',
          message: 'Thiếu trạng thái cập nhật.',
        });
        return;
      }

      // Update in Firestore
      const db = getFirestore();
      await db.collection('review_submissions').doc(id).update({
        status,
        updatedAt: new Date().toISOString(),
        ...(resolution && { resolution }),
        ...(assignedTo && { assignedTo }),
      });
      console.log(`Updated review ${id} in Firestore with status: ${status}`);

      res.json({
        ok: true,
        message: 'Đã cập nhật trạng thái đề xuất thành công.',
      });
    } catch (error) {
      res.status(500).json({
        ok: false,
        message: 'Không thể cập nhật đề xuất chỉnh sửa.',
      });
    }
  });

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const errObj = err as { type?: string; status?: number } | null;
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      res.status(413).json({
        ok: false,
        status: 'payload_too_large',
        message: 'Dữ liệu gửi lên vượt quá giới hạn kích thước cho phép.',
      });
      return;
    }
    if (errObj?.type === 'entity.parse.failed') {
      res.status(400).json({
        ok: false,
        status: 'invalid_json',
        message: 'Nội dung JSON gửi lên không hợp lệ.',
      });
      return;
    }
    next(err);
  });

  return app;
}
