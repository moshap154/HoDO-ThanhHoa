import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { Header, type NavTab } from './components/Header';
import { SkipToContent } from './components/ui/Accessibility';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { DashboardPage } from './components/DashboardPage';
import { TreeExplorer } from './components/TreeExplorer';
import { MemberDirectory } from './components/MemberDirectory';
import { ProfileDrawer } from './components/ProfileDrawer';
import { ProposalCenter, ProposalModal } from './components/ProposalCenter';
import { RitualsAndEvents } from './components/RitualsAndEvents';
import { AncestralHallArena } from './components/AncestralHallArena';
import { HeritageAndImport } from './components/HeritageAndImport';
import { SystemSettingsPage } from './components/SystemSettingsPage';
import { ReviewOverlay } from './components/ReviewOverlay';
import { ResponsiveTester } from './components/ResponsiveTester';
import { AdminReviewManagementPage } from './pages/AdminReviewManagementPage';
import { ConflictResolutionModal } from './components/ConflictResolutionModal';
import { QuickSearchModal } from './components/QuickSearchModal';
import { KinshipModal } from './components/KinshipModal';
import { PrintPosterModal } from './components/PrintPosterModal';
import {
  DEFAULT_MEMBER_WALLET,
  DEFAULT_SYSTEM_SETTINGS,
  DEFAULT_UI_PREFERENCES,
  INITIAL_AUDIT_LOGS,
  INITIAL_PROPOSALS,
  SAMPLE_CAMPAIGNS,
  SAMPLE_CONTRIBUTIONS,
  SAMPLE_EVENTS,
  SAMPLE_HERITAGE_ASSETS,
  SAMPLE_MAP_LOCATIONS,
  SAMPLE_MY_MAP_CONFIGS,
  SAMPLE_PLACED_OFFERINGS,
  SAMPLE_TRIBUTES,
} from './data/seedData';
import type {
  AppLanguage,
  AuditLogEntry,
  AuthSessionState,
  AutoOfferingRule,
  ClanEvent,
  ClanMyMapConfig,
  ClanUnit,
  ContactChannels,
  DashboardRoleConfig,
  EventComment,
  FontScalePreset,
  FundCampaign,
  FundContribution,
  GeoLayerKey,
  GeoPointInfo,
  HallPlacementSlot,
  HeritageAsset,
  IncenseTribute,
  MapLocationItem,
  MemberWallet,
  NotificationDispatchLogItem,
  OfferingItem,
  OfferingPaymentMethod,
  OfflineQueueItem,
  ParsedClanDataset,
  PlacedHallOffering,
  PrivacyLevel,
  Proposal,
  ProposalType,
  RawClanExport,
  RevisionEntry,
  RoleId,
  StagedImportCandidate,
  SystemSettings,
  UiDensityMode,
  UiPreferences,
  UserRoleDirectoryEntry,
} from './types/genealogy';
import {
  buyOfferingToInventory,
  confirmPendingBankTopupTransaction,
  executeAutoOfferingForCheckedEvents,
  placeInventoryOfferingAtSlot,
  purchaseAndPlaceOffering,
  topUpMemberWallet,
} from './utils/ancestralHallOfferings';
import {
  parseRawClanJson,
  rebuildDatasetFromUnits,
} from './utils/genealogyParser';
import type { LineagePaletteId } from './utils/mindmapLayout';
import { parseLunarDayMonth } from './utils/notificationWorkflow';
import {
  applyProposalToUnits,
  canReviewBranch,
  ROLE_PERMISSIONS,
} from './utils/rbacAndState';
import {
  getFirebaseServices,
  testFirestoreConnection,
} from './utils/firebaseClient';
import {
  DEFAULT_CLAN_PROFILE,
  formatClanDocumentTitle,
  resolveClanProfile,
} from './utils/clanProfile';
import {
  downloadClanExportPng,
  downloadClanExportSvg,
  type ClanExportActions,
} from './utils/clanExport';
import {
  createEventCommentInFirestore,
  listMyMapConfigsFromFirestore,
  listUserRolesForAdmin,
  loadOrBootstrapUserRole,
  migrateClanSeedToFirestore,
  reconcileFundTxInFirestore,
  recordBankTopupToFirestore,
  reviewProposalWithBatch,
  saveClanProfileToFirestore,
  saveDashboardConfigToFirestore,
  saveMapLocationToFirestore,
  saveMyMapConfigToFirestore,
  submitProposalToFirestore,
  subscribeToClanProfile,
  subscribeToDashboardConfig,
  updateTributeModerationInFirestore,
  updateUserRoleByAdmin,
} from './utils/firestoreSyncService';
import {
  kmlCandidateToMapLocationDraft,
  type KmlStagingCandidate,
} from './utils/googleMyMapsKml';
import {
  DEFAULT_DASHBOARD_CONFIG,
  filterUnitByRoleAndMatrix,
  UI_LABELS,
} from './utils/p0p1p2AndDashboard';
import {
  createRevisionRecord,
  evaluateOutboxAgainstServer,
  filterMapLocationsForRole,
  LOCAL_STORAGE_KEY,
  loadLocalSyncSnapshot,
  purgeSensitiveLocalCache,
  restoreUnitFromRevision,
  sanitizeWorkspaceForLocalCache,
  saveLocalSyncSnapshot,
} from './utils/syncEngine';

const SEED_JSON_PATH = '/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json';

interface PersistedWorkspaceState {
  dataset: ParsedClanDataset;
  proposals: Proposal[];
  auditLogs: AuditLogEntry[];
  events: ClanEvent[];
  eventComments: EventComment[];
  tributes: IncenseTribute[];
  campaigns: FundCampaign[];
  contributions: FundContribution[];
  assets: HeritageAsset[];
  mapLocations: MapLocationItem[];
  locationDrafts?: MapLocationItem[];
  myMapConfigs?: ClanMyMapConfig[];
  offlineQueue: OfflineQueueItem[];
  revisions: RevisionEntry[];
  dashboardConfig: DashboardRoleConfig;
  prefs: UiPreferences;
  systemSettings?: SystemSettings;
  dispatchLogs?: NotificationDispatchLogItem[];
  wallet?: MemberWallet;
  placedOfferings?: PlacedHallOffering[];
}

const INITIAL_GUEST_SESSION: AuthSessionState = {
  status: 'public',
  uid: null,
  email: null,
  displayName: null,
  emailVerified: false,
  role: 'guest',
  branchScope: '',
  revoked: false,
  sessionNonce: 0,
  previewRoleOverride: null,
};

export function App() {
  const [state, setState] = useState<PersistedWorkspaceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [authSession, setAuthSession] = useState<AuthSessionState>(INITIAL_GUEST_SESSION);
  const [firestoreConnected, setFirestoreConnected] = useState<boolean | null>(null);
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Dashboard ("Tổng quan") is the default first landing page
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);
  const [highlightedUnitUid, setHighlightedUnitUid] = useState<string | null>(null);
  const [flyToRequest, setFlyToRequest] = useState<{ uid: string; seq: number } | null>(null);
  const [lineagePalette, setLineagePalette] = useState<LineagePaletteId>('amber-teal');
  const [focusMode, setFocusMode] = useState<'all' | 'ancestors' | 'descendants'>('all');
  const [focusUnitUid, setFocusUnitUid] = useState<string | null>(null);

  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [proposalTargetUid, setProposalTargetUid] = useState<string | null>(null);
  const [proposalMode, setProposalMode] = useState<ProposalType>('edit_profile');

  const [activeConflictItem, setActiveConflictItem] = useState<OfflineQueueItem | null>(null);

  const [incensePreselectUid, setIncensePreselectUid] = useState<string | null>(null);
  const [focusedMapUnitUid, setFocusedMapUnitUid] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [qrDeepLinkHandled, setQrDeepLinkHandled] = useState(false);

  const prevEffectiveOfflineRef = useRef<boolean | null>(null);
  const prevAuthUidRef = useRef<string | null>(null);
  const treeExportHandlersRef = useRef<ClanExportActions | null>(null);
  const handleRegisterExportHandlers = useCallback((actions: ClanExportActions | null) => {
    treeExportHandlersRef.current = actions;
  }, []);
  const [reviewSubmissions, setReviewSubmissions] = useState<any[]>([]);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [kinshipOpen, setKinshipOpen] = useState(false);
  const [kinshipInitialAUid, setKinshipInitialAUid] = useState<string | null>(null);
  const [printPosterOpen, setPrintPosterOpen] = useState(false);
  const [dynamicRootUid, setDynamicRootUid] = useState<string | null>(null);
  const [kinshipPathUids, setKinshipPathUids] = useState<Set<string>>(new Set());

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const showNotice = useCallback((msg: string) => {
    setBannerMessage(msg);
    setTimeout(() => {
      setBannerMessage((curr) => (curr === msg ? null : curr));
    }, 5500);
  }, []);

  const triggerFlyToUnit = useCallback((uid: string) => {
    setFlyToRequest((prev) => ({ uid, seq: (prev?.seq || 0) + 1 }));
  }, []);

  const initializeFromSeedFile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(SEED_JSON_PATH);
      if (!response.ok) {
        throw new Error(`Không thể tải tệp dữ liệu gia phả (${response.status})`);
      }
      const raw = (await response.json()) as RawClanExport;
      const parsed = parseRawClanJson(raw);

      const freshState: PersistedWorkspaceState = {
        dataset: parsed,
        proposals: INITIAL_PROPOSALS,
        auditLogs: INITIAL_AUDIT_LOGS,
        events: SAMPLE_EVENTS,
        eventComments: [],
        tributes: SAMPLE_TRIBUTES,
        campaigns: SAMPLE_CAMPAIGNS,
        contributions: SAMPLE_CONTRIBUTIONS,
        assets: SAMPLE_HERITAGE_ASSETS,
        mapLocations: SAMPLE_MAP_LOCATIONS,
        locationDrafts: [],
        myMapConfigs: SAMPLE_MY_MAP_CONFIGS,
        offlineQueue: [],
        revisions: [],
        dashboardConfig: DEFAULT_DASHBOARD_CONFIG,
        prefs: {
          ...DEFAULT_UI_PREFERENCES,
          activeRole: 'guest',
          activeUserName: 'Khách (Public)',
          uiDensityMode: 'pro',
          fontScale: 'md',
          language: 'vi',
        },
        systemSettings: DEFAULT_SYSTEM_SETTINGS,
        dispatchLogs: [],
        wallet: DEFAULT_MEMBER_WALLET,
        placedOfferings: SAMPLE_PLACED_OFFERINGS,
      };
      setState(freshState);
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(
          sanitizeWorkspaceForLocalCache(freshState, { effectiveRole: 'guest' })
        )
      );
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Lỗi không xác định khi bóc tách dữ liệu gia phả.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load workspace from localStorage or seed file
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PersistedWorkspaceState;
        if (parsed?.dataset?.units?.length > 0) {
          const existingMapLocs = Array.isArray(parsed.mapLocations) ? parsed.mapLocations : [];
          const mergedMapLocs: MapLocationItem[] = existingMapLocs.map((loc) => {
            const sampleMatch = SAMPLE_MAP_LOCATIONS.find((s) => s.id === loc.id);
            if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
              if (loc.isSamplePlaceholder && !loc.updatedAt && sampleMatch) {
                return { ...loc, privacy: sampleMatch.privacy };
              }
              return loc;
            }
            return sampleMatch
              ? {
                  ...sampleMatch,
                  ...loc,
                  lat: sampleMatch.lat,
                  lng: sampleMatch.lng,
                  provinceName: loc.provinceName || sampleMatch.provinceName,
                  localPlot: loc.localPlot || sampleMatch.localPlot,
                }
              : loc;
          });
          for (const sampleLoc of SAMPLE_MAP_LOCATIONS) {
            if (!mergedMapLocs.some((m) => m.id === sampleLoc.id)) {
              mergedMapLocs.push(sampleLoc);
            }
          }
          setState({
            ...parsed,
            eventComments: Array.isArray(parsed.eventComments) ? parsed.eventComments : [],
            revisions: Array.isArray(parsed.revisions) ? parsed.revisions : [],
            dashboardConfig: parsed.dashboardConfig?.widgets?.length
              ? parsed.dashboardConfig
              : DEFAULT_DASHBOARD_CONFIG,
            mapLocations: mergedMapLocs,
            locationDrafts: Array.isArray(parsed.locationDrafts) ? parsed.locationDrafts : [],
            myMapConfigs:
              Array.isArray(parsed.myMapConfigs) && parsed.myMapConfigs.length > 0
                ? parsed.myMapConfigs
                : SAMPLE_MY_MAP_CONFIGS,
            systemSettings: {
              ...DEFAULT_SYSTEM_SETTINGS,
              ...(parsed.systemSettings || {}),
              clanProfile: resolveClanProfile(parsed.systemSettings),
            },
            dispatchLogs: parsed.dispatchLogs || [],
            wallet: parsed.wallet || DEFAULT_MEMBER_WALLET,
            placedOfferings: parsed.placedOfferings || SAMPLE_PLACED_OFFERINGS,
          });
          setLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to fresh seed initialization if localStorage is corrupted
    }
    void initializeFromSeedFile();
  }, [initializeFromSeedFile]);

  // Listen to browser online/offline transitions
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Firebase Auth & Firestore connectivity + Global Dashboard config subscription
  useEffect(() => {
    let unsubAuth: (() => void) | undefined;
    let unsubConfig: (() => void) | undefined;
    let unsubClanProfile: (() => void) | undefined;

    try {
      const { auth } = getFirebaseServices();

      void testFirestoreConnection().then((res) => {
        setFirestoreConnected(res.reachable);
      });

      unsubAuth = onAuthStateChanged(auth, async (user) => {
        if (!user) {
          const oldUid = prevAuthUidRef.current;
          prevAuthUidRef.current = null;
          if (oldUid) {
            void purgeSensitiveLocalCache(oldUid);
            setState((prev) =>
              prev
                ? sanitizeWorkspaceForLocalCache(prev, { effectiveRole: 'guest' })
                : prev
            );
          }
          setAuthSession(INITIAL_GUEST_SESSION);
          return;
        }

        try {
          const loaded = await loadOrBootstrapUserRole(user);
          if (loaded.status === 'revoked' || loaded.revoked) {
            await purgeSensitiveLocalCache(user.uid);
            setState((prev) =>
              prev
                ? sanitizeWorkspaceForLocalCache(prev, { effectiveRole: 'guest' })
                : prev
            );
            await signOut(auth);
            setAuthSession({
              ...loaded,
              status: 'revoked',
              role: 'guest',
              previewRoleOverride: null,
            });
            showNotice(
              'Tài khoản của bạn đã bị quản trị viên thu hồi quyền truy cập. Bộ nhớ tạm trên thiết bị đã được xóa.'
            );
            return;
          }

          const isFreshSignIn = prevAuthUidRef.current !== user.uid;
          prevAuthUidRef.current = user.uid;
          setAuthSession({ ...loaded, previewRoleOverride: null });

          // Restore per-UID offline snapshot if any pending items exist for this account
          const snap = await loadLocalSyncSnapshot(user.uid);
          if (snap) {
            setState((prev) => {
              if (!prev) return prev;
              const existingIds = new Set(prev.offlineQueue.map((q) => q.id));
              const mergedQueue = [
                ...snap.offlineQueue.filter((q) => !existingIds.has(q.id)),
                ...prev.offlineQueue,
              ];
              return {
                ...prev,
                offlineQueue: mergedQueue,
                myMapConfigs:
                  snap.myMapConfigs && snap.myMapConfigs.length > 0
                    ? snap.myMapConfigs
                    : prev.myMapConfigs,
              };
            });
          }

          void listMyMapConfigsFromFirestore()
            .then((remoteConfigs) => {
              if (remoteConfigs.length === 0) return;
              setState((prev) => {
                if (!prev) return prev;
                const byId = new Map((prev.myMapConfigs || SAMPLE_MY_MAP_CONFIGS).map((c) => [c.id, c]));
                for (const rc of remoteConfigs) {
                  byId.set(rc.id, rc);
                }
                return { ...prev, myMapConfigs: Array.from(byId.values()) };
              });
            })
            .catch(() => {});

          if (isFreshSignIn) {
            // Post-login default page is Dashboard ("Tổng quan")
            setActiveTab('dashboard');
            showNotice(
              `Đã đăng nhập: ${loaded.displayName || loaded.email} (${ROLE_PERMISSIONS[loaded.role].label}).`
            );
          }
        } catch {
          setAuthSession({
            status: 'authenticated',
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email || 'Thành viên',
            emailVerified: user.emailVerified,
            role: 'member',
            branchScope: '',
            revoked: false,
            sessionNonce: 1,
            previewRoleOverride: null,
          });
        }
      });

      unsubConfig = subscribeToDashboardConfig((remoteConfig) => {
        if (!remoteConfig || !Array.isArray(remoteConfig.widgets)) return;
        const rawRec = remoteConfig as unknown as Record<string, unknown>;
        const accessMatrix = remoteConfig.accessMatrix || {
          p0Roles: Array.isArray(rawRec.p0Roles)
            ? (rawRec.p0Roles as RoleId[])
            : DEFAULT_DASHBOARD_CONFIG.accessMatrix.p0Roles,
          p1Roles: Array.isArray(rawRec.p1Roles)
            ? (rawRec.p1Roles as RoleId[])
            : DEFAULT_DASHBOARD_CONFIG.accessMatrix.p1Roles,
          p2Roles: Array.isArray(rawRec.p2Roles)
            ? (rawRec.p2Roles as RoleId[])
            : DEFAULT_DASHBOARD_CONFIG.accessMatrix.p2Roles,
        };
        setState((prev) =>
          prev
            ? {
                ...prev,
                dashboardConfig: {
                  ...DEFAULT_DASHBOARD_CONFIG,
                  ...remoteConfig,
                  accessMatrix,
                },
              }
            : prev
        );
      });
      unsubClanProfile = subscribeToClanProfile((remoteProfile) => {
        if (!remoteProfile) return;
        const resolved = resolveClanProfile({ clanProfile: remoteProfile });
        setState((prev) =>
          prev
            ? {
                ...prev,
                systemSettings: {
                  ...(prev.systemSettings || DEFAULT_SYSTEM_SETTINGS),
                  clanDisplayName: resolved.displayName,
                  clanProfile: resolved,
                },
              }
            : prev
        );
      });
    } catch {
      setFirestoreConnected(false);
    }

    return () => {
      unsubAuth?.();
      unsubConfig?.();
      unsubClanProfile?.();
    };
  }, [showNotice]);

  // Sync theme, accessibility, font scale & language on documentElement
  useEffect(() => {
    if (!state) return;
    const root = document.documentElement;
    const fontScale: FontScalePreset =
      state.prefs.fontScale || (state.prefs.elderMode ? 'lg' : 'md');
    root.classList.toggle('dark', state.prefs.theme === 'dark');
    root.classList.toggle('elder-mode', state.prefs.elderMode);
    root.classList.toggle('high-contrast', state.prefs.highContrast);
    root.classList.toggle('reduced-motion', state.prefs.reducedMotion);
    root.classList.remove('font-scale-sm', 'font-scale-md', 'font-scale-lg');
    root.classList.add(`font-scale-${fontScale}`);
    root.lang = state.prefs.language || 'vi';
  }, [state?.prefs]);

  const clanProfile = useMemo(
    () => resolveClanProfile(state?.systemSettings),
    [state?.systemSettings]
  );

  useEffect(() => {
    document.title = formatClanDocumentTitle(clanProfile);
  }, [clanProfile]);

  // Open member profile directly when scanned via personal QR code (?uid=...)
  useEffect(() => {
    if (!state || qrDeepLinkHandled) return;
    setQrDeepLinkHandled(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const uidParam = params.get('uid');
      if (uidParam && state.dataset.units.some((u) => u.uid === uidParam)) {
        setSelectedUnitUid(uidParam);
      }
    } catch {
      // Ignore malformed query string
    }
  }, [state, qrDeepLinkHandled]);

  // Compute server-verified effectiveRole (NEVER client-escalatable)
  const isTrueAdmin =
    authSession.status === 'authenticated' &&
    (authSession.role === 'clan_admin' || authSession.role === 'super_admin');

  const effectiveRole: RoleId = useMemo(() => {
    if (authSession.status !== 'authenticated') return 'guest';
    if (isTrueAdmin && authSession.previewRoleOverride) {
      return authSession.previewRoleOverride === 'public' ? 'guest' : 'member';
    }
    return authSession.role;
  }, [authSession, isTrueAdmin]);

  const effectivePrefs: UiPreferences = useMemo(() => {
    const base = state?.prefs || DEFAULT_UI_PREFERENCES;
    return {
      ...base,
      activeRole: effectiveRole,
      activeUserName:
        authSession.status === 'authenticated'
          ? authSession.displayName || authSession.email || base.activeUserName
          : 'Khách (Public)',
      activeBranchScope: authSession.branchScope || base.activeBranchScope,
      uiDensityMode: base.uiDensityMode || (base.elderMode ? 'simple' : 'pro'),
      fontScale: base.fontScale || (base.elderMode ? 'lg' : 'md'),
      language: base.language || 'vi',
    };
  }, [state?.prefs, effectiveRole, authSession]);

  const isOfflineEffective = Boolean(!browserOnline || state?.prefs.isOfflineSimulated);

  // Two-way Outbox Sync with Field-Level Conflict Detection (blocks silent overwrite on P0/gravesite/financial)
  const handleSyncOfflineQueue = useCallback(() => {
    if (isOfflineEffective) {
      showNotice('Thiết bị đang ngoại tuyến. Hãy khôi phục kết nối trước khi đồng bộ.');
      return;
    }

    let summaryToast = 'Không có thao tác nào đang chờ đồng bộ.';
    let firstConflict: OfflineQueueItem | null = null;

    setState((prev) => {
      if (!prev) return prev;
      const pendingBefore = prev.offlineQueue.filter((q) => q.status === 'pending');
      if (pendingBefore.length === 0) return prev;

      const evalResult = evaluateOutboxAgainstServer(
        prev.offlineQueue,
        prev.dataset.units,
        prev.mapLocations
      );

      const addedProposals: Proposal[] = [];
      const addedTributes: IncenseTribute[] = [];
      let nextMapLocations = [...prev.mapLocations];
      let nextUnits = [...prev.dataset.units];
      const newRevisions: RevisionEntry[] = [];
      const newAuditLogs: AuditLogEntry[] = [];

      for (const qItem of prev.offlineQueue) {
        if (!evalResult.syncedIds.includes(qItem.id)) continue;

        if (qItem.actionType === 'proposal') {
          const prop = qItem.payload as Proposal;
          addedProposals.push(prop);
          if (authSession.status === 'authenticated' && authSession.uid) {
            void submitProposalToFirestore(prop, authSession.uid).catch(() => {});
          }
        } else if (qItem.actionType === 'tribute') {
          addedTributes.push(qItem.payload as IncenseTribute);
        } else if (qItem.actionType === 'map_location') {
          const locPayload = qItem.payload as MapLocationItem;
          const existingLoc = nextMapLocations.find((m) => m.id === locPayload.id);
          const nextVer = (existingLoc?.version ?? 1) + (existingLoc ? 1 : 0);
          const stampedLoc: MapLocationItem = {
            ...locPayload,
            version: nextVer,
            updatedAt: new Date().toISOString(),
          };
          nextMapLocations = [
            stampedLoc,
            ...nextMapLocations.filter((m) => m.id !== stampedLoc.id),
          ];
          newRevisions.push(
            createRevisionRecord({
              entityType: 'map_location',
              entityId: stampedLoc.id,
              branchId: stampedLoc.branchId || 'all',
              nextVersion: nextVer,
              beforeSnapshot: existingLoc ? (existingLoc as unknown as Record<string, unknown>) : {},
              afterSnapshot: stampedLoc as unknown as Record<string, unknown>,
              changedBy: effectivePrefs.activeUserName,
              changedUid: authSession.uid || 'local_sync',
              reason: qItem.summary,
            })
          );
          newAuditLogs.push({
            id: `aud_mapsync_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            timestamp: new Date().toISOString(),
            actor: effectivePrefs.activeUserName,
            actorRole: effectiveRole,
            action: existingLoc ? 'MAP_LOCATION_UPDATED' : 'MAP_LOCATION_ADDED',
            targetUid: stampedLoc.linkedUnitUid || stampedLoc.id,
            summary: `Đồng bộ vị trí bản đồ ngoại tuyến: ${stampedLoc.title}`,
          });
          if (authSession.status === 'authenticated' && authSession.uid) {
            void saveMapLocationToFirestore({
              location: stampedLoc,
              actorUid: authSession.uid,
              actorRole: effectiveRole,
            }).catch(() => {});
          }
        } else if (qItem.actionType === 'profile_edit' && qItem.targetEntityId) {
          const patch = (qItem.payload as { patch?: Partial<ClanUnit> })?.patch;
          const target = nextUnits.find((u) => u.uid === qItem.targetEntityId);
          if (patch && target) {
            const nextVer = (target.version ?? 1) + 1;
            const beforeSnap: Record<string, unknown> = {};
            for (const key of Object.keys(patch)) {
              beforeSnap[key] = (target as unknown as Record<string, unknown>)[key];
            }
            nextUnits = nextUnits.map((u) =>
              u.uid === target.uid
                ? {
                    ...u,
                    ...patch,
                    version: nextVer,
                    updatedAt: new Date().toISOString(),
                    updatedBy: effectivePrefs.activeUserName,
                  }
                : u
            );
            newRevisions.push(
              createRevisionRecord({
                entityType: 'member_unit',
                entityId: target.uid,
                branchId: target.branchId,
                nextVersion: nextVer,
                beforeSnapshot: beforeSnap,
                afterSnapshot: patch as Record<string, unknown>,
                changedBy: effectivePrefs.activeUserName,
                changedUid: authSession.uid || 'local_sync',
                reason: qItem.summary,
              })
            );
            newAuditLogs.push({
              id: `aud_sync_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              timestamp: new Date().toISOString(),
              actor: effectivePrefs.activeUserName,
              actorRole: effectiveRole,
              action: 'OFFLINE_SYNC_APPLIED',
              targetUid: target.uid,
              summary: `Đồng bộ chỉnh sửa ngoại tuyến: ${qItem.summary}`,
            });
          }
        }
      }

      if (evalResult.conflictItems.length > 0) {
        firstConflict = evalResult.conflictItems[0];
        summaryToast = `Đã đồng bộ ${evalResult.syncedIds.length} mục; phát hiện ${evalResult.conflictItems.length} xung đột cần bạn xác nhận (không tự ý ghi đè).`;
      } else {
        summaryToast = `Đã đồng bộ thành công ${evalResult.syncedIds.length} thao tác ngoại tuyến lên hệ thống.`;
      }

      const nextDataset =
        newRevisions.some((r) => r.entityType === 'member_unit')
          ? rebuildDatasetFromUnits(prev.dataset, nextUnits)
          : prev.dataset;

      return {
        ...prev,
        dataset: nextDataset,
        proposals: [...addedProposals, ...prev.proposals],
        tributes: [...addedTributes, ...prev.tributes],
        mapLocations: nextMapLocations,
        revisions: [...newRevisions, ...prev.revisions],
        auditLogs: [...newAuditLogs, ...prev.auditLogs],
        offlineQueue: evalResult.remainingQueue,
        prefs: {
          ...prev.prefs,
          lastSyncedAt: new Date().toISOString(),
        },
      };
    });

    showNotice(summaryToast);
    if (firstConflict) {
      setActiveConflictItem(firstConflict);
    }
  }, [
    isOfflineEffective,
    authSession.status,
    authSession.uid,
    effectivePrefs.activeUserName,
    effectiveRole,
    showNotice,
  ]);

  // Auto-sync automatically when returning online with pending Outbox items
  useEffect(() => {
    if (!state) return;
    const prevOffline = prevEffectiveOfflineRef.current;
    prevEffectiveOfflineRef.current = isOfflineEffective;
    if (
      prevOffline === true &&
      !isOfflineEffective &&
      state.offlineQueue.some((q) => q.status === 'pending')
    ) {
      handleSyncOfflineQueue();
    }
  }, [isOfflineEffective, state, handleSyncOfflineQueue]);

  // Scoped units & map locations respecting P0/P1/P2 matrix & Public PII redaction
  const scopedUnits = useMemo(() => {
    if (!state) return [];
    const matrix = state.dashboardConfig.accessMatrix;
    return state.dataset.units.map((u) =>
      filterUnitByRoleAndMatrix(
        u,
        effectiveRole,
        matrix,
        Boolean(authSession.linkedUnitUid && authSession.linkedUnitUid === u.uid)
      )
    );
  }, [state, effectiveRole, authSession.linkedUnitUid]);

  const scopedDataset = useMemo<ParsedClanDataset | null>(() => {
    if (!state) return null;
    return {
      ...state.dataset,
      units: scopedUnits,
    };
  }, [state, scopedUnits]);

  const scopedMapLocations = useMemo(() => {
    if (!state) return [];
    return filterMapLocationsForRole(state.mapLocations, {
      effectiveRole,
      linkedUnitUid: authSession.linkedUnitUid,
      uid: authSession.uid,
      branchScope: effectivePrefs.activeBranchScope,
    });
  }, [state, effectiveRole, authSession.linkedUnitUid, authSession.uid, effectivePrefs.activeBranchScope]);

  // Persist role-sanitized workspace to localStorage + per-UID IndexedDB snapshot
  useEffect(() => {
    if (!state) return;
    const sanitized = sanitizeWorkspaceForLocalCache(state, {
      effectiveRole,
      linkedUnitUid: authSession.linkedUnitUid,
      uid: authSession.uid,
      branchScope: effectivePrefs.activeBranchScope,
    });
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota errors cleanly
    }

    if (authSession.status === 'authenticated' && authSession.uid) {
      void saveLocalSyncSnapshot({
        uid: authSession.uid,
        updatedAt: new Date().toISOString(),
        units: scopedUnits,
        mapLocations: scopedMapLocations,
        myMapConfigs: sanitized.myMapConfigs,
        offlineQueue: state.offlineQueue,
        revisions: state.revisions,
      });
    }
  }, [
    state,
    effectiveRole,
    authSession.status,
    authSession.uid,
    authSession.linkedUnitUid,
    effectivePrefs.activeBranchScope,
    scopedUnits,
    scopedMapLocations,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] dark:bg-[#141210] text-stone-900 dark:text-stone-100 p-8 flex items-center justify-center">
        <div className="max-w-md w-full space-y-4 text-center">
          <div className="font-serif-display text-2xl font-semibold">
            Gia Phả Dòng Họ Đỗ Tự Huy
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Đang bóc tách và khởi tạo dữ liệu phả hệ từ tệp gốc...
          </p>
          <div className="space-y-2 pt-2">
            <div className="h-3 bg-stone-200 dark:bg-stone-800 rounded animate-pulse" />
            <div className="h-3 bg-stone-200 dark:bg-stone-800 rounded w-4/5 mx-auto animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !state || !scopedDataset) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] dark:bg-[#141210] text-stone-900 dark:text-stone-100 p-8 flex items-center justify-center">
        <div className="max-w-md w-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4 text-center">
          <h1 className="font-serif-display text-xl font-semibold text-[#991B1B]">
            Không thể khởi tạo dữ liệu gia phả
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {loadError || 'Dữ liệu phả đồ chưa sẵn sàng.'}
          </p>
          <button
            type="button"
            onClick={() => void initializeFromSeedFile()}
            className="px-4 py-2 text-sm font-medium rounded-md bg-[#991B1B] text-white min-h-[40px]"
          >
            Thử bóc tách lại
          </button>
        </div>
      </div>
    );
  }

  const perms = ROLE_PERMISSIONS[effectiveRole];
  const selectedUnit = selectedUnitUid
    ? scopedDataset.units.find((u) => u.uid === selectedUnitUid) || null
    : null;

  const updatePrefs = (patch: Partial<UiPreferences>) => {
    // Strip any attempt to mutate activeRole via client preferences
    const { activeRole: _ignoredRole, ...safePatch } = patch;
    void _ignoredRole;
    setState((prev) =>
      prev ? { ...prev, prefs: { ...prev.prefs, ...safePatch } } : prev
    );
  };

  const handleSignInGoogle = async () => {
    try {
      const { auth, googleProvider } = getFirebaseServices();
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        showNotice('Bạn đã đóng cửa sổ đăng nhập Google.');
        return;
      }
      showNotice(`Không thể đăng nhập Google: ${msg}`);
    }
  };

  const handleSignOut = async () => {
    try {
      const { auth } = getFirebaseServices();
      const uidToPurge = authSession.uid;
      await signOut(auth);
      await purgeSensitiveLocalCache(uidToPurge);
      setState((prev) =>
        prev ? sanitizeWorkspaceForLocalCache(prev, { effectiveRole: 'guest' }) : prev
      );
      setAuthSession(INITIAL_GUEST_SESSION);
      setActiveTab('dashboard');
      showNotice('Đã đăng xuất và xóa bộ nhớ tạm nhạy cảm trên thiết bị.');
    } catch {
      showNotice('Đã chuyển về chế độ Public.');
    }
  };

  const handleSetPreviewMode = (mode: 'public' | 'member' | null) => {
    if (!isTrueAdmin) return;
    setAuthSession((prev) => ({
      ...prev,
      previewRoleOverride: mode,
    }));
    showNotice(
      mode === 'public'
        ? 'Đang xem thử giao diện chế độ Public (chỉ đọc, đã ẩn dữ liệu P2/PII).'
        : mode === 'member'
        ? 'Đang xem thử giao diện chế độ Thành viên (Member).'
        : 'Đã trở về chế độ hiển thị đúng quyền Quản trị.'
    );
  };

  const handleQuickShare = async () => {
    const shareUrl = window.location.href;
    const shareTitle = `${clanProfile.displayName}${clanProfile.originRegion ? ` (${clanProfile.originRegion})` : ''} — Nền tảng Gia Phả Trực Tuyến`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: `Tra cứu phả đồ, lịch giỗ và di sản ${clanProfile.displayName}${clanProfile.originRegion ? ` nguồn gốc ${clanProfile.originRegion}` : ''}.`,
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showNotice('Đã sao chép liên kết chia sẻ gia phả vào bộ nhớ tạm.');
        return;
      }
    } catch {
      // Ignore cancelled native share
    }
    showNotice(`Liên kết chia sẻ: ${shareUrl}`);
  };

  const handleSubmitReview = async (reviewData: any) => {
    try {
      // Generate a unique ID for the review submission
      const reviewId = `rev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create the review submission object
      const newReview: any = {
        id: reviewId,
        submittedAt: new Date(),
        submittedBy: authSession.uid || '',
        submittedByRole: effectiveRole,
        pageUrl: window.location.href,
        position: reviewData.position,
        note: reviewData.note,
        status: 'PENDING' as const,
        priority: reviewData.priority,
        metadata: {
          userAgent: navigator.userAgent,
          viewportSize: {
            width: window.innerWidth,
            height: window.innerHeight,
          },
          timestamp: Date.now(),
        },
      };

      // Add screenshot URL if available
      if (reviewData.screenshotUrl) {
        newReview.screenshotUrl = reviewData.screenshotUrl;
      }

      // Add to state (in a real app, this would be sent to Firestore)
      setReviewSubmissions(prev => [newReview, ...prev]);

      // Show success notification
      showNotice('Đã gửi yêu cầu đánh giá cho admin.');

      // In a real implementation, you would save this to Firestore
      // await firestore.collection('review_submissions').add(newReview);

    } catch (error) {
      console.error('Error submitting review:', error);
      showNotice('Không thể gửi yêu cầu đánh giá. Vui lòng thử lại.');
    }
  };

  const handleExportFullBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      exportedBy: effectivePrefs.activeUserName,
      familyName: state.dataset.familyName,
      dataset: state.dataset,
      events: state.events,
      eventComments: state.eventComments,
      proposals: state.proposals,
      revisions: state.revisions,
      auditLogs: state.auditLogs,
      mapLocations: state.mapLocations,
      dashboardConfig: state.dashboardConfig,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sao_luu_gia_pha_do_tu_huy_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Đã tải xuống tệp sao lưu toàn bộ dữ liệu JSON.');
  };

  const handleSubmitProposal = (
    draft: Omit<Proposal, 'id' | 'submittedAt' | 'status'>
  ) => {
    if (!perms.canSubmitProposal) {
      showNotice('Chế độ Public chỉ xem. Vui lòng đăng nhập để gửi đề xuất chỉnh sửa.');
      return;
    }
    const targetUnit = state.dataset.units.find((u) => u.uid === draft.targetUnitUid);
    const newProposal: Proposal = {
      ...draft,
      submittedBy: effectivePrefs.activeUserName,
      submittedRole: effectiveRole,
      id: `prop_${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: 'pending',
    };

    if (isOfflineEffective) {
      const queueItem: OfflineQueueItem = {
        id: `off_${Date.now()}`,
        createdAt: new Date().toISOString(),
        actionType: 'proposal',
        summary: `Đề xuất (${draft.type}) cho ${draft.targetDisplayName}`,
        status: 'pending',
        payload: newProposal,
        ownerUid: authSession.uid || 'local_device',
        targetEntityType: 'member_unit',
        targetEntityId: draft.targetUnitUid,
        baseVersion: targetUnit?.version ?? 1,
        conflictLocalSnapshot: draft.afterSnapshot as Record<string, unknown>,
      };
      setState((prev) =>
        prev
          ? { ...prev, offlineQueue: [queueItem, ...prev.offlineQueue] }
          : prev
      );
      showNotice(
        'Đang ngoại tuyến: Đề xuất đã được lưu an toàn vào hàng đợi đồng bộ kèm phiên bản gốc.'
      );
      return;
    }

    setState((prev) =>
      prev ? { ...prev, proposals: [newProposal, ...prev.proposals] } : prev
    );
    if (authSession.status === 'authenticated' && authSession.uid) {
      void submitProposalToFirestore(newProposal, authSession.uid).catch(() => {});
    }
    showNotice('Đã gửi bản đề xuất vào hàng đợi kiểm duyệt.');
    setActiveTab('proposals');
  };

  const handleReviewProposal = (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'needs_info',
    reviewNote: string
  ) => {
    const target = state.proposals.find((p) => p.id === proposalId);
    if (!target) return;
    if (
      !perms.canApproveProposal ||
      !canReviewBranch(effectiveRole, effectivePrefs.activeBranchScope, target.branchId)
    ) {
      showNotice('Bạn không có quyền phê duyệt đề xuất ở chi/phạm vi này.');
      return;
    }

    let createdRevision: RevisionEntry | undefined;
    let nextUpdatedUnit: ClanUnit | undefined;
    let approvedMapLoc: MapLocationItem | undefined;
    let createdAudit: AuditLogEntry | undefined;
    let reviewedProposal: Proposal | undefined;

    setState((prev) => {
      if (!prev) return prev;
      const currentTarget = prev.proposals.find((p) => p.id === proposalId);
      if (!currentTarget) return prev;

      const beforeUnit = prev.dataset.units.find(
        (u) => u.uid === currentTarget.targetUnitUid
      );

      const { updatedUnits, updatedProposal, auditEntry } = applyProposalToUnits(
        prev.dataset.units,
        currentTarget,
        effectivePrefs.activeUserName,
        effectiveRole,
        decision,
        reviewNote
      );

      const stampedUnits = updatedUnits.map((u) => {
        if (decision === 'approved' && u.uid === currentTarget.targetUnitUid) {
          const nextVer = (beforeUnit?.version ?? 1) + 1;
          const stamped = {
            ...u,
            version: nextVer,
            updatedAt: new Date().toISOString(),
            updatedBy: effectivePrefs.activeUserName,
          };
          nextUpdatedUnit = stamped;
          return stamped;
        }
        return u;
      });

      let nextMapLocations = prev.mapLocations;
      const draftLoc =
        currentTarget.afterSnapshot?.mapLocationDraft &&
        typeof currentTarget.afterSnapshot.mapLocationDraft === 'object'
          ? (currentTarget.afterSnapshot.mapLocationDraft as MapLocationItem)
          : null;

      if (decision === 'approved' && draftLoc) {
        const existingLoc = prev.mapLocations.find((m) => m.id === draftLoc.id);
        const nextVer = (existingLoc?.version ?? 0) + 1;
        approvedMapLoc = {
          ...draftLoc,
          verificationStatus: 'verified',
          reviewedBy: effectivePrefs.activeUserName,
          reviewedUid: authSession.uid || 'local_reviewer',
          updatedAt: new Date().toISOString(),
          version: nextVer,
        };
        nextMapLocations = [
          approvedMapLoc,
          ...prev.mapLocations.filter((m) => m.id !== approvedMapLoc!.id),
        ];
      }

      if (decision === 'approved' && beforeUnit && nextUpdatedUnit) {
        createdRevision = createRevisionRecord({
          entityType: 'member_unit',
          entityId: beforeUnit.uid,
          branchId: beforeUnit.branchId,
          nextVersion: nextUpdatedUnit.version ?? 2,
          beforeSnapshot: currentTarget.beforeSnapshot as Record<string, unknown>,
          afterSnapshot: currentTarget.afterSnapshot as Record<string, unknown>,
          changedBy: effectivePrefs.activeUserName,
          changedUid: authSession.uid || 'local_reviewer',
          reason: `Duyệt đề xuất (${currentTarget.type}): ${currentTarget.reason}`,
        });
      }

      createdAudit = auditEntry;
      reviewedProposal = updatedProposal;

      const nextDataset = rebuildDatasetFromUnits(prev.dataset, stampedUnits);
      return {
        ...prev,
        dataset: nextDataset,
        mapLocations: nextMapLocations,
        proposals: prev.proposals.map((p) =>
          p.id === proposalId ? updatedProposal : p
        ),
        revisions: createdRevision ? [createdRevision, ...prev.revisions] : prev.revisions,
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });

    if (
      authSession.status === 'authenticated' &&
      authSession.uid &&
      !isOfflineEffective &&
      reviewedProposal &&
      createdAudit
    ) {
      void reviewProposalWithBatch({
        proposal: reviewedProposal,
        decision,
        reviewNote,
        reviewerUid: authSession.uid,
        reviewerName: effectivePrefs.activeUserName,
        reviewerRole: effectiveRole,
        revisionEntry: createdRevision,
        auditEntry: createdAudit,
        updatedUnit: nextUpdatedUnit,
      }).catch(() => {});

      if (approvedMapLoc) {
        void saveMapLocationToFirestore({
          location: approvedMapLoc,
          actorUid: authSession.uid,
          actorRole: effectiveRole,
        }).catch(() => {});
      }
    }

    showNotice(
      decision === 'approved'
        ? 'Đã phê duyệt đề xuất, cập nhật hồ sơ/bản đồ chính thức, lưu lịch sử phiên bản và ghi nhật ký kiểm toán.'
        : 'Đã cập nhật trạng thái xử lý đề xuất.'
    );
  };

  const handleResolveConflict = (
    itemId: string,
    strategy: 'keep_local' | 'keep_server' | 'merge',
    mergedSnapshot?: Record<string, unknown>
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const item = prev.offlineQueue.find((q) => q.id === itemId);
      if (!item) return prev;

      if (strategy === 'keep_server') {
        const auditEntry: AuditLogEntry = {
          id: `aud_conf_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: effectivePrefs.activeUserName,
          actorRole: effectiveRole,
          action: 'CONFLICT_KEEP_SERVER',
          targetUid: item.targetEntityId || item.id,
          summary: `Giải quyết xung đột: Giữ bản trên máy chủ cho "${item.summary}"`,
        };
        return {
          ...prev,
          offlineQueue: prev.offlineQueue.map((q) =>
            q.id === itemId ? { ...q, status: 'synced' } : q
          ),
          auditLogs: [auditEntry, ...prev.auditLogs],
        };
      }

      const chosenPatch =
        strategy === 'merge' && mergedSnapshot
          ? mergedSnapshot
          : item.conflictLocalSnapshot || {};

      let nextUnits = prev.dataset.units;
      let newRevision: RevisionEntry | null = null;
      if (item.targetEntityId) {
        const target = prev.dataset.units.find((u) => u.uid === item.targetEntityId);
        if (target) {
          const nextVer = (target.version ?? 1) + 1;
          const beforeSnap: Record<string, unknown> = {};
          for (const key of Object.keys(chosenPatch)) {
            beforeSnap[key] = (target as unknown as Record<string, unknown>)[key];
          }
          nextUnits = prev.dataset.units.map((u) =>
            u.uid === target.uid
              ? {
                  ...u,
                  ...(chosenPatch as Partial<ClanUnit>),
                  version: nextVer,
                  updatedAt: new Date().toISOString(),
                  updatedBy: effectivePrefs.activeUserName,
                }
              : u
          );
          newRevision = createRevisionRecord({
            entityType: 'member_unit',
            entityId: target.uid,
            branchId: target.branchId,
            nextVersion: nextVer,
            beforeSnapshot: beforeSnap,
            afterSnapshot: chosenPatch,
            changedBy: effectivePrefs.activeUserName,
            changedUid: authSession.uid || 'local_resolver',
            reason: `Giải quyết xung đột (${strategy === 'merge' ? 'trộn từng trường' : 'giữ bản máy'})`,
          });
        }
      }

      const auditEntry: AuditLogEntry = {
        id: `aud_conf_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: effectivePrefs.activeUserName,
        actorRole: effectiveRole,
        action: strategy === 'merge' ? 'CONFLICT_MERGED' : 'CONFLICT_KEEP_LOCAL',
        targetUid: item.targetEntityId || item.id,
        summary: `Giải quyết xung đột (${strategy}) cho "${item.summary}"`,
      };

      return {
        ...prev,
        dataset: rebuildDatasetFromUnits(prev.dataset, nextUnits),
        revisions: newRevision ? [newRevision, ...prev.revisions] : prev.revisions,
        offlineQueue: prev.offlineQueue.map((q) =>
          q.id === itemId ? { ...q, status: 'synced' } : q
        ),
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });
    setActiveConflictItem(null);
    showNotice('Đã giải quyết xung đột phiên bản và lưu vào lịch sử kiểm toán.');
  };

  const handleRestoreRevision = (revision: RevisionEntry) => {
    if (!perms.canApproveProposal && !perms.canEditDirect) {
      showNotice('Chỉ Trưởng chi hoặc Quản trị viên mới được phép khôi phục phiên bản hồ sơ.');
      return;
    }
    const res = restoreUnitFromRevision({
      units: state.dataset.units,
      revision,
      actorName: effectivePrefs.activeUserName,
      actorUid: authSession.uid || 'local_admin',
      actorRole: effectiveRole,
    });
    if (!res) {
      showNotice('Không tìm thấy hồ sơ gốc để khôi phục.');
      return;
    }
    setState((prev) =>
      prev
        ? {
            ...prev,
            dataset: rebuildDatasetFromUnits(prev.dataset, res.updatedUnits),
            revisions: [res.newRevision, ...prev.revisions],
            auditLogs: [res.auditEntry, ...prev.auditLogs],
          }
        : prev
    );
    showNotice(`Đã khôi phục hồ sơ về phiên bản v${revision.version}.`);
  };

  const handleRsvpEvent = (
    eventId: string,
    status: 'going' | 'declined' | 'unsure'
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        events: prev.events.map((ev) => {
          if (ev.id !== eventId) return ev;
          const prevStatus = ev.userRsvp;
          let rsvpGoing = ev.rsvpGoing;
          let rsvpDeclined = ev.rsvpDeclined;
          let rsvpUnsure = ev.rsvpUnsure;

          if (prevStatus === 'going') rsvpGoing = Math.max(0, rsvpGoing - 1);
          if (prevStatus === 'declined') rsvpDeclined = Math.max(0, rsvpDeclined - 1);
          if (prevStatus === 'unsure') rsvpUnsure = Math.max(0, rsvpUnsure - 1);

          if (status === 'going') rsvpGoing += 1;
          if (status === 'declined') rsvpDeclined += 1;
          if (status === 'unsure') rsvpUnsure += 1;

          return {
            ...ev,
            rsvpGoing,
            rsvpDeclined,
            rsvpUnsure,
            userRsvp: status,
          };
        }),
      };
    });
  };

  const handleCreateEvent = (
    draft: Omit<ClanEvent, 'id' | 'rsvpGoing' | 'rsvpDeclined' | 'rsvpUnsure'>
  ) => {
    if (!perms.canApproveProposal) {
      showNotice('Chỉ Trưởng chi hoặc Quản trị dòng họ mới có quyền tạo sự kiện chính thức.');
      return;
    }
    const newEvent: ClanEvent = {
      ...draft,
      id: `ev_${Date.now()}`,
      rsvpGoing: 1,
      rsvpDeclined: 0,
      rsvpUnsure: 0,
      userRsvp: 'going',
    };
    const auditEntry: AuditLogEntry = {
      id: `aud_ev_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: effectivePrefs.activeUserName,
      actorRole: effectiveRole,
      action: 'CREATE_CLAN_EVENT',
      targetUid: newEvent.id,
      summary: `Tạo sự kiện/ngày giỗ mới: ${newEvent.title}`,
    };
    setState((prev) =>
      prev
        ? {
            ...prev,
            events: [newEvent, ...prev.events],
            auditLogs: [auditEntry, ...prev.auditLogs],
          }
        : prev
    );
    showNotice(`Đã tạo sự kiện "${newEvent.title}" vào lịch dòng họ.`);
  };

  const handleAddEventComment = (eventId: string, content: string) => {
    if (effectiveRole === 'guest') {
      showNotice('Vui lòng đăng nhập để bình luận trong sự kiện.');
      return;
    }
    const newComment: EventComment = {
      id: `cmt_${Date.now()}`,
      eventId,
      authorUid: authSession.uid || 'local_member',
      authorName: effectivePrefs.activeUserName,
      content: content.trim(),
      moderationStatus: perms.canModerateTributes ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
    };
    setState((prev) =>
      prev
        ? { ...prev, eventComments: [newComment, ...prev.eventComments] }
        : prev
    );
    if (authSession.status === 'authenticated' && !isOfflineEffective) {
      void createEventCommentInFirestore(newComment).catch(() => {});
    }
    showNotice(
      newComment.moderationStatus === 'pending'
        ? 'Đã gửi bình luận và đang chờ Ban liên lạc kiểm duyệt.'
        : 'Đã đăng bình luận vào sự kiện.'
    );
  };

  const handleModerateEventComment = (
    commentId: string,
    status: 'approved' | 'hidden'
  ) => {
    if (!perms.canModerateTributes) return;
    setState((prev) =>
      prev
        ? {
            ...prev,
            eventComments: prev.eventComments.map((c) =>
              c.id === commentId ? { ...c, moderationStatus: status } : c
            ),
          }
        : prev
    );
    showNotice(
      status === 'approved' ? 'Đã duyệt bình luận sự kiện.' : 'Đã ẩn bình luận.'
    );
  };

  const handleSubmitTribute = (
    draft: Omit<IncenseTribute, 'id' | 'createdAt' | 'moderationStatus'>
  ) => {
    const newTribute: IncenseTribute = {
      ...draft,
      senderName: effectivePrefs.activeUserName,
      id: `trib_${Date.now()}`,
      createdAt: new Date().toISOString(),
      moderationStatus:
        draft.visibility === 'public' && !perms.canModerateTributes
          ? 'pending'
          : 'approved',
    };

    if (isOfflineEffective) {
      const queueItem: OfflineQueueItem = {
        id: `off_${Date.now()}`,
        createdAt: new Date().toISOString(),
        actionType: 'tribute',
        summary: `Lời tưởng niệm gửi tới ${draft.targetName}`,
        status: 'pending',
        payload: newTribute,
        ownerUid: authSession.uid || 'local_device',
        targetEntityType: 'tribute',
        targetEntityId: newTribute.id,
      };
      setState((prev) =>
        prev
          ? { ...prev, offlineQueue: [queueItem, ...prev.offlineQueue] }
          : prev
      );
      showNotice('Đang ngoại tuyến: Lời tưởng niệm đã lưu vào hàng đợi đồng bộ.');
      return;
    }

    setState((prev) =>
      prev ? { ...prev, tributes: [newTribute, ...prev.tributes] } : prev
    );
    showNotice('Đã ghi nhận nén tâm hương và lời tri ân vào sổ lưu bút.');
  };

  const handleModerateTribute = (tributeId: string, status: 'approved') => {
    if (!perms.canModerateTributes) return;
    setState((prev) =>
      prev
        ? {
            ...prev,
            tributes: prev.tributes.map((t) =>
              t.id === tributeId ? { ...t, moderationStatus: status } : t
            ),
          }
        : prev
    );
    if (authSession.status === 'authenticated' && !isOfflineEffective) {
      void updateTributeModerationInFirestore(tributeId, status).catch(() => {});
    }
  };

  const handleSubmitContribution = (
    draft: Omit<
      FundContribution,
      'id' | 'createdAt' | 'status' | 'referenceCode'
    >
  ) => {
    if (isOfflineEffective) {
      showNotice('Không thể thực hiện giao dịch tài chính khi đang ngoại tuyến.');
      return;
    }
    const newContrib: FundContribution = {
      ...draft,
      id: `cont_${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'awaiting_reconciliation',
      referenceCode: `HODO-${Math.floor(100000 + Math.random() * 900000)}`,
    };
    setState((prev) =>
      prev
        ? { ...prev, contributions: [newContrib, ...prev.contributions] }
        : prev
    );
    if (authSession.status === 'authenticated' && authSession.uid) {
      void recordBankTopupToFirestore({
        txId: newContrib.id,
        ownerUid: authSession.uid,
        contributorName: newContrib.contributorName,
        kind: 'fund_pledge',
        amountVnd: newContrib.amountVnd,
        referenceCode: newContrib.referenceCode,
      }).catch(() => {});
    }
    showNotice(
      `Đã tạo mã tham chiếu ${newContrib.referenceCode}. Khoản đóng góp đang chờ thủ quỹ đối soát.`
    );
  };

  const handleVerifyContribution = (contribId: string) => {
    if (!perms.canReconcileFunds) {
      showNotice('Chỉ Quản trị dòng họ / Thủ quỹ mới có quyền đối soát tài chính.');
      return;
    }
    const target = state.contributions.find((c) => c.id === contribId);
    if (!target || target.status === 'verified_by_treasurer') return;

    const auditEntry: AuditLogEntry = {
      id: `aud_fund_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: effectivePrefs.activeUserName,
      actorRole: effectiveRole,
      action: 'RECONCILE_CONTRIBUTION',
      targetUid: contribId,
      summary: `Thủ quỹ đối soát khoản đóng góp ${target.referenceCode} (${target.amountVnd.toLocaleString('vi-VN')} đ)`,
    };

    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        contributions: prev.contributions.map((c) =>
          c.id === contribId ? { ...c, status: 'verified_by_treasurer' } : c
        ),
        campaigns: prev.campaigns.map((camp) =>
          camp.id === target.campaignId
            ? {
                ...camp,
                verifiedAmountVnd: camp.verifiedAmountVnd + target.amountVnd,
              }
            : camp
        ),
        placedOfferings: (prev.placedOfferings || SAMPLE_PLACED_OFFERINGS).map((pl) =>
          pl.referenceCode && pl.referenceCode === target.referenceCode
            ? { ...pl, status: 'displayed_on_altar' }
            : pl
        ),
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });

    if (authSession.status === 'authenticated' && authSession.uid && !isOfflineEffective) {
      void reconcileFundTxInFirestore({
        txId: contribId,
        status: 'confirmed',
        adminUid: authSession.uid,
        adminName: effectivePrefs.activeUserName,
        adminRole: effectiveRole,
        summary: auditEntry.summary,
      }).catch(() => {});
    }
    showNotice('Đã đối soát khoản đóng góp, cập nhật quỹ và ghi nhật ký kiểm toán.');
  };

  const handleCommitStagedImport = (candidates: StagedImportCandidate[]) => {
    if (!perms.canImportData && !perms.canSubmitProposal) {
      showNotice('Bạn không có quyền đưa dữ liệu nhập vào hàng đợi đề xuất.');
      return;
    }
    const selected = candidates.filter((c) => c.selectedAction === 'import_as_draft');
    if (selected.length === 0) return;

    const newProposals: Proposal[] = selected.map((c, idx) => ({
      id: `prop_imp_${Date.now()}_${idx}`,
      type: 'add_member',
      targetUnitUid: state.dataset.units[1]?.uid || state.dataset.units[0]?.uid || 'n_clan_root',
      targetDisplayName: `${c.title} ${c.name} (Nhập từ tệp ${c.sourceFormat.toUpperCase()})`,
      branchId: 'branch_other',
      isUrgent: false,
      submittedBy: effectivePrefs.activeUserName,
      submittedRole: effectiveRole,
      submittedAt: new Date().toISOString(),
      reason: `Bóc tách từ tệp tải lên (${c.extractionMode === 'verbatim' ? 'trích nguyên văn' : 'suy luận'}, độ tin cậy ${Math.round(c.confidence * 100)}%). Gợi ý cha/nhánh: ${c.parentHint}.`,
      sourceEvidence: `Tệp nhập liệu (${c.sourceFormat.toUpperCase()})`,
      beforeSnapshot: { parentHint: c.parentHint },
      afterSnapshot: {
        title: c.title,
        name: c.name,
        deceased: c.deceased,
      },
      status: 'pending',
    }));

    const auditEntry: AuditLogEntry = {
      id: `aud_imp_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: effectivePrefs.activeUserName,
      actorRole: effectiveRole,
      action: 'IMPORT_STAGED',
      targetUid: 'staging_batch',
      summary: `Đưa ${newProposals.length} hồ sơ bóc tách vào hàng đợi đề xuất chờ duyệt`,
    };

    setState((prev) =>
      prev
        ? {
            ...prev,
            proposals: [...newProposals, ...prev.proposals],
            auditLogs: [auditEntry, ...prev.auditLogs],
          }
        : prev
    );
    setActiveTab('proposals');
    showNotice(
      `Đã tạo ${newProposals.length} đề xuất nháp từ dữ liệu bóc tách. Cần kiểm duyệt trước khi ghi vào gia phả.`
    );
  };

  const openProposeForUnit = (unit: ClanUnit | null, mode: ProposalType) => {
    setProposalTargetUid(unit ? unit.uid : scopedDataset.units[1]?.uid || null);
    setProposalMode(mode);
    setProposalModalOpen(true);
  };

  const handleSaveSystemSettings = (nextSettings: SystemSettings) => {
    if (!perms.canManageSystemSettings) {
      showNotice('Chỉ Quản trị dòng họ mới được lưu cài đặt hệ thống.');
      return;
    }
    const now = new Date().toISOString();
    const nextProfile = resolveClanProfile(nextSettings);
    const normalizedSettings: SystemSettings = {
      ...nextSettings,
      clanDisplayName: nextProfile.displayName,
      clanProfile: {
        ...nextProfile,
        updatedAt: now,
        updatedByUid: authSession.uid || 'local_admin',
      },
    };
    const auditEntry: AuditLogEntry = {
      id: `aud_sys_${Date.now()}`,
      timestamp: now,
      actor: effectivePrefs.activeUserName,
      actorRole: effectiveRole,
      action: 'SYSTEM_SETTINGS_UPDATE',
      targetUid: 'system_settings',
      summary: `Cập nhật cài đặt hệ thống (${nextProfile.displayName}${nextProfile.originRegion ? ` · ${nextProfile.originRegion}` : ''} · báo trước ${normalizedSettings.anniversaryAutomation.leadDaysBefore} ngày)`,
    };
    setState((prev) =>
      prev
        ? {
            ...prev,
            systemSettings: normalizedSettings,
            auditLogs: [auditEntry, ...prev.auditLogs],
          }
        : prev
    );
    if (isTrueAdmin && authSession.uid && !isOfflineEffective) {
      void saveClanProfileToFirestore(nextProfile, authSession.uid).catch(() => {
        showNotice('Đã lưu cục bộ (chưa đồng bộ được thông tin dòng họ lên Firestore).');
      });
      showNotice('Đã lưu cấu hình & đồng bộ thông tin dòng họ lên Firestore.');
      return;
    }
    showNotice('Đã lưu cấu hình cài đặt hệ thống.');
  };

  const handleResetSystemSettings = () => {
    if (!perms.canManageSystemSettings) return;
    setState((prev) =>
      prev
        ? {
            ...prev,
            systemSettings: {
              ...DEFAULT_SYSTEM_SETTINGS,
              clanDisplayName: DEFAULT_CLAN_PROFILE.displayName,
              clanProfile: { ...DEFAULT_CLAN_PROFILE },
            },
          }
        : prev
    );
  };

  const handleUpgradeAncestorDeathDate = (
    unitUid: string,
    lunarDeathDate: string
  ) => {
    if (!perms.canEditDirect) return;
    const parsedLunar = parseLunarDayMonth(lunarDeathDate);
    setState((prev) => {
      if (!prev) return prev;
      const target = prev.dataset.units.find((u) => u.uid === unitUid);
      const nextVer = (target?.version ?? 1) + 1;
      const nextUnits = prev.dataset.units.map((u) => {
        if (u.uid !== unitUid) return u;
        return {
          ...u,
          version: nextVer,
          updatedAt: new Date().toISOString(),
          updatedBy: effectivePrefs.activeUserName,
          lunarDeathDate,
          lunarDeathDay: parsedLunar?.day,
          lunarDeathMonth: parsedLunar?.month,
          isLunarLeapMonth: parsedLunar?.isLeapMonth,
        };
      });
      const nextDataset = rebuildDatasetFromUnits(prev.dataset, nextUnits);
      const rev = target
        ? createRevisionRecord({
            entityType: 'member_unit',
            entityId: unitUid,
            branchId: target.branchId,
            nextVersion: nextVer,
            beforeSnapshot: { lunarDeathDate: target.lunarDeathDate },
            afterSnapshot: { lunarDeathDate },
            changedBy: effectivePrefs.activeUserName,
            changedUid: authSession.uid || 'local_admin',
            reason: 'Cập nhật ngày giỗ Âm lịch',
          })
        : null;
      const auditEntry: AuditLogEntry = {
        id: `aud_date_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: effectivePrefs.activeUserName,
        actorRole: effectiveRole,
        action: 'DATA_UPGRADE_ADMIN',
        targetUid: unitUid,
        summary: `Cập nhật ngày giỗ Âm lịch cho ${target?.husband.name || unitUid}: ${lunarDeathDate}`,
        afterValue: lunarDeathDate,
      };
      return {
        ...prev,
        dataset: nextDataset,
        revisions: rev ? [rev, ...prev.revisions] : prev.revisions,
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });
    showNotice('Đã cập nhật ngày giỗ Âm lịch cho hồ sơ tổ tiên.');
  };

  const handleUpgradeDirectChildContact = (params: {
    unitUid: string;
    relation: 'Con trai trực thuộc' | 'Con gái trực thuộc';
    daughterOrder?: number;
    contact: ContactChannels;
  }) => {
    if (!perms.canEditDirect) return;
    setState((prev) => {
      if (!prev) return prev;
      const nextUnits = prev.dataset.units.map((u) => {
        if (u.uid !== params.unitUid) return u;
        const nextVer = (u.version ?? 1) + 1;
        if (params.relation === 'Con gái trực thuộc' && u.isDaughterGroup) {
          return {
            ...u,
            version: nextVer,
            updatedAt: new Date().toISOString(),
            daughters: u.daughters.map((d) =>
              d.order === params.daughterOrder
                ? { ...d, contactChannels: params.contact }
                : d
            ),
          };
        }
        return {
          ...u,
          version: nextVer,
          updatedAt: new Date().toISOString(),
          contactChannels: params.contact,
        };
      });
      const nextDataset = rebuildDatasetFromUnits(prev.dataset, nextUnits);
      const auditEntry: AuditLogEntry = {
        id: `aud_cnt_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: effectivePrefs.activeUserName,
        actorRole: effectiveRole,
        action: 'DATA_UPGRADE_ADMIN',
        targetUid: params.unitUid,
        summary: `Nâng cấp kênh liên lạc nhắc giỗ (${params.relation}) cho cụm ${params.unitUid}`,
      };
      return {
        ...prev,
        dataset: nextDataset,
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });
    showNotice('Đã cập nhật kênh Zalo / MXH / SMS cho con trực thuộc.');
  };

  const handleRunDispatchPreview = (logs: NotificationDispatchLogItem[]) => {
    setState((prev) => (prev ? { ...prev, dispatchLogs: logs } : prev));
  };

  const handlePlaceHallOffering = (params: {
    item: OfferingItem;
    slot: HallPlacementSlot;
    isAnonymous: boolean;
    dedicationNote: string;
    paymentMethod: OfferingPaymentMethod;
    eventContext?: { id: string; title: string };
  }): { ok: boolean; message: string } => {
    if (isOfflineEffective && params.paymentMethod !== 'free_ritual') {
      return {
        ok: false,
        message: 'Không thể giao dịch tài chính / ví khi thiết bị đang ngoại tuyến.',
      };
    }
    const currentWallet = state.wallet || DEFAULT_MEMBER_WALLET;
    const res = purchaseAndPlaceOffering({
      item: params.item,
      slot: params.slot,
      wallet: currentWallet,
      donorName: effectivePrefs.activeUserName,
      isAnonymous: params.isAnonymous,
      dedicationNote: params.dedicationNote,
      paymentMethod: params.paymentMethod,
      eventContext: params.eventContext,
    });

    if (!res.ok) {
      return { ok: false, message: res.error };
    }

    setState((prev) => {
      if (!prev) return prev;
      const nextContributions = res.contributionDraft
        ? [
            {
              ...res.contributionDraft,
              id: `cont_off_${Date.now()}`,
              createdAt: new Date().toISOString(),
              status: 'awaiting_reconciliation' as const,
            },
            ...prev.contributions,
          ]
        : prev.contributions;

      return {
        ...prev,
        wallet: res.wallet,
        placedOfferings: [
          res.placedOffering,
          ...(prev.placedOfferings || SAMPLE_PLACED_OFFERINGS),
        ],
        contributions: nextContributions,
      };
    });

    const msg =
      res.placedOffering.status === 'pending_treasurer_check'
        ? `Đã đặt tạm "${params.item.name}" tại ${params.slot.label} (Mã ${res.placedOffering.referenceCode} — chờ thủ quỹ đối soát).`
        : `Đã đặt "${params.item.name}" lên vị trí ${params.slot.label} trong Nhà thờ Tổ.`;
    showNotice(msg);
    return { ok: true, message: msg };
  };

  const handleBuyToInventory = (params: {
    item: OfferingItem;
    paymentMethod: Extract<OfferingPaymentMethod, 'free_ritual' | 'wallet_virtual' | 'wallet_vnd'>;
  }): { ok: boolean; message: string; inventoryId?: string } => {
    if (isOfflineEffective && params.paymentMethod !== 'free_ritual') {
      return { ok: false, message: 'Không thể mua vật phẩm bằng ví khi ngoại tuyến.' };
    }
    const currentWallet = state.wallet || DEFAULT_MEMBER_WALLET;
    const res = buyOfferingToInventory({
      item: params.item,
      wallet: currentWallet,
      paymentMethod: params.paymentMethod,
    });
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    setState((prev) => (prev ? { ...prev, wallet: res.wallet } : prev));
    showNotice(res.message);
    return {
      ok: true,
      message: res.message,
      inventoryId: res.inventoryItem.id,
    };
  };

  const handlePlaceInventoryAtSlot = (params: {
    inventoryItemId: string;
    slot: HallPlacementSlot;
    isAnonymous: boolean;
    dedicationNote: string;
    eventContext?: { id: string; title: string };
  }): { ok: boolean; message: string } => {
    const currentWallet = state.wallet || DEFAULT_MEMBER_WALLET;
    const res = placeInventoryOfferingAtSlot({
      inventoryItemId: params.inventoryItemId,
      slot: params.slot,
      wallet: currentWallet,
      donorName: effectivePrefs.activeUserName,
      isAnonymous: params.isAnonymous,
      dedicationNote: params.dedicationNote,
      eventContext: params.eventContext,
    });
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        wallet: res.wallet,
        placedOfferings: [
          res.placedOffering,
          ...(prev.placedOfferings || SAMPLE_PLACED_OFFERINGS),
        ],
      };
    });
    const msg = `Đã đặt "${res.placedOffering.itemName}" lên tọa độ ${params.slot.coordinateCode} (${params.slot.label}).`;
    showNotice(msg);
    return { ok: true, message: msg };
  };

  const handleTopUpWallet = (
    mode: 'virtual_merit' | 'vnd_sandbox' | 'vnd_bank_adapter',
    amount: number,
    paymentChannelLabel?: string
  ) => {
    if (isOfflineEffective) {
      showNotice('Không thể nạp tiền hoặc tạo yêu cầu đối soát khi ngoại tuyến.');
      return { message: 'Đang ngoại tuyến.' };
    }
    const currentWallet = state.wallet || DEFAULT_MEMBER_WALLET;
    const res = topUpMemberWallet(currentWallet, mode, amount, paymentChannelLabel);
    setState((prev) => (prev ? { ...prev, wallet: res.wallet } : prev));
    if (
      mode === 'vnd_bank_adapter' &&
      res.transactionId &&
      res.referenceCode &&
      authSession.status === 'authenticated' &&
      authSession.uid
    ) {
      void recordBankTopupToFirestore({
        txId: res.transactionId,
        ownerUid: authSession.uid,
        contributorName: effectivePrefs.activeUserName,
        kind: 'topup_bank',
        amountVnd: amount,
        referenceCode: res.referenceCode,
      }).catch(() => {});
    }
    showNotice(res.message);
    return {
      message: res.message,
      referenceCode: res.referenceCode,
      transactionId: res.transactionId,
    };
  };

  const handleConfirmBankTopup = (
    transactionId: string
  ): { ok: boolean; message: string } => {
    if (!perms.canReconcileFunds) {
      return { ok: false, message: 'Chỉ Thủ quỹ / Quản trị viên mới được đối soát.' };
    }
    const currentWallet = state.wallet || DEFAULT_MEMBER_WALLET;
    const res = confirmPendingBankTopupTransaction(currentWallet, transactionId);
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    const auditEntry: AuditLogEntry = {
      id: `aud_topup_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: effectivePrefs.activeUserName,
      actorRole: effectiveRole,
      action: 'WALLET_TOPUP_CONFIRMED',
      targetUid: 'member_wallet',
      summary: `Xác nhận đối soát nạp Công đức ${res.confirmedVnd.toLocaleString('vi-VN')} đ (+${res.bonusMerit} điểm Công đức ảo)`,
    };
    setState((prev) =>
      prev
        ? {
            ...prev,
            wallet: res.wallet,
            auditLogs: [auditEntry, ...prev.auditLogs],
          }
        : prev
    );
    if (authSession.status === 'authenticated' && authSession.uid && !isOfflineEffective) {
      void reconcileFundTxInFirestore({
        txId: transactionId,
        status: 'confirmed',
        adminUid: authSession.uid,
        adminName: effectivePrefs.activeUserName,
        adminRole: effectiveRole,
        summary: auditEntry.summary,
      }).catch(() => {});
    }
    const msg = `Đã xác nhận đối soát +${res.confirmedVnd.toLocaleString('vi-VN')} đ và +${res.bonusMerit} điểm Công đức ảo vào Ví.`;
    showNotice(msg);
    return { ok: true, message: msg };
  };

  const handleSaveAutoOfferingRule = (rule: AutoOfferingRule) => {
    setState((prev) => {
      if (!prev) return prev;
      const baseWallet = prev.wallet || DEFAULT_MEMBER_WALLET;
      return {
        ...prev,
        wallet: {
          ...baseWallet,
          autoOfferingRule: rule,
        },
      };
    });
    showNotice(`Đã lưu cấu hình tự động mua cho ${rule.selectedEventIds.length} sự kiện đã chọn.`);
  };

  const handleRunAutoOfferingForCheckedEvents = (
    ruleDraft: AutoOfferingRule,
    forceReRun = false
  ): { processedCount: number; message: string } => {
    if (isOfflineEffective) {
      return {
        processedCount: 0,
        message: 'Không thể tự động thanh toán lễ vật khi đang ngoại tuyến.',
      };
    }
    const currentWallet: MemberWallet = {
      ...(state.wallet || DEFAULT_MEMBER_WALLET),
      autoOfferingRule: {
        ...ruleDraft,
        lastTriggeredEventIds:
          (state.wallet || DEFAULT_MEMBER_WALLET).autoOfferingRule.lastTriggeredEventIds,
      },
    };

    const outcome = executeAutoOfferingForCheckedEvents({
      wallet: currentWallet,
      events: state.events,
      donorName: effectivePrefs.activeUserName,
      forceIncludeAlreadyTriggered: forceReRun,
    });

    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        wallet: outcome.wallet,
        placedOfferings: [
          ...outcome.newPlacedOfferings,
          ...(prev.placedOfferings || SAMPLE_PLACED_OFFERINGS),
        ],
      };
    });

    if (outcome.newPlacedOfferings.length > 0) {
      const msg = `Đã tự động mua và đặt ${outcome.newPlacedOfferings.length} lễ vật cho: ${outcome.processedEvents.join(', ')}.${
        outcome.stoppedReason ? ` Lưu ý: ${outcome.stoppedReason}` : ''
      }`;
      showNotice(msg);
      return { processedCount: outcome.newPlacedOfferings.length, message: msg };
    }

    const msg =
      outcome.stoppedReason ||
      'Các sự kiện đã đánh dấu đều đã được tự động mua lễ ở lượt trước. Hãy chọn thêm sự kiện khác nếu muốn chạy tiếp.';
    showNotice(msg);
    return { processedCount: 0, message: msg };
  };

  const handleDirectUpdateProfile = (
    unitUid: string,
    patch: Partial<ClanUnit>,
    summary: string
  ) => {
    if (!perms.canEditDirect) {
      showNotice('Vui lòng dùng chức năng Đề xuất chỉnh sửa để Ban liên lạc duyệt.');
      return;
    }

    if (isOfflineEffective) {
      const targetUnit = state.dataset.units.find((u) => u.uid === unitUid);
      const queueItem: OfflineQueueItem = {
        id: `off_prof_${Date.now()}`,
        createdAt: new Date().toISOString(),
        actionType: 'profile_edit',
        summary,
        status: 'pending',
        payload: { patch },
        ownerUid: authSession.uid || 'local_device',
        targetEntityType: 'member_unit',
        targetEntityId: unitUid,
        baseVersion: targetUnit?.version ?? 1,
        conflictLocalSnapshot: patch as Record<string, unknown>,
      };
      setState((prev) =>
        prev ? { ...prev, offlineQueue: [queueItem, ...prev.offlineQueue] } : prev
      );
      showNotice('Đang ngoại tuyến: Chỉnh sửa hồ sơ đã lưu vào Outbox để đồng bộ an toàn.');
      return;
    }

    setState((prev) => {
      if (!prev) return prev;
      const beforeUnit = prev.dataset.units.find((u) => u.uid === unitUid);
      if (!beforeUnit) return prev;
      const nextVer = (beforeUnit.version ?? 1) + 1;
      const beforeSnap: Record<string, unknown> = {};
      for (const k of Object.keys(patch)) {
        beforeSnap[k] = (beforeUnit as unknown as Record<string, unknown>)[k];
      }
      const nextUnits = prev.dataset.units.map((u) =>
        u.uid === unitUid
          ? {
              ...u,
              ...patch,
              version: nextVer,
              updatedAt: new Date().toISOString(),
              updatedBy: effectivePrefs.activeUserName,
            }
          : u
      );
      const nextDataset = rebuildDatasetFromUnits(prev.dataset, nextUnits);
      const rev = createRevisionRecord({
        entityType: 'member_unit',
        entityId: unitUid,
        branchId: beforeUnit.branchId,
        nextVersion: nextVer,
        beforeSnapshot: beforeSnap,
        afterSnapshot: patch as Record<string, unknown>,
        changedBy: effectivePrefs.activeUserName,
        changedUid: authSession.uid || 'local_admin',
        reason: summary,
      });
      const auditEntry: AuditLogEntry = {
        id: `aud_prof_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: effectivePrefs.activeUserName,
        actorRole: effectiveRole,
        action: 'PROFILE_DIRECT_UPDATE',
        targetUid: unitUid,
        summary,
        afterValue: JSON.stringify(patch),
      };
      return {
        ...prev,
        dataset: nextDataset,
        revisions: [rev, ...prev.revisions],
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });
    showNotice(summary);
  };

  const handleSaveMapLocation = (params: {
    locationItem: MapLocationItem;
    updateUnitPatch?: {
      unitUid: string;
      mode: 'residence' | 'gravesite';
      areaText: string;
      coords?: GeoPointInfo;
      lastMileDirection: string;
      privacy: PrivacyLevel;
    };
  }) => {
    if (!perms.canEditDirect && !perms.canApproveProposal) {
      showNotice(
        'Tài khoản hiện tại không có quyền cập nhật trực tiếp bản đồ chính thức. Vui lòng gửi Đề xuất để Ban quản trị duyệt.'
      );
      return;
    }

    const existingLoc = state.mapLocations.find((l) => l.id === params.locationItem.id);
    const nextVer = (existingLoc?.version ?? 0) + 1;
    const stampedLoc: MapLocationItem = {
      ...params.locationItem,
      version: nextVer,
      updatedAt: new Date().toISOString(),
      reviewedBy: effectivePrefs.activeUserName,
      reviewedUid: authSession.uid || 'local_admin',
    };

    if (isOfflineEffective) {
      const queueItem: OfflineQueueItem = {
        id: `off_maploc_${Date.now()}`,
        createdAt: new Date().toISOString(),
        actionType: 'map_location',
        summary: `Cập nhật vị trí bản đồ: ${stampedLoc.title}`,
        status: 'pending',
        payload: stampedLoc,
        ownerUid: authSession.uid || 'local_device',
        targetEntityType: 'map_location',
        targetEntityId: stampedLoc.id,
        baseVersion: existingLoc?.version ?? 1,
        conflictLocalSnapshot: stampedLoc as unknown as Record<string, unknown>,
      };
      setState((prev) =>
        prev
          ? {
              ...prev,
              offlineQueue: [queueItem, ...prev.offlineQueue],
              locationDrafts: (prev.locationDrafts || []).filter((d) => d.id !== stampedLoc.id),
            }
          : prev
      );
      showNotice(
        `Đang ngoại tuyến: Điểm "${stampedLoc.title}" đã lưu vào hàng đợi đồng bộ an toàn.`
      );
      return;
    }

    setState((prev) => {
      if (!prev) return prev;
      const filtered = prev.mapLocations.filter((l) => l.id !== stampedLoc.id);
      const nextMapLocations = [stampedLoc, ...filtered];

      let nextDataset = prev.dataset;
      if (params.updateUnitPatch) {
        const { unitUid, mode, areaText, coords, lastMileDirection, privacy } = params.updateUnitPatch;
        const nextUnits = prev.dataset.units.map((u): ClanUnit => {
          if (u.uid !== unitUid) return u;
          const unitNextVer = (u.version ?? 1) + 1;
          if (mode === 'residence') {
            return {
              ...u,
              version: unitNextVer,
              residenceArea: areaText,
              residenceCoords: coords,
              residencePrivacy: privacy,
              fieldPrivacy: u.fieldPrivacy
                ? { ...u.fieldPrivacy, residence: privacy }
                : {
                    birthDate: 'clan_members',
                    contact: 'clan_members',
                    residence: privacy,
                    career: 'clan_members',
                    media: 'clan_members',
                  },
            };
          }
          return {
            ...u,
            version: unitNextVer,
            gravesiteNote: lastMileDirection ? `${areaText} (${lastMileDirection})` : areaText,
            graveCoords: coords,
          };
        });
        nextDataset = rebuildDatasetFromUnits(prev.dataset, nextUnits);
      }

      const rev = createRevisionRecord({
        entityType: 'map_location',
        entityId: stampedLoc.id,
        branchId: stampedLoc.branchId || 'all',
        nextVersion: nextVer,
        beforeSnapshot: existingLoc ? (existingLoc as unknown as Record<string, unknown>) : {},
        afterSnapshot: stampedLoc as unknown as Record<string, unknown>,
        changedBy: effectivePrefs.activeUserName,
        changedUid: authSession.uid || 'local_admin',
        reason: existingLoc
          ? `Cập nhật trực tiếp điểm bản đồ "${stampedLoc.title}"`
          : `Thêm điểm bản đồ mới "${stampedLoc.title}"`,
      });

      const auditEntry: AuditLogEntry = {
        id: `aud_map_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: effectivePrefs.activeUserName,
        actorRole: effectiveRole,
        action: existingLoc ? 'MAP_LOCATION_UPDATED' : 'MAP_LOCATION_ADDED',
        targetUid: stampedLoc.linkedUnitUid || stampedLoc.id,
        summary: `Ghim vị trí lên Bản đồ 5 lớp dòng họ: ${stampedLoc.title} (${stampedLoc.provinceName || stampedLoc.areaLabel})`,
      };

      return {
        ...prev,
        dataset: nextDataset,
        mapLocations: nextMapLocations,
        locationDrafts: (prev.locationDrafts || []).filter((d) => d.id !== stampedLoc.id),
        revisions: [rev, ...prev.revisions],
        auditLogs: [auditEntry, ...prev.auditLogs],
      };
    });

    if (authSession.status === 'authenticated' && authSession.uid) {
      void saveMapLocationToFirestore({
        location: stampedLoc,
        actorUid: authSession.uid,
        actorRole: effectiveRole,
      }).catch(() => {});
    }

    showNotice(`Đã ghim "${stampedLoc.title}" lên Bản đồ gia phả 5 lớp.`);
  };

  const handleSubmitLocationProposal = (params: {
    targetUnitUid: string;
    mode: 'residence' | 'gravesite';
    layer?: GeoLayerKey;
    areaText: string;
    coords?: GeoPointInfo;
    lastMileDirection: string;
    reason: string;
    mapLocationDraft?: MapLocationItem;
  }) => {
    if (!perms.canSubmitProposal) {
      showNotice('Chế độ Public không thể gửi đề xuất. Vui lòng đăng nhập tài khoản thành viên.');
      return;
    }

    const targetUnit =
      state.dataset.units.find((u) => u.uid === params.targetUnitUid) ||
      state.dataset.units[0];
    if (!targetUnit) return;

    const beforeSnapshot: Proposal['beforeSnapshot'] = {};
    const afterSnapshot: Proposal['afterSnapshot'] = {};

    if (params.mapLocationDraft) {
      const existingLoc = state.mapLocations.find((m) => m.id === params.mapLocationDraft?.id);
      if (existingLoc) {
        beforeSnapshot.areaLabel = existingLoc.areaLabel;
        if (typeof existingLoc.lat === 'number' && typeof existingLoc.lng === 'number') {
          beforeSnapshot.coords = `${existingLoc.lat.toFixed(5)}, ${existingLoc.lng.toFixed(5)}`;
        }
      }
      afterSnapshot.mapLocationDraft = {
        ...params.mapLocationDraft,
        verificationStatus: 'pending_review',
        addedBy: effectivePrefs.activeUserName,
        submittedUid: authSession.uid || 'local_member',
      };
    } else if (params.mode === 'residence') {
      if (targetUnit.residenceArea) {
        beforeSnapshot.residenceArea = targetUnit.residenceArea;
      }
      afterSnapshot.residenceArea = params.areaText;
      if (params.coords) {
        afterSnapshot.residenceCoords = params.coords;
      }
    } else {
      if (targetUnit.gravesiteNote) {
        beforeSnapshot.gravesiteNote = targetUnit.gravesiteNote;
      }
      afterSnapshot.gravesiteNote = params.lastMileDirection
        ? `${params.areaText} (${params.lastMileDirection})`
        : params.areaText;
      if (params.coords) {
        afterSnapshot.graveCoords = params.coords;
      }
    }

    const displayName =
      params.mapLocationDraft?.title ||
      `${targetUnit.husband.title} ${targetUnit.husband.name}`.trim();

    const newProposal: Proposal = {
      id: `prop_map_${Date.now()}`,
      type: 'update_location',
      targetUnitUid: params.mapLocationDraft?.linkedUnitUid || targetUnit.uid,
      targetDisplayName: displayName,
      branchId: params.mapLocationDraft?.branchId || targetUnit.branchId,
      isUrgent: false,
      submittedBy: effectivePrefs.activeUserName,
      submittedRole: effectiveRole,
      submittedAt: new Date().toISOString(),
      reason: params.reason,
      sourceEvidence:
        params.mapLocationDraft?.sourceEvidence ||
        (params.coords
          ? `Bản đồ gia phả 5 lớp (${params.coords.precision}${params.coords.provinceName ? ` · ${params.coords.provinceName}` : ''})`
          : 'Khai báo qua Bản đồ gia phả 5 lớp'),
      beforeSnapshot,
      afterSnapshot,
      status: 'pending',
    };

    if (isOfflineEffective) {
      const queueItem: OfflineQueueItem = {
        id: `off_map_${Date.now()}`,
        createdAt: new Date().toISOString(),
        actionType: 'proposal',
        summary: `Đề xuất vị trí (${params.layer || params.mode}): ${newProposal.targetDisplayName}`,
        status: 'pending',
        payload: newProposal,
        ownerUid: authSession.uid || 'local_device',
        targetEntityType: 'member_unit',
        targetEntityId: targetUnit.uid,
        baseVersion: targetUnit.version ?? 1,
        conflictLocalSnapshot: afterSnapshot as Record<string, unknown>,
      };
      setState((prev) =>
        prev
          ? {
              ...prev,
              offlineQueue: [queueItem, ...prev.offlineQueue],
              locationDrafts: params.mapLocationDraft
                ? (prev.locationDrafts || []).filter((d) => d.id !== params.mapLocationDraft?.id)
                : prev.locationDrafts,
            }
          : prev
      );
      showNotice('Đang ngoại tuyến: Đề xuất vị trí đã được lưu vào hàng đợi đồng bộ.');
      return;
    }

    setState((prev) =>
      prev
        ? {
            ...prev,
            proposals: [newProposal, ...prev.proposals],
            locationDrafts: params.mapLocationDraft
              ? (prev.locationDrafts || []).filter((d) => d.id !== params.mapLocationDraft?.id)
              : prev.locationDrafts,
          }
        : prev
    );
    if (authSession.status === 'authenticated' && authSession.uid) {
      void submitProposalToFirestore(newProposal, authSession.uid).catch(() => {});
    }
    showNotice('Đã gửi đề xuất vị trí lên hàng đợi kiểm duyệt (chờ Quản trị/Trưởng chi duyệt).');
  };

  const handleSaveLocationDraft = (draft: MapLocationItem) => {
    const stampedDraft: MapLocationItem = {
      ...draft,
      verificationStatus: 'draft',
      addedBy: effectivePrefs.activeUserName,
      submittedUid: authSession.uid || 'local_member',
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => {
      if (!prev) return prev;
      const existing = prev.locationDrafts || [];
      return {
        ...prev,
        locationDrafts: [stampedDraft, ...existing.filter((d) => d.id !== stampedDraft.id)],
        auditLogs: [
          {
            id: `aud_draft_${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: effectivePrefs.activeUserName,
            actorRole: effectiveRole,
            action: 'LOCATION_DRAFT_SAVED',
            targetUid: stampedDraft.id,
            summary: `Lưu nháp vị trí cục bộ: ${stampedDraft.title}`,
          },
          ...prev.auditLogs,
        ],
      };
    });
    showNotice(`Đã lưu bản nháp cục bộ "${stampedDraft.title}".`);
  };

  const handleDeleteLocationDraft = (draftId: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            locationDrafts: (prev.locationDrafts || []).filter((d) => d.id !== draftId),
          }
        : prev
    );
  };

  const handleSaveMyMapConfig = async (cfg: ClanMyMapConfig) => {
    if (!isTrueAdmin && effectiveRole !== 'branch_admin') {
      showNotice('Chỉ Quản trị họ hoặc Quản trị chi mới được cấu hình Google My Maps.');
      return;
    }
    const stamped: ClanMyMapConfig = {
      ...cfg,
      updatedAt: new Date().toISOString(),
      updatedByUid: authSession.uid || 'local_admin',
    };
    setState((prev) => {
      if (!prev) return prev;
      const curr = prev.myMapConfigs || SAMPLE_MY_MAP_CONFIGS;
      const next = [stamped, ...curr.filter((c) => c.id !== stamped.id)];
      return {
        ...prev,
        myMapConfigs: next,
        auditLogs: [
          {
            id: `aud_mymaps_${Date.now()}`,
            timestamp: stamped.updatedAt,
            actor: effectivePrefs.activeUserName,
            actorRole: effectiveRole,
            action: 'MY_MAPS_CONFIG_UPDATED',
            targetUid: stamped.id,
            summary: `Cập nhật cấu hình Google My Maps "${stamped.label}" (MID: ${stamped.mapId})`,
          },
          ...prev.auditLogs,
        ],
      };
    });
    if (authSession.status === 'authenticated' && authSession.uid && !isOfflineEffective) {
      await saveMyMapConfigToFirestore(stamped, authSession.uid).catch(() => {});
    }
    showNotice(`Đã lưu cấu hình Google My Maps "${stamped.label}".`);
  };

  const handleStageKmlProposals = (candidates: KmlStagingCandidate[]) => {
    if (!perms.canSubmitProposal) {
      showNotice('Chế độ Public không thể đưa dữ liệu KML vào hàng đợi đề xuất.');
      return;
    }
    const chosen = candidates.filter((c) => c.selectedAction === 'create_proposal');
    if (chosen.length === 0) {
      showNotice('Không có điểm KML nào được chọn để tạo đề xuất.');
      return;
    }
    const rootUnit = state.dataset.units[0];
    if (!rootUnit) return;

    const now = new Date().toISOString();
    const newProposals: Proposal[] = chosen.map((cand, idx) => {
      const locDraft: MapLocationItem = {
        ...kmlCandidateToMapLocationDraft(cand, effectivePrefs.activeUserName),
        submittedUid: authSession.uid || 'local_importer',
      };
      const beforeSnapshot: Proposal['beforeSnapshot'] = cand.beforeCoords
        ? {
            coords: `${cand.beforeCoords.lat.toFixed(5)}, ${cand.beforeCoords.lng.toFixed(5)}`,
            matchedPinTitle: cand.matchedPinTitle || '',
          }
        : {};
      const afterSnapshot: Proposal['afterSnapshot'] = {
        mapLocationDraft: locDraft,
      };
      return {
        id: `prop_kml_${Date.now()}_${idx}`,
        type: 'update_location',
        targetUnitUid: rootUnit.uid,
        targetDisplayName: `${cand.title} (KML)`,
        branchId: locDraft.branchId || 'all',
        isUrgent: false,
        submittedBy: effectivePrefs.activeUserName,
        submittedRole: effectiveRole,
        submittedAt: now,
        reason:
          cand.diffStatus === 'coord_changed'
            ? `Cập nhật tọa độ từ KML Google My Maps (lệch ~${(cand.distanceDeltaKm || 0).toFixed(2)} km)`
            : 'Nhập địa điểm mới từ tệp KML Google My Maps (qua staging kiểm duyệt)',
        sourceEvidence: cand.sourceEvidence || `Google My Maps KML (${cand.folderHint})`,
        beforeSnapshot,
        afterSnapshot,
        status: 'pending',
      };
    });

    if (isOfflineEffective) {
      const queued: OfflineQueueItem[] = newProposals.map((p, idx) => ({
        id: `off_kml_${Date.now()}_${idx}`,
        createdAt: now,
        actionType: 'proposal',
        summary: `Đề xuất KML: ${p.targetDisplayName}`,
        status: 'pending',
        payload: p,
        ownerUid: authSession.uid || 'local_device',
        targetEntityType: 'member_unit',
        targetEntityId: p.targetUnitUid,
        baseVersion: 1,
        conflictLocalSnapshot: p.afterSnapshot as Record<string, unknown>,
      }));
      setState((prev) =>
        prev
          ? {
              ...prev,
              offlineQueue: [...queued, ...prev.offlineQueue],
              auditLogs: [
                {
                  id: `aud_kml_${Date.now()}`,
                  timestamp: now,
                  actor: effectivePrefs.activeUserName,
                  actorRole: effectiveRole,
                  action: 'KML_IMPORT_STAGED',
                  targetUid: 'kml_staging',
                  summary: `Đưa ${newProposals.length} điểm KML vào Outbox chờ duyệt (offline)`,
                },
                ...prev.auditLogs,
              ],
            }
          : prev
      );
      showNotice(`Đang ngoại tuyến: Đã xếp ${newProposals.length} đề xuất KML vào hàng đợi đồng bộ.`);
      return;
    }

    setState((prev) =>
      prev
        ? {
            ...prev,
            proposals: [...newProposals, ...prev.proposals],
            auditLogs: [
              {
                id: `aud_kml_${Date.now()}`,
                timestamp: now,
                actor: effectivePrefs.activeUserName,
                actorRole: effectiveRole,
                action: 'KML_IMPORT_STAGED',
                targetUid: 'kml_staging',
                summary: `Đưa ${newProposals.length} điểm KML Google My Maps vào hàng chờ duyệt (không ghi đè trực tiếp)`,
              },
              ...prev.auditLogs,
            ],
          }
        : prev
    );
    if (authSession.status === 'authenticated' && authSession.uid) {
      for (const p of newProposals) {
        void submitProposalToFirestore(p, authSession.uid).catch(() => {});
      }
    }
    showNotice(
      `Đã tạo ${newProposals.length} đề xuất vị trí từ KML vào mục Đề Xuất (chờ phê duyệt, không ghi đè dữ liệu chính thức).`
    );
  };

  const handleAuditKmlExport = (info: {
    scope: 'public' | 'member' | 'admin';
    format: 'kml' | 'csv';
    count: number;
  }) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            auditLogs: [
              {
                id: `aud_kmlexp_${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor: effectivePrefs.activeUserName,
                actorRole: effectiveRole,
                action: 'KML_EXPORTED',
                targetUid: `export_${info.format}_${info.scope}`,
                summary: `Xuất ${info.format.toUpperCase()} (${info.count} mục) theo phạm vi "${info.scope}"`,
              },
              ...prev.auditLogs,
            ],
          }
        : prev
    );
  };

  const handleSaveDashboardConfig = async (nextConfig: DashboardRoleConfig) => {
    if (!isTrueAdmin || !authSession.uid) {
      showNotice('Chỉ Quản trị viên đã đăng nhập mới có quyền lưu cấu hình Dashboard.');
      return;
    }
    const stamped: DashboardRoleConfig = {
      ...nextConfig,
      updatedAt: new Date().toISOString(),
      updatedByUid: authSession.uid,
    };
    setState((prev) =>
      prev
        ? {
            ...prev,
            dashboardConfig: stamped,
            auditLogs: [
              {
                id: `aud_dash_${Date.now()}`,
                timestamp: stamped.updatedAt,
                actor: effectivePrefs.activeUserName,
                actorRole: effectiveRole,
                action: 'DASHBOARD_CONFIG_UPDATE',
                targetUid: 'dashboardConfig/global',
                summary: 'Cập nhật thứ tự widget Dashboard và ma trận truy cập P0/P1/P2',
              },
              ...prev.auditLogs,
            ],
          }
        : prev
    );
    if (!isOfflineEffective) {
      await saveDashboardConfigToFirestore(stamped, authSession.uid);
    }
    showNotice('Đã lưu cấu hình Widget Dashboard & Ma trận quyền P0/P1/P2 lên Firestore.');
  };

  const handleMigrateSeedToFirestore = async () => {
    if (!isTrueAdmin || !authSession.uid) {
      showNotice('Cần đăng nhập tài khoản Quản trị viên để di trú dữ liệu lên Firestore.');
      return;
    }
    const res = await migrateClanSeedToFirestore({
      units: state.dataset.units,
      events: state.events,
      mapLocations: state.mapLocations,
      adminUid: authSession.uid,
      adminName: effectivePrefs.activeUserName,
      adminRole: effectiveRole,
      familyName: state.dataset.familyName,
    });
    showNotice(
      `Đã di trú thành công ${res.migratedUnits} cụm hồ sơ (tách P0/P1 công khai và P2 PII riêng tư) lên Cloud Firestore.`
    );
  };

  const handleLoadUserRolesDirectory = async (): Promise<UserRoleDirectoryEntry[]> => {
    if (!isTrueAdmin) return [];
    return await listUserRolesForAdmin();
  };

  const handleUpdateUserRoleByAdmin = async (params: {
    targetUid: string;
    role: Exclude<RoleId, 'guest'>;
    branchScope: string;
    linkedUnitUid?: string;
    revoked: boolean;
    currentSessionNonce: number;
  }) => {
    if (!isTrueAdmin || !authSession.uid) return;
    await updateUserRoleByAdmin({
      ...params,
      adminUid: authSession.uid,
      adminName: effectivePrefs.activeUserName,
      adminRole: effectiveRole,
    });
    showNotice(
      params.revoked
        ? `Đã thu hồi quyền và vô hiệu hóa phiên của tài khoản ${params.targetUid}.`
        : `Đã cập nhật vai trò ${params.role} cho tài khoản.`
    );
  };

  const pendingProposalCount = state.proposals.filter((p) => p.status === 'pending').length;
  const pendingLocationsCount = state.proposals.filter(
    (p) => p.status === 'pending' && p.type === 'update_location'
  ).length;
  const language: AppLanguage = effectivePrefs.language || 'vi';
  const densityMode: UiDensityMode =
    effectivePrefs.uiDensityMode || (effectivePrefs.elderMode ? 'simple' : 'pro');

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F5F4] transition-colors">
      <SkipToContent />
      <div id="main-content" tabIndex={-1}>
      <div id="app-workspace-shell" className="min-h-screen flex flex-col">
        <Header
          activeTab={activeTab}
          language={language}
          clanProfile={clanProfile}
          onSelectTab={setActiveTab}
          onOpenProposalModal={() => openProposeForUnit(null, 'edit_profile')}
          onExportPng={() => {
            if (activeTab === 'tree' && treeExportHandlersRef.current) {
              treeExportHandlersRef.current.exportPng();
            } else {
              downloadClanExportPng(scopedDataset.units, clanProfile);
            }
          }}
          onExportSvg={() => {
            if (activeTab === 'tree' && treeExportHandlersRef.current) {
              treeExportHandlersRef.current.exportSvg();
            } else {
              downloadClanExportSvg(scopedDataset.units, clanProfile);
            }
          }}
          onExportPdf={() => {
            setPrintPosterOpen(true);
          }}
          canSubmitProposal={perms.canSubmitProposal}
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        />

        {systemSettings.enableResponsiveTesting && <ResponsiveTester enabled={true} />}

        <WorkspaceToolbar
          prefs={effectivePrefs}
          authSession={authSession}
          effectiveRole={effectiveRole}
          browserOnline={browserOnline}
          onUpdatePrefs={updatePrefs}
          pendingProposalCount={pendingProposalCount}
          offlineQueue={state.offlineQueue}
          onSyncOfflineQueue={handleSyncOfflineQueue}
          onOpenFirstConflict={() => {
            const first = state.offlineQueue.find((q) => q.status === 'conflict') || null;
            setActiveConflictItem(first);
          }}
          onJumpToProposals={() => setActiveTab('proposals')}
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOut={() => void handleSignOut()}
          onSetPreviewMode={handleSetPreviewMode}
          onQuickShare={() => void handleQuickShare()}
        />

        {bannerMessage && (
          <div
            role="status"
            aria-live="polite"
            className="no-print bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs sm:text-sm px-4 py-2.5 text-center font-medium"
          >
            {bannerMessage}
          </div>
        )}

        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {activeTab === 'dashboard' && (
            <DashboardPage
                units={scopedDataset.units}
                rawUnitsCount={state.dataset.units.length}
                familyName={scopedDataset.familyName}
                clanProfile={clanProfile}
                proposals={state.proposals}
                events={state.events}
                tributes={state.tributes}
                campaigns={state.campaigns}
                contributions={state.contributions}
                wallet={state.wallet || DEFAULT_MEMBER_WALLET}
                mapLocations={scopedMapLocations}
                locationDrafts={state.locationDrafts || []}
                myMapConfigs={state.myMapConfigs || SAMPLE_MY_MAP_CONFIGS}
                pendingLocationsCount={pendingLocationsCount}
                offlineQueue={state.offlineQueue}
                revisions={state.revisions}
                auditLogs={state.auditLogs}
                dispatchLogs={state.dispatchLogs || []}
                dashboardConfig={state.dashboardConfig}
                authSession={authSession}
                effectiveRole={effectiveRole}
                activeUserName={effectivePrefs.activeUserName}
                densityMode={densityMode}
                language={language}
                elderMode={effectivePrefs.elderMode}
                reducedMotion={effectivePrefs.reducedMotion}
              isOfflineEffective={isOfflineEffective}
              lastSyncedAt={effectivePrefs.lastSyncedAt}
              firestoreConnected={firestoreConnected}
              onJumpToTab={setActiveTab}
              onSelectUnit={(uid) => setSelectedUnitUid(uid)}
              onRsvpEvent={handleRsvpEvent}
              onReviewProposal={handleReviewProposal}
              onVerifyContribution={handleVerifyContribution}
              onConfirmBankTopup={handleConfirmBankTopup}
              onSyncOfflineQueue={handleSyncOfflineQueue}
              onOpenConflictModal={(item) => setActiveConflictItem(item)}
              onRestoreRevision={handleRestoreRevision}
              onSaveDashboardConfig={handleSaveDashboardConfig}
              onMigrateSeedToFirestore={handleMigrateSeedToFirestore}
              onSignInGoogle={() => void handleSignInGoogle()}
              onQuickShare={() => void handleQuickShare()}
              onSaveMapLocation={handleSaveMapLocation}
              onSubmitLocationProposal={handleSubmitLocationProposal}
              onSaveLocationDraft={handleSaveLocationDraft}
              onDeleteLocationDraft={handleDeleteLocationDraft}
              onSaveMyMapConfig={handleSaveMyMapConfig}
              onStageKmlProposals={handleStageKmlProposals}
              onAuditKmlExport={handleAuditKmlExport}
              onLoadUserRolesDirectory={handleLoadUserRolesDirectory}
              onUpdateUserRoleByAdmin={handleUpdateUserRoleByAdmin}
              onExportFullBackup={handleExportFullBackup}
            />
          )}

          {activeTab === 'tree' && (
            <TreeExplorer
              dataset={scopedDataset}
              clanProfile={clanProfile}
              elderMode={effectivePrefs.elderMode}
              reducedMotion={effectivePrefs.reducedMotion}
              focusMode={focusMode}
              focusUnitUid={focusUnitUid}
              highlightedUnitUid={highlightedUnitUid}
              flyToRequest={flyToRequest}
              lineagePalette={lineagePalette}
              onChangeFocus={(mode, uid) => {
                setFocusMode(mode);
                setFocusUnitUid(uid);
              }}
              onHighlightUnit={(uid) => setHighlightedUnitUid(uid)}
              onRequestFlyTo={triggerFlyToUnit}
              onOpenProfile={(uid) => setSelectedUnitUid(uid)}
              onChangeLineagePalette={(paletteId) => setLineagePalette(paletteId)}
              onRegisterExportHandlers={handleRegisterExportHandlers}
              onOpenQuickSearch={() => setQuickSearchOpen(true)}
              onOpenKinship={(uid) => {
                setKinshipInitialAUid(uid || highlightedUnitUid || null);
                setKinshipOpen(true);
              }}
              onOpenPrintPoster={() => setPrintPosterOpen(true)}
              dynamicRootUid={dynamicRootUid}
              onChangeDynamicRoot={(uid) => {
                setDynamicRootUid(uid);
                setActiveTab('tree');
              }}
              kinshipPathUids={kinshipPathUids}
              onClearKinshipPath={() => setKinshipPathUids(new Set())}
              onQuickAddChild={(unit) => openProposeForUnit(unit, 'add_member')}
            />
          )}

          {activeTab === 'directory' && (
            <MemberDirectory
              dataset={scopedDataset}
              elderMode={effectivePrefs.elderMode}
              onSelectUnit={(uid) => setSelectedUnitUid(uid)}
            />
          )}

          {activeTab === 'ancestral_hall' && (
            <div className="space-y-6">
              <div className="border-b border-stone-200 dark:border-stone-800 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
                    {UI_LABELS[language].nav.ancestral_hall}
                  </h1>
                  <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                    Không gian dâng hương, chọn vật phẩm thờ cúng (giá trị ảo &amp; VNĐ), đặt đúng vị trí chỉ định trong Từ đường và tự động mua theo sự kiện đã chọn.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('rituals')}
                  className="px-3.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shrink-0 min-h-[38px]"
                >
                  Xem Lịch Giỗ &amp; Đối Soát Quỹ Từ Đường →
                </button>
              </div>

              <AncestralHallArena
                wallet={state.wallet || DEFAULT_MEMBER_WALLET}
                placedOfferings={state.placedOfferings || SAMPLE_PLACED_OFFERINGS}
                tributes={state.tributes}
                events={state.events}
                activeUserName={effectivePrefs.activeUserName}
                activeRole={effectiveRole}
                activeUnitUid={authSession.linkedUnitUid}
                allUnits={scopedDataset.units}
                persons={scopedDataset.persons}
                elderMode={effectivePrefs.elderMode}
                reducedMotion={effectivePrefs.reducedMotion}
                isOffline={isOfflineEffective}
                onPlaceOffering={handlePlaceHallOffering}
                onBuyToInventory={handleBuyToInventory}
                onPlaceInventoryAtSlot={handlePlaceInventoryAtSlot}
                onTopUpWallet={handleTopUpWallet}
                onSaveAutoOfferingRule={handleSaveAutoOfferingRule}
                onRunAutoOfferingForCheckedEvents={handleRunAutoOfferingForCheckedEvents}
                onInspectUnitProfile={(uid) => setSelectedUnitUid(uid)}
              />
            </div>
          )}

          {activeTab === 'rituals' && (
            <RitualsAndEvents
              units={scopedDataset.units}
              events={state.events}
              tributes={state.tributes}
              eventComments={state.eventComments}
              campaigns={state.campaigns}
              contributions={state.contributions}
              activeRole={effectiveRole}
              activeUserName={effectivePrefs.activeUserName}
              isOffline={isOfflineEffective}
              preselectedIncenseUnitUid={incensePreselectUid}
              onRsvpEvent={handleRsvpEvent}
              onCreateEvent={handleCreateEvent}
              onAddEventComment={handleAddEventComment}
              onModerateEventComment={handleModerateEventComment}
              onSubmitTribute={handleSubmitTribute}
              onModerateTribute={handleModerateTribute}
              onSubmitContribution={handleSubmitContribution}
              onVerifyContribution={handleVerifyContribution}
              onOpenAncestralHall={() => setActiveTab('ancestral_hall')}
              onOpenSystemSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'proposals' && (
            <ProposalCenter
              units={scopedDataset.units}
              proposals={state.proposals}
              auditLogs={state.auditLogs}
              activeRole={effectiveRole}
              activeUserName={effectivePrefs.activeUserName}
              activeBranchScope={effectivePrefs.activeBranchScope}
              onReviewProposal={handleReviewProposal}
              onOpenNewProposal={() => openProposeForUnit(null, 'edit_profile')}
            />
          )}

          {activeTab === 'heritage' && (
            <HeritageAndImport
              dataset={scopedDataset}
              assets={state.assets}
              mapLocations={scopedMapLocations}
              locationDrafts={state.locationDrafts || []}
              myMapConfigs={state.myMapConfigs || SAMPLE_MY_MAP_CONFIGS}
              offlineQueue={state.offlineQueue}
              activeRole={effectiveRole}
              activeUserName={effectivePrefs.activeUserName}
              activeBranchScope={effectivePrefs.activeBranchScope}
              activeUnitUid={authSession.linkedUnitUid}
              elderMode={effectivePrefs.elderMode}
              reducedMotion={effectivePrefs.reducedMotion}
              isOffline={isOfflineEffective}
              focusedMapUnitUid={focusedMapUnitUid}
              pendingLocationsCount={pendingLocationsCount}
              lastSyncedAt={effectivePrefs.lastSyncedAt}
              clanFamilyName={clanProfile.shortName}
              onSelectUnit={(uid) => setSelectedUnitUid(uid)}
              onSaveMapLocation={handleSaveMapLocation}
              onSubmitLocationProposal={handleSubmitLocationProposal}
              onSaveLocationDraft={handleSaveLocationDraft}
              onDeleteLocationDraft={handleDeleteLocationDraft}
              onSaveMyMapConfig={handleSaveMyMapConfig}
              onStageKmlProposals={handleStageKmlProposals}
              onAuditKmlExport={handleAuditKmlExport}
              onQuickIncense={(uid) => {
                setIncensePreselectUid(uid);
                setActiveTab('rituals');
              }}
              onCommitStagedImport={handleCommitStagedImport}
              onSyncOfflineQueue={handleSyncOfflineQueue}
              onResetToOriginalSeed={() => {
                localStorage.removeItem(LOCAL_STORAGE_KEY);
                void initializeFromSeedFile();
                showNotice('Đã khôi phục toàn bộ dữ liệu gốc 152 cụm hồ sơ.');
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SystemSettingsPage
              units={scopedDataset.units}
              settings={state.systemSettings || DEFAULT_SYSTEM_SETTINGS}
              prefs={effectivePrefs}
              dispatchLogs={state.dispatchLogs || []}
              wallet={state.wallet || DEFAULT_MEMBER_WALLET}
              placedOfferings={state.placedOfferings || SAMPLE_PLACED_OFFERINGS}
              tributes={state.tributes}
              firestoreConnected={firestoreConnected}
              onSaveSettings={handleSaveSystemSettings}
              onResetSettings={handleResetSystemSettings}
              onUpdatePrefs={updatePrefs}
              onUpgradeAncestorDeathDate={handleUpgradeAncestorDeathDate}
              onUpgradeDirectChildContact={handleUpgradeDirectChildContact}
              onRunDispatchPreview={handleRunDispatchPreview}
              onOpenProfile={(uid) => setSelectedUnitUid(uid)}
              onOpenProposeContact={(unit) => openProposeForUnit(unit, 'update_contact')}
              onTopUpWallet={handleTopUpWallet}
              onConfirmBankTopup={handleConfirmBankTopup}
              onOpenAncestralHall={() => setActiveTab('ancestral_hall')}
            />
          )}

          {(activeTab as string) === 'review' && (
            <AdminReviewManagementPage authSession={authSession} />
          )}
        </main>

        <footer className="no-print border-t border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/40 dark:bg-[#181614] py-6 px-4 sm:px-6 text-xs text-stone-500 dark:text-stone-400">
          <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div data-testid="footer-clan-info">
              Gia Phả {clanProfile.displayName}
              {clanProfile.originRegion ? ` · ${clanProfile.originRegion}` : ''}
              {clanProfile.tagline ? ` · ${clanProfile.tagline}` : ''}
              {(clanProfile.contactPerson || clanProfile.contactEmail) && (
                <span className="ml-2 text-stone-400 dark:text-stone-500">
                  ({[clanProfile.contactPerson, clanProfile.contactEmail].filter(Boolean).join(' · ')})
                </span>
              )}
            </div>
            <div>
              Dữ liệu phả đồ gốc trích từ <code className="font-mono-tabular">gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json</code> · Các mục lịch giỗ, quỹ và địa điểm mẫu được gắn nhãn rõ ràng
            </div>
          </div>
        </footer>
      </div>

      <ProfileDrawer
        unit={selectedUnit}
        allUnits={scopedDataset.units}
        familyName={scopedDataset.familyName}
        activeRole={effectiveRole}
        activeUserName={effectivePrefs.activeUserName}
        activeBranchScope={effectivePrefs.activeBranchScope}
        activeUnitUid={authSession.linkedUnitUid}
        auditLogs={state.auditLogs}
        assets={state.assets}
        mapLocations={scopedMapLocations}
        placedOfferings={state.placedOfferings || SAMPLE_PLACED_OFFERINGS}
        revisions={state.revisions}
        onRestoreRevision={handleRestoreRevision}
        onClose={() => setSelectedUnitUid(null)}
        onSelectUnit={(uid) => setSelectedUnitUid(uid)}
        onHighlightOnTree={(uid) => {
          setFocusMode('all');
          setFocusUnitUid(null);
          setHighlightedUnitUid(uid);
          triggerFlyToUnit(uid);
          setSelectedUnitUid(null);
          setActiveTab('tree');
        }}
        onFocusAncestors={(uid) => {
          setFocusMode('ancestors');
          setFocusUnitUid(uid);
          setHighlightedUnitUid(uid);
          triggerFlyToUnit(uid);
          setSelectedUnitUid(null);
          setActiveTab('tree');
        }}
        onFocusDescendants={(uid) => {
          setFocusMode('descendants');
          setFocusUnitUid(uid);
          setHighlightedUnitUid(uid);
          triggerFlyToUnit(uid);
          setSelectedUnitUid(null);
          setActiveTab('tree');
        }}
        onOpenProposeEdit={(unit) => {
          setSelectedUnitUid(null);
          openProposeForUnit(unit, 'edit_profile');
        }}
        onOpenProposeChild={(unit) => {
          setSelectedUnitUid(null);
          openProposeForUnit(unit, 'add_member');
        }}
        onOpenProposeContact={(unit) => {
          setSelectedUnitUid(null);
          openProposeForUnit(unit, 'update_contact');
        }}
        onQuickIncense={(unit) => {
          setIncensePreselectUid(unit.uid);
          setSelectedUnitUid(null);
          setActiveTab('rituals');
        }}
        onDirectUpdateProfile={handleDirectUpdateProfile}
        onNavigateTab={(tab) => {
          setSelectedUnitUid(null);
          setActiveTab(tab);
        }}
        onOpenUnitOnMap={(uid) => {
          setFocusedMapUnitUid(uid);
          setSelectedUnitUid(null);
          setActiveTab('heritage');
        }}
      />

      <ProposalModal
        key={`${proposalTargetUid || 'none'}_${proposalMode}_${proposalModalOpen}`}
        isOpen={proposalModalOpen}
        units={scopedDataset.units}
        mapLocations={scopedMapLocations}
        initialTargetUid={proposalTargetUid}
        initialMode={proposalMode}
        activeUserName={effectivePrefs.activeUserName}
        activeRole={effectiveRole}
        onClose={() => setProposalModalOpen(false)}
        onSubmit={handleSubmitProposal}
      />

      <ConflictResolutionModal
        item={activeConflictItem}
        onClose={() => setActiveConflictItem(null)}
        onResolve={handleResolveConflict}
      />

      <ReviewOverlay
        enabled={state.systemSettings?.review?.enabled || false}
        onSubmitReview={handleSubmitReview}
        authSession={authSession}
        effectiveRole={effectiveRole}
      />

      <QuickSearchModal
        open={quickSearchOpen}
        units={scopedDataset.units}
        onClose={() => setQuickSearchOpen(false)}
        onJumpToUnit={(uid) => {
          setActiveTab('tree');
          setHighlightedUnitUid(uid);
          triggerFlyToUnit(uid);
        }}
        onOpenProfile={(uid) => setSelectedUnitUid(uid)}
        onSetRoot={(uid) => {
          setDynamicRootUid(uid);
          setActiveTab('tree');
          setHighlightedUnitUid(uid);
        }}
        onOpenKinship={(uid) => {
          setKinshipInitialAUid(uid);
          setKinshipOpen(true);
        }}
      />

      <KinshipModal
        open={kinshipOpen}
        units={scopedDataset.units}
        initialUnitAUid={kinshipInitialAUid}
        onClose={() => setKinshipOpen(false)}
        onHighlightPathOnTree={(pathUids, focusUid) => {
          setKinshipPathUids(new Set(pathUids));
          setDynamicRootUid(null);
          setActiveTab('tree');
          setHighlightedUnitUid(focusUid);
          triggerFlyToUnit(focusUid);
        }}
      />

      <PrintPosterModal
        open={printPosterOpen}
        units={scopedDataset.units}
        clanProfile={clanProfile}
        isPublicRole={effectiveRole === 'guest'}
        onClose={() => setPrintPosterOpen(false)}
      />
      </div>
    </div>
  );
}

export default App;
