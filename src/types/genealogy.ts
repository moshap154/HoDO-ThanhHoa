export type NotificationChannelId =
  | 'zalo'
  | 'social'
  | 'sms'
  | 'email'
  | 'web_push';

export interface ContactChannels {
  phone?: string;
  zaloId?: string;
  zaloOaFollowed?: boolean;
  socialPlatform?: 'facebook_messenger' | 'telegram' | 'other';
  socialHandle?: string;
  email?: string;
  preferredChannel?: NotificationChannelId;
  notificationOptIn: boolean;
  contactPrivacy: PrivacyLevel;
  dataStatus: DataVerificationStatus;
}

export interface RawPersonRef {
  title: string;
  name: string;
  deceased: boolean;
  order?: number;
  lunarDeathDate?: string;
  contactChannels?: Partial<ContactChannels>;
}

export interface CareerTimelineEntry {
  id: string;
  period: string;
  title: string;
  location?: string;
  note?: string;
}

export interface FieldPrivacySettings {
  birthDate: PrivacyLevel;
  contact: PrivacyLevel;
  residence: PrivacyLevel;
  career: PrivacyLevel;
  media: PrivacyLevel;
}

export interface RawClanNode {
  uid: string;
  id: string;
  parentUid: string | null;
  sheet: string;
  generation: number;
  husband: RawPersonRef;
  wives: RawPersonRef[];
  notes: string[];
  gender?: 'male' | 'female' | 'unknown';
  courtesyName?: string;
  solarBirthDate?: string;
  lunarBirthDate?: string;
  solarDeathDate?: string;
  lunarDeathDate?: string;
  birthPlace?: string;
  hometown?: string;
  occupation?: string;
  portraitUrl?: string;
  motherName?: string;
  biography?: string;
  residenceArea?: string;
  residencePrivacy?: PrivacyLevel;
  residenceHistory?: string[];
  achievements?: string[];
  clanContributions?: string[];
  careerTimeline?: CareerTimelineEntry[];
  gravesiteNote?: string;
  gravesiteStatus?: 'verified' | 'estimated' | 'unknown';
  residenceCoords?: GeoPointInfo;
  graveCoords?: GeoPointInfo;
  sourceName?: string;
  sourceProvider?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  fieldPrivacy?: Partial<FieldPrivacySettings>;
  contactChannels?: Partial<ContactChannels>;
}

export interface RawClanExport {
  version: string;
  family_name: string;
  exported_at: string;
  total_nodes: number;
  nodes: RawClanNode[];
}

export type DataVerificationStatus =
  | 'verified'
  | 'uncollected'
  | 'disputed'
  | 'pending_review';

export type LocationWorkflowStatus =
  | 'draft'
  | 'pending_review'
  | 'needs_info'
  | 'verified'
  | 'rejected'
  | 'editing'
  | 'conflict';

export type PrivacyLevel =
  | 'private'
  | 'family'
  | 'branch_only'
  | 'clan_members'
  | 'public';

export type LocationPrecision =
  | 'exact'
  | 'ward_approx'
  | 'province_approx'
  | 'name_only';

export type GeoLayerKey =
  | 'que_quan'
  | 'noi_sinh'
  | 'thanh_vien'
  | 'di_cu'
  | 'mo_phan'
  | 'tu_duong';

export type GeoLocationType =
  | 'ancestral_origin'
  | 'birthplace'
  | 'residence'
  | 'workplace'
  | 'migration_stop'
  | 'gravesite'
  | 'ancestral_hall'
  | 'gathering_point'
  | 'heritage_site';

export interface GeoPointInfo {
  lat: number;
  lng: number;
  precision: LocationPrecision;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
  cemeteryName?: string;
  plotCode?: string;
  updatedAt?: string;
}

export interface MigrationStage {
  id: string;
  order: number;
  fromArea: string;
  fromLat?: number;
  fromLng?: number;
  toArea: string;
  toLat?: number;
  toLng?: number;
  provinceName?: string;
  periodLabel: string;
  validFrom?: string;
  validTo?: string;
  reason?: string;
  sourceEvidence?: string;
  verificationStatus: LocationWorkflowStatus;
  privacy: PrivacyLevel;
}

export type RoleId =
  | 'super_admin'
  | 'clan_admin'
  | 'branch_admin'
  | 'editor'
  | 'member'
  | 'guest';

export interface SpouseEntry {
  uid: string;
  order: number;
  title: string;
  name: string;
  deceased: boolean;
  isUnknown: boolean;
  dataStatus: DataVerificationStatus;
  lunarDeathDate?: string;
  contactChannels?: ContactChannels;
}

export interface DaughterEntry {
  order: number;
  title: string;
  name: string;
  deceased: boolean;
  isUnknown: boolean;
  lunarDeathDate?: string;
  contactChannels?: ContactChannels;
}

export interface ClanUnit {
  uid: string;
  paperId: string;
  parentUid: string | null;
  sheet: string;
  generation: number;
  generationLabel: string;
  branchId: string;
  branchName: string;
  isDaughterGroup: boolean;
  version?: number;
  updatedAt?: string;
  updatedBy?: string;
  husband: {
    title: string;
    name: string;
    deceased: boolean;
    isUnknown: boolean;
    dataStatus: DataVerificationStatus;
  };
  wives: SpouseEntry[];
  daughters: DaughterEntry[];
  notes: string[];
  isMartyr: boolean;
  isWoundedSoldier: boolean;
  gender?: 'male' | 'female' | 'unknown';
  courtesyName?: string;
  biography?: string;
  solarBirthDate?: string;
  lunarBirthDate?: string;
  solarBirthYear?: string;
  solarDeathDate?: string;
  lunarDeathDate?: string;
  lunarDeathDay?: number;
  lunarDeathMonth?: number;
  isLunarLeapMonth?: boolean;
  birthPlace?: string;
  birthCoords?: GeoPointInfo;
  hometown?: string;
  hometownCoords?: GeoPointInfo;
  occupation?: string;
  workplaceArea?: string;
  workplaceCoords?: GeoPointInfo;
  workplacePrivacy?: PrivacyLevel;
  portraitUrl?: string;
  motherName?: string;
  residenceArea?: string;
  residencePrivacy: PrivacyLevel;
  residenceHistory?: string[];
  migrationHistory?: MigrationStage[];
  achievements?: string[];
  clanContributions?: string[];
  careerTimeline?: CareerTimelineEntry[];
  gravesiteNote?: string;
  gravesiteStatus?: 'verified' | 'estimated' | 'unknown';
  burialDate?: string;
  graveCaretakerName?: string;
  tombstoneImageUrl?: string;
  residenceCoords?: GeoPointInfo;
  graveCoords?: GeoPointInfo;
  sourceName?: string;
  sourceProvider?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  fieldPrivacy?: FieldPrivacySettings;
  contactChannels?: ContactChannels;
  dataStatus: DataVerificationStatus;
  /** Optional backward-compatible fields learned from Gia Pha OS */
  motherSpouseUid?: string;
  marriageStatus?: 'married' | 'divorced' | 'widowed';
  marriageDate?: string;
  relationshipType?: 'biological' | 'adopted' | 'step';
}

export interface PersonRecord {
  personId: string;
  unitUid: string;
  paperId: string;
  roleInUnit: 'patriarch' | 'spouse' | 'daughter';
  orderInUnit?: number;
  title: string;
  name: string;
  displayName: string;
  generation: number;
  generationLabel: string;
  branchId: string;
  branchName: string;
  sheet: string;
  deceased: boolean;
  isUnknown: boolean;
  isMartyr: boolean;
  notes: string[];
  dataStatus: DataVerificationStatus;
  lunarDeathDate?: string;
  contactChannels?: ContactChannels;
}

export interface BranchSummary {
  branchId: string;
  branchName: string;
  rootUid: string;
  sheet: string;
  patriarchName: string;
  unitCount: number;
  personCount: number;
  livingCount: number;
  deceasedCount: number;
  martyrCount: number;
}

export interface ParsedClanDataset {
  version: string;
  familyName: string;
  exportedAt: string;
  declaredTotalNodes: number;
  units: ClanUnit[];
  persons: PersonRecord[];
  branches: BranchSummary[];
  warnings: string[];
  stats: {
    totalUnits: number;
    totalPersons: number;
    livingPersons: number;
    deceasedPersons: number;
    martyrsCount: number;
    unknownEntriesCount: number;
    generations: number[];
    sheets: string[];
  };
}

export interface TreeNode {
  unit: ClanUnit;
  children: TreeNode[];
  subtreeUnitCount: number;
}

export type ProposalType =
  | 'add_member'
  | 'edit_profile'
  | 'add_event'
  | 'update_location'
  | 'update_contact';

export type ProposalStatus =
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'needs_info'
  | 'editing'
  | 'conflict';

export interface Proposal {
  id: string;
  type: ProposalType;
  targetUnitUid: string;
  targetDisplayName: string;
  branchId: string;
  isUrgent: boolean;
  submittedBy: string;
  submittedRole: RoleId;
  submittedAt: string;
  reason: string;
  sourceEvidence: string;
  beforeSnapshot: Record<string, string | boolean | string[] | GeoPointInfo | MigrationStage[] | MapLocationItem>;
  afterSnapshot: Record<string, string | boolean | string[] | GeoPointInfo | MigrationStage[] | MapLocationItem>;
  status: ProposalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: RoleId;
  action:
    | 'APPROVE_PROPOSAL'
    | 'REJECT_PROPOSAL'
    | 'REQUEST_INFO'
    | 'IMPORT_STAGED'
    | 'SEED_INIT'
    | 'SYSTEM_SETTINGS_UPDATE'
    | 'DATA_UPGRADE_ADMIN'
    | 'PROFILE_DIRECT_UPDATE'
    | 'WALLET_TOPUP_CONFIRMED'
    | 'MAP_LOCATION_ADDED'
    | 'MAP_LOCATION_UPDATED'
    | 'LOCATION_DRAFT_SAVED'
    | 'KML_EXPORTED'
    | 'KML_IMPORT_STAGED'
    | 'MY_MAPS_CONFIG_UPDATED'
    | 'OFFLINE_SYNC_APPLIED'
    | 'CONFLICT_KEEP_SERVER'
    | 'CONFLICT_KEEP_LOCAL'
    | 'CONFLICT_MERGED'
    | 'CREATE_CLAN_EVENT'
    | 'RECONCILE_CONTRIBUTION'
    | 'DASHBOARD_CONFIG_UPDATE'
    | 'RESTORE_REVISION';
  targetUid: string;
  summary: string;
  beforeValue?: string;
  afterValue?: string;
}

export interface ClanEvent {
  id: string;
  title: string;
  category: 'gio_to' | 'gio_rieng' | 'hop_ho' | 'chap_mo' | 'le_tet';
  calendarType: 'lunar' | 'solar';
  originalDateText: string;
  solarEquivalent: string;
  locationName: string;
  organizer: string;
  branchScope: string;
  description: string;
  rsvpGoing: number;
  rsvpDeclined: number;
  rsvpUnsure: number;
  userRsvp?: 'going' | 'declined' | 'unsure';
  livestreamConfigured: boolean;
  livestreamStatusNote: string;
}

export interface IncenseTribute {
  id: string;
  targetUnitUid: string;
  targetName: string;
  senderName: string;
  branchLabel: string;
  message: string;
  createdAt: string;
  visibility: 'clan_members' | 'public' | 'private';
  moderationStatus: 'approved' | 'pending';
}

export interface FundCampaign {
  id: string;
  title: string;
  description: string;
  recipientUnit: string;
  targetAmountVnd: number;
  verifiedAmountVnd: number;
  deadline: string;
  bankAdapterNote: string;
}

export interface FundContribution {
  id: string;
  campaignId: string;
  contributorName: string;
  isAnonymous: boolean;
  amountVnd: number;
  referenceCode: string;
  status: 'awaiting_reconciliation' | 'verified_by_treasurer';
  createdAt: string;
  note: string;
}

export interface HeritageAsset {
  id: string;
  title: string;
  category: 'pha_ky' | 'van_bia' | 'anh_tu_lieu' | 'ghi_am';
  periodLabel: string;
  contributor: string;
  source: string;
  privacy: PrivacyLevel;
  linkedUnitUid?: string;
  linkedName?: string;
  summary: string;
  version: number;
}

export interface MapLocationItem {
  id: string;
  title: string;
  layer: GeoLayerKey;
  locationType?: GeoLocationType;
  branchId?: string;
  branchScope: string;
  generation?: number;
  areaLabel: string;
  address?: string;
  historicalPlaceName?: string;
  currentPlaceName?: string;
  validFrom?: string;
  validTo?: string;
  geometryType?: 'Point' | 'LineString';
  lastMileDirection: string;
  description?: string;
  sourceEvidence?: string;
  imageUrls?: string[];
  verificationStatus:
    | 'verified'
    | 'estimated'
    | 'uncollected'
    | 'draft'
    | 'pending_review'
    | 'needs_info'
    | 'rejected'
    | 'editing'
    | 'conflict';
  privacy: PrivacyLevel;
  linkedUnitUid?: string;
  linkedPersonName?: string;
  isSamplePlaceholder: boolean;
  lat?: number;
  lng?: number;
  fromArea?: string;
  fromLat?: number;
  fromLng?: number;
  migrationPeriod?: string;
  migrationReason?: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
  precision?: LocationPrecision;
  memberCount?: number;
  cemeteryName?: string;
  plotRow?: string;
  burialDate?: string;
  caretakerName?: string;
  localPlot?: {
    zone: 'tu_duong' | 'nghia_trang_mo_to' | 'nghia_trang_khu_a' | 'nghia_trang_khu_b' | 'ngo_xom';
    gridX: number;
    gridY: number;
    plotCode?: string;
  };
  addedBy?: string;
  submittedUid?: string;
  reviewedBy?: string;
  reviewedUid?: string;
  syncStatus?: 'synced' | 'pending_sync' | 'conflict' | 'local_draft';
  version?: number;
  updatedAt?: string;
}

export interface ClanMyMapConfig {
  id: string;
  label: string;
  branchId: string;
  branchName: string;
  mapId: string;
  visibility: PrivacyLevel;
  layersIncluded: GeoLayerKey[];
  description?: string;
  updatedAt: string;
  updatedByUid: string;
}

export interface StagedImportCandidate {
  tempId: string;
  sourceFormat: 'json' | 'csv' | 'gedcom' | 'xlsx' | 'docx' | 'pdf' | 'image_ocr' | 'han_nom';
  extractionMode: 'verbatim' | 'inferred';
  confidence: number;
  name: string;
  title: string;
  generation: number;
  parentHint: string;
  deceased: boolean;
  birthDateHint?: string;
  deathDateHint?: string;
  sourceLocationHint?: string;
  duplicateMatchUid?: string;
  duplicateMatchName?: string;
  selectedAction: 'import_as_draft' | 'skip' | 'link_existing';
}

export interface OfflineQueueItem {
  id: string;
  createdAt: string;
  actionType: 'proposal' | 'tribute' | 'rsvp' | 'note' | 'profile_edit' | 'map_location';
  summary: string;
  status: 'pending' | 'syncing' | 'synced' | 'conflict' | 'failed';
  payload: unknown;
  ownerUid?: string;
  targetEntityType?: 'member_unit' | 'proposal' | 'event' | 'map_location' | 'tribute' | 'note';
  targetEntityId?: string;
  baseVersion?: number;
  conflictServerSnapshot?: Record<string, unknown>;
  conflictLocalSnapshot?: Record<string, unknown>;
  conflictFields?: string[];
  conflictReason?: string;
  errorMessage?: string;
}

export type FontScalePreset = 'sm' | 'md' | 'lg';
export type AppLanguage = 'vi' | 'en';
export type UiDensityMode = 'simple' | 'pro';

export interface UiPreferences {
  theme: 'light' | 'dark';
  elderMode: boolean;
  uiDensityMode?: UiDensityMode;
  fontScale?: FontScalePreset;
  language?: AppLanguage;
  highContrast: boolean;
  reducedMotion: boolean;
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope: string;
  isOfflineSimulated: boolean;
  lastSyncedAt: string;
}

export interface ChannelAdapterConfig {
  channel: NotificationChannelId;
  label: string;
  enabled: boolean;
  priority: number;
  configured: boolean;
  providerName: string;
  endpointOrAccountHint: string;
  envVarKeys: string[];
  honestStatusNote: string;
}

export interface AnniversaryAutomationSettings {
  enabled: boolean;
  leadDaysBefore: number;
  secondReminderHoursBefore: number;
  sendHourLocal: number;
  quietHoursStart: number;
  quietHoursEnd: number;
  recipientScope: 'direct_children_only' | 'direct_children_and_spouses';
  excludeDeceasedAndUnknown: boolean;
  deduplicateWindowHours: number;
  dryRunSandboxOnly: boolean;
  channelPriority: NotificationChannelId[];
  adapters: Record<NotificationChannelId, ChannelAdapterConfig>;
}

export interface ClanProfileSettings {
  displayName: string;
  shortName: string;
  originRegion: string;
  branchLabel: string;
  foundingAncestor: string;
  ancestralHallAddress: string;
  anniversaryDateText: string;
  tagline: string;
  description: string;
  originNote: string;
  contactPerson: string;
  contactEmail: string;
  updatedAt?: string;
  updatedByUid?: string;
}

export interface SystemSettings {
  clanDisplayName: string;
  clanProfile?: ClanProfileSettings;
  timezone: string;
  lunarCalendarMethod: 'vietnam_utc7';
  defaultPrivacyForLiving: PrivacyLevel;
  requireApprovalForCoreLineage: boolean;
  enableAuditLogExport: boolean;
  anniversaryAutomation: AnniversaryAutomationSettings;
  review: import('./review').ReviewSettings;
}

export interface NotificationDispatchLogItem {
  id: string;
  createdAt: string;
  ancestorUnitUid: string;
  ancestorName: string;
  ancestorRoleLabel: string;
  lunarDeathDate: string;
  triggerOffsetLabel: string;
  recipientPersonId: string;
  recipientName: string;
  recipientRelation:
    | 'Con trai trực thuộc'
    | 'Con gái trực thuộc'
    | 'Con dâu / Phối ngẫu trực thuộc';
  selectedChannel: NotificationChannelId | null;
  fallbackChainTried: NotificationChannelId[];
  status:
    | 'blocked_no_api_key'
    | 'skipped_no_contact'
    | 'skipped_opted_out'
    | 'skipped_missing_date'
    | 'queued_sandbox';
  statusReason: string;
  messagePreview: string;
}

export type OfferingCategory = 'nhang' | 'hoa' | 'den' | 'le_vat' | 'cong_duc';

export type OfferingVisualKind =
  | 'incense_single'
  | 'incense_bundle'
  | 'lotus_vase'
  | 'chrysanthemum_vase'
  | 'oil_lamp'
  | 'wax_candles'
  | 'betel_areca'
  | 'five_fruits'
  | 'sticky_rice_sweet'
  | 'bronze_cranes';

export type HallSlotKind =
  | 'incense_burner'
  | 'flower_vase'
  | 'lamp_stand'
  | 'offering_tray'
  | 'sanctuary_pedestal'
  | 'courtyard_incense'
  | 'branch_altar';

export interface OfferingItem {
  id: string;
  name: string;
  category: OfferingCategory;
  visualKind: OfferingVisualKind;
  shortDesc: string;
  virtueMeaning: string;
  /** Giá trị ảo nội bộ ("Điểm Thành Tâm") - 0 nếu hoàn toàn miễn phí */
  virtualMeritCost: number;
  /** Giá trị quy đổi tham khảo (VNĐ) khi đóng góp thực tế / qua ví VNĐ */
  realValueVnd: number;
  durationHours: number;
  allowedSlotKinds: HallSlotKind[];
  isFreeOption?: boolean;
}

export interface HallPlacementSlot {
  id: string;
  label: string;
  zoneLabel: string;
  slotKind: HallSlotKind;
  /** Tọa độ % trên khung SVG Nhà thờ Tổ (0-100) */
  xPercent: number;
  yPercent: number;
  /** Tọa độ trên CSS Grid 9x6 của AncestralHall3DView (1-indexed) */
  gridRow: number;
  gridCol: number;
  coordinateCode: string;
  linkedUnitUid?: string;
  shortCode: string;
  occupantUid?: string;
  position?: { x: number; y: number };
}

export type OfferingPaymentMethod =
  | 'free_ritual'
  | 'wallet_virtual'
  | 'wallet_vnd'
  | 'direct_transfer_adapter';

export interface PlacedHallOffering {
  id: string;
  itemId: string;
  itemName: string;
  category: OfferingCategory;
  visualKind: OfferingVisualKind;
  slotId: string;
  slotLabel: string;
  coordinateCode?: string;
  donorName: string;
  isAnonymous: boolean;
  dedicationNote: string;
  paymentMethod: OfferingPaymentMethod;
  amountPaidVnd: number;
  virtualPointsUsed: number;
  status: 'displayed_on_altar' | 'pending_treasurer_check';
  placedAt: string;
  expiresAt: string;
  eventId?: string;
  eventTitle?: string;
  referenceCode?: string;
}

export interface PurchasedInventoryItem {
  id: string;
  itemId: string;
  itemName: string;
  category: OfferingCategory;
  visualKind: OfferingVisualKind;
  purchasedAt: string;
  paymentMethod: OfferingPaymentMethod;
  amountPaidVnd: number;
  virtualPointsUsed: number;
  referenceCode?: string;
  transactionId?: string;
}

export interface WalletTransaction {
  id: string;
  createdAt: string;
  type:
    | 'topup_virtual_merit'
    | 'topup_vnd_sandbox'
    | 'topup_vnd_pending_bank'
    | 'topup_vnd_confirmed'
    | 'purchase_offering'
    | 'auto_purchase_event'
    | 'direct_transfer_pledge';
  summary: string;
  virtualPointsDelta: number;
  vndDelta: number;
  status: 'completed' | 'awaiting_reconciliation';
  referenceCode?: string;
  itemName?: string;
  slotLabel?: string;
  coordinateCode?: string;
  paymentChannelLabel?: string;
  pendingVndAmount?: number;
}

export interface AutoOfferingRule {
  enabled: boolean;
  selectedEventIds: string[];
  offeringItemId: string;
  slotId: string;
  paymentSource: 'wallet_virtual' | 'wallet_vnd';
  triggerDaysBefore: number;
  isAnonymous: boolean;
  dedicationTemplate: string;
  lastTriggeredEventIds: string[];
}

export interface MemberWallet {
  ownerName: string;
  virtualPointsBalance: number;
  vndPrepaidBalance: number;
  vndPendingBankTopup: number;
  transactions: WalletTransaction[];
  purchasedInventory?: PurchasedInventoryItem[];
  autoOfferingRule: AutoOfferingRule;
}

export type DataTierLevel = 'P0' | 'P1' | 'P2';

export type DashboardScopeMode = 'public' | 'member' | 'admin';

export type DashboardWidgetId =
  | 'clan_kpis'
  | 'p0p1p2_readiness'
  | 'member_family_profile'
  | 'upcoming_anniversaries'
  | 'events_livestream'
  | 'distribution_map'
  | 'approval_queue'
  | 'fund_reconciliation'
  | 'incense_history'
  | 'audit_logs'
  | 'sync_status'
  | 'admin_configurator';

export interface DashboardWidgetConfigItem {
  id: DashboardWidgetId;
  labelVi: string;
  labelEn: string;
  descriptionVi: string;
  visibleInPublic: boolean;
  visibleInMember: boolean;
  visibleInAdmin: boolean;
  order: number;
  requiredDataTier: DataTierLevel;
  showInSimpleMode: boolean;
}

export interface P0P1P2AccessMatrix {
  p0Roles: RoleId[];
  p1Roles: RoleId[];
  p2Roles: RoleId[];
}

export interface DashboardRoleConfig {
  configId: string;
  defaultMode: UiDensityMode;
  widgets: DashboardWidgetConfigItem[];
  accessMatrix: P0P1P2AccessMatrix;
  updatedAt: string;
  updatedByUid: string;
}

export interface AuthSessionState {
  status: 'loading' | 'public' | 'authenticated' | 'revoked';
  uid: string | null;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  role: RoleId;
  branchScope: string;
  linkedUnitUid?: string;
  revoked: boolean;
  sessionNonce?: number;
  previewRoleOverride?: 'public' | 'member' | null;
}

export interface UserRoleDirectoryEntry {
  uid: string;
  email: string;
  displayName: string;
  role: RoleId;
  branchScope: string;
  linkedUnitUid?: string;
  revoked: boolean;
  sessionNonce: number;
  updatedAt?: string;
  assignedByUid?: string;
}

export interface RevisionEntry {
  id: string;
  entityType: 'member_unit' | 'map_location' | 'event' | 'dashboard_config';
  entityId: string;
  branchId: string;
  version: number;
  beforeSnapshot: Record<string, unknown>;
  afterSnapshot: Record<string, unknown>;
  changedBy: string;
  changedUid: string;
  changedAt: string;
  reason?: string;
  restoredFromVersion?: number;
}

export interface EventComment {
  id: string;
  eventId: string;
  authorUid: string;
  authorName: string;
  content: string;
  moderationStatus: 'pending' | 'approved' | 'hidden';
  createdAt: string;
}


