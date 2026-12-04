import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  exportToEnhancedClanJson,
  parseRawClanJson,
} from './genealogyParser';
import {
  applyProposalToUnits,
  computeProfilePriorityChecklist,
} from './rbacAndState';
import {
  buildMemberLifeTimeline,
  buildTraditionalProfileHtml,
  getMappedAltarSlot,
  sanitizeSafeMediaUrl,
} from './profileDossier';
import type { Proposal, RawClanExport } from '../types/genealogy';

const jsonPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawData = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as RawClanExport;

test('computeProfilePriorityChecklist evaluates Ông Đỗ Xuân Sơn (7.6.1.1.2) honestly without fabricated data', () => {
  const parsed = parseRawClanJson(rawData);
  const son = parsed.units.find((u) => u.uid === 'n_7_6_1_1_2');
  assert.ok(son, 'Ông Đỗ Xuân Sơn must exist in seed dataset');
  assert.equal(son.paperId, '7.6.1.1.2');
  assert.equal(son.generation, 5);
  assert.equal(son.wives[0]?.name, 'Nguyễn Thị Lan');

  const parent = parsed.units.find((u) => u.uid === son.parentUid);
  const childrenCount = parsed.units.filter((u) => u.parentUid === son.uid).length;

  const initialChecklist = computeProfilePriorityChecklist(son, parent, childrenCount);
  assert.equal(initialChecklist.length, 5);
  assert.equal(initialChecklist[0].completed, false, 'Birth date initially missing');
  assert.equal(initialChecklist[2].completed, false, 'Hometown initially missing');
  assert.equal(initialChecklist[3].completed, false, 'Portrait & bio initially missing');
  assert.equal(initialChecklist[4].completed, false, 'Provider & verifier initially missing');

  const enriched = {
    ...son,
    solarBirthDate: '12/08/1968',
    lunarBirthDate: '20/06 Mậu Thân',
    hometown: 'Thái Bình',
    motherName: 'Bà Phạm Thị Hoa',
    portraitUrl: 'https://example.org/portrait.jpg',
    biography: 'Thành viên đời thứ 5 Nhánh 7, tích cực tham gia ban liên lạc dòng họ.',
    sourceProvider: 'Ông Đỗ Xuân Sơn tự khai',
    verifiedBy: 'Đỗ Hoàng Hiệp',
  };

  const enrichedChecklist = computeProfilePriorityChecklist(enriched, parent, 2);
  assert.equal(enrichedChecklist.every((item) => item.completed), true);
});

test('applyProposalToUnits applies P0/P1 profile fields and records verifier provenance', () => {
  const parsed = parseRawClanJson(rawData);
  const proposal: Proposal = {
    id: 'prop_son_test',
    type: 'edit_profile',
    targetUnitUid: 'n_7_6_1_1_2',
    targetDisplayName: 'Ông Đỗ Xuân Sơn',
    branchId: 'branch_7',
    isUrgent: false,
    submittedBy: 'Đỗ Xuân Sơn',
    submittedRole: 'member',
    submittedAt: '2026-11-25T08:00:00.000Z',
    reason: 'Bổ sung thông tin nhân thân và nguồn xác minh',
    sourceEvidence: 'Căn cước & Sổ ghi chép nhánh 7',
    beforeSnapshot: { solarBirthDate: '', hometown: '' },
    afterSnapshot: {
      courtesyName: 'Tự Xuân Sơn',
      solarBirthDate: '12/08/1968',
      lunarBirthDate: '20/06 Mậu Thân',
      hometown: 'Thái Bình',
      occupation: 'Kỹ sư xây dựng',
      motherName: 'Bà Trần Thị Tâm',
      sourceProvider: 'Ông Đỗ Xuân Sơn',
    },
    status: 'pending',
  };

  const approved = applyProposalToUnits(
    parsed.units,
    proposal,
    'Đỗ Hoàng Hiệp (Ban Biên Tập)',
    'clan_admin',
    'approved',
    'Đã đối chiếu hồ sơ nhánh 7'
  );

  const updatedSon = approved.updatedUnits.find((u) => u.uid === 'n_7_6_1_1_2');
  assert.ok(updatedSon);
  assert.equal(updatedSon.courtesyName, 'Tự Xuân Sơn');
  assert.equal(updatedSon.solarBirthDate, '12/08/1968');
  assert.equal(updatedSon.hometown, 'Thái Bình');
  assert.equal(updatedSon.occupation, 'Kỹ sư xây dựng');
  assert.equal(updatedSon.motherName, 'Bà Trần Thị Tâm');
  assert.equal(updatedSon.verifiedBy, 'Đỗ Hoàng Hiệp (Ban Biên Tập)');
  assert.ok(updatedSon.verifiedAt);
});

test('sanitizeSafeMediaUrl blocks XSS URLs and getMappedAltarSlot maps Branch 7 accurately', () => {
  assert.equal(sanitizeSafeMediaUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeMediaUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeSafeMediaUrl('https://cdn.example.com/a.jpg'), 'https://cdn.example.com/a.jpg');
  assert.ok(
    sanitizeSafeMediaUrl('data:image/png;base64,iVBORw0KGgo=')
  );

  const parsed = parseRawClanJson(rawData);
  const son = parsed.units.find((u) => u.uid === 'n_7_6_1_1_2')!;
  const slot = getMappedAltarSlot(son);
  assert.equal(slot.id, 'slot_ban_nhanh_7');
});

test('buildTraditionalProfileHtml escapes HTML safely and exportToEnhancedClanJson round-trips P0/P1/P2 fields', () => {
  const parsed = parseRawClanJson(rawData);
  const son = parsed.units.find((u) => u.uid === 'n_7_6_1_1_2')!;
  const modifiedUnits = parsed.units.map((u) =>
    u.uid === son.uid
      ? {
          ...u,
          hometown: 'Thái Bình <script>alert(1)</script>',
          careerTimeline: [
            { id: 'ct_1', period: '1990–2025', title: 'Công tác kỹ thuật', location: 'Hà Nội' },
          ],
        }
      : u
  );
  const nextDataset = { ...parsed, units: modifiedUnits };
  const exported = exportToEnhancedClanJson(nextDataset);
  const reparsed = parseRawClanJson(exported);
  const reparsedSon = reparsed.units.find((u) => u.uid === son.uid)!;

  assert.equal(reparsedSon.careerTimeline?.length, 1);
  assert.equal(reparsedSon.careerTimeline?.[0].title, 'Công tác kỹ thuật');

  const html = buildTraditionalProfileHtml({
    unit: reparsedSon,
    children: [],
    ancestors: [reparsedSon],
    exportedAt: '2026-11-25T10:00:00.000Z',
    familyName: parsed.familyName,
  });
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  assert.equal(html.includes('7.6.1.1.2'), true);
});

test('buildMemberLifeTimeline structures vertical timeline across birth, marriage, children, career, and death', () => {
  const parsed = parseRawClanJson(rawData);
  const son = parsed.units.find((u) => u.uid === 'n_7_6_1_1_2')!;
  const livingTimeline = buildMemberLifeTimeline({
    unit: {
      ...son,
      solarBirthDate: '12/08/1968',
      careerTimeline: [
        { id: 'ct_a', period: '1991–2024', title: 'Kỹ sư công trình', location: 'Hà Nội' },
      ],
    },
    children: [],
    canViewBirthDate: true,
    canViewCareer: true,
  });

  assert.deepEqual(
    livingTimeline.map((i) => i.kind),
    ['birth', 'marriage', 'child', 'career']
  );
  assert.equal(livingTimeline[0].isRecorded, true);
  assert.equal(livingTimeline[1].title.includes('Nguyễn Thị Lan'), true);
  assert.equal(livingTimeline[2].isRecorded, false);
  assert.equal(livingTimeline[3].title, 'Kỹ sư công trình');

  const ancestorRoot = parsed.units.find((u) => u.uid === 'n_clan_root')!;
  const ancestorChildren = parsed.units.filter((u) => u.parentUid === ancestorRoot.uid);
  const deceasedTimeline = buildMemberLifeTimeline({
    unit: ancestorRoot,
    children: ancestorChildren,
    canViewBirthDate: true,
    canViewCareer: true,
  });

  assert.equal(deceasedTimeline.some((i) => i.kind === 'child' && i.linkedChildUid), true);
  assert.equal(deceasedTimeline.some((i) => i.kind === 'death' && i.isRecorded), true);
});
