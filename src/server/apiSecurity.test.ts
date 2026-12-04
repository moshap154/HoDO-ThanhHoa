import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { test } from 'vitest';
import {
  computeBase64DecodedBytes,
  createFixedWindowRateLimiter,
  fetchUserRoleFromFirestore,
  MAX_EXTRACT_FILE_BYTES,
  verifyFirebaseIdToken,
} from './apiSecurity';
import { createApiApp, type ApiAppDeps } from './createApiApp';
import type { ClanMapPin } from '../utils/clanMapUtils';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
});
const publicCertPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const TEST_PROJECT_ID = 'peta-chain-h01dl';
const TEST_KID = 'test-key-1';

function signTestJwt(
  payloadOverrides: Record<string, unknown> = {},
  kid = TEST_KID
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid })).toString(
    'base64url'
  );
  const payload = Buffer.from(
    JSON.stringify({
      iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
      aud: TEST_PROJECT_ID,
      sub: 'user_test_123',
      email: 'thanhvien@example.test',
      email_verified: true,
      iat: nowSec - 10,
      auth_time: nowSec - 10,
      exp: nowSec + 3600,
      ...payloadOverrides,
    })
  ).toString('base64url');
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  signer.end();
  const signature = signer.sign(privateKey).toString('base64url');
  return `${header}.${payload}.${signature}`;
}

async function withServer(
  deps: ApiAppDeps,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApiApp(deps);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('verifyFirebaseIdToken validates RS256 signature, claims, and email_verified', async () => {
  const getCerts = async () => ({ [TEST_KID]: publicCertPem });
  const validToken = signTestJwt();
  const okRes = await verifyFirebaseIdToken(validToken, {
    projectId: TEST_PROJECT_ID,
    getCerts,
  });
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.token.uid, 'user_test_123');
    assert.equal(okRes.token.emailVerified, true);
  }

  const tampered = `${validToken.slice(0, -4)}aaaa`;
  const badSig = await verifyFirebaseIdToken(tampered, {
    projectId: TEST_PROJECT_ID,
    getCerts,
  });
  assert.equal(badSig.ok, false);
  if (!badSig.ok) assert.equal(badSig.status, 401);

  const expired = signTestJwt({ exp: Math.floor(Date.now() / 1000) - 60 });
  const expiredRes = await verifyFirebaseIdToken(expired, {
    projectId: TEST_PROJECT_ID,
    getCerts,
  });
  assert.equal(expiredRes.ok, false);
  if (!expiredRes.ok) assert.equal(expiredRes.status, 401);

  const unverified = signTestJwt({ email_verified: false });
  const unverifiedRes = await verifyFirebaseIdToken(unverified, {
    projectId: TEST_PROJECT_ID,
    getCerts,
  });
  assert.equal(unverifiedRes.ok, false);
  if (!unverifiedRes.ok) {
    assert.equal(unverifiedRes.status, 403);
    assert.equal(unverifiedRes.code, 'email_not_verified');
  }
});

test('fetchUserRoleFromFirestore resolves role, handles revocation, and fails closed', async () => {
  const baseToken = {
    uid: 'uid_member_1',
    email: 'member@example.test',
    emailVerified: true,
    rawToken: 'tok',
  };

  const activeRes = await fetchUserRoleFromFirestore(baseToken, {
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          fields: {
            role: { stringValue: 'editor' },
            revoked: { booleanValue: false },
          },
        }),
        { status: 200 }
      ),
  });
  assert.deepEqual(activeRes, {
    ok: true,
    role: 'editor',
    revoked: false,
    source: 'firestore',
  });

  const revokedRes = await fetchUserRoleFromFirestore(baseToken, {
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          fields: {
            role: { stringValue: 'clan_admin' },
            revoked: { booleanValue: true },
          },
        }),
        { status: 200 }
      ),
  });
  assert.deepEqual(revokedRes, {
    ok: true,
    role: 'guest',
    revoked: true,
    source: 'firestore',
  });

  const missingDocRes = await fetchUserRoleFromFirestore(baseToken, {
    fetchImpl: async () => new Response('{}', { status: 404 }),
  });
  assert.deepEqual(missingDocRes, {
    ok: true,
    role: 'guest',
    revoked: false,
    source: 'default_guest',
  });

  const outageRes = await fetchUserRoleFromFirestore(baseToken, {
    fetchImpl: async () => new Response('error', { status: 500 }),
  });
  assert.equal(outageRes.ok, false);
  if (!outageRes.ok) assert.equal(outageRes.status, 503);
});

test('computeBase64DecodedBytes rejects invalid base64 and counts exact bytes', () => {
  assert.equal(computeBase64DecodedBytes('SGVsbG8='), 5);
  assert.equal(computeBase64DecodedBytes('not_valid_base64!'), null);
  assert.equal(computeBase64DecodedBytes('   '), null);
});

test('POST /api/extract-heritage enforces Firebase auth, size limits, and rate limiting', async () => {
  const getCerts = async () => ({ [TEST_KID]: publicCertPem });
  const token = signTestJwt({ sub: 'uid_extract_1' });
  const deps: ApiAppDeps = {
    verifyToken: (raw) =>
      verifyFirebaseIdToken(raw, { projectId: TEST_PROJECT_ID, getCerts }),
    resolveUserRole: async () => ({
      ok: true,
      role: 'editor',
      revoked: false,
      source: 'firestore',
    }),
    extractIpLimiter: createFixedWindowRateLimiter({ maxRequests: 20, windowMs: 60_000 }),
    extractUserLimiter: createFixedWindowRateLimiter({ maxRequests: 2, windowMs: 60_000 }),
    generateAiExtract: async () => [
      { name: 'Mẫu Giả Định', extractionMode: 'verbatim', confidence: 0.9 },
    ],
  };

  await withServer(deps, async (baseUrl) => {
    // 1. Unauthenticated -> 401
    const noAuth = await fetch(`${baseUrl}/api/extract-heritage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'sample.pdf',
        mimeType: 'application/pdf',
        base64Data: 'JVBERi0xLjQK',
      }),
    });
    assert.equal(noAuth.status, 401);

    // 2. Oversized payload (> 6MB decoded) -> 413
    const tooLargeBase64 = Buffer.alloc(MAX_EXTRACT_FILE_BYTES + 3, 65).toString('base64');
    const oversized = await fetch(`${baseUrl}/api/extract-heritage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fileName: 'large.pdf',
        mimeType: 'application/pdf',
        base64Data: tooLargeBase64,
      }),
    });
    assert.equal(oversized.status, 413);

    // 3. Valid requests consume user quota (2 allowed, 3rd -> 429)
    const validBody = JSON.stringify({
      fileName: 'sample.pdf',
      mimeType: 'application/pdf',
      base64Data: Buffer.from('synthetic-pdf-bytes').toString('base64'),
    });
    const ok1 = await fetch(`${baseUrl}/api/extract-heritage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: validBody,
    });
    assert.equal(ok1.status, 200);
    const ok1Json = (await ok1.json()) as { ok: boolean; candidates: unknown[] };
    assert.equal(ok1Json.ok, true);
    assert.equal(ok1Json.candidates.length, 1);

    const limited = await fetch(`${baseUrl}/api/extract-heritage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: validBody,
    });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get('retry-after'));
  });
});

test('POST /api/kml/export authenticates token and uses Firestore role instead of client actorRole', async () => {
  const getCerts = async () => ({ [TEST_KID]: publicCertPem });
  const memberToken = signTestJwt({ sub: 'uid_member_kml' });
  const samplePins: ClanMapPin[] = [
    {
      id: 'pin_private_1',
      sourceType: 'unit_residence',
      layer: 'thanh_vien',
      locationType: 'residence',
      title: 'Nhà riêng mẫu',
      subtitle: 'Dữ liệu giả lập',
      branchId: 'branch_1',
      branchScope: 'Chi 1',
      areaLabel: 'Phường mẫu, Hà Nội',
      provinceName: 'Hà Nội',
      regionName: 'Đồng bằng Sông Hồng',
      lat: 21.0285,
      lng: 105.8542,
      x: 500,
      y: 300,
      isOverseasInset: false,
      isSamplePlaceholder: true,
      memberCount: 1,
      lastMileDirection: 'Ẩn chi tiết',
      privacy: 'private',
      precision: 'exact',
      verificationStatus: 'verified',
      linkedUnitUid: 'u1',
    },
    {
      id: 'pin_public_1',
      sourceType: 'map_location',
      layer: 'tu_duong',
      locationType: 'ancestral_hall',
      title: 'Từ đường mẫu',
      subtitle: 'Dữ liệu giả lập',
      branchId: 'all',
      branchScope: 'Toàn họ',
      areaLabel: 'Thanh Hóa',
      provinceName: 'Thanh Hóa',
      regionName: 'Bắc Trung Bộ',
      lat: 19.8,
      lng: 105.77,
      x: 480,
      y: 420,
      isOverseasInset: false,
      isSamplePlaceholder: true,
      memberCount: 1,
      lastMileDirection: 'Điểm mẫu công khai',
      privacy: 'public',
      precision: 'ward_approx',
      verificationStatus: 'verified',
      linkedUnitUid: 'u0',
    },
  ];

  // Unauthenticated -> 401
  await withServer(
    {
      verifyToken: (raw) =>
        verifyFirebaseIdToken(raw, { projectId: TEST_PROJECT_ID, getCerts }),
      resolveUserRole: async () => ({
        ok: true,
        role: 'member',
        revoked: false,
        source: 'firestore',
      }),
    },
    async (baseUrl) => {
      const noAuth = await fetch(`${baseUrl}/api/kml/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'admin', actorRole: 'super_admin', pins: samplePins }),
      });
      assert.equal(noAuth.status, 401);

      // Spoofed actorRole='super_admin' with Firestore role='member' -> denied admin scope, clamped to public!
      const spoofedAdminScope = await fetch(`${baseUrl}/api/kml/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({
          scope: 'admin',
          actorRole: 'super_admin',
          includePrivateResidences: true,
          includeUnverified: true,
          pins: samplePins,
          routes: [],
        }),
      });
      assert.equal(spoofedAdminScope.status, 200);
      const spoofJson = (await spoofedAdminScope.json()) as {
        ok: boolean;
        role: string;
        scope: string;
        exportedPinCount: number;
        redactedCount: number;
      };
      assert.equal(spoofJson.ok, true);
      assert.equal(spoofJson.role, 'member');
      assert.equal(spoofJson.scope, 'public');
      assert.equal(spoofJson.exportedPinCount, 1);
      assert.equal(spoofJson.redactedCount, 1);

      // Member requesting member scope still cannot include private residences
      const memberScopeRes = await fetch(`${baseUrl}/api/kml/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({
          scope: 'member',
          actorRole: 'super_admin',
          includePrivateResidences: true,
          pins: samplePins,
          routes: [],
        }),
      });
      assert.equal(memberScopeRes.status, 200);
      const memberScopeJson = (await memberScopeRes.json()) as {
        ok: boolean;
        role: string;
        scope: string;
        exportedPinCount: number;
        redactedCount: number;
      };
      assert.equal(memberScopeJson.role, 'member');
      assert.equal(memberScopeJson.scope, 'member');
      assert.equal(memberScopeJson.exportedPinCount, 1);
      assert.equal(memberScopeJson.redactedCount, 1);
    }
  );

  // Revoked user -> 403 even if actorRole='super_admin'
  await withServer(
    {
      verifyToken: (raw) =>
        verifyFirebaseIdToken(raw, { projectId: TEST_PROJECT_ID, getCerts }),
      resolveUserRole: async () => ({
        ok: true,
        role: 'guest',
        revoked: true,
        source: 'firestore',
      }),
    },
    async (baseUrl) => {
      const revoked = await fetch(`${baseUrl}/api/kml/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({
          scope: 'admin',
          actorRole: 'super_admin',
          pins: samplePins,
        }),
      });
      assert.equal(revoked.status, 403);
    }
  );
});
