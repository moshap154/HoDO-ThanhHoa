// Extended types for Map Member feature integration

import { ClanUnit, MapLocationItem, PrivacyLevel, GeoLayerKey } from './genealogy';

// Re-export MapLocationItem from genealogy
export type { MapLocationItem } from './genealogy';

export interface MemberLocation {
  // Core member reference
  uid: string;
  paperId: string;
  name: string;
  generation: number;
  generationLabel: string;
  branchId: string;
  branchName: string;
  gender: 'male' | 'female' | 'unknown';
  deceased: boolean;

  // Location information
  locations: MemberLocationDetail[];
  primaryLocation?: MemberLocationDetail; // Default location for display

  // Privacy settings
  privacy: {
    residence: PrivacyLevel;
    contact: PrivacyLevel;
    locationSharing: PrivacyLevel;
    dataStatus: 'verified' | 'uncollected' | 'disputed' | 'pending_review';
  };

  // Metadata
  lastUpdated: string;
  updatedBy: string;
}

export interface MemberLocationDetail {
  id: string;

  // Location type
  type: 'hometown' | 'residence' | 'workplace' | 'gravesite' | 'memorial' | 'other';

  // Address information
  address?: string;
  areaLabel?: string;
  historicalPlaceName?: string;
  currentPlaceName?: string;
  provinceName?: string;
  districtName?: string;
  wardName?: string;

  // Coordinates
  coordinates?: {
    lat: number;
    lng: number;
    precision: 'high' | 'medium' | 'low' | 'unknown';
  };

  // Additional details
  description?: string;
  images?: string[];
  sourceEvidence?: string;

  // Timestamps
  validFrom?: string;
  validTo?: string;

  // Status
  verificationStatus:
    | 'verified'
    | 'estimated'
    | 'uncollected'
    | 'draft'
    | 'pending_review'
    | 'needs_info'
    | 'rejected'
    | 'editing';

  // Privacy
  privacy: PrivacyLevel;

  // Consent (for living people)
  consentStatus?: 'granted' | 'revoked' | 'pending';
  consentLastUpdated?: string;

  // Metadata
  addedBy?: string;
  submittedUid?: string;
  reviewedBy?: string;
  reviewedUid?: string;
  version?: number;
  updatedAt?: string;
}

export interface MapEditProposal {
  id: string;

  // Target location
  locationId: string;
  memberUid: string;

  // Proposed changes
  proposedData: Partial<MemberLocationDetail>;
  previousData?: MemberLocationDetail;

  // Metadata
  submittedBy: string;
  submittedAt: string;
  reviewStatus: 'pending' | 'approved' | 'rejected' | 'requires_more_info';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;

  // Change details
  action: 'create' | 'update' | 'delete';
  changeReason?: string;

  // Version tracking
  version?: number;
}

export interface MapAuditHistory {
  id: string;

  // Target
  locationId: string;
  memberUid: string;

  // Action
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject';

  // Data
  previousData?: MemberLocationDetail;
  newData?: MemberLocationDetail;

  // Actor
  actorUid: string;
  actorRole: string;
  timestamp: string;

  // Details
  note?: string;
  ipAddress?: string;
  userAgent?: string;
}

// Access Control Matrix for Map Features
export interface MapAccessControlMatrix {
  // Base permissions
  canViewLivingPersons: boolean;
  canViewGraveCoords: boolean;
  canViewTombstoneImages: boolean;
  canAccessAncestralHall: boolean;
  canAccessShop: boolean;
  canBuyWithVnd: boolean;

  // Map-specific permissions
  canViewLivingMap: boolean;
  canViewGraveMap: boolean;
  canEditLocations: boolean;
  canReviewProposals: boolean;
  canViewSensitiveData: boolean;

  // Privacy level access
  maxPrivacyLevel: PrivacyLevel;

  // User context
  role: string;
  userUid: string;
  familyUids?: string[]; // Related family members
}

// Search and Filter Types
export interface MapSearchFilters {
  // Member filters
  role?: string;
  branchId?: string;
  generation?: number;
  gender?: 'male' | 'female' | 'unknown';
  deceased?: boolean;
  searchTerm?: string;

  // Location filters
  locationType?: string;
  provinceName?: string;
  verificationStatus?: string;
  privacyLevel?: PrivacyLevel;

  // Map filters
  showLiving?: boolean;
  showDeceased?: boolean;
  showVerified?: boolean;
  showUnverified?: boolean;

  // Display options
  maxResults?: number;
  sortBy?: 'name' | 'generation' | 'last_updated' | 'distance';
  sortOrder?: 'asc' | 'desc';
}

export interface MapLocationWithMember extends MapLocationItem {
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

  distance?: number; // For search results
  relevanceScore?: number; // For search ranking
  locationDetail?: MemberLocationDetail; // For nested location data
}

// Map Interaction Types
export interface MapInteractionEvent {
  type: 'click' | 'hover' | 'select' | 'deselect';
  memberId?: string;
  locationId?: string;
  coordinates?: { lat: number; lng: number };
  timestamp: string;
}

// Response Types
export interface MapApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  metadata?: {
    total?: number;
    page?: number;
    pageSize?: number;
    hasMore?: boolean;
  };
}

export interface MemberLocationResponse extends MapApiResponse<MemberLocation> {}
export interface LocationSearchResponse extends MapApiResponse<MapLocationWithMember[]> {}
export interface ProposalResponse extends MapApiResponse<MapEditProposal[]> {}