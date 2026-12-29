import type {
  AppLanguage,
  AuditLogEntry,
  ClanEvent,
  ClanUnit,
  DashboardRoleConfig,
  DashboardScopeMode,
  DashboardWidgetConfigItem,
  DataTierLevel,
  FundContribution,
  IncenseTribute,
  MapLocationItem,
  MemberWallet,
  OfflineQueueItem,
  P0P1P2AccessMatrix,
  Proposal,
  RevisionEntry,
  RoleId,
  UiDensityMode,
} from '../types/genealogy';

export const DEFAULT_P0_P1_P2_MATRIX: P0P1P2AccessMatrix = {
  p0Roles: ['guest', 'member', 'editor', 'branch_admin', 'clan_admin', 'super_admin'],
  p1Roles: ['guest', 'member', 'editor', 'branch_admin', 'clan_admin', 'super_admin'],
  p2Roles: ['branch_admin', 'clan_admin', 'super_admin'],
};

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetConfigItem[] = [
  {
    id: 'clan_kpis',
    labelVi: 'Chỉ số Phả hệ & Cơ cấu Dòng họ',
    labelEn: 'Genealogy KPIs & Structure',
    descriptionVi: 'Tổng hợp số cụm gia đình, nhân khẩu, số đời, số chi và tỷ lệ xác minh từ dữ liệu thực.',
    visibleInPublic: true,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 1,
    requiredDataTier: 'P0',
    showInSimpleMode: true,
  },
  {
    id: 'p0p1p2_readiness',
    labelVi: 'Mức độ hoàn thiện hồ sơ P0 / P1 / P2',
    labelEn: 'P0 / P1 / P2 Profile Completeness',
    descriptionVi: 'Đo lường tỷ lệ đầy đủ trường dữ liệu bắt buộc P0, ngữ cảnh P1 và mở rộng P2.',
    visibleInPublic: false,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 2,
    requiredDataTier: 'P1',
    showInSimpleMode: false,
  },
  {
    id: 'member_family_profile',
    labelVi: 'Hồ sơ Gia đình của Tôi',
    labelEn: 'My Family Profile',
    descriptionVi: 'Hiển thị thông tin trực hệ của thành viên đang đăng nhập, cha mẹ, phối ngẫu và con cháu.',
    visibleInPublic: false,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 3,
    requiredDataTier: 'P0',
    showInSimpleMode: true,
  },
  {
    id: 'upcoming_anniversaries',
    labelVi: 'Lịch Giỗ Âm lịch & Sự kiện sắp tới',
    labelEn: 'Upcoming Lunar Anniversaries & Events',
    descriptionVi: 'Theo dõi ngày kỵ, giỗ tổ, họp họ và xác nhận tham dự (RSVP).',
    visibleInPublic: true,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 4,
    requiredDataTier: 'P1',
    showInSimpleMode: true,
  },
  {
    id: 'events_livestream',
    labelVi: 'Thông báo & Phòng Họp mặt Trực tuyến',
    labelEn: 'Notifications & Gathering Rooms',
    descriptionVi: 'Tổng hợp thông báo cá nhân, trạng thái livestream và lời nhắc theo chi.',
    visibleInPublic: true,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 5,
    requiredDataTier: 'P1',
    showInSimpleMode: true,
  },
  {
    id: 'distribution_map',
    labelVi: 'Bản đồ Phân bổ Thành viên & Mộ phần',
    labelEn: 'Clan Distribution & Gravesite Map',
    descriptionVi: 'Hiển thị phân bổ quê quán, nơi sinh sống theo quyền và vị trí từ đường/mộ phần.',
    visibleInPublic: true,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 6,
    requiredDataTier: 'P1',
    showInSimpleMode: false,
  },
  {
    id: 'incense_history',
    labelVi: 'Lịch sử Thắp hương & Ví Công đức',
    labelEn: 'Incense History & Merit Wallet',
    descriptionVi: 'Nhật ký dâng hương tri ân tại Từ đường, sổ lưu bút và số dư công đức thực tế.',
    visibleInPublic: false,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 7,
    requiredDataTier: 'P1',
    showInSimpleMode: true,
  },
  {
    id: 'approval_queue',
    labelVi: 'Hàng chờ Phê duyệt Đề xuất',
    labelEn: 'Proposal Approval Queue',
    descriptionVi: 'Các đề xuất thêm thành viên, chỉnh sửa hồ sơ và vị trí chờ Admin/Trưởng chi xét duyệt.',
    visibleInPublic: false,
    visibleInMember: false,
    visibleInAdmin: true,
    order: 8,
    requiredDataTier: 'P1',
    showInSimpleMode: true,
  },
  {
    id: 'fund_reconciliation',
    labelVi: 'Đối soát Quỹ & Giao dịch Chờ xác nhận',
    labelEn: 'Fund Reconciliation Ledger',
    descriptionVi: 'Quản lý các khoản chuyển khoản đóng góp và nạp ví đang chờ Thủ quỹ xác nhận.',
    visibleInPublic: false,
    visibleInMember: false,
    visibleInAdmin: true,
    order: 9,
    requiredDataTier: 'P2',
    showInSimpleMode: false,
  },
  {
    id: 'audit_logs',
    labelVi: 'Nhật ký Kiểm toán Hệ thống',
    labelEn: 'Immutable Audit Trail',
    descriptionVi: 'Lịch sử phê duyệt, phân quyền, đối soát và khôi phục dữ liệu không thể tẩy xóa.',
    visibleInPublic: false,
    visibleInMember: false,
    visibleInAdmin: true,
    order: 10,
    requiredDataTier: 'P2',
    showInSimpleMode: false,
  },
  {
    id: 'sync_status',
    labelVi: 'Đồng bộ Hai chiều, Xung đột & Phiên bản',
    labelEn: 'Two-Way Sync, Conflicts & Revisions',
    descriptionVi: 'Theo dõi Outbox ngoại tuyến, xử lý xung đột phiên bản và khôi phục bản lưu lịch sử.',
    visibleInPublic: false,
    visibleInMember: true,
    visibleInAdmin: true,
    order: 11,
    requiredDataTier: 'P1',
    showInSimpleMode: false,
  },
  {
    id: 'admin_configurator',
    labelVi: 'Cấu hình Widget, Quyền P0-P2 & Tài khoản',
    labelEn: 'Widget Config, P0-P2 Access & Accounts',
    descriptionVi: 'Cho phép Quản trị viên sắp xếp widget, phân quyền P0/P1/P2 và quản lý người dùng.',
    visibleInPublic: false,
    visibleInMember: false,
    visibleInAdmin: true,
    order: 12,
    requiredDataTier: 'P2',
    showInSimpleMode: false,
  },
];

export const DEFAULT_DASHBOARD_CONFIG: DashboardRoleConfig = {
  configId: 'global',
  defaultMode: 'pro',
  widgets: DEFAULT_DASHBOARD_WIDGETS,
  accessMatrix: DEFAULT_P0_P1_P2_MATRIX,
  updatedAt: '2026-11-26T00:00:00.000Z',
  updatedByUid: 'system',
};

export function resolveDashboardScopeMode(role: RoleId): DashboardScopeMode {
  if (role === 'super_admin' || role === 'clan_admin' || role === 'branch_admin') {
    return 'admin';
  }
  if (role === 'member' || role === 'editor') {
    return 'member';
  }
  return 'public';
}

export function canRoleAccessDataTier(
  role: RoleId,
  tier: DataTierLevel,
  matrix: P0P1P2AccessMatrix = DEFAULT_P0_P1_P2_MATRIX
): boolean {
  if (role === 'super_admin' || role === 'clan_admin') return true;
  if (tier === 'P0') return matrix.p0Roles.includes(role);
  if (tier === 'P1') return matrix.p1Roles.includes(role);
  // Strict PII safety: guest (Public) can NEVER be granted P2 access even if misconfigured
  if (role === 'guest') return false;
  return matrix.p2Roles.includes(role);
}

/**
 * Masks sensitive P1/P2/PII fields when displaying a ClanUnit to Public or restricted roles.
 * Guarantees Public never receives phone numbers, emails, private addresses, or exact living GPS coordinates.
 */
export function filterUnitByRoleAndMatrix(
  unit: ClanUnit,
  effectiveRole: RoleId,
  matrix: P0P1P2AccessMatrix = DEFAULT_P0_P1_P2_MATRIX,
  isSelfOwner = false
): ClanUnit {
  if (effectiveRole === 'super_admin' || effectiveRole === 'clan_admin' || isSelfOwner) {
    return unit;
  }

  const allowP1 = canRoleAccessDataTier(effectiveRole, 'P1', matrix);
  const allowP2 = canRoleAccessDataTier(effectiveRole, 'P2', matrix);

  const canSeeExactResidence =
    allowP2 &&
    unit.fieldPrivacy?.residence !== 'private' &&
    unit.residencePrivacy !== 'private';
  const canViewGravesiteDetails = effectiveRole !== 'guest' && allowP1;

  return {
    ...unit,
    // P1 fields
    hometown: allowP1 ? unit.hometown : undefined,
    hometownCoords: allowP1 ? unit.hometownCoords : undefined,
    birthPlace: allowP1 ? unit.birthPlace : undefined,
    birthCoords:
      allowP1 && unit.fieldPrivacy?.birthDate !== 'private' ? unit.birthCoords : undefined,
    lunarDeathDate: allowP1 ? unit.lunarDeathDate : undefined,
    solarDeathDate: allowP1 ? unit.solarDeathDate : undefined,
    gravesiteNote: canViewGravesiteDetails ? unit.gravesiteNote : undefined,
    burialDate: canViewGravesiteDetails ? unit.burialDate : undefined,
    graveCaretakerName: allowP2 ? unit.graveCaretakerName : undefined,
    tombstoneImageUrl: canViewGravesiteDetails && allowP2 ? unit.tombstoneImageUrl : undefined,
    graveCoords:
      canViewGravesiteDetails && unit.graveCoords
        ? allowP2
          ? unit.graveCoords
          : unit.graveCoords.provinceName
          ? {
              lat: Math.round(unit.graveCoords.lat * 10) / 10,
              lng: Math.round(unit.graveCoords.lng * 10) / 10,
              precision: 'province_approx',
              provinceName: unit.graveCoords.provinceName,
            }
          : undefined
        : undefined,
    sourceName: allowP1 ? unit.sourceName : undefined,
    verifiedBy: allowP1 ? unit.verifiedBy : undefined,
    migrationHistory: allowP1 && unit.migrationHistory
      ? unit.migrationHistory.filter((stage) => {
          if (effectiveRole === 'guest') {
            return stage.privacy === 'public' && stage.verificationStatus === 'verified';
          }
          return stage.privacy === 'public' || stage.privacy === 'clan_members';
        })
      : undefined,
    // P2 & PII fields strictly redacted unless allowed
    solarBirthDate: allowP2 && unit.fieldPrivacy?.birthDate !== 'private' ? unit.solarBirthDate : undefined,
    lunarBirthDate: allowP2 && unit.fieldPrivacy?.birthDate !== 'private' ? unit.lunarBirthDate : undefined,
    occupation: allowP2 ? unit.occupation : undefined,
    workplaceArea:
      allowP2 &&
      unit.workplacePrivacy &&
      unit.workplacePrivacy !== 'private' &&
      unit.workplacePrivacy !== 'family'
        ? unit.workplaceArea
        : undefined,
    workplaceCoords:
      allowP2 &&
      unit.workplacePrivacy &&
      unit.workplacePrivacy !== 'private' &&
      unit.workplacePrivacy !== 'family'
        ? unit.workplaceCoords
        : undefined,
    biography: allowP2 ? unit.biography : undefined,
    achievements: allowP2 ? unit.achievements : undefined,
    clanContributions: allowP2 ? unit.clanContributions : undefined,
    careerTimeline: allowP2 ? unit.careerTimeline : undefined,
    residenceHistory: allowP2 ? unit.residenceHistory : undefined,
    residenceArea: canSeeExactResidence
      ? unit.residenceArea
      : unit.residenceCoords?.provinceName
      ? `${unit.residenceCoords.provinceName} (Ẩn chi tiết)`
      : undefined,
    residenceCoords:
      unit.residenceCoords && canSeeExactResidence
        ? unit.residenceCoords
        : unit.residenceCoords && allowP1 && unit.residenceCoords.provinceName
        ? {
            lat: Math.round(unit.residenceCoords.lat * 10) / 10,
            lng: Math.round(unit.residenceCoords.lng * 10) / 10,
            precision: 'province_approx',
            provinceName: unit.residenceCoords.provinceName,
          }
        : undefined,
    contactChannels: allowP2 && effectiveRole === 'branch_admin' ? unit.contactChannels : undefined,
    wives: unit.wives.map((w) => ({
      ...w,
      contactChannels: undefined,
      lunarDeathDate: allowP1 ? w.lunarDeathDate : undefined,
    })),
    daughters: unit.daughters.map((d) => ({
      ...d,
      contactChannels: undefined,
      lunarDeathDate: allowP1 ? d.lunarDeathDate : undefined,
    })),
  };
}

export function getVisibleDashboardWidgets(
  config: DashboardRoleConfig,
  effectiveRole: RoleId,
  densityMode: UiDensityMode
): DashboardWidgetConfigItem[] {
  const scope = resolveDashboardScopeMode(effectiveRole);
  return [...config.widgets]
    .sort((a, b) => a.order - b.order)
    .filter((w) => {
      if (scope === 'public' && !w.visibleInPublic) return false;
      if (scope === 'member' && !w.visibleInMember) return false;
      if (scope === 'admin' && !w.visibleInAdmin) return false;
      if (densityMode === 'simple' && !w.showInSimpleMode && scope !== 'admin') return false;
      if (!canRoleAccessDataTier(effectiveRole, w.requiredDataTier, config.accessMatrix)) {
        return false;
      }
      return true;
    });
}

export interface DashboardComputedMetrics {
  totalUnits: number;
  totalPersons: number;
  totalBranches: number;
  maxGeneration: number;
  livingMembersCount: number;
  deceasedAncestorsCount: number;
  verifiedUnitsCount: number;
  p0CompletionPct: number;
  p1CompletionPct: number;
  p2CompletionPct: number;
  pendingProposalsCount: number;
  urgentProposalsCount: number;
  upcomingEventsCount: number;
  confirmedContributionsVnd: number;
  pendingContributionsVnd: number;
  pendingReconciliationCount: number;
  totalTributesCount: number;
  pendingTributesModerationCount: number;
  approvedMapLocationsCount: number;
  pendingOfflineOutboxCount: number;
  conflictOutboxCount: number;
  revisionsCount: number;
  auditLogsCount: number;
}

export function computeDashboardMetrics(params: {
  units: ClanUnit[];
  proposals: Proposal[];
  events: ClanEvent[];
  tributes: IncenseTribute[];
  contributions: FundContribution[];
  wallet: MemberWallet;
  mapLocations: MapLocationItem[];
  offlineQueue: OfflineQueueItem[];
  revisions: RevisionEntry[];
  auditLogs: AuditLogEntry[];
}): DashboardComputedMetrics {
  const {
    units,
    proposals,
    events,
    tributes,
    contributions,
    wallet,
    mapLocations,
    offlineQueue,
    revisions,
    auditLogs,
  } = params;

  const totalUnits = units.length;
  const totalPersons = units.reduce(
    (sum, u) => sum + 1 + u.wives.length + u.daughters.length,
    0
  );
  const branchSet = new Set(units.map((u) => u.branchId).filter(Boolean));
  const maxGeneration = units.reduce((m, u) => Math.max(m, u.generation), 0);
  const livingMembersCount = units.filter((u) => !u.husband.deceased).length;
  const deceasedAncestorsCount = units.filter((u) => u.husband.deceased).length;
  const verifiedUnitsCount = units.filter(
    (u) => u.husband.dataStatus === 'verified'
  ).length;

  let p0Complete = 0;
  let p1Complete = 0;
  let p2Complete = 0;

  for (const u of units) {
    if (u.husband.name && u.branchId && typeof u.generation === 'number') {
      p0Complete += 1;
    }
    if (
      Boolean(u.hometown || u.birthPlace || u.lunarDeathDate || u.verifiedBy || u.sourceName)
    ) {
      p1Complete += 1;
    }
    if (
      Boolean(
        u.biography ||
          u.occupation ||
          u.residenceArea ||
          (u.achievements && u.achievements.length > 0) ||
          (u.careerTimeline && u.careerTimeline.length > 0)
      )
    ) {
      p2Complete += 1;
    }
  }

  const pct = (count: number) =>
    totalUnits > 0 ? Math.round((count / totalUnits) * 100) : 0;

  const pendingProposals = proposals.filter(
    (p) => p.status === 'pending' || p.status === 'needs_info'
  );

  const pendingBankTopups = wallet.transactions.filter(
    (tx) => tx.status === 'awaiting_reconciliation'
  );
  const pendingFundContribs = contributions.filter(
    (c) => c.status === 'awaiting_reconciliation'
  );

  const confirmedContributionsVnd = contributions
    .filter((c) => c.status === 'verified_by_treasurer')
    .reduce((sum, c) => sum + c.amountVnd, 0);

  const pendingContributionsVnd =
    pendingFundContribs.reduce((sum, c) => sum + c.amountVnd, 0) +
    pendingBankTopups.reduce((sum, tx) => sum + (tx.pendingVndAmount || tx.vndDelta || 0), 0);

  return {
    totalUnits,
    totalPersons,
    totalBranches: branchSet.size,
    maxGeneration,
    livingMembersCount,
    deceasedAncestorsCount,
    verifiedUnitsCount,
    p0CompletionPct: pct(p0Complete),
    p1CompletionPct: pct(p1Complete),
    p2CompletionPct: pct(p2Complete),
    pendingProposalsCount: pendingProposals.length,
    urgentProposalsCount: pendingProposals.filter((p) => p.isUrgent).length,
    upcomingEventsCount: events.length,
    confirmedContributionsVnd,
    pendingContributionsVnd,
    pendingReconciliationCount: pendingBankTopups.length + pendingFundContribs.length,
    totalTributesCount: tributes.length,
    pendingTributesModerationCount: tributes.filter((t) => t.moderationStatus === 'pending').length,
    approvedMapLocationsCount: mapLocations.filter((l) => l.verificationStatus === 'verified').length,
    pendingOfflineOutboxCount: offlineQueue.filter((q) => q.status === 'pending').length,
    conflictOutboxCount: offlineQueue.filter((q) => q.status === 'conflict').length,
    revisionsCount: revisions.length,
    auditLogsCount: auditLogs.length,
  };
}

export const UI_LABELS: Record<
  AppLanguage,
  {
    nav: {
      dashboard: string;
      tree: string;
      directory: string;
      ancestral_hall: string;
      rituals: string;
      proposals: string;
      heritage: string;
      settings: string;
    };
    actions: {
      exportPrint: string;
      propose: string;
      signInGoogle: string;
      signOut: string;
      quickShare: string;
      simpleMode: string;
      proMode: string;
    };
  }
> = {
  vi: {
    nav: {
      dashboard: 'Tổng quan',
      tree: 'Phả đồ',
      directory: 'Thành viên',
      ancestral_hall: 'Nhà thờ Tổ',
      rituals: 'Lịch giỗ',
      proposals: 'Đề xuất',
      heritage: 'Tư liệu',
      settings: 'Cài đặt',
    },
    actions: {
      exportPrint: 'Xuất bản in',
      propose: 'Gửi đề xuất',
      signInGoogle: 'Đăng nhập Google',
      signOut: 'Đăng xuất',
      quickShare: 'Chia sẻ',
      simpleMode: 'Đơn giản',
      proMode: 'Chuyên nghiệp',
    },
  },
  en: {
    nav: {
      dashboard: 'Overview',
      tree: 'Tree',
      directory: 'Members',
      ancestral_hall: 'Ancestral Hall',
      rituals: 'Memorials',
      proposals: 'Proposals',
      heritage: 'Archives',
      settings: 'Settings',
    },
    actions: {
      exportPrint: 'Print / Export',
      propose: 'Propose',
      signInGoogle: 'Sign in',
      signOut: 'Sign out',
      quickShare: 'Share',
      simpleMode: 'Simple',
      proMode: 'Pro',
    },
  },
};
