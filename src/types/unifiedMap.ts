// Unified Map Types - Bridge between MemberLocationMap and ClanCustomMap

import type { ClanUnit } from './genealogy';
import type { MapLocationItem } from './genealogy';

// Core location precision types
export enum LocationPrecision {
  EXACT = 'exact',
  ESTIMATED = 'estimated',
  ROUGH = 'rough',
  UNKNOWN = 'unknown'
}

// Geographic layer keys
export enum GeoLayerKey {
  QUE_QUAN = 'que_quan',      // Origin/Hometown
  NOI_SINH = 'noi_sinh',      // Birthplace
  THANH_VIEN = 'thanh_vien',  // Membership location
  DI_CU = 'di_cu',           // Resettlement
  MO_PHAN = 'mo_phan',       // Grave/Ancestral
  TU_DUONG = 'tu_duong'      // Cemetery
}

// Geographic location types
export type GeoLocationType =
  | 'hometown'
  | 'residence'
  | 'workplace'
  | 'birthplace'
  | 'gravesite'
  | 'memorial'
  | 'ancestral_hall'
  | 'school'
  | 'migration_route'
  | 'other';

// Privacy levels
export enum PrivacyLevel {
  PUBLIC = 'public',
  FAMILY = 'family',
  CLAN_MEMBERS = 'clan_members',
  BRANCH_ONLY = 'branch_only',
  PRIVATE = 'private'
}

// Verification status
export type VerificationStatus =
  | 'verified'
  | 'estimated'
  | 'uncollected'
  | 'draft'
  | 'pending_review'
  | 'needs_info'
  | 'rejected'
  | 'editing'
  | 'conflict';

// Role types - match with genealogy.ts
export type RoleId =
  | 'super_admin'
  | 'clan_admin'
  | 'branch_admin'
  | 'editor'
  | 'member'
  | 'guest';

// Core Interfaces

/**
 * UnifiedLocation (Common Location Representation)
 * Bridges data between ClanCustomMap and MemberLocationMap
 */
export interface UnifiedLocation {
  // Core identification
  id: string;
  title: string;
  subtitle?: string;

  // Geographic information
  coordinates?: {
    lat: number;
    lng: number;
    precision: LocationPrecision;
  };

  // Address and place information
  areaLabel: string;
  address?: string;
  historicalPlaceName?: string;
  currentPlaceName?: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
  cemeteryName?: string;
  caretakerName?: string;
  burialDate?: string;

  // Classification
  layer: GeoLayerKey;
  locationType?: GeoLocationType;

  // Family context
  branchId: string;
  branchName: string;
  generation?: number;
  generationLabel?: string;
  linkedUnitUid?: string;
  linkedPersonName?: string;

  // Metadata
  description?: string;
  sourceEvidence?: string;
  imageUrls?: string[];
  lastMileDirection: string;

  // Privacy and verification
  privacy: PrivacyLevel;
  verificationStatus: VerificationStatus;

  // Local plot information (for cemetery mapping)
  localPlot?: {
    zone: 'tu_duong' | 'nghia_trang_mo_to' | 'nghia_trang_khu_a' | 'nghia_trang_khu_b' | 'ngo_xom';
    gridX: number;
    gridY: number;
    plotCode?: string;
  };

  // Timestamps and workflow
  validFrom?: string;
  validTo?: string;
  addedBy?: string;
  submittedUid?: string;
  reviewedBy?: string;
  reviewedUid?: string;
  version?: number;
  updatedAt?: string;
  isSamplePlaceholder: boolean;
}

/**
 * MemberLocationDetail (Member-specific extension)
 */
export interface MemberLocationDetail extends UnifiedLocation {
  // Member location specific properties
  type: 'hometown' | 'residence' | 'workplace' | 'gravesite' | 'memorial' | 'other';

  // Consent tracking for living persons
  consentStatus?: 'granted' | 'revoked' | 'pending';
  consentLastUpdated?: string;

  // Member relationship data
  memberInfo: {
    uid: string;
    name: string;
    generation: number;
    generationLabel: string;
    branchId: string;
    branchName: string;
    gender: 'male' | 'female' | 'unknown';
    deceased: boolean;
  };
}

/**
 * UnifiedAccessControlMatrix (Unified permissions)
 */
export interface UnifiedAccessControlMatrix {
  // Base permissions from MemberLocationMap
  canViewLivingPersons: boolean;
  canViewGraveCoords: boolean;
  canViewTombstoneImages: boolean;
  canAccessAncestralHall: boolean;
  canAccessShop: boolean;
  canBuyWithVnd: boolean;

  // Geographic map permissions from ClanCustomMap
  canViewLivingMap: boolean;
  canViewGraveMap: boolean;
  canViewMigrationRoutes: boolean;
  canEditLocations: boolean;
  canReviewProposals: boolean;
  canViewSensitiveData: boolean;
  canUseGoogleMapsIntegration: boolean;

  // Unified permissions
  maxPrivacyLevel: PrivacyLevel;
  canCreateLocations: boolean;
  canDeleteLocations: boolean;
  canExportMapData: boolean;

  // User context
  role: RoleId;
  userUid: string;
  familyUids?: string[];
  activeBranchScope: string;
  activeUnitUid?: string;
}

/**
 * UnifiedSearchFilters (Search and filter types)
 */
export interface UnifiedSearchFilters {
  // Member filters
  role?: RoleId;
  branchId?: string;
  branchName?: string;
  generation?: number;
  gender?: 'male' | 'female' | 'unknown';
  deceased?: boolean;
  searchTerm?: string;
  namePattern?: string;

  // Location filters
  locationType?: GeoLocationType;
  layer?: GeoLayerKey;
  provinceName?: string;
  districtName?: string;
  wardName?: string;
  verificationStatus?: string;
  privacyLevel?: PrivacyLevel;

  // Geographic filters
  showLiving?: boolean;
  showDeceased?: boolean;
  showVerified?: boolean;
  showUnverified?: boolean;
  showMigrationRoutes?: boolean;
  eraFilter?: 'all' | 'pre_1945' | '1945_1975' | 'post_1975';

  // Display options
  maxResults?: number;
  sortBy?: 'name' | 'generation' | 'last_updated' | 'distance' | 'relevance';
  sortOrder?: 'asc' | 'desc';

  // Map-specific filters
  mapScale?: 'geo_vietnam' | 'local_cemetery';
  workspaceTab?: 'internal_map' | 'mymaps_kml';
  visibleLayers?: Record<GeoLayerKey, boolean>;
}

/**
 * Navigation Types
 */
export interface MapNavigationEvent {
  type: 'click' | 'hover' | 'select' | 'deselect' | 'zoom' | 'pan';
  locationId?: string;
  memberId?: string;
  coordinates?: { lat: number; lng: number };
  zoomLevel?: number;
  panOffset?: { x: number; y: number };
  timestamp: string;
}

export interface MapNavigationState {
  currentView: 'member_location' | 'geographic_map' | 'cemetery_layout' | 'migration_routes';
  selectedLocation?: string;
  selectedMember?: string;
  zoom: number;
  pan: { x: number; y: number };
  activeFilters: UnifiedSearchFilters;
  visibleLayers: Record<GeoLayerKey, boolean>;
}

/**
 * Proposal and Workflow Types
 */
export interface LocationEditProposal {
  id: string;
  locationId: string;
  memberId?: string;
  linkedUnitUid?: string;
  proposedData: Partial<UnifiedLocation>;
  previousData?: UnifiedLocation;
  submittedBy: string;
  submittedAt: string;
  reviewStatus: 'pending' | 'approved' | 'rejected' | 'requires_more_info';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
  action: 'create' | 'update' | 'delete';
  changeReason?: string;
  sourceEvidence?: string;
  version?: number;
  conflictResolution?: 'keep_server' | 'keep_local' | 'merged';
}

/**
 * Configuration Types
 */
export interface UnifiedMapLayerConfig {
  id: GeoLayerKey;
  label: string;
  colorHex: string;
  badgeTextClass: string;
  visible: boolean;
  minZoomLevel?: number;
  maxZoomLevel?: number;
  icon: string;
  description: string;
  permissions: {
    canView: RoleId[];
    canEdit: RoleId[];
    canExport: RoleId[];
  };
}

/**
 * API Response Types
 */
export interface UnifiedApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: {
    total?: number;
    page?: number;
    pageSize?: number;
    hasMore?: boolean;
    executionTime?: number;
  };
}

/**
 * Backward Compatibility Type Aliases
 */
export type Location = UnifiedLocation;
export type MemberLocation = MemberLocationDetail;
export type AccessControlMatrix = UnifiedAccessControlMatrix;
export type SearchFilters = UnifiedSearchFilters;
export type NavigationEvent = MapNavigationEvent;
export type NavigationState = MapNavigationState;
export type EditProposal = LocationEditProposal;
export type InteractionEvent = MapNavigationEvent;