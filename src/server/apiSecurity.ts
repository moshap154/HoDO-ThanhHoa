import crypto from 'node:crypto';
import type { RoleId } from '../types/genealogy';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAP_ADMIN_EMAIL = 'moshap154@gmail.com';
export const MAX_EXTRACT_FILE_BYTES = 6 * 1024 * 1024;
export const ALLOWED_EXTRACT_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream',
] as const;

const VALID_ROLES = new Set<RoleId>([
  'member',
  'editor',
  'branch_admin',
  'clan_admin',
  'super_admin',
]);
const UID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const SECURE_TOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

export interface VerifiedFirebaseToken {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  rawToken: string;
}

export type AuthVerifyResult =
  | { ok: true; token: VerifiedFirebaseToken }
  | { ok: false; status: 401 | 403; code: string; message: string };

export type RoleLookupResult =
  | {
      ok: true;
      role: RoleId;
      revoked: boolean;
      source: 'firestore' | 'bootstrap' | 'default_guest';
    }
  | { ok: false; status: 403 | 503; code: string; message: string };

let cachedCerts: { certs: Record<string, string>; expiresAt: number; fetchedAt: number } | null =
  null;

function parseJwtSegment<T>(segment: string): T | null {
  try {
    const json = Buffer.from(segment, 'base64url').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader?: string): string | null {
  if (typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

export async function fetchGoogleSecureTokenCerts(
  fetchImpl: typeof fetch = fetch,
  forceRefresh = false
): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }
  if (forceRefresh && cachedCerts && now - cachedCerts.fetchedAt < 60_000) {
    return cachedCerts.certs;
  }
  const res = await fetchImpl(SECURE_TOKEN_CERTS_URL);
  if (!res.ok) {
    throw new Error(`Không thể tải khóa công khai Firebase (${res.status}).`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3_600_000;
  cachedCerts = { certs, fetchedAt: now, expiresAt: now + Math.max(maxAgeMs, 60_000) };
  return certs;
}

export async function verifyFirebaseIdToken(
  rawToken: string,
  options?: {
    projectId?: string;
    nowSeconds?: number;
    getCerts?: (forceRefresh?: boolean) => Promise<Record<string, string>>;
  }
): Promise<AuthVerifyResult> {
  const projectId =
    options?.projectId || process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
  const nowSec = options?.nowSeconds ?? Math.floor(Date.now() / 1000);
  const parts = rawToken.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_token',
      message: 'Token đăng nhập Firebase không đúng định dạng JWT.',
    };
  }

  const header = parseJwtSegment<{ alg?: string; kid?: string }>(parts[0]);
  const payload = parseJwtSegment<{
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
  }>(parts[1]);

  if (!header || !payload || header.alg !== 'RS256' || !header.kid) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_token',
      message: 'Token đăng nhập Firebase không hợp lệ.',
    };
  }

  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (
    payload.iss !== expectedIss ||
    payload.aud !== projectId ||
    typeof payload.sub !== 'string' ||
    !UID_REGEX.test(payload.sub) ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300 ||
    typeof payload.auth_time !== 'number' ||
    payload.auth_time > nowSec + 300
  ) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_token_claims',
      message: 'Phiên đăng nhập Firebase đã hết hạn hoặc không hợp lệ.',
    };
  }

  const getCerts = options?.getCerts || ((force) => fetchGoogleSecureTokenCerts(fetch, force));
  let certs: Record<string, string>;
  try {
    certs = await getCerts(false);
    if (!certs[header.kid]) {
      certs = await getCerts(true);
    }
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'auth_certs_unavailable',
      message: 'Không thể xác minh chữ ký token Firebase.',
    };
  }

  const pem = certs[header.kid];
  if (!pem) {
    return {
      ok: false,
      status: 401,
      code: 'unknown_key_id',
      message: 'Khóa ký token Firebase không khớp.',
    };
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  let signatureValid = false;
  try {
    signatureValid = verifier.verify(pem, Buffer.from(parts[2], 'base64url'));
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_signature',
      message: 'Chữ ký token đăng nhập Firebase không hợp lệ.',
    };
  }

  if (payload.email_verified !== true) {
    return {
      ok: false,
      status: 403,
      code: 'email_not_verified',
      message: 'Tài khoản cần xác minh email trước khi sử dụng API.',
    };
  }

  return {
    ok: true,
    token: {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      emailVerified: true,
      rawToken,
    },
  };
}

export async function fetchUserRoleFromFirestore(
  token: VerifiedFirebaseToken,
  options?: {
    projectId?: string;
    databaseId?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<RoleLookupResult> {
  if (!UID_REGEX.test(token.uid)) {
    return {
      ok: false,
      status: 403,
      code: 'invalid_uid',
      message: 'Mã tài khoản không hợp lệ.',
    };
  }
  const projectId =
    options?.projectId || process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
  const databaseId =
    options?.databaseId ||
    process.env.FIREBASE_DATABASE_ID ||
    firebaseConfig.firestoreDatabaseId ||
    '(default)';
  const fetchImpl = options?.fetchImpl || fetch;
  const isBootstrapAdmin =
    token.emailVerified && token.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/userRoles/${encodeURIComponent(
    token.uid
  )}`;

  let res: globalThis.Response;
  try {
    res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.rawToken}`,
      },
    });
  } catch {
    return {
      ok: false,
      status: 503,
      code: 'firestore_unreachable',
      message: 'Không thể kết nối Firestore để xác minh vai trò.',
    };
  }

  if (res.status === 404) {
    return isBootstrapAdmin
      ? { ok: true, role: 'super_admin', revoked: false, source: 'bootstrap' }
      : { ok: true, role: 'guest', revoked: false, source: 'default_guest' };
  }

  if (!res.ok) {
    return {
      ok: false,
      status: res.status === 403 ? 403 : 503,
      code: 'firestore_role_denied',
      message: 'Không thể xác minh quyền truy cập từ Firestore.',
    };
  }

  const docJson = (await res.json()) as {
    fields?: {
      role?: { stringValue?: string };
      revoked?: { booleanValue?: boolean };
    };
  };
  const revoked = docJson.fields?.revoked?.booleanValue === true;
  if (revoked) {
    return { ok: true, role: 'guest', revoked: true, source: 'firestore' };
  }
  const rawRole = docJson.fields?.role?.stringValue as RoleId | undefined;
  if (rawRole && VALID_ROLES.has(rawRole)) {
    return { ok: true, role: rawRole, revoked: false, source: 'firestore' };
  }
  if (isBootstrapAdmin) {
    return { ok: true, role: 'super_admin', revoked: false, source: 'bootstrap' };
  }
  return { ok: true, role: 'guest', revoked: false, source: 'firestore' };
}

export function createFixedWindowRateLimiter(options: {
  maxRequests: number;
  windowMs: number;
  maxEntries?: number;
  now?: () => number;
}) {
  const { maxRequests, windowMs, maxEntries = 5000, now = () => Date.now() } = options;
  const buckets = new Map<string, { count: number; resetAt: number }>();

  const prune = (currentMs: number) => {
    for (const [k, entry] of buckets.entries()) {
      if (currentMs >= entry.resetAt) {
        buckets.delete(k);
      }
    }
    if (buckets.size >= maxEntries) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey !== undefined) buckets.delete(oldestKey);
    }
  };

  return {
    consume(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
      const currentMs = now();
      const existing = buckets.get(key);
      if (!existing || currentMs >= existing.resetAt) {
        if (buckets.size >= maxEntries) prune(currentMs);
        buckets.set(key, { count: 1, resetAt: currentMs + windowMs });
        return {
          allowed: true,
          remaining: Math.max(0, maxRequests - 1),
          retryAfterSeconds: Math.ceil(windowMs / 1000),
        };
      }
      if (existing.count >= maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentMs) / 1000)),
        };
      }
      existing.count += 1;
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - existing.count),
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - currentMs) / 1000)),
      };
    },
  };
}

export function computeBase64DecodedBytes(rawBase64: string): number | null {
  const cleaned = rawBase64.replace(/\s+/g, '');
  if (!cleaned || cleaned.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return null;
  }
  const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
  return (cleaned.length * 3) / 4 - padding;
}
