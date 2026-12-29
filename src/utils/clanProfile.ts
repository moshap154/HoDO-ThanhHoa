import type { ClanProfileSettings, SystemSettings } from '../types/genealogy';

/**
 * Maximum field lengths synchronized verbatim with `firebase-blueprint.json`
 * and `firestore.rules` (`isValidClanProfileConfig`).
 */
export const CLAN_PROFILE_MAX_LENGTHS = {
  configId: 64,
  displayName: 160,
  shortName: 80,
  originRegion: 160,
  branchLabel: 160,
  foundingAncestor: 240,
  ancestralHallAddress: 300,
  anniversaryDateText: 120,
  tagline: 200,
  description: 1000,
  originNote: 600,
  contactPerson: 160,
  contactEmail: 160,
} as const;

/**
 * Suggested default clan profile displayed in Cài đặt & across the app
 * until the clan administrator configures custom values.
 */
export const DEFAULT_CLAN_PROFILE: ClanProfileSettings = {
  displayName: 'Dòng Họ Đỗ Tự Huy',
  shortName: 'Đỗ Tự Huy',
  originRegion: 'Nông Cống - Thanh Hóa',
  branchLabel: 'Nhánh Nông Cống - Thanh Hóa',
  foundingAncestor:
    'Khởi Tổ Tự Huy Uyển (Đời -2) · Cao Cao Tổ Đỗ Quý Công – Tự Huy Giám (Đời -1)',
  ancestralHallAddress:
    'Nhà thờ Tổ / Từ đường Họ Đỗ Tự Huy, huyện Nông Cống, tỉnh Thanh Hóa',
  anniversaryDateText: 'Ngày 15 tháng 02 Âm lịch (hằng năm)',
  tagline: 'Bảo tồn phả hệ & kết nối đa thế hệ',
  description:
    'Gia phả điện tử Dòng Họ Đỗ Tự Huy nguồn gốc nhánh Nông Cống - Thanh Hóa, lưu giữ phả đồ, lịch giỗ Âm lịch, địa bàn phân bố và kết nối con cháu đa thế hệ.',
  originNote:
    'Dữ liệu gợi ý mặc định: Dòng Họ Đỗ Tự Huy nguồn gốc nhánh Nông Cống - Thanh Hóa. Quản trị viên có thể chỉnh sửa xã/thôn và địa chỉ thực tế trong mục Cài đặt.',
  contactPerson: '',
  contactEmail: '',
};

const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

/**
 * Resolves a complete `ClanProfileSettings` object from persisted settings,
 * preserving backward compatibility with legacy states that only stored `clanDisplayName`.
 */
export function resolveClanProfile(
  settings?: Partial<Pick<SystemSettings, 'clanDisplayName' | 'clanProfile'>> | null
): ClanProfileSettings {
  const raw = settings?.clanProfile;
  const fallbackDisplayName =
    clampStr(settings?.clanDisplayName, CLAN_PROFILE_MAX_LENGTHS.displayName) ||
    DEFAULT_CLAN_PROFILE.displayName;

  if (!raw) {
    return {
      ...DEFAULT_CLAN_PROFILE,
      displayName: fallbackDisplayName,
    };
  }

  return {
    displayName:
      clampStr(raw.displayName, CLAN_PROFILE_MAX_LENGTHS.displayName) ||
      fallbackDisplayName,
    shortName:
      clampStr(raw.shortName, CLAN_PROFILE_MAX_LENGTHS.shortName) ||
      DEFAULT_CLAN_PROFILE.shortName,
    originRegion:
      typeof raw.originRegion === 'string'
        ? raw.originRegion.trim().slice(0, CLAN_PROFILE_MAX_LENGTHS.originRegion)
        : DEFAULT_CLAN_PROFILE.originRegion,
    branchLabel:
      typeof raw.branchLabel === 'string'
        ? raw.branchLabel.trim().slice(0, CLAN_PROFILE_MAX_LENGTHS.branchLabel)
        : DEFAULT_CLAN_PROFILE.branchLabel,
    foundingAncestor:
      typeof raw.foundingAncestor === 'string'
        ? raw.foundingAncestor.trim().slice(0, CLAN_PROFILE_MAX_LENGTHS.foundingAncestor)
        : DEFAULT_CLAN_PROFILE.foundingAncestor,
    ancestralHallAddress:
      typeof raw.ancestralHallAddress === 'string'
        ? raw.ancestralHallAddress
            .trim()
            .slice(0, CLAN_PROFILE_MAX_LENGTHS.ancestralHallAddress)
        : DEFAULT_CLAN_PROFILE.ancestralHallAddress,
    anniversaryDateText:
      typeof raw.anniversaryDateText === 'string'
        ? raw.anniversaryDateText
            .trim()
            .slice(0, CLAN_PROFILE_MAX_LENGTHS.anniversaryDateText)
        : DEFAULT_CLAN_PROFILE.anniversaryDateText,
    tagline:
      typeof raw.tagline === 'string'
        ? raw.tagline.trim().slice(0, CLAN_PROFILE_MAX_LENGTHS.tagline)
        : DEFAULT_CLAN_PROFILE.tagline,
    description:
      typeof raw.description === 'string'
        ? raw.description.trim().slice(0, CLAN_PROFILE_MAX_LENGTHS.description)
        : DEFAULT_CLAN_PROFILE.description,
    originNote:
      typeof raw.originNote === 'string'
        ? raw.originNote.trim().slice(0, CLAN_PROFILE_MAX_LENGTHS.originNote)
        : DEFAULT_CLAN_PROFILE.originNote,
    contactPerson: clampStr(raw.contactPerson, CLAN_PROFILE_MAX_LENGTHS.contactPerson),
    contactEmail: clampStr(raw.contactEmail, CLAN_PROFILE_MAX_LENGTHS.contactEmail),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
    updatedByUid: typeof raw.updatedByUid === 'string' ? raw.updatedByUid : undefined,
  };
}

/**
 * Sanitizes and truncates outgoing clan profile data to strictly satisfy blueprint & Firestore bounds.
 */
export function sanitizeClanProfile(
  input: Partial<ClanProfileSettings>
): ClanProfileSettings {
  return {
    displayName: clampStr(input.displayName, CLAN_PROFILE_MAX_LENGTHS.displayName),
    shortName:
      clampStr(input.shortName, CLAN_PROFILE_MAX_LENGTHS.shortName) ||
      DEFAULT_CLAN_PROFILE.shortName,
    originRegion: clampStr(input.originRegion, CLAN_PROFILE_MAX_LENGTHS.originRegion),
    branchLabel: clampStr(input.branchLabel, CLAN_PROFILE_MAX_LENGTHS.branchLabel),
    foundingAncestor: clampStr(
      input.foundingAncestor,
      CLAN_PROFILE_MAX_LENGTHS.foundingAncestor
    ),
    ancestralHallAddress: clampStr(
      input.ancestralHallAddress,
      CLAN_PROFILE_MAX_LENGTHS.ancestralHallAddress
    ),
    anniversaryDateText: clampStr(
      input.anniversaryDateText,
      CLAN_PROFILE_MAX_LENGTHS.anniversaryDateText
    ),
    tagline: clampStr(input.tagline, CLAN_PROFILE_MAX_LENGTHS.tagline),
    description: clampStr(input.description, CLAN_PROFILE_MAX_LENGTHS.description),
    originNote: clampStr(input.originNote, CLAN_PROFILE_MAX_LENGTHS.originNote),
    contactPerson: clampStr(input.contactPerson, CLAN_PROFILE_MAX_LENGTHS.contactPerson),
    contactEmail: clampStr(input.contactEmail, CLAN_PROFILE_MAX_LENGTHS.contactEmail),
    ...(input.updatedAt ? { updatedAt: input.updatedAt.slice(0, 64) } : {}),
    ...(input.updatedByUid ? { updatedByUid: input.updatedByUid.slice(0, 128) } : {}),
  };
}

/**
 * Validates clan profile fields before saving locally or to Firestore.
 * Returns an array of user-facing Vietnamese error messages (empty if valid).
 */
export function validateClanProfile(profile: Partial<ClanProfileSettings>): string[] {
  const errors: string[] = [];
  const name = (profile.displayName || '').trim();
  if (name.length < 2) {
    errors.push('Tên đầy đủ dòng họ phải có ít nhất 2 ký tự.');
  }
  const shortName = (profile.shortName || '').trim();
  if (shortName.length < 1) {
    errors.push('Tên hiển thị rút gọn không được để trống.');
  }
  const email = (profile.contactEmail || '').trim();
  if (email.length > 0 && !BASIC_EMAIL_PATTERN.test(email)) {
    errors.push('Email liên hệ Ban Biên Tập chưa đúng định dạng.');
  }
  return errors;
}

export function isDefaultClanProfile(profile: ClanProfileSettings): boolean {
  return (
    profile.displayName === DEFAULT_CLAN_PROFILE.displayName &&
    profile.shortName === DEFAULT_CLAN_PROFILE.shortName &&
    profile.originRegion === DEFAULT_CLAN_PROFILE.originRegion &&
    profile.branchLabel === DEFAULT_CLAN_PROFILE.branchLabel &&
    profile.ancestralHallAddress === DEFAULT_CLAN_PROFILE.ancestralHallAddress
  );
}

export function formatClanHeaderTitle(profile?: Partial<ClanProfileSettings> | null): string {
  const base =
    clampStr(profile?.shortName, CLAN_PROFILE_MAX_LENGTHS.shortName) ||
    clampStr(profile?.displayName, CLAN_PROFILE_MAX_LENGTHS.displayName) ||
    DEFAULT_CLAN_PROFILE.shortName;
  return base.toLowerCase().startsWith('gia phả') ? base : `Gia Phả ${base}`;
}

export function formatClanDocumentTitle(profile?: Partial<ClanProfileSettings> | null): string {
  const fullName =
    clampStr(profile?.displayName, CLAN_PROFILE_MAX_LENGTHS.displayName) ||
    DEFAULT_CLAN_PROFILE.displayName;
  const origin = clampStr(profile?.originRegion, CLAN_PROFILE_MAX_LENGTHS.originRegion);
  const titlePrefix = fullName.toLowerCase().startsWith('gia phả')
    ? fullName
    : `Gia Phả ${fullName}`;
  return origin ? `${titlePrefix} · ${origin}` : titlePrefix;
}

export function buildClanProfileFirestorePayload(
  profile: ClanProfileSettings,
  adminUid: string,
  nowIso = new Date().toISOString()
): Record<string, string> {
  const safe = sanitizeClanProfile(profile);
  return {
    configId: 'global',
    displayName: safe.displayName || DEFAULT_CLAN_PROFILE.displayName,
    shortName: safe.shortName || DEFAULT_CLAN_PROFILE.shortName,
    originRegion: safe.originRegion,
    branchLabel: safe.branchLabel,
    foundingAncestor: safe.foundingAncestor,
    ancestralHallAddress: safe.ancestralHallAddress,
    anniversaryDateText: safe.anniversaryDateText,
    tagline: safe.tagline,
    description: safe.description,
    originNote: safe.originNote,
    contactPerson: safe.contactPerson,
    contactEmail: safe.contactEmail,
    updatedAt: nowIso,
    updatedByUid: adminUid.slice(0, 128),
  };
}
