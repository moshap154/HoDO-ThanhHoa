import type {
  ClanUnit,
  HallPlacementSlot,
  PrivacyLevel,
} from '../types/genealogy';
import { HALL_PLACEMENT_SLOTS } from './ancestralHallOfferings';
import { formatPersonDisplayName } from './genealogyParser';

export function sanitizeSafeMediaUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }

  if (trimmed.startsWith('/assets/')) {
    return trimmed;
  }

  if (
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed;
  }

  return null;
}

export function getDisplayInitials(name: string): string {
  const cleaned = (name || '')
    .replace(/^(Ông|Bà|Cụ|Thủy Tổ|Cao Cao Tổ|Cụ Ông|Cụ Bà)\s+/i, '')
    .replace(/\[.*?\]/g, '')
    .trim();
  if (!cleaned) return 'ĐH';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export function getMappedAltarSlot(unit: ClanUnit): HallPlacementSlot {
  const directMatch = HALL_PLACEMENT_SLOTS.find(
    (s) => s.linkedUnitUid === unit.uid
  );
  if (directMatch) return directMatch;

  const branchMatch = unit.branchId.match(/^branch_(\d+)$/);
  if (branchMatch) {
    const branchNum = branchMatch[1];
    const slotMatch = HALL_PLACEMENT_SLOTS.find(
      (s) => s.id === `slot_ban_nhanh_${branchNum}`
    );
    if (slotMatch) return slotMatch;
  }

  return (
    HALL_PLACEMENT_SLOTS.find(
      (s) => s.id === 'slot_cao_cao_to_bat_huong'
    ) || HALL_PLACEMENT_SLOTS[0]
  );
}

export function getPrivacyLabelVi(level?: PrivacyLevel): string {
  switch (level) {
    case 'public':
      return 'Công khai (cả khách mời)';
    case 'clan_members':
      return 'Thành viên toàn dòng họ';
    case 'branch_only':
      return 'Chỉ thành viên trong chi/nhánh';
    case 'family':
      return 'Gia đình & trực hệ gần';
    case 'private':
    default:
      return 'Riêng tư (Ban quản trị & cá nhân)';
  }
}

export function canRoleViewByPrivacy(
  level: PrivacyLevel | undefined,
  canViewPrivateFields: boolean,
  isGuest = false,
  isFamilyMember = false,
  inSameBranch = false
): boolean {
  const effective = level || 'private';
  if (canViewPrivateFields) return true;
  if (effective === 'public') return true;
  if (effective === 'clan_members' && !isGuest) return true;
  if (effective === 'branch_only' && !isGuest && inSameBranch) return true;
  if (effective === 'family' && !isGuest && isFamilyMember) return true;
  return false;
}

export function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildTraditionalProfileHtml(params: {
  unit: ClanUnit;
  parent?: ClanUnit;
  children: ClanUnit[];
  ancestors: ClanUnit[];
  qrDataUrl?: string;
  exportedAt: string;
  familyName: string;
}): string {
  const { unit, parent, children, ancestors, qrDataUrl, exportedAt, familyName } = params;
  const fullName = unit.isDaughterGroup
    ? `Nhóm ${unit.daughters.length} Con Gái (${unit.paperId || unit.uid})`
    : formatPersonDisplayName(unit.husband.title, unit.husband.name);

  const spousesText = unit.isDaughterGroup
    ? unit.daughters.map((d) => `${d.order}. ${formatPersonDisplayName(d.title, d.name)}`).join(', ')
    : unit.wives.length > 0
    ? unit.wives.map((w) => formatPersonDisplayName(w.title, w.name)).join('; ')
    : 'Chưa cập nhật';

  const parentFather = parent
    ? formatPersonDisplayName(parent.husband.title, parent.husband.name)
    : 'Khởi tổ / Chưa ghi nhận';

  const parentMother = unit.motherName
    ? unit.motherName
    : parent?.wives[0]
    ? formatPersonDisplayName(parent.wives[0].title, parent.wives[0].name)
    : 'Chưa cập nhật';

  const childrenRows =
    children.length > 0
      ? children
          .map(
            (c) =>
              `<li>[${escapeHtml(c.paperId || c.uid)}] ${escapeHtml(
                c.isDaughterGroup
                  ? `${c.daughters.length} Con gái: ${c.daughters.map((d) => d.name).join(', ')}`
                  : formatPersonDisplayName(c.husband.title, c.husband.name)
              )} (${escapeHtml(c.generationLabel)})</li>`
          )
          .join('')
      : '<li>Chưa ghi nhận hậu duệ trực tiếp trong hệ thống</li>';

  const timelineRows =
    unit.careerTimeline && unit.careerTimeline.length > 0
      ? unit.careerTimeline
          .map(
            (t) =>
              `<tr><td>${escapeHtml(t.period)}</td><td><strong>${escapeHtml(
                t.title
              )}</strong>${t.location ? ` · ${escapeHtml(t.location)}` : ''}${
                t.note ? `<div style="color:#57534E;font-size:12px;">${escapeHtml(t.note)}</div>` : ''
              }</td></tr>`
          )
          .join('')
      : '<tr><td colspan="2">Chưa có mốc công tác/cuộc đời chi tiết</td></tr>';

  const safeQr = qrDataUrl && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(qrDataUrl)
    ? `<img src="${qrDataUrl}" alt="QR hồ sơ" style="width:92px;height:92px;border:1px solid #D6D3D1;padding:4px;background:#fff;" />`
    : '';

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Phiếu Gia Phả - ${escapeHtml(fullName)}</title>
  <style>
    body { font-family: "Times New Roman", Georgia, serif; color: #1C1917; background: #fff; margin: 0; padding: 28px; line-height: 1.5; }
    .sheet { max-width: 820px; margin: 0 auto; border: 2px solid #78350F; padding: 24px 28px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #991B1B; padding-bottom: 14px; margin-bottom: 18px; }
    .clan-title { font-size: 13px; text-transform: uppercase; letter-spacing: 0.12em; color: #991B1B; font-weight: bold; }
    h1 { font-size: 26px; margin: 6px 0 4px; color: #1C1917; }
    .meta { font-size: 13px; color: #44403C; }
    h2 { font-size: 15px; text-transform: uppercase; color: #991B1B; border-bottom: 1px solid #D6D3D1; padding-bottom: 4px; margin: 18px 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    td { padding: 6px 8px; border-bottom: 1px solid #E7E5E4; vertical-align: top; }
    td.label { width: 210px; color: #57534E; font-weight: bold; }
    ul { margin: 6px 0 0 20px; padding: 0; font-size: 14px; }
    .footer { margin-top: 24px; padding-top: 12px; border-top: 1px dashed #A8A29E; display: flex; justify-content: space-between; font-size: 12px; color: #57534E; }
    @media print { body { padding: 0; } .sheet { border-width: 1px; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="clan-title">GIA PHẢ DÒNG HỌ ${escapeHtml(familyName.toUpperCase())} · PHIẾU LƯU TRỮ PHẢ HỆ</div>
        <h1>${escapeHtml(fullName)}</h1>
        <div class="meta">${escapeHtml(unit.generationLabel)} · ${escapeHtml(unit.branchName)} · ${escapeHtml(unit.sheet)}</div>
        <div class="meta">Mã phả hệ: <strong>${escapeHtml(unit.paperId || unit.uid)}</strong> · Trạng thái: ${unit.dataStatus === 'verified' ? 'Đã xác nhận' : 'Chưa thu thập đủ [?]'}</div>
      </div>
      ${safeQr}
    </div>

    <h2>I. Nhân thân &amp; Phả danh</h2>
    <table>
      <tr><td class="label">Tên húy / Tên tự / Hán-Nôm</td><td>${escapeHtml(unit.courtesyName || 'Chưa cập nhật')}</td></tr>
      <tr><td class="label">Ngày sinh (Dương / Âm lịch)</td><td>${escapeHtml([unit.solarBirthDate ? `DL: ${unit.solarBirthDate}` : '', unit.lunarBirthDate ? `ÂL: ${unit.lunarBirthDate}` : ''].filter(Boolean).join(' · ') || 'Chưa cập nhật')}</td></tr>
      <tr><td class="label">Tình trạng sinh mệnh</td><td>${unit.husband.deceased ? 'Đã khuất' : 'Còn sống / Đang theo dõi'}${unit.lunarDeathDate ? ` · Ngày giỗ ÂL: ${escapeHtml(unit.lunarDeathDate)}` : ''}${unit.solarDeathDate ? ` · Mất DL: ${escapeHtml(unit.solarDeathDate)}` : ''}</td></tr>
      <tr><td class="label">Quê quán / Nơi sinh</td><td>${escapeHtml([unit.hometown, unit.birthPlace].filter(Boolean).join(' · ') || 'Chưa cập nhật')}</td></tr>
      <tr><td class="label">Nghề nghiệp / Công tác</td><td>${escapeHtml(unit.occupation || 'Chưa cập nhật')}</td></tr>
    </table>

    <h2>II. Quan hệ huyết thống &amp; Gia đình</h2>
    <table>
      <tr><td class="label">Trực hệ từ Khởi Tổ</td><td>${escapeHtml(ancestors.map((a) => a.isDaughterGroup ? `Con gái (${a.paperId})` : a.husband.name).join(' → '))}</td></tr>
      <tr><td class="label">Cha</td><td>${escapeHtml(parentFather)}</td></tr>
      <tr><td class="label">Mẹ</td><td>${escapeHtml(parentMother)}</td></tr>
      <tr><td class="label">Phối ngẫu / Ghi nhận hôn phối</td><td>${escapeHtml(spousesText)}</td></tr>
    </table>
    <div style="margin-top:8px;font-size:14px;"><strong>Các con / nhánh trực thuộc (${children.length}):</strong><ul>${childrenRows}</ul></div>

    <h2>III. Tiểu sử &amp; Dòng thời gian cuộc đời</h2>
    <p style="font-size:14px;margin:4px 0 10px;">${escapeHtml(unit.biography || 'Chưa cập nhật tiểu sử tóm tắt.')}</p>
    <table>${timelineRows}</table>

    <h2>IV. Mộ phần &amp; Truy vết nguồn gốc</h2>
    <table>
      <tr><td class="label">Mộ phần / An táng</td><td>${escapeHtml(unit.gravesiteNote || 'Chưa xác minh vị trí mộ phần')}</td></tr>
      <tr><td class="label">Nguồn phả ký</td><td>${escapeHtml(unit.sourceName || 'Phả đồ gốc V1.1')}</td></tr>
      <tr><td class="label">Người cung cấp &amp; Xác minh</td><td>${escapeHtml([unit.sourceProvider ? `Cung cấp: ${unit.sourceProvider}` : '', unit.verifiedBy ? `Xác minh: ${unit.verifiedBy}` : ''].filter(Boolean).join(' · ') || 'Chưa ghi rõ người cung cấp/xác minh')}</td></tr>
    </table>

    <div class="footer">
      <div>Xuất từ Hệ thống Gia Phả Trực Tuyến · UID: ${escapeHtml(unit.uid)}</div>
      <div>Ngày xuất phiếu: ${escapeHtml(new Date(exportedAt).toLocaleDateString('vi-VN'))}</div>
    </div>
  </div>
</body>
</html>`;
}

export type LifeMilestoneKind = 'birth' | 'marriage' | 'child' | 'career' | 'death';

export interface LifeMilestoneItem {
  key: string;
  kind: LifeMilestoneKind;
  categoryLabel: string;
  period: string;
  title: string;
  detail?: string;
  isRecorded: boolean;
  linkedChildUid?: string;
  careerEntryId?: string;
}

export function buildMemberLifeTimeline(params: {
  unit: ClanUnit;
  children: ClanUnit[];
  canViewBirthDate: boolean;
  canViewCareer: boolean;
}): LifeMilestoneItem[] {
  const { unit, children, canViewBirthDate, canViewCareer } = params;
  const items: LifeMilestoneItem[] = [];

  // 1. Sinh
  if (!canViewBirthDate) {
    items.push({
      key: 'tl_birth_private',
      kind: 'birth',
      categoryLabel: 'Sinh',
      period: 'Riêng tư',
      title: 'Thông tin ngày sinh được bảo vệ',
      detail: 'Ẩn theo cấu hình quyền riêng tư đối với vai trò hiện tại.',
      isRecorded: true,
    });
  } else if (unit.solarBirthDate || unit.lunarBirthDate || unit.birthPlace) {
    items.push({
      key: 'tl_birth',
      kind: 'birth',
      categoryLabel: 'Sinh',
      period: unit.solarBirthDate || unit.lunarBirthDate || 'Mốc sinh',
      title: 'Sinh hạ',
      detail: [
        unit.lunarBirthDate ? `Âm lịch: ${unit.lunarBirthDate}` : '',
        unit.birthPlace ? `Nơi sinh: ${unit.birthPlace}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      isRecorded: true,
    });
  } else {
    items.push({
      key: 'tl_birth_missing',
      kind: 'birth',
      categoryLabel: 'Sinh',
      period: 'Chưa cập nhật',
      title: 'Mốc sinh hạ',
      detail: 'Chưa ghi nhận ngày sinh Dương lịch / Âm lịch hoặc nơi sinh.',
      isRecorded: false,
    });
  }

  // 2. Kết hôn
  if (!unit.isDaughterGroup) {
    if (unit.wives.length > 0) {
      unit.wives.forEach((w) => {
        items.push({
          key: `tl_marriage_${w.order}`,
          kind: 'marriage',
          categoryLabel: 'Kết hôn',
          period: unit.wives.length > 1 ? `Hôn phối (Bà ${w.order})` : 'Hôn phối',
          title: `Kết hôn cùng ${formatPersonDisplayName(w.title, w.name)}`,
          detail: w.isUnknown
            ? 'Tên phối ngẫu chưa thu thập rõ trong phả đồ gốc'
            : w.deceased
            ? `Đã khuất${w.lunarDeathDate ? ` · Giỗ ÂL: ${w.lunarDeathDate}` : ''}`
            : 'Còn sống · Ghi nhận trong phả hệ gia đình',
          isRecorded: true,
        });
      });
    } else {
      items.push({
        key: 'tl_marriage_missing',
        kind: 'marriage',
        categoryLabel: 'Kết hôn',
        period: 'Chưa ghi nhận',
        title: 'Mốc kết hôn',
        detail: 'Chưa ghi nhận thông tin vợ/phối ngẫu trong bản phả gốc.',
        isRecorded: false,
      });
    }
  }

  // 3. Sinh con
  if (children.length > 0) {
    children.forEach((c) => {
      items.push({
        key: `tl_child_${c.uid}`,
        kind: 'child',
        categoryLabel: 'Sinh con',
        period: c.generationLabel,
        title: c.isDaughterGroup
          ? `Sinh ${c.daughters.length} con gái: ${c.daughters
              .map((d) => formatPersonDisplayName(d.title, d.name))
              .join(', ')}`
          : `Sinh con: ${formatPersonDisplayName(c.husband.title, c.husband.name)}`,
        detail: [c.paperId ? `Mã ${c.paperId}` : '', c.sheet].filter(Boolean).join(' · '),
        isRecorded: true,
        linkedChildUid: c.uid,
      });
    });
  } else {
    items.push({
      key: 'tl_child_missing',
      kind: 'child',
      categoryLabel: 'Sinh con',
      period: `Đời ${unit.generation + 1}`,
      title: 'Sinh con / Hậu duệ trực tiếp',
      detail: 'Chưa ghi nhận nhánh con trực thuộc dưới hồ sơ này.',
      isRecorded: false,
    });
  }

  // 4. Công tác
  if (!canViewCareer) {
    items.push({
      key: 'tl_career_private',
      kind: 'career',
      categoryLabel: 'Công tác',
      period: 'Riêng tư',
      title: 'Quá trình công tác được bảo vệ',
      detail: 'Ẩn theo cấu hình quyền riêng tư.',
      isRecorded: true,
    });
  } else if (unit.careerTimeline && unit.careerTimeline.length > 0) {
    unit.careerTimeline.forEach((entry) => {
      items.push({
        key: `tl_career_${entry.id}`,
        kind: 'career',
        categoryLabel: 'Công tác',
        period: entry.period,
        title: entry.title,
        detail: [entry.location, entry.note].filter(Boolean).join(' · '),
        isRecorded: true,
        careerEntryId: entry.id,
      });
    });
  } else if (unit.occupation) {
    items.push({
      key: 'tl_career_occ',
      kind: 'career',
      categoryLabel: 'Công tác',
      period: 'Nghề nghiệp',
      title: unit.occupation,
      detail: 'Ghi nhận từ thông tin nghề nghiệp cá nhân.',
      isRecorded: true,
    });
  } else {
    items.push({
      key: 'tl_career_missing',
      kind: 'career',
      categoryLabel: 'Công tác',
      period: 'Chưa cập nhật',
      title: 'Quá trình công tác & sự nghiệp',
      detail: 'Chưa có mốc công tác hoặc chức vụ được bổ sung.',
      isRecorded: false,
    });
  }

  // 5. Mất (chỉ hiển thị khi đã khuất)
  if (!unit.isDaughterGroup && unit.husband.deceased) {
    items.push({
      key: 'tl_death',
      kind: 'death',
      categoryLabel: 'Mất',
      period: unit.solarDeathDate || unit.lunarDeathDate || 'Đã khuất',
      title: 'Từ trần / An nghỉ',
      detail: [
        unit.lunarDeathDate ? `Ngày giỗ ÂL: ${unit.lunarDeathDate}` : '',
        unit.gravesiteNote ? `Mộ phần: ${unit.gravesiteNote}` : '',
      ]
        .filter(Boolean)
        .join(' · ') || 'Chưa cập nhật ngày mất cụ thể trong phả đồ gốc.',
      isRecorded: true,
    });
  }

  return items;
}

