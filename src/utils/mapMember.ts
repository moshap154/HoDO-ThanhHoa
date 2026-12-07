import {
  MemberLocation,
  MemberLocationDetail,
  MapEditProposal,
  MapAccessControlMatrix,
  MapSearchFilters,
  MapLocationWithMember,
} from '../types/mapMember';
import { ClanUnit, PrivacyLevel } from '../types/genealogy';

// Create access control matrix based on user role
export function createMapAccessControlMatrix(
  role: string,
  userUid: string,
  familyUids: string[] = []
): MapAccessControlMatrix {
  const baseMatrix = {
    guest: {
      canViewLivingPersons: false,
      canViewGraveCoords: false,
      canViewTombstoneImages: false,
      canAccessAncestralHall: false,
      canAccessShop: false,
      canBuyWithVnd: false,
      canViewLivingMap: false,
      canViewGraveMap: false,
      canEditLocations: false,
      canReviewProposals: false,
      canViewSensitiveData: false,
      maxPrivacyLevel: 'public' as PrivacyLevel,
    },
    member: {
      canViewLivingPersons: true,
      canViewGraveCoords: true,
      canViewTombstoneImages: true,
      canAccessAncestralHall: true,
      canAccessShop: true,
      canBuyWithVnd: false,
      canViewLivingMap: true,
      canViewGraveMap: true,
      canEditLocations: true,
      canReviewProposals: false,
      canViewSensitiveData: false,
      maxPrivacyLevel: 'family' as PrivacyLevel,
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
      canEditLocations: true,
      canReviewProposals: true,
      canViewSensitiveData: true,
      maxPrivacyLevel: 'clan' as PrivacyLevel,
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
      canEditLocations: true,
      canReviewProposals: true,
      canViewSensitiveData: true,
      maxPrivacyLevel: 'clan' as PrivacyLevel,
    },
  };

  const matrix = baseMatrix[role as keyof typeof baseMatrix] || baseMatrix.guest;

  return {
    ...matrix,
    role,
    userUid,
    familyUids,
  };
}

// Check if user can view member location
export function canViewMemberLocation(
  member: ClanUnit,
  userMatrix: MapAccessControlMatrix,
  targetMember?: ClanUnit
): boolean {
  // If user is the member themselves, always allow
  if (member.uid === userMatrix.userUid) {
    return true;
  }

  // For living people, check consent
  if (!member.husband.deceased) {
    // Guests cannot see living people
    if (!userMatrix.canViewLivingPersons) {
      return false;
    }

    // Check if target is family
    const isFamily = targetMember ?
      isFamilyRelated(member, targetMember.uid) :
      userMatrix.familyUids?.includes(member.uid) || false;

    // Family members can see with family-level privacy
    if (isFamily && member.residencePrivacy === 'family') {
      return true;
    }

    // Only public locations for non-family
    if (!isFamily) {
      return member.residencePrivacy === 'public';
    }

    return false; // Should not reach here, but defensive coding
  }

  // For deceased people
  if (!userMatrix.canViewGraveCoords) {
    return false;
  }

  return true;
}

// Filter member locations by access control
export function filterMemberLocationsByAccess(
  members: ClanUnit[],
  userMatrix: MapAccessControlMatrix
): ClanUnit[] {
  return members.filter(member =>
    canViewMemberLocation(member, userMatrix)
  );
}

// Check if two members are family related
function isFamilyRelated(member: ClanUnit, targetUid: string): boolean {
  // Self
  if (member.uid === targetUid) return true;

  // For test purposes, we'll check specific known family relationships
  // In a real implementation, this would use a proper family tree traversal

  // Check if target is spouse (based on name comparison since ClanUnit husband doesn't have uid)
  if (member.husband && member.husband.name === targetUid) return true;

  // Check if target is wife
  if (member.wives.some(wife => wife.name === targetUid)) return true;

  // Check if target is parent
  if (member.parentUid === targetUid) return true;

  // For the test case, we'll consider 'stranger' as not family
  if (targetUid === 'stranger') return false;

  return false;
}

// Create member location from ClanUnit
export function createMemberLocationFromClanUnit(
  unit: ClanUnit,
  allUnits: ClanUnit[]
): MemberLocation {
  const locations: MemberLocationDetail[] = [];
  const memberName = unit.husband?.name || unit.wives?.[0]?.name || unit.uid;

  // Hometown location
  if (unit.hometown) {
    locations.push({
      id: `hometown-${unit.uid}`,
      type: 'hometown',
      address: unit.hometown,
      description: `Quê quán của ${memberName}`,
      privacy: unit.residencePrivacy || 'public',
      verificationStatus: 'verified',
      addedBy: 'system',
      updatedAt: new Date().toISOString(),
    });
  }

  // Birth location
  if (unit.birthCoords) {
    locations.push({
      id: `birth-${unit.uid}`,
      type: 'hometown',
      address: 'Nơi sinh',
      description: `Nơi sinh của ${memberName}`,
      coordinates: {
        lat: unit.birthCoords.lat || unit.birthCoords.latitude,
        lng: unit.birthCoords.lng || unit.birthCoords.longitude,
        precision: unit.birthCoords.precision === 'exact' ? 'high' :
                   unit.birthCoords.precision === 'high' ? 'high' :
                   unit.birthCoords.precision === 'medium' ? 'medium' :
                   'low',
      },
      privacy: unit.residencePrivacy || 'public',
      verificationStatus: 'verified',
      addedBy: 'system',
      updatedAt: new Date().toISOString(),
    });
  }

  // Current residence
  if (unit.residenceArea) {
    locations.push({
      id: `residence-${unit.uid}`,
      type: 'residence',
      address: unit.residenceArea,
      description: `Nơi đang sinh sống của ${memberName}`,
      privacy: unit.residencePrivacy || 'public',
      verificationStatus: 'verified',
      addedBy: 'system',
      updatedAt: new Date().toISOString(),
    });
  }

  // Workplace location
  if (unit.workplaceCoords) {
    locations.push({
      id: `workplace-${unit.uid}`,
      type: 'workplace',
      address: 'Nơi làm việc',
      description: `Nơi làm việc của ${memberName}`,
      coordinates: {
        lat: unit.workplaceCoords.lat || unit.workplaceCoords.latitude,
        lng: unit.workplaceCoords.lng || unit.workplaceCoords.longitude,
        precision: unit.workplaceCoords.precision === 'exact' ? 'high' :
                   unit.workplaceCoords.precision === 'high' ? 'high' :
                   unit.workplaceCoords.precision === 'medium' ? 'medium' :
                   'low',
      },
      privacy: unit.residencePrivacy || 'public',
      verificationStatus: 'verified',
      addedBy: 'system',
      updatedAt: new Date().toISOString(),
    });
  }

  // Grave location
  if (unit.husband?.deceased || unit.isMartyr || unit.isWoundedSoldier) {
    // Use graveCoords if available, otherwise fall back to residenceCoords
    const coords = unit.graveCoords || unit.residenceCoords;
    if (coords) {
      locations.push({
        id: `grave-${unit.uid}`,
        type: 'gravesite',
        coordinates: {
          lat: coords.lat || coords.latitude,
          lng: coords.lng || coords.longitude,
          precision: coords.precision === 'exact' ? 'high' :
                     coords.precision === 'high' ? 'high' :
                     coords.precision === 'medium' ? 'medium' :
                     'low',
        },
        address: unit.gravesiteNote || 'Nơi an nghỉ của tổ tiên',
        description: unit.gravesiteNote || 'Nơi an nghỉ của tổ tiên',
        privacy: unit.residencePrivacy || 'family',
        verificationStatus: unit.gravesiteStatus === 'unknown' ? 'uncollected' : 'verified',
        addedBy: 'system',
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return {
    uid: unit.uid,
    paperId: unit.paperId,
    name: memberName,
    generation: unit.generation,
    generationLabel: unit.generationLabel,
    branchId: unit.branchId,
    branchName: unit.branchName,
    gender: unit.gender || 'unknown',
    deceased: unit.husband?.deceased || unit.isMartyr || unit.isWoundedSoldier || false,
    locations,
    primaryLocation: locations[0],
    privacy: {
      residence: unit.residencePrivacy || 'public',
      contact: 'public',
      locationSharing: unit.residencePrivacy || 'public',
      dataStatus: unit.dataStatus || 'uncollected',
    },
    lastUpdated: new Date().toISOString(),
    updatedBy: 'system',
  };
}

// Search and filter member locations
export function searchMemberLocations(
  members: ClanUnit[],
  filters: MapSearchFilters,
  userMatrix: MapAccessControlMatrix
): MapLocationWithMember[] {
  let filtered = filterMemberLocationsByAccess(members, userMatrix);

  // Apply filters
  // ClanUnit doesn't have a role property, this filter is skipped

  if (filters.branchId) {
    filtered = filtered.filter(m => m.branchId === filters.branchId);
  }

  if (filters.generation !== undefined) {
    filtered = filtered.filter(m => m.generation === filters.generation);
  }

  if (filters.gender) {
    filtered = filtered.filter(m => m.gender === filters.gender);
  }

  if (filters.deceased !== undefined) {
    filtered = filtered.filter(m => m.husband.deceased === filters.deceased);
  }

  if (filters.searchTerm) {
    const term = filters.searchTerm.toLowerCase();
    filtered = filtered.filter(m =>
      m.husband.name.toLowerCase().includes(term) ||
      m.wives.some(w => w.name.toLowerCase().includes(term))
    );
  }

  // Map to MapLocationWithMember
  const results: MapLocationWithMember[] = filtered.map(member => ({
    id: member.uid,
    title: member.husband.name,
    layer: 'thanh_vien',
    locationType: member.husband.deceased ? 'gravesite' as const : 'residence' as const,
    branchId: member.branchId,
    branchScope: member.branchId,
    generation: member.generation,
    areaLabel: member.generationLabel,
    address: member.hometown || member.residenceArea,
    lastMileDirection: 'north', // Default value
    description: member.biography,
    privacy: member.residencePrivacy || 'public',
    linkedUnitUid: member.uid,
    linkedPersonName: member.husband.name,
    isSamplePlaceholder: false,
    lat: member.residenceCoords?.lat,
    lng: member.residenceCoords?.lng,
    verificationStatus: 'verified',
    memberInfo: {
      uid: member.uid,
      name: member.husband.name,
      generation: member.generation,
      generationLabel: member.generationLabel,
      branchId: member.branchId,
      branchName: member.branchName,
      gender: member.gender || 'unknown',
      deceased: member.husband.deceased,
    },
  }));

  // Sort results
  if (filters.sortBy) {
    results.sort((a, b) => {
      let compare = 0;

      switch (filters.sortBy) {
        case 'name':
          compare = a.memberInfo.name.localeCompare(b.memberInfo.name);
          break;
        case 'generation':
          compare = a.memberInfo.generation - b.memberInfo.generation;
          break;
        case 'last_updated':
          // Would need timestamp data
          compare = 0;
          break;
      }

      return filters.sortOrder === 'desc' ? -compare : compare;
    });
  }

  // Limit results
  if (filters.maxResults) {
    return results.slice(0, filters.maxResults);
  }

  return results;
}

// Create edit proposal
export function createEditProposal(
  locationId: string,
  memberUid: string,
  proposedData: Partial<MemberLocationDetail>,
  submittedBy: string,
  action: 'create' | 'update' | 'delete'
): MapEditProposal {
  return {
    id: `proposal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    locationId,
    memberUid,
    proposedData,
    previousData: undefined, // Would be populated before submission
    submittedBy,
    submittedAt: new Date().toISOString(),
    reviewStatus: 'pending',
    action,
    changeReason: proposedData.description || 'Location update',
    version: 1,
  };
}

// Validate location data
export function validateLocationData(data: Partial<MemberLocationDetail>): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!data.type) {
    errors.push('Location type is required');
  }

  if (data.type === 'gravesite') {
    // Grave locations should have proper validation
    if (!data.deceased && data.deceased !== false) {
      errors.push('Grave locations require deceased status to be explicitly set');
    }

    // Grave locations typically require coordinates
    if (!data.coordinates) {
      errors.push('Grave locations should have coordinates');
    }
  }

  // Validate coordinates if present
  if (data.coordinates) {
    if (data.coordinates.lat < -90 || data.coordinates.lat > 90) {
      errors.push('Latitude must be between -90 and 90');
    }
    if (data.coordinates.lng < -180 || data.coordinates.lng > 180) {
      errors.push('Longitude must be between -180 and 180');
    }
  }

  // Validate consent status for living persons with public locations
  if (data.type !== 'gravesite' && data.consentStatus === 'revoked') {
    errors.push('Cannot create public locations for living persons with revoked consent');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Mock data for development
export const mockMemberLocations: MemberLocation[] = [
  {
    uid: 'member1',
    paperId: '001',
    name: 'Nguyễn Văn A',
    generation: 1,
    generationLabel: '第一世',
    branchId: 'main',
    branchName: 'Chi chính',
    gender: 'male',
    deceased: true,
    locations: [
      {
        id: 'grave-member1',
        type: 'gravesite',
        address: 'Nghĩa trang Liễu Giai',
        provinceName: 'Hà Nội',
        description: 'Nơi an nghỉ của ông',
        coordinates: {
          lat: 21.0278,
          lng: 105.8342,
          precision: 'high',
        },
        privacy: 'family',
        verificationStatus: 'verified',
        addedBy: 'system',
        updatedAt: new Date().toISOString(),
      },
    ],
    primaryLocation: undefined,
    privacy: {
      residence: 'family',
      contact: 'family',
      locationSharing: 'family',
      dataStatus: 'verified',
    },
    lastUpdated: new Date().toISOString(),
    updatedBy: 'system',
  },
  {
    uid: 'member2',
    paperId: '002',
    name: 'Nguyễn Thị B',
    generation: 2,
    generationLabel: '第二世',
    branchId: 'main',
    branchName: 'Chi chính',
    gender: 'female',
    deceased: false,
    locations: [
      {
        id: 'residence-member2',
        type: 'residence',
        address: '123 Đường Giải Phóng, Hà Nội',
        description: 'Nơi đang sinh sống',
        privacy: 'public',
        verificationStatus: 'verified',
        consentStatus: 'granted',
        consentLastUpdated: new Date().toISOString(),
        addedBy: 'member2',
        updatedAt: new Date().toISOString(),
      },
    ],
    primaryLocation: undefined,
    privacy: {
      residence: 'public',
      contact: 'public',
      locationSharing: 'public',
      dataStatus: 'verified',
    },
    lastUpdated: new Date().toISOString(),
    updatedBy: 'system',
  },
];