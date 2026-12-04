import { test } from 'vitest';
import assert from 'node:assert/strict';
import type { ClanUnit, MapLocationItem } from '../types/genealogy';
import {
  buildClanMapDataset,
  buildQuickLocationSuggestions,
  findNearestProvince,
  HOANG_SA_ARCHIPELAGO,
  inferProvinceFromText,
  MAP_SVG_HEIGHT,
  MAP_SVG_WIDTH,
  maskCoordsByPrecision,
  projectVietnamLatLngToSvg,
  TRUONG_SA_ARCHIPELAGO,
  unprojectSvgPointToLatLng,
  VIETNAM_COASTAL_ISLANDS,
} from './clanMapUtils';

function makeUnit(overrides: Partial<ClanUnit> = {}): ClanUnit {
  return {
    uid: 'n_test',
    paperId: '7.6.1.1.2',
    parentUid: 'n_parent',
    sheet: 'Tờ 3',
    generation: 5,
    generationLabel: 'Đời thứ 5',
    branchId: 'branch_7',
    branchName: 'Nhánh 7',
    isDaughterGroup: false,
    husband: {
      title: 'Ông',
      name: 'Đỗ Xuân Sơn',
      deceased: false,
      isUnknown: false,
      dataStatus: 'verified',
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    residencePrivacy: 'clan_members',
    dataStatus: 'verified',
    ...overrides,
  };
}

test('projectVietnamLatLngToSvg and unprojectSvgPointToLatLng round-trip accurately within Vietnam bounds', () => {
  const hanoiLat = 21.0285;
  const hanoiLng = 105.8542;
  const proj = projectVietnamLatLngToSvg(hanoiLat, hanoiLng);
  assert.equal(proj.isOverseasInset, false);
  const back = unprojectSvgPointToLatLng(proj.x, proj.y);
  assert.ok(Math.abs(back.lat - hanoiLat) < 0.05);
  assert.ok(Math.abs(back.lng - hanoiLng) < 0.05);

  const tokyoProj = projectVietnamLatLngToSvg(35.6762, 139.6503);
  assert.equal(tokyoProj.isOverseasInset, true);

  // Hoang Sa (16.53N, 111.61E) & Truong Sa (8.64N, 111.92E / 11.43N, 114.33E) remain on main Vietnam canvas
  for (const [lat, lng] of [
    [16.53, 111.61],
    [8.64, 111.92],
    [11.43, 114.33],
  ]) {
    const p = projectVietnamLatLngToSvg(lat, lng);
    assert.equal(p.isOverseasInset, false);
    assert.ok(p.x > 0 && p.x < MAP_SVG_WIDTH);
    assert.ok(p.y > 0 && p.y < MAP_SVG_HEIGHT);
    const rt = unprojectSvgPointToLatLng(p.x, p.y);
    assert.ok(Math.abs(rt.lat - lat) < 0.05);
    assert.ok(Math.abs(rt.lng - lng) < 0.05);
  }

  assert.ok(HOANG_SA_ARCHIPELAGO.islands.length >= 8);
  assert.ok(TRUONG_SA_ARCHIPELAGO.islands.length >= 10);
  assert.ok(VIETNAM_COASTAL_ISLANDS.some((i) => i.id === 'phu_quoc'));
  assert.ok(VIETNAM_COASTAL_ISLANDS.some((i) => i.id === 'con_dao'));
});

test('inferProvinceFromText handles Vietnamese accents and district aliases accurately', () => {
  assert.equal(inferProvinceFromText('Quận Cầu Giấy, Hà Nội')?.id, 'ha_noi');
  assert.equal(inferProvinceFromText('huyen kien xuong, thai binh')?.id, 'thai_binh');
  assert.equal(inferProvinceFromText('TP HCM - Thủ Đức')?.id, 'tp_hcm');
  assert.equal(inferProvinceFromText('Quần đảo Hoàng Sa')?.id, 'hoang_sa');
  assert.equal(inferProvinceFromText('Huyện đảo Trường Sa')?.id, 'truong_sa');
  assert.equal(findNearestProvince(20.44, 106.33).id, 'thai_binh');
});

test('maskCoordsByPrecision preserves privacy at province_approx and ward_approx levels', () => {
  const maskedWard = maskCoordsByPrecision(21.03123, 105.84987, 'ward_approx');
  assert.notEqual(maskedWard.lat, 21.03123);

  const maskedProv = maskCoordsByPrecision(21.03123, 105.84987, 'province_approx');
  assert.equal(maskedProv.lat, 21.0285);
  assert.equal(maskedProv.lng, 105.8542);
});

test('buildClanMapDataset calculates living member distribution and deceased gravesites while respecting privacy', () => {
  const livingPublic = makeUnit({
    uid: 'u_living_hn',
    residenceArea: 'Quận Cầu Giấy, Hà Nội',
    residencePrivacy: 'clan_members',
  });
  const livingPrivate = makeUnit({
    uid: 'u_living_priv',
    residenceArea: 'Quận 1, TP. Hồ Chí Minh',
    residencePrivacy: 'private',
    fieldPrivacy: {
      birthDate: 'private',
      contact: 'private',
      residence: 'private',
      career: 'clan_members',
      media: 'clan_members',
    },
  });
  const livingEmpty = makeUnit({
    uid: 'u_living_empty',
    residenceArea: undefined,
  });
  const deceasedWithGrave = makeUnit({
    uid: 'u_dead_tb',
    husband: { title: 'Ông', name: 'Đỗ Văn Cử', deceased: true, isUnknown: false, dataStatus: 'verified' },
    gravesiteNote: 'Nghĩa trang quê nhà Thái Bình, Khu A',
    gravesiteStatus: 'verified',
    isMartyr: true,
  });

  const mapLocations: MapLocationItem[] = [
    {
      id: 'loc_1',
      title: 'Từ đường Đỗ Tộc',
      layer: 'tu_duong',
      branchScope: 'Toàn họ',
      areaLabel: 'Thái Bình',
      lastMileDirection: 'Ngõ 2',
      verificationStatus: 'verified',
      privacy: 'clan_members',
      isSamplePlaceholder: false,
      lat: 20.4463,
      lng: 106.3365,
      provinceName: 'Thái Bình',
    },
  ];

  const memberView = buildClanMapDataset({
    units: [livingPublic, livingPrivate, livingEmpty, deceasedWithGrave],
    mapLocations,
    activeRole: 'member',
    canViewPrivateFields: false,
  });

  assert.equal(memberView.totals.livingTotal, 3);
  assert.equal(memberView.totals.livingLocated, 2);
  assert.equal(memberView.totals.livingHiddenPrivate, 1);
  assert.equal(memberView.totals.gravesTotal, 1);
  assert.equal(memberView.totals.gravesLocated, 1);
  assert.equal(memberView.uncollectedLivingUnits.length, 1);
  assert.equal(
    memberView.pins.some((p) => p.linkedUnitUid === 'u_living_priv'),
    false
  );
  assert.equal(
    memberView.pins.some((p) => p.linkedUnitUid === 'u_dead_tb' && p.isMartyr),
    true
  );

  const adminView = buildClanMapDataset({
    units: [livingPublic, livingPrivate, livingEmpty, deceasedWithGrave],
    mapLocations,
    activeRole: 'clan_admin',
    canViewPrivateFields: true,
  });
  assert.equal(adminView.totals.livingHiddenPrivate, 0);
  assert.equal(
    adminView.pins.some((p) => p.linkedUnitUid === 'u_living_priv'),
    true
  );
});

test('buildQuickLocationSuggestions returns parent hometown and clan map landmarks for quick-fill buttons', () => {
  const parent = makeUnit({
    uid: 'n_parent',
    husband: { title: 'Ông', name: 'Đỗ Văn Cha', deceased: true, isUnknown: false, dataStatus: 'verified' },
    hometown: 'Kiến Xương, Thái Bình',
    gravesiteNote: 'Nghĩa trang Làng A, Thái Bình',
  });
  const child = makeUnit({ uid: 'n_child', parentUid: 'n_parent' });
  const suggestions = buildQuickLocationSuggestions({
    fieldKind: 'hometown',
    unit: child,
    allUnits: [parent, child],
    mapLocations: [],
  });
  assert.ok(suggestions.some((s) => s.valueText === 'Kiến Xương, Thái Bình'));
});

import {
  computeBirthplaceStats,
  computeMigrationStats,
  detectDuplicateLocations,
  filterDatasetForScope,
} from './clanMapUtils';
import { applyProposalToUnits } from './rbacAndState';
import { evaluateOutboxAgainstServer } from './syncEngine';

test('buildClanMapDataset builds all 5 layers plus tu_duong including migration LineStrings and workplace privacy', () => {
  const ancestor = makeUnit({
    uid: 'u_ancestor',
    generation: 1,
    generationLabel: 'Đời thứ 1',
    branchId: 'branch_1',
    branchName: 'Chi 1',
    husband: { title: 'Cụ', name: 'Đỗ Tự Huy', deceased: true, isUnknown: false, dataStatus: 'verified' },
    hometown: 'Kiến Xương, Thái Bình',
    birthPlace: 'Xã Quang Lịch, Kiến Xương, Thái Bình',
    gravesiteNote: 'Nghĩa trang Mộ Tổ, Thái Bình',
    gravesiteStatus: 'verified',
    burialDate: '1920',
    graveCaretakerName: 'Trưởng họ Đỗ',
    migrationHistory: [
      {
        id: 'mig_1',
        order: 1,
        fromArea: 'Thái Bình',
        fromLat: 20.4463,
        fromLng: 106.3365,
        toArea: 'Hà Nội',
        toLat: 21.0285,
        toLng: 105.8542,
        periodLabel: '1954–1975',
        reason: 'Lập nghiệp',
        verificationStatus: 'verified',
        privacy: 'clan_members',
      },
    ],
  });

  const branchMember = makeUnit({
    uid: 'u_branch2_member',
    generation: 5,
    branchId: 'branch_2',
    branchName: 'Chi 2',
    residenceArea: 'Quận Cầu Giấy, Hà Nội',
    residenceCoords: { lat: 21.0362, lng: 105.7906, precision: 'exact', provinceName: 'Hà Nội' },
    residencePrivacy: 'clan_members',
    workplaceArea: 'Khu CNC Hòa Lạc, Hà Nội',
    workplacePrivacy: 'branch_only',
  });

  const extraLocs: MapLocationItem[] = [
    {
      id: 'loc_draft',
      title: 'Bản nháp chưa duyệt',
      layer: 'thanh_vien',
      branchScope: 'Chi 2',
      branchId: 'branch_2',
      areaLabel: 'Hà Nội',
      lastMileDirection: 'Nháp',
      verificationStatus: 'draft',
      privacy: 'public',
      isSamplePlaceholder: false,
      lat: 21.02,
      lng: 105.85,
    },
    {
      id: 'loc_pending',
      title: 'Điểm chờ duyệt',
      layer: 'mo_phan',
      branchScope: 'Chi 1',
      branchId: 'branch_1',
      areaLabel: 'Thái Bình',
      lastMileDirection: 'Chờ duyệt',
      verificationStatus: 'pending_review',
      privacy: 'clan_members',
      isSamplePlaceholder: false,
      lat: 20.44,
      lng: 106.33,
    },
    {
      id: 'loc_tuduong',
      title: 'Nhà thờ Tổ Đỗ Tộc',
      layer: 'tu_duong',
      branchScope: 'Toàn họ',
      areaLabel: 'Kiến Xương, Thái Bình',
      lastMileDirection: 'Đường chính vào từ đường',
      verificationStatus: 'verified',
      privacy: 'public',
      isSamplePlaceholder: false,
      lat: 20.4463,
      lng: 106.3365,
    },
    {
      id: 'loc_unverified_real',
      title: 'Điểm ước lượng chưa duyệt của thành viên',
      layer: 'que_quan',
      branchScope: 'Chi 1',
      areaLabel: 'Nam Định',
      lastMileDirection: 'Chưa kiểm chứng',
      verificationStatus: 'estimated',
      privacy: 'public',
      isSamplePlaceholder: false,
      lat: 20.415,
      lng: 106.168,
    },
    {
      id: 'loc_sample_public',
      title: 'Đất gốc minh họa (Mẫu)',
      layer: 'que_quan',
      branchScope: 'Toàn họ',
      areaLabel: 'Nam Định (Mẫu)',
      lastMileDirection: 'Mẫu',
      verificationStatus: 'estimated',
      privacy: 'public',
      isSamplePlaceholder: true,
      lat: 20.415,
      lng: 106.168,
    },
  ];

  // Guest (Public) must NEVER see draft, pending_review, unverified real entries, exact living coords, or branch_only workplace
  const guestView = buildClanMapDataset({
    units: [ancestor, branchMember],
    mapLocations: extraLocs,
    activeRole: 'guest',
    canViewPrivateFields: false,
  });
  assert.equal(guestView.pins.some((p) => p.id === 'loc_draft'), false);
  assert.equal(guestView.pins.some((p) => p.id === 'loc_pending'), false);
  assert.equal(guestView.pins.some((p) => p.id === 'loc_unverified_real'), false);
  assert.equal(guestView.pins.some((p) => p.id === 'loc_sample_public'), true);
  assert.equal(guestView.pins.some((p) => p.id === 'loc_tuduong'), true);
  assert.equal(guestView.pins.some((p) => p.sourceType === 'unit_workplace'), false);
  assert.equal(guestView.pins.some((p) => p.layer === 'thanh_vien'), false);

  // Member in branch_1 cannot see branch_2 branch_only workplace, CAN see verified clan_members & masked exact living
  const branch1MemberView = buildClanMapDataset({
    units: [ancestor, branchMember],
    mapLocations: extraLocs,
    activeRole: 'member',
    canViewPrivateFields: false,
    activeBranchScope: 'branch_1',
  });
  assert.equal(branch1MemberView.pins.some((p) => p.sourceType === 'unit_workplace'), false);
  const maskedLivingPin = branch1MemberView.pins.find((p) => p.linkedUnitUid === 'u_branch2_member' && p.layer === 'thanh_vien');
  assert.ok(maskedLivingPin);
  assert.notEqual(maskedLivingPin.precision, 'exact');

  // Member in branch_2 CAN see branch_2 workplace
  const branch2MemberView = buildClanMapDataset({
    units: [ancestor, branchMember],
    mapLocations: extraLocs,
    activeRole: 'member',
    canViewPrivateFields: false,
    activeBranchScope: 'branch_2',
  });
  assert.equal(branch2MemberView.pins.some((p) => p.sourceType === 'unit_workplace'), true);
  assert.ok(branch2MemberView.migrationRoutes.length >= 1);
  assert.equal(branch2MemberView.totals.pendingReviewCount, 1);

  const bpStats = computeBirthplaceStats(branch2MemberView.pins);
  assert.ok(bpStats.length >= 1);
  const migStats = computeMigrationStats(branch2MemberView.migrationRoutes);
  assert.equal(migStats.totalSegments, 1);
});

test('detectDuplicateLocations flags coordinates within 2km and same unit+layer', () => {
  const existing = [
    {
      id: 'p1',
      title: 'Từ đường Đỗ Tộc',
      layer: 'tu_duong' as const,
      lat: 20.4463,
      lng: 106.3365,
      linkedUnitUid: 'u_1',
    },
  ];
  const dup = detectDuplicateLocations(
    {
      title: 'Từ đường họ Đỗ',
      layer: 'tu_duong',
      lat: 20.4470,
      lng: 106.3370,
      linkedUnitUid: 'u_1',
    },
    existing
  );
  assert.equal(dup.isDuplicate, true);
  assert.ok(dup.matches[0].distanceKm <= 2.0);
});

test('filterDatasetForScope enforces public coordinate masking and redaction counts', () => {
  const samplePins = buildClanMapDataset({
    units: [
      makeUnit({
        uid: 'u_live',
        residenceArea: '123 Đường XYZ, Cầu Giấy, Hà Nội',
        residenceCoords: { lat: 21.0362, lng: 105.7906, precision: 'exact', provinceName: 'Hà Nội' },
        residencePrivacy: 'public',
      }),
    ],
    mapLocations: [
      {
        id: 'loc_priv',
        title: 'Nhà riêng bí mật',
        layer: 'thanh_vien',
        branchScope: 'Chi 1',
        areaLabel: 'Hà Nội',
        lastMileDirection: 'Số nhà 99',
        verificationStatus: 'verified',
        privacy: 'private',
        isSamplePlaceholder: false,
        lat: 21.03,
        lng: 105.84,
      },
    ],
    activeRole: 'clan_admin',
    canViewPrivateFields: true,
  }).pins;

  const pubFiltered = filterDatasetForScope({
    pins: samplePins,
    routes: [],
    scope: 'public',
  });
  assert.equal(pubFiltered.redactedCount >= 1, true);
  assert.equal(pubFiltered.pins.some((p) => p.id === 'loc_priv'), false);
  const publicLivePin = pubFiltered.pins.find((p) => p.linkedUnitUid === 'u_live');
  assert.ok(publicLivePin);
  assert.equal(publicLivePin.precision, 'province_approx');
  assert.notEqual(publicLivePin.lat, 21.0362);
});

test('applyProposalToUnits updates geo fields and evaluateOutboxAgainstServer detects offline map_location conflict', () => {
  const unit = makeUnit({ uid: 'u_edit', version: 2 });
  const { updatedUnits, updatedProposal } = applyProposalToUnits(
    [unit],
    {
      id: 'prop_geo',
      type: 'update_location',
      targetUnitUid: 'u_edit',
      targetDisplayName: 'Ông Đỗ Xuân Sơn',
      branchId: 'branch_7',
      isUrgent: false,
      submittedBy: 'Thành viên',
      submittedRole: 'member',
      submittedAt: new Date().toISOString(),
      reason: 'Bổ sung nơi công tác và ngày an táng',
      sourceEvidence: 'Hồ sơ cá nhân',
      beforeSnapshot: {},
      afterSnapshot: {
        workplaceArea: 'Viện CNTT Hà Nội',
        burialDate: '12/05/2002',
        graveCaretakerName: 'Ông Đỗ Văn B',
      },
      status: 'pending',
    },
    'Quản trị họ',
    'clan_admin',
    'approved',
    'Đã xác minh'
  );
  assert.equal(updatedProposal.status, 'approved');
  assert.equal(updatedUnits[0].workplaceArea, 'Viện CNTT Hà Nội');
  assert.equal(updatedUnits[0].graveCaretakerName, 'Ông Đỗ Văn B');

  const serverMapLoc: MapLocationItem = {
    id: 'loc_grave_1',
    title: 'Mộ Cụ Tổ',
    layer: 'mo_phan',
    branchScope: 'Toàn họ',
    areaLabel: 'Thái Bình',
    lastMileDirection: 'Lô A1',
    verificationStatus: 'verified',
    privacy: 'clan_members',
    isSamplePlaceholder: false,
    lat: 20.45,
    lng: 106.34,
    version: 3,
  };

  const outboxEval = evaluateOutboxAgainstServer(
    [
      {
        id: 'off_loc_1',
        createdAt: new Date().toISOString(),
        actionType: 'map_location',
        summary: 'Sửa tọa độ mộ offline',
        status: 'pending',
        targetEntityType: 'map_location',
        targetEntityId: 'loc_grave_1',
        baseVersion: 1,
        payload: { ...serverMapLoc, lat: 20.99, lng: 106.99 },
        conflictLocalSnapshot: { lat: 20.99, lng: 106.99 },
      },
    ],
    [unit],
    [serverMapLoc]
  );
  assert.equal(outboxEval.conflictItems.length, 1);
  assert.equal(outboxEval.syncedIds.length, 0);
});

