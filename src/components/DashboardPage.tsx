import React, { useMemo, useState } from 'react';
import { useBreakpoint, useViewportSize } from '../hooks/useResponsive';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  Calendar,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Database,
  Download,
  Flame,
  GitBranch,
  History,
  Landmark,
  Lock,
  LogIn,
  MapPin,
  Radio,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  Shield,
  ShieldAlert,
  Sliders,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AppLanguage,
  AuditLogEntry,
  AuthSessionState,
  ClanEvent,
  ClanMyMapConfig,
  ClanProfileSettings,
  ClanUnit,
  DashboardRoleConfig,
  DashboardWidgetConfigItem,
  DataTierLevel,
  FundCampaign,
  FundContribution,
  GeoLayerKey,
  GeoPointInfo,
  IncenseTribute,
  MapLocationItem,
  MemberWallet,
  NotificationDispatchLogItem,
  OfflineQueueItem,
  P0P1P2AccessMatrix,
  Proposal,
  PrivacyLevel,
  RevisionEntry,
  RoleId,
  UiDensityMode,
  UserRoleDirectoryEntry,
} from '../types/genealogy';
import type { KmlStagingCandidate } from '../utils/googleMyMapsKml';
import type { NavTab } from './Header';
import { ClanCustomMap } from './ClanCustomMap';
import { UI_LABELS } from '../utils/p0p1p2AndDashboard';
import { formatPersonDisplayName } from '../utils/genealogyParser';
import {
  computeDashboardMetrics,
  getVisibleDashboardWidgets,
  resolveDashboardScopeMode,
} from '../utils/p0p1p2AndDashboard';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { auditClanDataQuality } from '../utils/dataQualityAndIcs';

interface DashboardPageProps {
  units: ClanUnit[];
  rawUnitsCount: number;
  familyName: string;
  clanProfile?: ClanProfileSettings;
  proposals: Proposal[];
  events: ClanEvent[];
  tributes: IncenseTribute[];
  campaigns: FundCampaign[];
  contributions: FundContribution[];
  wallet: MemberWallet;
  mapLocations: MapLocationItem[];
  locationDrafts?: MapLocationItem[];
  myMapConfigs?: ClanMyMapConfig[];
  pendingLocationsCount?: number;
  offlineQueue: OfflineQueueItem[];
  revisions: RevisionEntry[];
  auditLogs: AuditLogEntry[];
  dispatchLogs: NotificationDispatchLogItem[];
  dashboardConfig: DashboardRoleConfig;
  authSession: AuthSessionState;
  effectiveRole: RoleId;
  activeUserName: string;
  densityMode: UiDensityMode;
  language: AppLanguage;
  elderMode: boolean;
  reducedMotion: boolean;
  isOfflineEffective: boolean;
  lastSyncedAt: string;
  firestoreConnected: boolean | null;
  onJumpToTab: (tab: NavTab) => void;
  onSelectUnit: (uid: string) => void;
  onRsvpEvent: (eventId: string, status: 'going' | 'declined' | 'unsure') => void;
  onReviewProposal: (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'needs_info',
    reviewNote: string
  ) => void;
  onVerifyContribution: (contribId: string) => void;
  onConfirmBankTopup: (txId: string) => void;
  onSyncOfflineQueue: () => void;
  onOpenConflictModal: (item: OfflineQueueItem) => void;
  onRestoreRevision: (revision: RevisionEntry) => void;
  onSaveDashboardConfig: (config: DashboardRoleConfig) => Promise<void> | void;
  onMigrateSeedToFirestore: () => Promise<void>;
  onSignInGoogle: () => void;
  onQuickShare: () => void;
  onSaveMapLocation: (params: {
    locationItem: MapLocationItem;
    updateUnitPatch?: {
      unitUid: string;
      mode: 'residence' | 'gravesite';
      areaText: string;
      coords?: GeoPointInfo;
      lastMileDirection: string;
      privacy: PrivacyLevel;
    };
  }) => void;
  onSubmitLocationProposal: (params: {
    targetUnitUid: string;
    mode: 'residence' | 'gravesite';
    layer?: GeoLayerKey;
    areaText: string;
    coords?: GeoPointInfo;
    lastMileDirection: string;
    reason: string;
    mapLocationDraft?: MapLocationItem;
  }) => void;
  onSaveLocationDraft?: (draft: MapLocationItem) => void;
  onDeleteLocationDraft?: (draftId: string) => void;
  onSaveMyMapConfig?: (cfg: ClanMyMapConfig) => Promise<void> | void;
  onStageKmlProposals?: (candidates: KmlStagingCandidate[]) => void;
  onAuditKmlExport?: (info: {
    scope: 'public' | 'member' | 'admin';
    format: 'kml' | 'csv';
    count: number;
  }) => void;
  onLoadUserRolesDirectory: () => Promise<UserRoleDirectoryEntry[]>;
  onUpdateUserRoleByAdmin: (params: {
    targetUid: string;
    role: Exclude<RoleId, 'guest'>;
    branchScope: string;
    linkedUnitUid?: string;
    revoked: boolean;
    currentSessionNonce: number;
  }) => Promise<void>;
  onExportFullBackup: () => void;
}

const ALL_ROLES: { id: RoleId; label: string }[] = [
  { id: 'guest', label: 'Public' },
  { id: 'member', label: 'Thành viên' },
  { id: 'editor', label: 'Biên tập viên' },
  { id: 'branch_admin', label: 'Quản trị chi' },
  { id: 'clan_admin', label: 'Quản trị họ' },
  { id: 'super_admin', label: 'Super Admin' },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  units,
  rawUnitsCount,
  familyName,
  clanProfile,
  proposals,
  events,
  tributes,
  campaigns,
  contributions,
  wallet,
  mapLocations,
  locationDrafts = [],
  myMapConfigs = [],
  pendingLocationsCount = 0,
  offlineQueue,
  revisions,
  auditLogs,
  dispatchLogs,
  dashboardConfig,
  authSession,
  effectiveRole,
  activeUserName,
  densityMode,
  language,
  elderMode,
  reducedMotion,
  isOfflineEffective,
  lastSyncedAt,
  firestoreConnected,
  onJumpToTab,
  onSelectUnit,
  onRsvpEvent,
  onReviewProposal,
  onVerifyContribution,
  onConfirmBankTopup,
  onSyncOfflineQueue,
  onOpenConflictModal,
  onRestoreRevision,
  onSaveDashboardConfig,
  onMigrateSeedToFirestore,
  onSignInGoogle,
  onQuickShare,
  onSaveMapLocation,
  onSubmitLocationProposal,
  onSaveLocationDraft,
  onDeleteLocationDraft,
  onSaveMyMapConfig,
  onStageKmlProposals,
  onAuditKmlExport,
  onLoadUserRolesDirectory,
  onUpdateUserRoleByAdmin,
  onExportFullBackup,
}) => {
  const scopeMode = resolveDashboardScopeMode(effectiveRole);
  const perms = ROLE_PERMISSIONS[effectiveRole];
  const isTrueAdmin =
    authSession.status === 'authenticated' &&
    (authSession.role === 'clan_admin' || authSession.role === 'super_admin');

  const metrics = useMemo(
    () =>
      computeDashboardMetrics({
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
      }),
    [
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
    ]
  );

  const visibleWidgets = useMemo(
    () => getVisibleDashboardWidgets(dashboardConfig, effectiveRole, densityMode),
    [dashboardConfig, effectiveRole, densityMode]
  );

  const [linkedProfileUid, setLinkedProfileUid] = useState<string>(
    () => authSession.linkedUnitUid || units[1]?.uid || units[0]?.uid || ''
  );

  // Admin configurator local working state
  const [configDraft, setConfigDraft] = useState<DashboardRoleConfig>(dashboardConfig);
  const [configSaveStatus, setConfigSaveStatus] = useState<string>('');
  const [migratingFirestore, setMigratingFirestore] = useState(false);

  // Responsive hooks
  const breakpoint = useBreakpoint();
  const { width } = useViewportSize();

  // User Role management state
  const [userDirectory, setUserDirectory] = useState<UserRoleDirectoryEntry[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userDirFeedback, setUserDirFeedback] = useState('');

  React.useEffect(() => {
    setConfigDraft(dashboardConfig);
  }, [dashboardConfig]);

  const linkedUnit = useMemo(() => {
    return (
      units.find((u) => u.uid === linkedProfileUid) ||
      units.find((u) => u.uid === authSession.linkedUnitUid) ||
      units[1] ||
      units[0]
    );
  }, [units, linkedProfileUid, authSession.linkedUnitUid]);

  const linkedParent = useMemo(
    () => (linkedUnit?.parentUid ? units.find((u) => u.uid === linkedUnit.parentUid) : undefined),
    [units, linkedUnit]
  );

  const linkedChildren = useMemo(
    () => (linkedUnit ? units.filter((u) => u.parentUid === linkedUnit.uid) : []),
    [units, linkedUnit]
  );

  const pendingProposals = useMemo(
    () => proposals.filter((p) => p.status === 'pending' || p.status === 'needs_info'),
    [proposals]
  );

  const pendingBankTopups = useMemo(
    () => wallet.transactions.filter((tx) => tx.status === 'awaiting_reconciliation'),
    [wallet.transactions]
  );

  const pendingContributions = useMemo(
    () => contributions.filter((c) => c.status === 'awaiting_reconciliation'),
    [contributions]
  );

  const conflictItems = useMemo(
    () => offlineQueue.filter((q) => q.status === 'conflict'),
    [offlineQueue]
  );

  const pendingOutboxItems = useMemo(
    () => offlineQueue.filter((q) => q.status === 'pending'),
    [offlineQueue]
  );

  const visibleTributes = useMemo(() => {
    if (scopeMode === 'public') {
      return tributes.filter((t) => t.visibility === 'public' && t.moderationStatus === 'approved');
    }
    return tributes;
  }, [tributes, scopeMode]);

  const handleMoveWidget = (widgetId: string, dir: -1 | 1) => {
    const sorted = [...configDraft.widgets].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((w) => w.id === widgetId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
    const temp = sorted[idx];
    sorted[idx] = sorted[targetIdx];
    sorted[targetIdx] = temp;
    const reordered = sorted.map((w, i) => ({ ...w, order: i + 1 }));
    setConfigDraft({ ...configDraft, widgets: reordered });
  };

  const handleToggleWidgetProp = (
    widgetId: string,
    key: 'visibleInPublic' | 'visibleInMember' | 'visibleInAdmin' | 'showInSimpleMode'
  ) => {
    setConfigDraft({
      ...configDraft,
      widgets: configDraft.widgets.map((w) =>
        w.id === widgetId ? { ...w, [key]: !w[key] } : w
      ),
    });
  };

  const handleChangeWidgetTier = (widgetId: string, tier: DataTierLevel) => {
    setConfigDraft({
      ...configDraft,
      widgets: configDraft.widgets.map((w) =>
        w.id === widgetId ? { ...w, requiredDataTier: tier } : w
      ),
    });
  };

  const handleToggleMatrixRole = (tierKey: keyof P0P1P2AccessMatrix, roleId: RoleId) => {
    if (tierKey === 'p2Roles' && roleId === 'guest') return; // Enforce strict PII protection
    const current = configDraft.accessMatrix[tierKey];
    const next = current.includes(roleId)
      ? current.filter((r) => r !== roleId)
      : [...current, roleId];
    setConfigDraft({
      ...configDraft,
      accessMatrix: {
        ...configDraft.accessMatrix,
        [tierKey]: next,
      },
    });
  };

  const handleSaveConfig = async () => {
    setConfigSaveStatus('Đang lưu cấu hình Dashboard...');
    try {
      await onSaveDashboardConfig(configDraft);
      setConfigSaveStatus('Đã lưu cấu hình Widget & ma trận P0/P1/P2 thành công.');
    } catch (err) {
      setConfigSaveStatus(
        err instanceof Error ? err.message : 'Lỗi khi lưu cấu hình Dashboard.'
      );
    }
  };

  const handleFetchUsers = async () => {
    setLoadingUsers(true);
    setUserDirFeedback('');
    try {
      const list = await onLoadUserRolesDirectory();
      setUserDirectory(list);
      if (list.length === 0) {
        setUserDirFeedback('Chưa có tài khoản thành viên nào đăng nhập Firestore.');
      }
    } catch (err) {
      setUserDirFeedback(
        err instanceof Error ? err.message : 'Không thể tải danh sách tài khoản.'
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  const renderWidget = (widget: DashboardWidgetConfigItem) => {
    const title = language === 'en' ? widget.labelEn : widget.labelVi;

    switch (widget.id) {
      case 'clan_kpis':
        return (
          <section
            key={widget.id}
            data-testid="widget-clan-kpis"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onJumpToTab('tree')}
                className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Mở Sơ đồ Phả hệ →
              </button>
            </div>

            <dl className={`grid ${getGridCols()} gap-4`}>
              <div className="p-3 rounded-md bg-[#F3EFE6]/60 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800">
                <dt className="text-xs text-stone-500 dark:text-stone-400">Tổng cụm gia đình</dt>
                <dd className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5">
                  {metrics.totalUnits}
                </dd>
              </div>
              <div className="p-3 rounded-md bg-[#F3EFE6]/60 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800">
                <dt className="text-xs text-stone-500 dark:text-stone-400">Tổng nhân khẩu</dt>
                <dd className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5">
                  {metrics.totalPersons}
                </dd>
              </div>
              <div className="p-3 rounded-md bg-[#F3EFE6]/60 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800">
                <dt className="text-xs text-stone-500 dark:text-stone-400">Chi nhánh · Đời cao nhất</dt>
                <dd className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-0.5">
                  {metrics.totalBranches} chi · Đời {metrics.maxGeneration}
                </dd>
              </div>
              <div className="p-3 rounded-md bg-[#F3EFE6]/60 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800">
                <dt className="text-xs text-stone-500 dark:text-stone-400">Đã xác minh / Tiên tổ</dt>
                <dd className="text-2xl font-semibold font-mono-tabular text-[#991B1B] dark:text-red-400 mt-0.5">
                  {metrics.verifiedUnitsCount} / {metrics.deceasedAncestorsCount}
                </dd>
              </div>
            </dl>

            <div className="text-xs text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>Còn sống đang theo dõi: <strong className="font-mono-tabular text-stone-900 dark:text-stone-100">{metrics.livingMembersCount}</strong> cụm</span>
              <span aria-hidden="true">·</span>
              <span>Điểm bản đồ đã xác minh: <strong className="font-mono-tabular text-stone-900 dark:text-stone-100">{metrics.approvedMapLocationsCount}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Phạm vi dữ liệu thực tế: <strong className="font-mono-tabular text-stone-900 dark:text-stone-100">{rawUnitsCount}</strong> nút gốc</span>
            </div>
          </section>
        );

      case 'p0p1p2_readiness':
        return (
          <section
            key={widget.id}
            data-testid="widget-p0p1p2"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
                  {title}
                </h2>
              </div>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                Phân tầng P0 (Danh tính) · P1 (Thế hệ/Nguồn) · P2 (Tiểu sử/PII)
              </span>
            </div>

            <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs`}>
              {[
                {
                  tier: 'P0 — Bắt buộc thiết yếu',
                  desc: 'Họ tên, mã định danh, chi phái, thế hệ & quan hệ cha-con.',
                  pct: metrics.p0CompletionPct,
                  barColor: 'bg-emerald-700 dark:bg-emerald-500',
                },
                {
                  tier: 'P1 — Phả hệ & Xác minh',
                  desc: 'Quê quán, ngày giỗ Âm lịch, nguồn cung cấp & người kiểm duyệt.',
                  pct: metrics.p1CompletionPct,
                  barColor: 'bg-amber-700 dark:bg-amber-500',
                },
                {
                  tier: 'P2 — Mở rộng & Bảo vệ PII',
                  desc: 'Tiểu sử, nghề nghiệp, địa chỉ hiện tại (ẩn hoàn toàn với Public).',
                  pct: metrics.p2CompletionPct,
                  barColor: 'bg-[#991B1B] dark:bg-red-500',
                },
              ].map((row) => (
                <div
                  key={row.tier}
                  className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2"
                >
                  <div className="flex items-center justify-between font-semibold text-stone-900 dark:text-stone-100">
                    <span>{row.tier}</span>
                    <span className="font-mono-tabular">{row.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                    <div className={`h-full ${row.barColor}`} style={{ width: `${row.pct}%` }} />
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 leading-relaxed">{row.desc}</p>
                </div>
              ))}
            </div>

            {(() => {
              const dq = auditClanDataQuality(units);
              if (dq.totalIssues === 0) return null;
              return (
                <div
                  data-testid="data-quality-summary"
                  className="pt-3 border-t border-stone-200/80 dark:border-stone-800 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-stone-800 dark:text-stone-200 inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                      <span>Cảnh báo chất lượng dữ liệu</span>
                    </span>
                    <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                      {dq.errorCount > 0 && (
                        <span className="text-[#991B1B] dark:text-red-400 font-medium">
                          {dq.errorCount} lỗi
                        </span>
                      )}
                      {dq.errorCount > 0 && (dq.warningCount > 0 || dq.infoCount > 0) && ' · '}
                      {dq.warningCount > 0 && (
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          {dq.warningCount} nghi trùng/cảnh báo
                        </span>
                      )}
                      {dq.warningCount > 0 && dq.infoCount > 0 && ' · '}
                      {dq.infoCount > 0 && <span>{dq.infoCount} thiếu thông tin</span>}
                    </span>
                  </div>
                  <ul className="divide-y divide-stone-100 dark:divide-stone-800/80 max-h-[190px] overflow-y-auto rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900/60">
                    {dq.issues.slice(0, 8).map((issue) => (
                      <li key={issue.id} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-stone-900 dark:text-stone-100 truncate">
                            {issue.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                            {issue.detail}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectUnit(issue.unitUid)}
                          className="shrink-0 text-[11px] font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
                        >
                          Mở hồ sơ
                        </button>
                      </li>
                    ))}
                  </ul>
                  {dq.totalIssues > 8 && (
                    <div className="text-[11px] text-stone-500 dark:text-stone-400">
                      Đang hiện 8 / {dq.totalIssues} mục cần bổ sung. Bấm “Mở hồ sơ” để cập nhật ngay.
                    </div>
                  )}
                </div>
              );
            })()}
          </section>
        );

      case 'member_family_profile':
        return (
          <section
            key={widget.id}
            data-testid="widget-member-family"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">
                  {title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="dash-linked-member" className="text-xs text-stone-500">
                  Hồ sơ đại diện:
                </label>
                <select
                  id="dash-linked-member"
                  value={linkedUnit?.uid || ''}
                  onChange={(e) => setLinkedProfileUid(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 max-w-[230px]"
                >
                  {units.slice(0, 60).map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {formatPersonDisplayName(u.husband.title, u.husband.name)} ({u.generationLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {linkedUnit && (
              <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs`}>
                <div className="p-3.5 rounded-md bg-[#F3EFE6]/60 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-stone-500 uppercase tracking-wider text-[11px]">Thành viên chính</div>
                  <div className="text-base font-semibold text-stone-950 dark:text-stone-50">
                    {formatPersonDisplayName(linkedUnit.husband.title, linkedUnit.husband.name)}
                  </div>
                  <div className="text-stone-600 dark:text-stone-400">
                    {linkedUnit.generationLabel} · {linkedUnit.branchName}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectUnit(linkedUnit.uid)}
                    className="mt-2 px-3 py-1.5 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium min-h-[36px]"
                  >
                    Mở Hồ sơ Chi tiết
                  </button>
                </div>

                <div className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-stone-500 uppercase tracking-wider text-[11px]">Cha &amp; Phối ngẫu</div>
                  <div>
                    <strong>Cha:</strong>{' '}
                    {linkedParent ? (
                      <button
                        type="button"
                        onClick={() => onSelectUnit(linkedParent.uid)}
                        className="text-[#991B1B] dark:text-red-400 hover:underline font-medium"
                      >
                        {formatPersonDisplayName(linkedParent.husband.title, linkedParent.husband.name)}
                      </button>
                    ) : (
                      'Khởi tổ / Chưa ghi nhận'
                    )}
                  </div>
                  <div>
                    <strong>Phối ngẫu:</strong>{' '}
                    {linkedUnit.wives.length > 0
                      ? linkedUnit.wives.map((w) => formatPersonDisplayName(w.title, w.name)).join(', ')
                      : 'Chưa cập nhật'}
                  </div>
                  <div>
                    <strong>Quê quán:</strong> {linkedUnit.hometown || 'Chưa cập nhật'}
                  </div>
                </div>

                <div className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-stone-500 uppercase tracking-wider text-[11px]">
                    Nhánh con trực thuộc ({linkedChildren.length})
                  </div>
                  {linkedChildren.length === 0 ? (
                    <p className="text-stone-500">Chưa ghi nhận nhánh con trực thuộc.</p>
                  ) : (
                    <ul className="space-y-1 max-h-24 overflow-y-auto">
                      {linkedChildren.slice(0, 6).map((c) => (
                        <li key={c.uid}>
                          <button
                            type="button"
                            onClick={() => onSelectUnit(c.uid)}
                            className="text-stone-800 dark:text-stone-200 hover:text-[#991B1B] hover:underline font-medium"
                          >
                            • {formatPersonDisplayName(c.husband.title, c.husband.name)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>
        );

      case 'upcoming_anniversaries':
        return (
          <section
            key={widget.id}
            data-testid="widget-anniversaries"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">{title}</h2>
              </div>
              <button
                type="button"
                onClick={() => onJumpToTab('rituals')}
                className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Xem toàn bộ Lịch &amp; Tưởng niệm →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-900 flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="text-stone-500">
                      {ev.calendarType === 'lunar' ? 'Âm lịch' : 'Dương lịch'} · {ev.branchScope}
                    </div>
                    <div className="font-semibold text-sm text-stone-950 dark:text-stone-50">
                      {ev.title}
                    </div>
                    <div className="text-[#991B1B] dark:text-red-400 font-medium">
                      {ev.originalDateText}
                    </div>
                    <div className="text-stone-600 dark:text-stone-400">
                      {ev.solarEquivalent} · {ev.locationName}
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
                    <div className="font-mono-tabular text-stone-500">
                      Tham dự: <strong>{ev.rsvpGoing}</strong> · Vắng: {ev.rsvpDeclined}
                    </div>
                    {scopeMode !== 'public' && (
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'going', label: 'Tham dự' },
                            { id: 'unsure', label: 'Chưa rõ' },
                            { id: 'declined', label: 'Vắng' },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.id}
                            type="button"
                            onClick={() => onRsvpEvent(ev.id, btn.id)}
                            className={`px-2 py-1 rounded border min-h-[30px] ${
                              ev.userRsvp === btn.id
                                ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-950'
                                : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'events_livestream':
        return (
          <section
            key={widget.id}
            data-testid="widget-events-livestream"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">{title}</h2>
              </div>
              <button
                type="button"
                onClick={() => onJumpToTab('settings')}
                className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Cấu hình Nhắc giỗ →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <Radio className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                  <span>Trạng thái Kết nối Livestream Họp họ</span>
                </div>
                <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
                  {events[0]?.livestreamStatusNote ||
                    'Chưa cấu hình luồng phát trực tiếp từ máy chủ video. Khi kết nối nhà cung cấp phát sóng, đường dẫn riêng tư sẽ hiển thị theo quyền thành viên.'}
                </p>
              </div>
              <div className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span>Lịch sử Thông báo Hệ thống ({dispatchLogs.length} bản ghi)</span>
                </div>
                {dispatchLogs.length === 0 ? (
                  <p className="text-stone-600 dark:text-stone-400">
                    Chưa có phiên gửi thông báo gần đây. Các kênh Zalo OA / SMS / Email đang ở chế độ chờ khóa API thực tế (không giả lập gửi thật).
                  </p>
                ) : (
                  <ul className="space-y-1 max-h-24 overflow-y-auto">
                    {dispatchLogs.slice(0, 4).map((dl) => (
                      <li key={dl.id} className="text-stone-700 dark:text-stone-300">
                        • {dl.ancestorName} → {dl.recipientName}: <span className="font-mono-tabular">{dl.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );

      case 'distribution_map':
        return (
          <section
            key={widget.id}
            data-testid="widget-distribution-map"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">{title}</h2>
              </div>
              <button
                type="button"
                onClick={() => onJumpToTab('heritage')}
                className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Mở Toàn bộ Bản đồ &amp; Tư liệu →
              </button>
            </div>
            {scopeMode === 'public' && (
              <div className="text-xs px-3 py-2 rounded bg-[#F3EFE6] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Chế độ Public: Tự động ẩn tọa độ GPS chi tiết và địa chỉ nhà riêng của thành viên còn sống; chỉ hiển thị nhà thờ họ, địa danh quê quán và thông tin công khai.
                </span>
              </div>
            )}
            <ClanCustomMap
              units={units}
              mapLocations={mapLocations}
              locationDrafts={locationDrafts}
              myMapConfigs={myMapConfigs}
              activeRole={effectiveRole}
              activeUserName={activeUserName}
              activeBranchScope={authSession.branchScope}
              activeUnitUid={authSession.linkedUnitUid}
              elderMode={elderMode}
              reducedMotion={reducedMotion}
              isOffline={isOfflineEffective}
              pendingLocationsCount={pendingLocationsCount}
              clanFamilyName={clanProfile?.shortName || familyName}
              onSelectUnit={onSelectUnit}
              onSaveMapLocation={onSaveMapLocation}
              onSubmitLocationProposal={onSubmitLocationProposal}
              onSaveLocationDraft={onSaveLocationDraft}
              onDeleteLocationDraft={onDeleteLocationDraft}
              onSaveMyMapConfig={onSaveMyMapConfig}
              onStageKmlProposals={onStageKmlProposals}
              onAuditKmlExport={onAuditKmlExport}
            />
          </section>
        );

      case 'incense_history':
        return (
          <section
            key={widget.id}
            data-testid="widget-incense-history"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">{title}</h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono-tabular text-stone-600 dark:text-stone-300 inline-flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{wallet.virtualPointsBalance} Công đức · {wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ</span>
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToTab('ancestral_hall')}
                  className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
                >
                  Vào Từ Đường →
                </button>
              </div>
            </div>

            {visibleTributes.length === 0 ? (
              <p className="text-xs text-stone-500">Chưa có lời tưởng niệm nào ở phạm vi hiển thị hiện tại.</p>
            ) : (
              <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
                {visibleTributes.slice(0, 5).map((t) => (
                  <li key={t.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <span className="font-semibold text-stone-900 dark:text-stone-100">{t.senderName}</span>
                      {' dâng hương '}
                      <span className="font-medium text-[#991B1B] dark:text-red-400">{t.targetName}</span>
                      <span className="text-stone-600 dark:text-stone-400"> — “{t.message}”</span>
                    </div>
                    <span className="font-mono-tabular text-stone-500 shrink-0">
                      {new Date(t.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );

      case 'approval_queue':
        return (
          <section
            key={widget.id}
            data-testid="widget-approval-queue"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">
                  {title} ({pendingProposals.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onJumpToTab('proposals')}
                className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline whitespace-nowrap"
              >
                Mở Trung tâm Đề xuất →
              </button>
            </div>

            {pendingProposals.length === 0 ? (
              <p className="text-xs text-stone-500">Không có đề xuất nào đang chờ xét duyệt.</p>
            ) : (
              <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-xs">
                {pendingProposals.slice(0, 5).map((prop) => (
                  <li key={prop.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {prop.isUrgent ? '[Khẩn] ' : ''}{prop.targetDisplayName} · {prop.type}
                      </div>
                      <div className="text-stone-600 dark:text-stone-400">
                        Người gửi: {prop.submittedBy} · Lý do: {prop.reason}
                      </div>
                    </div>
                    {perms.canApproveProposal && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onReviewProposal(prop.id, 'approved', 'Duyệt nhanh từ Dashboard Tổng quan')
                          }
                          className="px-2.5 py-1.5 rounded bg-emerald-700 text-white font-medium hover:bg-emerald-800 min-h-[34px]"
                        >
                          Duyệt
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onReviewProposal(prop.id, 'rejected', 'Từ chối từ Dashboard Tổng quan')
                          }
                          className="px-2.5 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[34px]"
                        >
                          Từ chối
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );

      case 'fund_reconciliation':
        return (
          <section
            key={widget.id}
            data-testid="widget-fund-reconciliation"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">
                  {title} ({metrics.pendingReconciliationCount} chờ đối soát)
                </h2>
              </div>
              <span className="font-mono-tabular text-xs text-stone-600 dark:text-stone-400">
                Đã thu: {metrics.confirmedContributionsVnd.toLocaleString('vi-VN')} đ · Chờ duyệt: {metrics.pendingContributionsVnd.toLocaleString('vi-VN')} đ
              </span>
            </div>

            {pendingContributions.length === 0 && pendingBankTopups.length === 0 ? (
              <p className="text-xs text-stone-500">
                Tất cả giao dịch đóng góp quỹ &amp; nạp ví ngân hàng đã được đối soát. (Chế độ Adapter mẫu — không tự xác nhận thanh toán khi chưa có webhook/thủ quỹ xác nhận).
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {pendingContributions.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded border border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono-tabular font-semibold">{c.referenceCode}</span>
                      {' · '}
                      <span>{c.isAnonymous ? 'Thành viên ẩn danh' : c.contributorName}</span>
                      {' · '}
                      <strong className="font-mono-tabular">{c.amountVnd.toLocaleString('vi-VN')} đ</strong>
                    </div>
                    {perms.canReconcileFunds && (
                      <button
                        type="button"
                        onClick={() => onVerifyContribution(c.id)}
                        className="px-3 py-1.5 rounded bg-[#991B1B] text-white font-medium min-h-[34px]"
                      >
                        Xác nhận thu quỹ
                      </button>
                    )}
                  </div>
                ))}
                {pendingBankTopups.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3 rounded border border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono-tabular font-semibold">{tx.referenceCode || tx.id}</span>
                      {' · '}
                      <span>{tx.summary}</span>
                      {' · '}
                      <strong className="font-mono-tabular">
                        {(tx.pendingVndAmount || tx.vndDelta).toLocaleString('vi-VN')} đ
                      </strong>
                    </div>
                    {perms.canReconcileFunds && (
                      <button
                        type="button"
                        onClick={() => onConfirmBankTopup(tx.id)}
                        className="px-3 py-1.5 rounded bg-emerald-700 text-white font-medium min-h-[34px]"
                      >
                        Đối soát nạp Ví
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'audit_logs':
        return (
          <section
            key={widget.id}
            data-testid="widget-audit-logs"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-stone-600 dark:text-stone-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">
                  {title} ({auditLogs.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={onExportFullBackup}
                className="px-3 py-1.5 text-xs font-medium rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1.5 min-h-[34px]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sao lưu JSON</span>
              </button>
            </div>

            <ul className="divide-y divide-stone-200 dark:divide-stone-800 text-xs max-h-60 overflow-y-auto">
              {auditLogs.slice(0, 12).map((log) => (
                <li key={log.id} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <span className="font-mono-tabular text-[11px] text-stone-500 mr-2">[{log.action}]</span>
                    <span className="font-medium text-stone-900 dark:text-stone-100">{log.summary}</span>
                    <span className="text-stone-500 ml-2">({log.actor})</span>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-stone-500 shrink-0">
                    {new Date(log.timestamp).toLocaleString('vi-VN')}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );

      case 'sync_status':
        return (
          <section
            key={widget.id}
            data-testid="widget-sync-status"
            className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                {isOfflineEffective ? (
                  <CloudOff className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                ) : (
                  <Cloud className="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                )}
                <h2 className="font-serif-display text-lg font-semibold">{title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono-tabular text-stone-500">
                  Đồng bộ cuối: {new Date(lastSyncedAt).toLocaleTimeString('vi-VN')}
                </span>
                <button
                  type="button"
                  onClick={onSyncOfflineQueue}
                  disabled={isOfflineEffective || pendingOutboxItems.length === 0}
                  className="px-3 py-1.5 text-xs font-medium rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 disabled:opacity-45 inline-flex items-center gap-1.5 min-h-[34px]"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Đồng bộ ({pendingOutboxItems.length})</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {/* Outbox & Conflicts */}
              <div className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2.5">
                <div className="font-semibold text-sm flex items-center justify-between">
                  <span>Hàng đợi Outbox &amp; Xung đột ({offlineQueue.length})</span>
                  {conflictItems.length > 0 && (
                    <span className="text-[#991B1B] dark:text-amber-400 font-semibold inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      {conflictItems.length} xung đột cần chọn
                    </span>
                  )}
                </div>
                {offlineQueue.length === 0 ? (
                  <p className="text-stone-500">
                    Mọi thay đổi đều đã đồng bộ an toàn. Dữ liệu cục bộ được lưu trong IndexedDB theo phiên người dùng.
                  </p>
                ) : (
                  <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                    {offlineQueue.slice(0, 6).map((q) => (
                      <li key={q.id} className="py-2 flex items-center justify-between gap-2">
                        <span className="truncate">{q.summary}</span>
                        {q.status === 'conflict' ? (
                          <button
                            type="button"
                            onClick={() => onOpenConflictModal(q)}
                            className="px-2.5 py-1 rounded bg-[#991B1B] text-white font-medium shrink-0"
                          >
                            Xử lý xung đột
                          </button>
                        ) : (
                          <span className="font-mono-tabular text-stone-500 shrink-0">
                            {q.status === 'pending' ? 'Chờ mạng' : q.status === 'synced' ? 'Đã đồng bộ' : q.status}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Version History & Restore */}
              <div className="p-3.5 rounded-md bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2.5">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <History className="w-4 h-4 text-stone-500" aria-hidden="true" />
                  <span>Lịch sử Phiên bản &amp; Khôi phục ({revisions.length})</span>
                </div>
                {revisions.length === 0 ? (
                  <p className="text-stone-500">
                    Chưa có phiên bản sửa đổi nào sau khi khởi tạo từ bộ phả đồ gốc.
                  </p>
                ) : (
                  <ul className="divide-y divide-stone-200 dark:divide-stone-800 max-h-40 overflow-y-auto">
                    {revisions.slice(0, 5).map((rev) => (
                      <li key={rev.id} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium truncate">
                            v{rev.version} · {rev.entityId} ({rev.changedBy})
                          </div>
                          <div className="text-stone-500 truncate">{rev.reason || 'Cập nhật hồ sơ'}</div>
                        </div>
                        {(effectiveRole === 'clan_admin' || effectiveRole === 'super_admin' || effectiveRole === 'branch_admin') && (
                          <button
                            type="button"
                            onClick={() => onRestoreRevision(rev)}
                            className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1 shrink-0"
                          >
                            <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            <span>Khôi phục</span>
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );

      case 'admin_configurator':
        if (!isTrueAdmin && scopeMode !== 'admin') return null;
        return (
          <section
            key={widget.id}
            data-testid="widget-admin-configurator"
            className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/50 dark:bg-[#1E1B18] rounded-lg p-5 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                <h2 className="font-serif-display text-lg font-semibold">{title}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!isTrueAdmin || migratingFirestore}
                  onClick={async () => {
                    setMigratingFirestore(true);
                    try {
                      await onMigrateSeedToFirestore();
                    } finally {
                      setMigratingFirestore(false);
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-45 min-h-[34px]"
                >
                  {migratingFirestore ? 'Đang di trú Firestore...' : `Di trú ${units.length} cụm lên Firestore`}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveConfig()}
                  disabled={!isTrueAdmin}
                  className="px-3.5 py-1.5 text-xs font-medium rounded bg-[#991B1B] text-white hover:bg-[#7F1D1D] disabled:opacity-45 inline-flex items-center gap-1.5 min-h-[34px]"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lưu cấu hình Widget &amp; P0-P2</span>
                </button>
              </div>
            </div>

            {!isTrueAdmin && (
              <div className="text-xs px-3 py-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                Bạn đang ở chế độ xem trước. Chỉ Quản trị viên đã xác thực Google trên máy chủ mới có quyền lưu thay đổi cấu hình lên Firestore.
              </div>
            )}

            {configSaveStatus && (
              <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {configSaveStatus}
              </div>
            )}

            {/* Widget Order & Role Visibility Table */}
            <div className="overflow-x-auto border border-stone-200 dark:border-stone-800 rounded bg-white dark:bg-[#141210]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                    <th className="py-2.5 px-3 font-semibold">Thứ tự</th>
                    <th className="py-2.5 px-3 font-semibold">Widget Dashboard</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Public</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Member</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Admin</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Đơn giản</th>
                    <th className="py-2.5 px-3 font-semibold">Nhóm dữ liệu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {[...configDraft.widgets]
                    .sort((a, b) => a.order - b.order)
                    .map((w, idx, arr) => (
                      <tr key={w.id}>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveWidget(w.id, -1)}
                              aria-label={`Đưa ${w.labelVi} lên`}
                              className="p-1 rounded border border-stone-200 dark:border-stone-700 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => handleMoveWidget(w.id, 1)}
                              aria-label={`Đưa ${w.labelVi} xuống`}
                              className="p-1 rounded border border-stone-200 dark:border-stone-700 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2 px-3 font-medium">{w.labelVi}</td>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${w.labelVi} Public`}
                            checked={w.visibleInPublic}
                            onChange={() => handleToggleWidgetProp(w.id, 'visibleInPublic')}
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${w.labelVi} Member`}
                            checked={w.visibleInMember}
                            onChange={() => handleToggleWidgetProp(w.id, 'visibleInMember')}
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${w.labelVi} Admin`}
                            checked={w.visibleInAdmin}
                            onChange={() => handleToggleWidgetProp(w.id, 'visibleInAdmin')}
                          />
                        </td>
                        <td className="py-2 px-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${w.labelVi} Simple`}
                            checked={w.showInSimpleMode}
                            onChange={() => handleToggleWidgetProp(w.id, 'showInSimpleMode')}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <select
                            aria-label={`Mức dữ liệu của ${w.labelVi}`}
                            value={w.requiredDataTier}
                            onChange={(e) =>
                              handleChangeWidgetTier(w.id, e.target.value as DataTierLevel)
                            }
                            className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                          >
                            <option value="P0">P0</option>
                            <option value="P1">P1</option>
                            <option value="P2">P2</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* P0 / P1 / P2 Access Matrix */}
            <div className="p-4 rounded bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 space-y-3 text-xs">
              <div className="font-semibold text-sm">Phân quyền truy cập nhóm thông tin P0 / P1 / P2</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    { key: 'p0Roles' as const, label: 'P0 — Danh tính & Quan hệ cốt lõi' },
                    { key: 'p1Roles' as const, label: 'P1 — Thế hệ, Ngày giỗ & Nguồn' },
                    { key: 'p2Roles' as const, label: 'P2 — Tiểu sử, Địa chỉ & PII' },
                  ] as const
                ).map((tier) => (
                  <div key={tier.key} className="space-y-2">
                    <div className="font-semibold text-stone-800 dark:text-stone-200">{tier.label}</div>
                    <div className="flex flex-wrap gap-2">
                      {ALL_ROLES.map((r) => {
                        const disabled = tier.key === 'p2Roles' && r.id === 'guest';
                        return (
                          <label key={r.id} className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={disabled}
                              checked={!disabled && configDraft.accessMatrix[tier.key].includes(r.id)}
                              onChange={() => handleToggleMatrixRole(tier.key, r.id)}
                            />
                            <span className={disabled ? 'opacity-40 line-through' : ''}>{r.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Firebase Account & Role Revocation */}
            <div className="p-4 rounded bg-white dark:bg-[#141210] border border-stone-200 dark:border-stone-800 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-sm flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#991B1B]" aria-hidden="true" />
                  <span>Quản lý Tài khoản Thành viên &amp; Thu hồi Quyền truy cập</span>
                </div>
                <button
                  type="button"
                  disabled={!isTrueAdmin || loadingUsers}
                  onClick={() => void handleFetchUsers()}
                  className="px-3 py-1.5 rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-45"
                >
                  {loadingUsers ? 'Đang tải...' : 'Tải danh sách tài khoản Firestore'}
                </button>
              </div>

              {userDirFeedback && <p className="text-stone-600 dark:text-stone-400">{userDirFeedback}</p>}

              {userDirectory.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                        <th className="py-2 pr-3">Tài khoản</th>
                        <th className="py-2 pr-3">Vai trò</th>
                        <th className="py-2 pr-3">Trạng thái phiên</th>
                        <th className="py-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                      {userDirectory.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-2 pr-3">
                            <div className="font-medium">{u.displayName || 'Thành viên'}</div>
                            <div className="text-stone-500 font-mono-tabular">{u.email || u.uid}</div>
                          </td>
                          <td className="py-2 pr-3">
                            <select
                              value={u.role === 'guest' ? 'member' : u.role}
                              disabled={u.uid === authSession.uid}
                              onChange={(e) =>
                                void onUpdateUserRoleByAdmin({
                                  targetUid: u.uid,
                                  role: e.target.value as Exclude<RoleId, 'guest'>,
                                  branchScope: u.branchScope || '',
                                  linkedUnitUid: u.linkedUnitUid || '',
                                  revoked: u.revoked,
                                  currentSessionNonce: u.sessionNonce,
                                }).then(handleFetchUsers)
                              }
                              className="px-2 py-1 rounded border border-stone-300 dark:border-stone-700 bg-transparent"
                            >
                              <option value="member">Thành viên</option>
                              <option value="editor">Biên tập viên</option>
                              <option value="branch_admin">Quản trị chi</option>
                              <option value="clan_admin">Quản trị họ</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          </td>
                          <td className="py-2 pr-3">
                            {u.revoked ? (
                              <span className="text-[#991B1B] font-semibold">Đã thu hồi quyền</span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400">
                                Đang hoạt động (Nonce #{u.sessionNonce})
                              </span>
                            )}
                          </td>
                          <td className="py-2 text-right">
                            {u.uid !== authSession.uid && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateUserRoleByAdmin({
                                    targetUid: u.uid,
                                    role: (u.role === 'guest' ? 'member' : u.role) as Exclude<RoleId, 'guest'>,
                                    branchScope: u.branchScope || '',
                                    linkedUnitUid: u.linkedUnitUid || '',
                                    revoked: !u.revoked,
                                    currentSessionNonce: u.sessionNonce,
                                  }).then(handleFetchUsers)
                                }
                                className={`px-2.5 py-1 rounded border ${
                                  u.revoked
                                    ? 'border-emerald-700 text-emerald-700'
                                    : 'border-[#991B1B] text-[#991B1B]'
                                }`}
                              >
                                {u.revoked ? 'Khôi phục quyền' : 'Thu hồi quyền'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  // Responsive layout utilities
  const getGridCols = () => {
    if (width < 640) return 'grid-cols-1';
    if (width < 1024) return 'grid-cols-2';
    if (width < 1280) return 'grid-cols-3';
    return 'grid-cols-4';
  };

  return (
    <div className="space-y-6" role="main">
      {/* Responsive sidebar toggle for mobile */}
      {breakpoint === 'xs' && (
        <div className="sticky top-16 z-20 bg-[#FBF9F5] dark:bg-[#141210] border-b border-stone-200 dark:border-stone-800 p-3">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {['dashboard', 'tree', 'directory', 'ancestral_hall', 'rituals', 'proposals', 'heritage', 'settings'].map((tab) => (
              <button
                key={tab}
                onClick={() => onJumpToTab(tab as any)}
                className="px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap"
              >
                {UI_LABELS[language].nav[tab as keyof typeof UI_LABELS['vi']['nav']]}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* Top Role & Mode Overview Banner */}
      <section className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/60 dark:bg-[#1E1B18] rounded-lg p-5 sm:p-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{clanProfile?.shortName || familyName}</span>
              {clanProfile?.originRegion && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{clanProfile.originRegion}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="text-[#991B1B] dark:text-red-400 font-semibold">
                {scopeMode === 'public'
                  ? 'Chế độ Public'
                  : scopeMode === 'member'
                  ? 'Chế độ Thành viên'
                  : `Quản trị · ${perms.label}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Giao diện: {densityMode === 'simple' ? 'Đơn giản' : 'Chuyên nghiệp'}
              </span>
              {firestoreConnected !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    {firestoreConnected ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>Firestore sẵn sàng</span>
                      </>
                    ) : (
                      <span>Chế độ ngoại tuyến cục bộ</span>
                    )}
                  </span>
                </>
              )}
            </div>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
              {language === 'en'
                ? 'Genealogy Operations & Heritage Dashboard'
                : `Bảng Tổng Quan Gia Phả ${clanProfile?.displayName || 'Dòng Họ Đỗ Tự Huy'}`}
            </h1>
            <p className="text-sm text-stone-700 dark:text-stone-300 max-w-3xl">
              {scopeMode === 'public'
                ? (clanProfile?.description ||
                  'Tra cứu thông tin truyền thống, lịch sử chi phái, sự kiện công khai và vị trí Từ đường. Thông tin cá nhân nhạy cảm của người còn sống được ẩn theo chuẩn bảo mật.')
                : scopeMode === 'member'
                ? 'Theo dõi hồ sơ gia đình, lịch giỗ âm lịch sắp tới, nhật ký dâng hương, đề xuất cập nhật phả hệ và đồng bộ ngoại tuyến hai chiều.'
                : 'Trung tâm điều hành dòng họ: giám sát chỉ số thực, xét duyệt đề xuất, đối soát quỹ minh bạch, nhật ký kiểm toán, xử lý xung đột đồng bộ và phân quyền P0/P1/P2.'}
            </p>
            {(clanProfile?.ancestralHallAddress || clanProfile?.anniversaryDateText) && (
              <div className="text-xs text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                {clanProfile?.branchLabel && (
                  <span className="font-medium text-stone-800 dark:text-stone-200">
                    {clanProfile.branchLabel}
                  </span>
                )}
                {clanProfile?.ancestralHallAddress && (
                  <span>Từ đường: {clanProfile.ancestralHallAddress}</span>
                )}
                {clanProfile?.anniversaryDateText && (
                  <span>Giỗ Tổ: {clanProfile.anniversaryDateText}</span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {authSession.status !== 'authenticated' && (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Đăng nhập Google</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onJumpToTab('tree')}
              className="px-3.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Xem Phả Đồ</span>
            </button>
            <button
              type="button"
              onClick={onQuickShare}
              className="px-3.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>Chia sẻ nhanh</span>
            </button>
          </div>
        </div>

        {authSession.status === 'revoked' && (
          <div
            role="alert"
            className="p-3.5 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs text-red-900 dark:text-red-200 font-medium"
          >
            Tài khoản này đã bị Quản trị viên thu hồi quyền truy cập. Phiên làm việc đã chuyển về chế độ Public và dữ liệu nhạy cảm lưu trên máy đã được xóa sạch.
          </div>
        )}
      </section>

      {/* Dynamic Role-Scoped & Order-Configurable Widgets */}
      <div className="space-y-6">{visibleWidgets.map((w) => renderWidget(w))}</div>
    </div>
  );
};
