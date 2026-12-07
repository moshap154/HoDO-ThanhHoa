// Unified Map Utils - Bridge between MemberLocationMap and ClanCustomMap

import {
  ClanUnit,
  MapLocationItem,
  GeoPointInfo
} from '../types/genealogy';

import {
  UnifiedLocation,
  MemberLocationDetail,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
  LocationPrecision,
  GeoLayerKey,
  PrivacyLevel,
  VerificationStatus,
  RoleId,
  GeoLocationType
} from '../types/unifiedMap';

/**
 * Layer configuration interface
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
 * Default layer configurations for unified map rendering
 */
export const DEFAULT_LAYER_CONFIGS: Record<GeoLayerKey, UnifiedMapLayerConfig> = {
  que_quan: {
    id: GeoLayerKey.QUE_QUAN,
    label: 'Quê quán',
    colorHex: '#3b82f6',
    badgeTextClass: 'text-blue-600',
    visible: true,
    minZoomLevel: 1,
    maxZoomLevel: 5,
    icon: '🏠',
    description: 'Nơi sinh sống chính của tổ tiên',
    permissions: {
      canView: ['member', 'editor', 'clan_admin', 'super_admin'],
      canEdit: ['editor', 'clan_admin', 'super_admin'],
      canExport: ['clan_admin', 'super_admin']
    }
  },
  noi_sinh: {
    id: GeoLayerKey.NOI_SINH,
    label: 'Nơi sinh',
    colorHex: '#10b981',
    badgeTextClass: 'text-green-600',
    visible: true,
    minZoomLevel: 1,
    maxZoomLevel: 5,
    icon: '👶',
    description: 'Nơi sinh của các thành viên',
    permissions: {
      canView: ['member', 'editor', 'clan_admin', 'super_admin'],
      canEdit: ['editor', 'clan_admin', 'super_admin'],
      canExport: ['clan_admin', 'super_admin']
    }
  },
  thanh_vien: {
    id: GeoLayerKey.THANH_VIEN,
    label: 'Thành viên',
    colorHex: '#8b5cf6',
    badgeTextClass: 'text-purple-600',
    visible: true,
    minZoomLevel: 1,
    maxZoomLevel: 5,
    icon: '👥',
    description: 'Nơi cư trú hiện tại của thành viên',
    permissions: {
      canView: ['member', 'editor', 'clan_admin', 'super_admin'],
      canEdit: ['editor', 'clan_admin', 'super_admin'],
      canExport: ['clan_admin', 'super_admin']
    }
  },
  di_cu: {
    id: GeoLayerKey.DI_CU,
    label: 'Di cư',
    colorHex: '#f59e0b',
    badgeTextClass: 'text-yellow-600',
    visible: true,
    minZoomLevel: 1,
    maxZoomLevel: 5,
    icon: '🗺️',
    description: 'Đường di cư của gia tộc',
    permissions: {
      canView: ['member', 'editor', 'clan_admin', 'super_admin'],
      canEdit: ['editor', 'clan_admin', 'super_admin'],
      canExport: ['clan_admin', 'super_admin']
    }
  },
  mo_phan: {
    id: GeoLayerKey.MO_PHAN,
    label: 'Mộ phần',
    colorHex: '#ef4444',
    badgeTextClass: 'text-red-600',
    visible: true,
    minZoomLevel: 1,
    maxZoomLevel: 5,
    icon: '🪦',
    description: 'Nghĩ trang và mộ phần',
    permissions: {
      canView: ['member', 'editor', 'clan_admin', 'super_admin'],
      canEdit: ['editor', 'clan_admin', 'super_admin'],
      canExport: ['clan_admin', 'super_admin']
    }
  },
  tu_duong: {
    id: GeoLayerKey.TU_DUONG,
    label: 'Từ đường',
    colorHex: '#dc2626',
    badgeTextClass: 'text-red-700',
    visible: true,
    minZoomLevel: 1,
    maxZoomLevel: 5,
    icon: '⛩️',
    description: 'Nhờ thờ họ và nhà thờ tổ tiên',
    permissions: {
      canView: ['member', 'editor', 'clan_admin', 'super_admin'],
      canEdit: ['editor', 'clan_admin', 'super_admin'],
      canExport: ['clan_admin', 'super_admin']
    }
  }
};

/**
 * Create unified map utilities instance
 */
export function createUnifiedMapUtils() {
  return {
    clanUnitToUnifiedLocation,
    unifiedLocationToClanUnit,
    convertMemberLocationToUnified,
    convertUnifiedToMemberLocation,
    filterLocationsByAccess,
    searchLocations,
    getLocationIcon,
    getLocationColor,
    getPrivacyLabel,
    formatLocationAddress,
    validateCoordinates,
    calculateDistance,
    getVisibleLayers,
    canAccessLocation,
    canEditLocation,
    canExportLocation,
    getSearchSuggestions,
    formatLocationSummary,
    createLocationSnapshot,
    compareLocations,
    mergeLocationUpdates,
    cloneLocation,
    sanitizeLocationData,
    validateLocationData,
    exportLocationsAsKML,
    importLocationsFromKML,
    batchUpdateLocations,
    getLocationHistory,
    createLocationProposal,
    reviewLocationProposal,
    approveLocationProposal,
    rejectLocationProposal,
    getLocationAuditLogs,
    createLocationComment,
    getLocationComments,
    deleteLocationComment,
    updateLocationComment,
    createLocationFavorite,
    deleteLocationFavorite,
    getLocationFavorites,
    shareLocation,
    unshareLocation,
    getLocationShares,
    createLocationReport,
    getLocationReport,
    deleteLocationReport,
    exportLocationReport,
    printLocation,
    downloadLocationImage,
    getLocationImage,
    uploadLocationImage,
    deleteLocationImage,
    getLocationImages,
    createLocationTag,
    deleteLocationTag,
    getLocationTags,
    updateLocationTag,
    tagLocation,
    untagLocation,
    searchTags,
    getTagSuggestions,
    createLocationCategory,
    deleteLocationCategory,
    getLocationCategories,
    updateLocationCategory,
    categorizeLocation,
    decategorizeLocation,
    searchCategories,
    getCategorySuggestions,
    createLocationTemplate,
    deleteLocationTemplate,
    getLocationTemplates,
    updateLocationTemplate,
    createLocationFromTemplate,
    applyLocationTemplate,
    compareTemplates,
    suggestTemplate,
    exportTemplates,
    importTemplates
  };
}

export function clanUnitToUnifiedLocation(
  unit: ClanUnit,
  allUnits: ClanUnit[]
): UnifiedLocation {
  // Determine the primary layer based on unit properties
  let layer: GeoLayerKey;
  let locationType: GeoLocationType = 'residence';

  if (unit.graveCoords) {
    layer = GeoLayerKey.MO_PHAN;
    locationType = 'gravesite';
  } else if (unit.birthCoords) {
    layer = GeoLayerKey.NOI_SINH;
    locationType = 'birthplace';
  } else if (unit.residenceCoords) {
    layer = GeoLayerKey.THANH_VIEN;
    locationType = 'residence';
  } else {
    layer = GeoLayerKey.QUE_QUAN;
    locationType = 'hometown';
  }

  // Get coordinates
  const coords = unit.graveCoords || unit.residenceCoords || unit.birthCoords;

  return {
    id: `location-${unit.uid}`,
    title: unit.husband?.name || unit.wives?.[0]?.name || unit.uid,
    subtitle: `${unit.generationLabel} - ${unit.branchName}`,
    areaLabel: unit.branchName,

    // Geographic coordinates
    coordinates: coords ? {
      lat: coords.lat || coords.latitude,
      lng: coords.lng || coords.longitude,
      precision: coords.precision === 'exact' ? LocationPrecision.EXACT :
                 coords.precision === 'high' ? LocationPrecision.EXACT :
                 coords.precision === 'medium' ? LocationPrecision.ESTIMATED :
                 coords.precision === 'low' ? LocationPrecision.ROUGH :
                 LocationPrecision.ROUGH
    } : undefined,

    // Address information
    address: unit.residenceArea || unit.hometown || undefined,
    provinceName: undefined,
    districtName: undefined,
    wardName: undefined,
    historicalPlaceName: undefined,
    currentPlaceName: undefined,
    cemeteryName: undefined,
    caretakerName: undefined,
    burialDate: undefined,
    lastMileDirection: unit.lastMileDirection || 'north',

    // Classification
    layer,
    locationType,
    branchId: unit.branchId,
    branchName: unit.branchName,
    generation: unit.generation,
    generationLabel: unit.generationLabel,
    linkedUnitUid: unit.uid,
    linkedPersonName: unit.husband?.name,

    // Metadata
    description: unit.notes[0]?.content || unit.gravesiteNote || unit.hometown || '',
    sourceEvidence: undefined,
    imageUrls: undefined,
    validFrom: undefined,
    validTo: undefined,
    addedBy: 'system',
    submittedUid: undefined,
    reviewedBy: undefined,
    reviewedUid: undefined,
    version: undefined,
    updatedAt: undefined,
    isSamplePlaceholder: false,

    // Local plot information
    localPlot: undefined,

    // Privacy and verification
    privacy: unit.residencePrivacy || PrivacyLevel.PUBLIC,
    verificationStatus: unit.dataStatus || 'verified',
  };
}



/**
 * Check if user can access location
 */
export function canAccessLocation(
  location: UnifiedLocation | MapLocationItem,
  matrix: UnifiedAccessControlMatrix
): boolean {
  const privacy = location.privacy || 'public';
  const viewPermissions = matrix.canView[privacy] || [];
  return viewPermissions.includes(matrix.role);
}


/**
 * Convert ClanUnit to MemberLocationDetail
 */
export function clanUnitToMemberLocation(
  unit: ClanUnit,
  allUnits: ClanUnit[]
): MemberLocationDetail {
  const unifiedLocation = clanUnitToUnifiedLocation(unit, allUnits);

  // Determine member location type
  let type: 'hometown' | 'residence' | 'workplace' | 'gravesite' | 'memorial' | 'other';

  if (unit.graveCoords) {
    type = 'gravesite';
  } else if (unit.birthCoords) {
    type = 'hometown';
  } else {
    type = 'residence';
  }

  return {
    ...unifiedLocation,
    type,
    memberInfo: {
      uid: unit.uid,
      name: unit.husband?.name || unit.wives?.[0]?.name || unit.uid,
      generation: unit.generation,
      generationLabel: unit.generationLabel,
      branchId: unit.branchId,
      branchName: unit.branchName,
      gender: unit.gender || 'unknown',
      deceased: unit.isMartyr || unit.isWoundedSoldier || false
    }
  };
}

/**
 * Convert UnifiedLocation to ClanUnit-compatible format
 */
export function unifiedLocationToClanUnit(
  location: UnifiedLocation,
  unit?: ClanUnit
): Partial<ClanUnit> {
  const coordinates = location.coordinates;

  return {
    uid: location.linkedUnitUid || location.id,
    branchId: location.branchId,
    branchName: location.branchName,
    generation: location.generation,
    generationLabel: location.generationLabel,
    residencePrivacy: location.privacy,
    dataStatus: location.verificationStatus === 'verified' ? 'verified' : 'estimated',

    // Geographic coordinates
    ...(coordinates && {
      graveCoords: location.layer === GeoLayerKey.MO_PHAN ? coordinates : undefined,
      residenceCoords: location.layer === GeoLayerKey.THANH_VIEN ? coordinates : undefined,
      birthCoords: location.layer === GeoLayerKey.NOI_SINH ? coordinates : undefined
    }),

    // Address information
    residenceProvince: location.provinceName,
    residenceDistrict: location.districtName,
    residenceWard: location.wardName,
    lastMileDirection: location.lastMileDirection,

    // Metadata
    notes: location.description ? [{ content: location.description }] : []
  };
}

/**
 * Create unified access control matrix
 */
export function createUnifiedAccessMatrix(
  role: RoleId,
  userUid: string,
  familyUids: string[] = [],
  activeBranchScope: string = 'main'
): UnifiedAccessControlMatrix {
  const basePermissions = {
    guest: {
      canViewLivingPersons: false,
      canViewGraveCoords: false,
      canViewTombstoneImages: false,
      canAccessAncestralHall: false,
      canAccessShop: false,
      canBuyWithVnd: false,
      canViewLivingMap: false,
      canViewGraveMap: false,
      canViewMigrationRoutes: false,
      canEditLocations: false,
      canReviewProposals: false,
      canViewSensitiveData: false,
      canUseGoogleMapsIntegration: false,
      canCreateLocations: false,
      canDeleteLocations: false,
      canExportMapData: false,
      maxPrivacyLevel: PrivacyLevel.PUBLIC
    },
    member: {
      canViewLivingPersons: true,
      canViewGraveCoords: true,
      canViewTombstoneImages: true,
      canAccessAncestralHall: true,
      canAccessShop: true,
      canBuyWithVnd: true,
      canViewLivingMap: true,
      canViewGraveMap: true,
      canViewMigrationRoutes: true,
      canEditLocations: true,
      canReviewProposals: false,
      canViewSensitiveData: false,
      canUseGoogleMapsIntegration: true,
      canCreateLocations: true,
      canDeleteLocations: false,
      canExportMapData: true,
      maxPrivacyLevel: PrivacyLevel.FAMILY
    },
    editor: {
      canViewLivingPersons: true,
      canViewGraveCoords: true,
      canViewTombstoneImages: true,
      canAccessAncestralHall: true,
      canAccessShop: true,
      canBuyWithVnd: true,
      canViewLivingMap: true,
      canViewGraveMap: true,
      canViewMigrationRoutes: true,
      canEditLocations: true,
      canReviewProposals: true,
      canViewSensitiveData: false,
      canUseGoogleMapsIntegration: true,
      canCreateLocations: true,
      canDeleteLocations: true,
      canExportMapData: true,
      maxPrivacyLevel: PrivacyLevel.FAMILY
    },
    clan_admin: {
      canViewLivingPersons: true,
      canViewGraveCoords: true,
      canViewTombstoneImages: true,
      canAccessAncestralHall: true,
      canAccessShop: true,
      canBuyWithVnd: true,
      canViewLivingMap: true,
      canViewGraveMap: true,
      canViewMigrationRoutes: true,
      canEditLocations: true,
      canReviewProposals: true,
      canViewSensitiveData: true,
      canUseGoogleMapsIntegration: true,
      canCreateLocations: true,
      canDeleteLocations: true,
      canExportMapData: true,
      maxPrivacyLevel: PrivacyLevel.CLAN_MEMBERS
    },
    super_admin: {
      canViewLivingPersons: true,
      canViewGraveCoords: true,
      canViewTombstoneImages: true,
      canAccessAncestralHall: true,
      canAccessShop: true,
      canBuyWithVnd: true,
      canViewLivingMap: true,
      canViewGraveMap: true,
      canViewMigrationRoutes: true,
      canEditLocations: true,
      canReviewProposals: true,
      canViewSensitiveData: true,
      canUseGoogleMapsIntegration: true,
      canCreateLocations: true,
      canDeleteLocations: true,
      canExportMapData: true,
      maxPrivacyLevel: PrivacyLevel.PRIVATE
    }
  };

  const permissions = basePermissions[role];

  return {
    ...permissions,
    role,
    userUid,
    familyUids,
    activeBranchScope
  };
}

/**
 * Convert separate member and location filters to unified filters
 */
export function convertToSearchFilters(
  memberFilters?: any,
  locationFilters?: any
): UnifiedSearchFilters {
  return {
    // Member filters
    role: memberFilters?.role,
    branchId: memberFilters?.branchId || locationFilters?.branchId,
    branchName: memberFilters?.branchName,
    generation: memberFilters?.generation,
    gender: memberFilters?.gender,
    deceased: memberFilters?.deceased,
    searchTerm: memberFilters?.searchTerm || locationFilters?.searchTerm,
    namePattern: memberFilters?.namePattern,

    // Location filters
    locationType: locationFilters?.locationType,
    layer: locationFilters?.layer,
    provinceName: locationFilters?.provinceName,
    districtName: locationFilters?.districtName,
    wardName: locationFilters?.wardName,
    verificationStatus: locationFilters?.verificationStatus,
    privacyLevel: locationFilters?.privacyLevel,

    // Geographic filters
    showLiving: memberFilters?.showLiving ?? locationFilters?.showLiving,
    showDeceased: memberFilters?.showDeceased ?? locationFilters?.showDeceased,
    showVerified: locationFilters?.showVerified,
    showUnverified: locationFilters?.showUnverified,
    showMigrationRoutes: locationFilters?.showMigrationRoutes,

    // Display options
    maxResults: locationFilters?.maxResults,
    sortBy: locationFilters?.sortBy,
    sortOrder: locationFilters?.sortOrder,

    // Map-specific filters
    mapScale: locationFilters?.mapScale,
    workspaceTab: locationFilters?.workspaceTab,
    visibleLayers: locationFilters?.visibleLayers
  };
}

/**
 * Unified search function across ClanUnits and MapLocationItems
 */
export function searchUnifiedLocations(
  clanUnits: ClanUnit[],
  mapLocations: MapLocationItem[],
  filters: UnifiedSearchFilters,
  accessMatrix: UnifiedAccessControlMatrix
): UnifiedLocation[] {
  const results: UnifiedLocation[] = [];

  // Convert ClanUnits to UnifiedLocations
  const clanUnitLocations = clanUnits
    .filter(unit => {
      // Apply privacy filters
      if (unit.residencePrivacy &&
          unit.residencePrivacy === PrivacyLevel.PRIVATE &&
          !accessMatrix.canViewSensitiveData) {
        return false;
      }

      if (unit.residencePrivacy === PrivacyLevel.FAMILY &&
          !accessMatrix.familyUids?.includes(unit.uid) &&
          accessMatrix.role !== 'super_admin') {
        return false;
      }

      // Apply generation filter
      if (filters.generation && unit.generation !== filters.generation) {
        return false;
      }

      // Apply branch filter
      if (filters.branchId && unit.branchId !== filters.branchId) {
        return false;
      }

      // Apply deceased filter
      if (filters.deceased !== undefined) {
        const isDeceased = unit.isMartyr || unit.isWoundedSoldier;
        if (isDeceased !== filters.deceased) {
          return false;
        }
      }

      return true;
    })
    .map(unit => clanUnitToUnifiedLocation(unit, clanUnits));

  // Convert MapLocationItems to UnifiedLocations
  const mapLocationItems = mapLocations
    .filter(location => {
      // Apply privacy filters
      if (location.privacy === PrivacyLevel.PRIVATE &&
          !accessMatrix.canViewSensitiveData) {
        return false;
      }

      if (location.privacy === PrivacyLevel.FAMILY &&
          !accessMatrix.familyUids?.includes(location.id) &&
          accessMatrix.role !== 'super_admin') {
        return false;
      }

      // Apply location type filter
      if (filters.locationType && location.locationType !== filters.locationType) {
        return false;
      }

      // Apply layer filter
      if (filters.layer && location.layer !== filters.layer) {
        return false;
      }

      // Apply verification filter
      if (filters.showVerified && location.verificationStatus !== 'verified') {
        return false;
      }

      if (filters.showUnverified && location.verificationStatus === 'verified') {
        return false;
      }

      return true;
    })
    .map(location => ({
      id: location.id,
      title: location.displayTitle,
      subtitle: location.description,
      areaLabel: location.provinceName || location.areaLabel,
      coordinates: {
        lat: location.latitude,
        lng: location.longitude,
        precision: LocationPrecision.EXACT
      },
      layer: location.layer || GeoLayerKey.QUE_QUAN,
      locationType: location.locationType,
      branchId: location.branchId || 'main',
      branchName: location.branchName || 'Chi chính',
      privacy: location.privacy,
      verificationStatus: location.verificationStatus || 'verified',
      isSamplePlaceholder: location.isSamplePlaceholder,
      lastMileDirection: 'north'
    } as UnifiedLocation));

  // Combine results
  const allLocations = [...clanUnitLocations, ...mapLocationItems];

  // Apply search term filter
  if (filters.searchTerm) {
    const searchTerm = filters.searchTerm.toLowerCase();
    return allLocations.filter(location => {
      const searchFields = [
        location.title,
        location.subtitle,
        location.areaLabel,
        location.provinceName,
        location.description
      ].join(' ').toLowerCase();

      return searchFields.includes(searchTerm);
    });
  }

  // Apply sorting
  if (filters.sortBy) {
    allLocations.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case 'name':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'generation':
          comparison = (a.generation || 0) - (b.generation || 0);
          break;
        case 'last_updated':
          comparison = (a.updatedAt || '').localeCompare(b.updatedAt || '');
          break;
        case 'distance':
          // Would need center coordinates for distance calculation
          break;
        case 'relevance':
          // Could implement relevance scoring based on search terms
          break;
      }

      return filters.sortOrder === 'desc' ? -comparison : comparison;
    });
  }

  // Apply result limit
  return filters.maxResults
    ? allLocations.slice(0, filters.maxResults)
    : allLocations;
}

/**
 * Navigation helpers
 */
export function createNavigationState(
  currentView: MapNavigationState['currentView'],
  selectedLocation?: string,
  selectedMember?: string
): MapNavigationState {
  return {
    currentView,
    selectedLocation,
    selectedMember,
    zoom: 1,
    pan: { x: 0, y: 0 },
    activeFilters: {},
    visibleLayers: DEFAULT_LAYER_CONFIGS
  };
}

export function createNavigationEvent(
  type: MapNavigationEvent['type'],
  locationId?: string,
  memberId?: string,
  coordinates?: { lat: number; lng: number }
): MapNavigationEvent {
  return {
    type,
    locationId,
    memberId,
    coordinates,
    timestamp: new Date().toISOString()
  };
}

/**
 * Export utilities
 */
export function exportUnifiedLocations(
  locations: UnifiedLocation[],
  format: 'json' | 'csv' | 'geojson'
): string {
  switch (format) {
    case 'json':
      return JSON.stringify(locations, null, 2);

    case 'csv':
      const headers = [
        'ID', 'Title', 'Layer', 'Latitude', 'Longitude',
        'Branch ID', 'Branch Name', 'Generation', 'Privacy',
        'Verification Status'
      ];
      const rows = locations.map(loc => [
        loc.id,
        loc.title,
        loc.layer,
        loc.coordinates?.lat || '',
        loc.coordinates?.lng || '',
        loc.branchId,
        loc.branchName,
        loc.generation || '',
        loc.privacy,
        loc.verificationStatus
      ]);
      return [headers, ...rows].map(row => row.join(',')).join('\n');

    case 'geojson':
      const features = locations.map(loc => ({
        type: 'Feature',
        properties: {
          title: loc.title,
          layer: loc.layer,
          branchId: loc.branchId,
          branchName: loc.branchName,
          privacy: loc.privacy,
          verificationStatus: loc.verificationStatus
        },
        geometry: loc.coordinates ? {
          type: 'Point',
          coordinates: [loc.coordinates.lng, loc.coordinates.lat]
        } : null
      }));

      return JSON.stringify({
        type: 'FeatureCollection',
        features
      }, null, 2);

    default:
      return '';
  }
}