import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { RoleId } from './src/types/genealogy';
import type { ClanMapPin, MigrationRouteSegment } from './src/utils/clanMapUtils';
import { generateClanKml } from './src/utils/googleMyMapsKml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'gia-pha-do-tu-huy',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/kml/export', (req: Request, res: Response) => {
    try {
      const body = req.body as {
        familyName?: string;
        scope?: 'public' | 'member' | 'admin';
        actorRole?: RoleId;
        exportedBy?: string;
        includePrivateResidences?: boolean;
        includeUnverified?: boolean;
        pins?: ClanMapPin[];
        routes?: MigrationRouteSegment[];
      };

      const requestedScope = body.scope || 'public';
      const actorRole: RoleId = body.actorRole || 'guest';

      const isAdminRole =
        actorRole === 'super_admin' ||
        actorRole === 'clan_admin' ||
        actorRole === 'branch_admin';
      const isMemberRole = actorRole === 'member' || actorRole === 'editor' || isAdminRole;

      // Enforce server-side scope ceiling based on role
      let effectiveScope: 'public' | 'member' | 'admin' = 'public';
      if (requestedScope === 'admin' && isAdminRole) {
        effectiveScope = 'admin';
      } else if (requestedScope === 'member' && isMemberRole) {
        effectiveScope = 'member';
      } else {
        effectiveScope = 'public';
      }

      const safePins = Array.isArray(body.pins) ? body.pins.slice(0, 2000) : [];
      const safeRoutes = Array.isArray(body.routes) ? body.routes.slice(0, 2000) : [];

      const result = generateClanKml({
        familyName: typeof body.familyName === 'string' && body.familyName.trim() ? body.familyName.trim() : 'Dòng họ Đỗ Tự Huy',
        pins: safePins,
        routes: safeRoutes,
        scope: effectiveScope,
        exportedBy: typeof body.exportedBy === 'string' ? body.exportedBy.slice(0, 120) : 'Thành viên',
        includePrivateResidences: effectiveScope === 'admin' ? Boolean(body.includePrivateResidences) : false,
        includeUnverified: effectiveScope === 'admin' ? Boolean(body.includeUnverified) : false,
      });

      res.json({
        ok: true,
        serverFiltered: true,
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

  app.post('/api/extract-heritage', async (req: Request, res: Response) => {
    try {
      const { fileName, mimeType, base64Data } = req.body as {
        fileName?: string;
        mimeType?: string;
        base64Data?: string;
      };

      if (
        !fileName ||
        typeof fileName !== 'string' ||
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

      const estimatedBytes = Math.floor((base64Data.length * 3) / 4);
      if (estimatedBytes > 6 * 1024 * 1024) {
        res.status(413).json({
          ok: false,
          status: 'payload_too_large',
          message: 'Tệp vượt quá giới hạn an toàn 6MB.',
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

      const allowedMimes = [
        'application/pdf',
        'image/png',
        'image/jpeg',
        'image/webp',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/octet-stream',
      ];
      const safeMime =
        typeof mimeType === 'string' && allowedMimes.includes(mimeType)
          ? mimeType
          : fileName.toLowerCase().endsWith('.pdf')
          ? 'application/pdf'
          : fileName.toLowerCase().endsWith('.png')
          ? 'image/png'
          : 'image/jpeg';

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
                  `Hãy đọc tài liệu "${fileName}" và trích xuất danh sách ứng viên thành viên gia phả ở trạng thái NHÁP (staging) để người dùng kiểm duyệt.`,
                  'Yêu cầu bắt buộc:',
                  '- Tuyệt đối không bịa đặt tên hay quan hệ nếu tài liệu không ghi.',
                  '- Ghi rõ extractionMode là "verbatim" nếu đọc nguyên văn hoặc "inferred" nếu suy đoán từ ngữ cảnh.',
                  '- Gán độ tin cậy confidence từ 0.1 đến 1.0.',
                ].join('\n'),
              },
              {
                inlineData: {
                  mimeType: safeMime,
                  data: base64Data,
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
  });

  const httpServer = http.createServer(app);

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !hmrDisabled,
        ws: { server: httpServer },
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
