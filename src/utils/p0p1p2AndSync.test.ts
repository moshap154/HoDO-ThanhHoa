import { test } from 'vitest';
import assert from 'node:assert/strict';
import type {
  ClanEvent,
  ClanUnit,
  FundContribution,
  IncenseTribute,
  MapLocationItem,
  MemberWallet,
  OfflineQueueItem,
  Proposal,
  AuditLogEntry,
} from '../types/genealogy';
import {
  canRoleAccessDataTier,
  computeDashboardMetrics,
  DEFAULT_DASHBOARD_CONFIG,
  DEFAULT_P0_P1_P2_MATRIX,
  filterUnitByRoleAndMatrix,
  getVisibleDashboardWidgets,
} from './p0p1p2AndDashboard';
import {
  detectFieldConflicts,
  evaluateOutboxAgainstServer,
  LOCAL_STORAGE_KEY,
  loadLocalSyncSnapshot,
  purgeSensitiveLocalCache,
  restoreUnitFromRevision,
  sanitizeWorkspaceForLocalCache,
  saveLocalSyncSnapshot,
} from './syncEngine';
import { canReviewBranch } from './rbacAndState';

const SAMPLE_LIVING_UNIT: ClanUnit = {
  uid: 'n_test_living',
  paperId: '5.1',
  parentUid: 'n_root',
  sheet: 'Chi 1',
  generation: 5,
  generationLabel: 'Đời thứ 5',
  branchId: 'chi_1',
  branchName: 'Chi 1',
  isDaughterGroup: false,
  version: 3,
  husband: {
    title: 'Ông',
    name: 'Đỗ Văn An',
    deceased: false,
    isUnknown: false,
    dataStatus: 'verified',
  },
  wives: [],
  daughters: [],
  notes: [],
  isMartyr: false,
  isWoundedSoldier: false,
  solarBirthDate: '1985-05-12',
  lunarBirthDate: '23/03 Ất Sửu',
  hometown: 'Hải Phòng',
  occupation: 'Kỹ sư xây dựng',
  biography: 'Tiểu sử chi tiết riêng tư',
  residenceArea: 'Số 12 Ngõ 45 Cầu Giấy, Hà Nội',
  residencePrivacy: 'private',
  residenceCoords: {
    lat: 21.0365,
    lng: 105.7982,
    precision: 'exact',
    provinceName: 'Hà Nội',
  },
  contactChannels: {
    phone: '0912345678',
    email: 'an@example.com',
    notificationOptIn: true,
    contactPrivacy: 'private',
    dataStatus: 'verified',
  },
  fieldPrivacy: {
    birthDate: 'private',
    contact: 'private',
    residence: 'private',
    career: 'clan_members',
    media: 'clan_members',
  },
  dataStatus: 'verified',
};

test('P0/P1/P2 access control strictly blocks guest from P2 and living PII', () => {
  const misconfiguredMatrix = {
    p0Roles: ['guest', 'member'] as const,
    p1Roles: ['guest', 'member'] as const,
    p2Roles: ['guest', 'member'] as const,
  };
  assert.equal(
    canRoleAccessDataTier('guest', 'P2', {
      p0Roles: [...misconfiguredMatrix.p0Roles],
      p1Roles: [...misconfiguredMatrix.p1Roles],
      p2Roles: [...misconfiguredMatrix.p2Roles],
    }),
    false
  );

  const redacted = filterUnitByRoleAndMatrix(
    SAMPLE_LIVING_UNIT,
    'guest',
    DEFAULT_P0_P1_P2_MATRIX
  );
  assert.equal(redacted.husband.name, 'Đỗ Văn An');
  assert.equal(redacted.solarBirthDate, undefined);
  assert.equal(redacted.occupation, undefined);
  assert.equal(redacted.biography, undefined);
  assert.equal(redacted.contactChannels, undefined);
  assert.equal(redacted.residenceArea, 'Hà Nội (Ẩn chi tiết)');
  assert.equal(redacted.residenceCoords?.precision, 'province_approx');
  assert.notEqual(redacted.residenceCoords?.lat, 21.0365);
});

test('Self-owner or clan_admin receives full unredacted unit fields', () => {
  const asAdmin = filterUnitByRoleAndMatrix(
    SAMPLE_LIVING_UNIT,
    'clan_admin',
    DEFAULT_P0_P1_P2_MATRIX
  );
  assert.equal(asAdmin.contactChannels?.phone, '0912345678');
  assert.equal(asAdmin.residenceArea, 'Số 12 Ngõ 45 Cầu Giấy, Hà Nội');

  const asSelf = filterUnitByRoleAndMatrix(
    SAMPLE_LIVING_UNIT,
    'member',
    DEFAULT_P0_P1_P2_MATRIX,
    true
  );
  assert.equal(asSelf.contactChannels?.phone, '0912345678');
});

test('Dashboard widgets and metrics reflect real state accurately', () => {
  const publicWidgets = getVisibleDashboardWidgets(
    DEFAULT_DASHBOARD_CONFIG,
    'guest',
    'pro'
  );
  assert.ok(publicWidgets.some((w) => w.id === 'clan_kpis'));
  assert.ok(!publicWidgets.some((w) => w.id === 'approval_queue'));
  assert.ok(!publicWidgets.some((w) => w.id === 'fund_reconciliation'));

  const adminWidgets = getVisibleDashboardWidgets(
    DEFAULT_DASHBOARD_CONFIG,
    'clan_admin',
    'pro'
  );
  assert.ok(adminWidgets.some((w) => w.id === 'approval_queue'));
  assert.ok(adminWidgets.some((w) => w.id === 'audit_logs'));

  const contributions: FundContribution[] = [
    {
      id: 'c1',
      campaignId: 'camp1',
      contributorName: 'Đỗ A',
      isAnonymous: false,
      amountVnd: 1500000,
      referenceCode: 'HODO-111111',
      status: 'verified_by_treasurer',
      createdAt: '2026-11-20T00:00:00.000Z',
      note: 'Công đức',
    },
    {
      id: 'c2',
      campaignId: 'camp1',
      contributorName: 'Đỗ B',
      isAnonymous: false,
      amountVnd: 500000,
      referenceCode: 'HODO-222222',
      status: 'awaiting_reconciliation',
      createdAt: '2026-11-21T00:00:00.000Z',
      note: 'Chờ đối soát',
    },
  ];
  const wallet: MemberWallet = {
    ownerName: 'Test',
    virtualPointsBalance: 100,
    vndPrepaidBalance: 0,
    vndPendingBankTopup: 0,
    transactions: [],
    autoOfferingRule: {
      enabled: false,
      selectedEventIds: [],
      offeringItemId: 'incense',
      slotId: 'slot1',
      paymentSource: 'wallet_virtual',
      triggerDaysBefore: 1,
      isAnonymous: false,
      dedicationTemplate: '',
      lastTriggeredEventIds: [],
    },
  };
  const metrics = computeDashboardMetrics({
    units: [SAMPLE_LIVING_UNIT],
    proposals: [] as Proposal[],
    events: [] as ClanEvent[],
    tributes: [] as IncenseTribute[],
    contributions,
    wallet,
    mapLocations: [] as MapLocationItem[],
    offlineQueue: [] as OfflineQueueItem[],
    revisions: [],
    auditLogs: [] as AuditLogEntry[],
  });

  assert.equal(metrics.totalUnits, 1);
  assert.equal(metrics.confirmedContributionsVnd, 1500000);
  assert.equal(metrics.pendingContributionsVnd, 500000);
  assert.equal(metrics.pendingReconciliationCount, 1);
});

test('Offline conflict detection blocks silent auto-overwrite on critical fields', () => {
  const conflictCheck = detectFieldConflicts(
    { parentUid: 'n_branch_b', gravesiteNote: 'Khu mộ mới' },
    { parentUid: 'n_root', gravesiteNote: 'Nghĩa trang A' },
    2,
    4
  );
  assert.equal(conflictCheck.hasConflict, true);
  assert.ok(conflictCheck.criticalFieldsHit.includes('parentUid'));
  assert.ok(conflictCheck.criticalFieldsHit.includes('gravesiteNote'));

  const outbox: OfflineQueueItem[] = [
    {
      id: 'off_conflict_1',
      createdAt: '2026-11-26T00:00:00.000Z',
      actionType: 'profile_edit',
      summary: 'Sửa thông tin đời',
      status: 'pending',
      payload: { patch: { hometown: 'Nam Định', gravesiteNote: 'Mộ cổ mới' } },
      targetEntityType: 'member_unit',
      targetEntityId: 'n_test_living',
      baseVersion: 1,
      conflictLocalSnapshot: { hometown: 'Nam Định', gravesiteNote: 'Mộ cổ mới' },
    },
  ];
  const evalRes = evaluateOutboxAgainstServer(outbox, [SAMPLE_LIVING_UNIT]);
  assert.equal(evalRes.syncedIds.length, 0);
  assert.equal(evalRes.conflictItems.length, 1);
  assert.equal(evalRes.conflictItems[0].status, 'conflict');
});

test('Revision restore bumps version, creates audit trail and restores prior fields', () => {
  const res = restoreUnitFromRevision({
    units: [SAMPLE_LIVING_UNIT],
    revision: {
      id: 'rev_prev',
      entityType: 'member_unit',
      entityId: 'n_test_living',
      branchId: 'chi_1',
      version: 2,
      beforeSnapshot: { hometown: 'Hải Dương' },
      afterSnapshot: { hometown: 'Thái Bình', occupation: 'Giáo viên' },
      changedBy: 'Admin',
      changedUid: 'uid_admin',
      changedAt: '2026-11-20T00:00:00.000Z',
    },
    actorName: 'Đỗ Hoàng Hiệp',
    actorUid: 'uid_admin',
    actorRole: 'clan_admin',
  });

  assert.ok(res !== null);
  assert.equal(res!.updatedUnits[0].hometown, 'Thái Bình');
  assert.equal(res!.updatedUnits[0].occupation, 'Giáo viên');
  assert.equal(res!.updatedUnits[0].version, 4);
  assert.equal(res!.auditEntry.action, 'RESTORE_REVISION');
  assert.equal(res!.newRevision.restoredFromVersion, 2);
});

test('Per-UID local cache saves and purges completely on sign-out/revocation', async () => {
  await saveLocalSyncSnapshot({
    uid: 'user_abc',
    updatedAt: '2026-11-26T00:00:00.000Z',
    units: [SAMPLE_LIVING_UNIT],
    offlineQueue: [],
    revisions: [],
  });
  const loaded = await loadLocalSyncSnapshot('user_abc');
  assert.equal(loaded?.units.length, 1);

  await purgeSensitiveLocalCache('user_abc');
  const afterPurge = await loadLocalSyncSnapshot('user_abc');
  assert.equal(afterPurge, null);
});

test('Branch admin review boundary restricts cross-branch escalation', () => {
  assert.equal(canReviewBranch('branch_admin', 'chi_1', 'chi_1'), true);
  assert.equal(canReviewBranch('branch_admin', 'chi_1', 'chi_2'), false);
  assert.equal(canReviewBranch('clan_admin', 'chi_1', 'chi_2'), true);
  assert.equal(canReviewBranch('member', 'chi_1', 'chi_1'), false);
});

test('Guest redaction & sanitizeWorkspaceForLocalCache hide living PII, gravesite exact coords, and drafts', () => {
  const unitWithGrave: ClanUnit = {
    ...SAMPLE_LIVING_UNIT,
    gravesiteNote: 'Nghĩa trang mẫu',
    graveCaretakerName: 'Người trông coi mẫu',
    tombstoneImageUrl: 'https://example.test/tombstone.jpg',
    graveCoords: {
      lat: 19.8123,
      lng: 105.7745,
      precision: 'exact',
      provinceName: 'Thanh Hóa',
      cemeteryName: 'Nghĩa trang mẫu',
      plotCode: 'A1-02',
    },
  };

  const guestUnit = filterUnitByRoleAndMatrix(unitWithGrave, 'guest', DEFAULT_P0_P1_P2_MATRIX);
  assert.equal(guestUnit.graveCoords, undefined);
  assert.equal(guestUnit.tombstoneImageUrl, undefined);
  assert.equal(guestUnit.graveCaretakerName, undefined);
  assert.equal(guestUnit.contactChannels, undefined);

  const memberUnit = filterUnitByRoleAndMatrix(unitWithGrave, 'member', DEFAULT_P0_P1_P2_MATRIX);
  assert.equal(memberUnit.graveCoords?.precision, 'province_approx');
  assert.equal(memberUnit.graveCoords?.cemeteryName, undefined);
  assert.equal(memberUnit.tombstoneImageUrl, undefined);

  const privateLoc: MapLocationItem = {
    id: 'loc_priv_grave',
    title: 'Mộ phần riêng',
    layer: 'mo_phan',
    branchScope: 'Chi 1',
    areaLabel: 'Thanh Hóa',
    lastMileDirection: 'Ẩn',
    verificationStatus: 'verified',
    privacy: 'private',
    precision: 'exact',
    lat: 19.8123,
    lng: 105.7745,
    isSamplePlaceholder: false,
  };
  const publicLoc: MapLocationItem = {
    ...privateLoc,
    id: 'loc_pub_hall',
    layer: 'tu_duong',
    privacy: 'public',
  };

  const sanitizedGuest = sanitizeWorkspaceForLocalCache(
    {
      dataset: {
        version: '1.1',
        familyName: 'Dòng họ mẫu',
        exportedAt: '2026-12-02T00:00:00.000Z',
        declaredTotalNodes: 1,
        units: [unitWithGrave],
        persons: [],
        branches: [],
        warnings: [],
        stats: {
          totalUnits: 1,
          totalPersons: 1,
          livingPersons: 1,
          deceasedPersons: 0,
          martyrsCount: 0,
          unknownEntriesCount: 0,
          generations: [5],
          sheets: ['Chi 1'],
        },
      },
      proposals: [
        {
          id: 'p1',
          type: 'edit_profile',
          targetUnitUid: 'n_test_living',
          targetDisplayName: 'Đỗ Văn An',
          branchId: 'chi_1',
          isUrgent: false,
          submittedBy: 'Admin',
          submittedRole: 'clan_admin',
          submittedAt: '2026-12-02T00:00:00.000Z',
          reason: 'Sửa liên hệ',
          sourceEvidence: 'Mẫu',
          beforeSnapshot: {},
          afterSnapshot: { phone: '0912345678' },
          status: 'pending',
        },
      ],
      auditLogs: [
        {
          id: 'a1',
          timestamp: '2026-12-02T00:00:00.000Z',
          actor: 'Admin',
          actorRole: 'clan_admin',
          action: 'APPROVE_PROPOSAL',
          targetUid: 'n_test_living',
          summary: 'Mẫu',
        },
      ],
      tributes: [],
      contributions: [],
      mapLocations: [privateLoc, publicLoc],
      locationDrafts: [privateLoc],
      myMapConfigs: [],
      offlineQueue: [],
      revisions: [],
      dashboardConfig: DEFAULT_DASHBOARD_CONFIG,
    },
    { effectiveRole: 'guest' }
  );

  assert.equal(sanitizedGuest.dataset.units[0].contactChannels, undefined);
  assert.equal(sanitizedGuest.dataset.units[0].graveCoords, undefined);
  assert.equal(sanitizedGuest.mapLocations.length, 1);
  assert.equal(sanitizedGuest.mapLocations[0].id, 'loc_pub_hall');
  assert.equal(sanitizedGuest.locationDrafts?.length, 0);
  assert.equal(sanitizedGuest.proposals.length, 0);
  assert.equal(sanitizedGuest.auditLogs.length, 0);
  assert.equal(LOCAL_STORAGE_KEY, 'gia_pha_do_tu_huy_v1_state');
});
