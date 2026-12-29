import { describe, expect, it } from 'vitest';
import {
  buildClanProfileFirestorePayload,
  CLAN_PROFILE_MAX_LENGTHS,
  DEFAULT_CLAN_PROFILE,
  formatClanDocumentTitle,
  formatClanHeaderTitle,
  isDefaultClanProfile,
  resolveClanProfile,
  sanitizeClanProfile,
  validateClanProfile,
} from './clanProfile';

describe('clanProfile helpers', () => {
  it('defaults to Dòng Họ Đỗ Tự Huy with Nông Cống - Thanh Hóa origin', () => {
    expect(DEFAULT_CLAN_PROFILE.displayName).toBe('Dòng Họ Đỗ Tự Huy');
    expect(DEFAULT_CLAN_PROFILE.shortName).toBe('Đỗ Tự Huy');
    expect(DEFAULT_CLAN_PROFILE.originRegion).toBe('Nông Cống - Thanh Hóa');
    expect(DEFAULT_CLAN_PROFILE.branchLabel).toBe('Nhánh Nông Cống - Thanh Hóa');
    expect(isDefaultClanProfile(DEFAULT_CLAN_PROFILE)).toBe(true);
  });

  it('resolves legacy settings containing only clanDisplayName without dropping defaults', () => {
    const resolved = resolveClanProfile({ clanDisplayName: 'Dòng Họ Nguyễn Công' });
    expect(resolved.displayName).toBe('Dòng Họ Nguyễn Công');
    expect(resolved.originRegion).toBe('Nông Cống - Thanh Hóa');
    expect(resolved.branchLabel).toBe('Nhánh Nông Cống - Thanh Hóa');
    expect(isDefaultClanProfile(resolved)).toBe(false);
  });

  it('preserves intentionally cleared optional fields when clanProfile is provided', () => {
    const resolved = resolveClanProfile({
      clanProfile: {
        ...DEFAULT_CLAN_PROFILE,
        originRegion: '',
        contactPerson: '',
        contactEmail: '',
      },
    });
    expect(resolved.originRegion).toBe('');
  });

  it('sanitizes whitespace and enforces Firestore blueprint maxLength bounds', () => {
    const sanitized = sanitizeClanProfile({
      displayName: '  ' + 'A'.repeat(250) + '  ',
      shortName: '  Đỗ Chi 2  ',
      originRegion: '  Thanh Hóa  ',
      description: 'X'.repeat(1500),
    });
    expect(sanitized.displayName.length).toBe(CLAN_PROFILE_MAX_LENGTHS.displayName);
    expect(sanitized.shortName).toBe('Đỗ Chi 2');
    expect(sanitized.originRegion).toBe('Thanh Hóa');
    expect(sanitized.description.length).toBe(CLAN_PROFILE_MAX_LENGTHS.description);
  });

  it('validates displayName, shortName, and optional email format', () => {
    expect(validateClanProfile(DEFAULT_CLAN_PROFILE)).toEqual([]);
    expect(
      validateClanProfile({
        displayName: 'A',
        shortName: '   ',
        contactEmail: 'not-an-email',
      })
    ).toHaveLength(3);
    expect(
      validateClanProfile({
        displayName: 'Họ Đỗ Tự Huy',
        shortName: 'Đỗ Tự Huy',
        contactEmail: 'banbientap@hodotuhuy.vn',
      })
    ).toEqual([]);
  });

  it('formats header and document titles cleanly without duplicating prefix', () => {
    expect(formatClanHeaderTitle(DEFAULT_CLAN_PROFILE)).toBe('Gia Phả Đỗ Tự Huy');
    expect(formatClanHeaderTitle({ shortName: 'Gia Phả Họ Lê' })).toBe('Gia Phả Họ Lê');
    expect(formatClanDocumentTitle(DEFAULT_CLAN_PROFILE)).toBe(
      'Gia Phả Dòng Họ Đỗ Tự Huy · Nông Cống - Thanh Hóa'
    );
    expect(
      formatClanDocumentTitle({ displayName: 'Dòng Họ Trần', originRegion: '' })
    ).toBe('Gia Phả Dòng Họ Trần');
  });

  it('builds Firestore payload with exact required keys and configId=global', () => {
    const payload = buildClanProfileFirestorePayload(
      DEFAULT_CLAN_PROFILE,
      'admin_uid_123',
      '2026-12-27T12:00:00.000Z'
    );
    expect(payload.configId).toBe('global');
    expect(payload.displayName).toBe('Dòng Họ Đỗ Tự Huy');
    expect(payload.originRegion).toBe('Nông Cống - Thanh Hóa');
    expect(payload.updatedByUid).toBe('admin_uid_123');
    expect(payload.updatedAt).toBe('2026-12-27T12:00:00.000Z');
  });
});
