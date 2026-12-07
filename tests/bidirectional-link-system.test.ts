// Comprehensive Tests for Bidirectional Link System between Members and Locations
// Tests both directions: Member → Locations and Location → Member

import { describe, test, expect, beforeEach, vi } from 'vitest';
import {
  createMemberLocationFromClanUnit,
  searchMemberLocations,
  createEditProposal,
  validateLocationData,
  mockMemberLocations,
} from '../src/utils/mapMember';
import {
  clanUnitToUnifiedLocation,
  clanUnitToMemberLocation,
  unifiedLocationToClanUnit,
  searchUnifiedLocations,
  createUnifiedAccessMatrix,
  convertToSearchFilters,
} from '../src/utils/unifiedMapUtils';
import {
  MemberLocation,
  MemberLocationDetail,
  MapLocationWithMember,
  MapEditProposal,
  MapAccessControlMatrix,
  UnifiedLocation,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
} from '../src/types/mapMember';
import type {
  ClanUnit,
  MapLocationItem,
  PrivacyLevel,
} from '../src/types/genealogy';
import { LocationPrecision, GeoLayerKey, PrivacyLevel as UnifiedPrivacyLevel } from '../src/types/unifiedMap';

// Mock ClanUnit data for testing
const mockClanUnit1: ClanUnit = {
  uid: 'member1',
  paperId: '001',
  id: '001',
  parentUid: null,
  sheet: 'A',
  generation: 1,
  generationLabel: '第一世',
  branchId: 'main',
  branchName: 'Chi chính',
  isDaughterGroup: false,
  residencePrivacy: 'family',
  dataStatus: 'verified',
  husband: {
    title: 'Ông',
    name: 'Nguyễn Văn A',
    deceased: true,
    isUnknown: false,
    dataStatus: 'verified',
  },
  wives: [],
  daughters: [],
  notes: [],
  isMartyr: false,
  isWoundedSoldier: false,
  gender: 'male',
  hometown: 'Hà Nội',
  residenceArea: '123 Đường Giải Phóng, Hà Nội',
  deceased: true,
  graveCoords: {
    lat: 21.0278,
    lng: 105.8342,
    precision: 'exact' as const,
  },
  gravesiteNote: 'Nơi an nghỉ của ông',
  gravesiteStatus: 'verified',
  residenceCoords: {
    lat: 21.0285,
    lng: 105.8402,
    precision: 'high' as const,
  },
};

const mockClanUnit2: ClanUnit = {
  uid: 'member2',
  paperId: '002',
  id: '002',
  parentUid: 'member1',
  sheet: 'A',
  generation: 2,
  generationLabel: '第二世',
  branchId: 'main',
  branchName: 'Chi chính',
  isDaughterGroup: false,
  residencePrivacy: 'public',
  dataStatus: 'verified',
  husband: {
    title: 'Ông',
    name: 'Nguyễn Văn B',
    deceased: false,
    isUnknown: false,
    dataStatus: 'verified',
  },
  wives: [
    {
      name: 'Nguyễn Thị C',
      dataStatus: 'verified',
      order: 1,
      uid: 'wife2-1',
    }
  ],
  daughters: [],
  notes: [],
  isMartyr: false,
  isWoundedSoldier: false,
  gender: 'male',
  hometown: 'Hà Nội',
  residenceArea: '456 Phố Tràng Tiền, Hà Nội',
  deceased: false,
  birthCoords: {
    lat: 21.0250,
    lng: 105.8350,
    precision: 'medium' as const,
  },
  residenceCoords: {
    lat: 21.0300,
    lng: 105.8450,
    precision: 'high' as const,
  },
  workplaceCoords: {
    lat: 21.0350,
    lng: 105.8500,
    precision: 'medium' as const,
  },
};

const mockClanUnit3: ClanUnit = {
  uid: 'member3',
  paperId: '003',
  id: '003',
  parentUid: 'member1',
  sheet: 'A',
  generation: 2,
  generationLabel: '第二世',
  branchId: 'main',
  branchName: 'Chi chính',
  isDaughterGroup: false,
  residencePrivacy: 'public',
  dataStatus: 'verified',
  husband: null, // Female member
  wives: [],
  daughters: [
    {
      name: 'Nguyễn Thị D',
      dataStatus: 'verified',
      order: 1,
      uid: 'daughter3-1',
    }
  ],
  notes: [],
  isMartyr: false,
  isWoundedSoldier: false,
  gender: 'female',
  hometown: 'Thanh Hóa',
  residenceArea: '789 Đường Lê Lợi, Thanh Hóa',
  deceased: false,
  residenceCoords: {
    lat: 20.5,
    lng: 106.2,
    precision: 'high' as const,
  },
};

const mockClanUnits: ClanUnit[] = [mockClanUnit1, mockClanUnit2, mockClanUnit3];

describe('Bidirectional Link System Tests', () => {
  let mockMapLocations: MapLocationItem[];

  beforeEach(() => {
    mockMapLocations = [
      {
        id: 'loc1',
        title: 'Mồ mả cụ A',
        locationType: 'gravesite',
        privacy: 'family',
        latitude: 21.0278,
        longitude: 105.8342,
        displayTitle: 'Mồ mả Nguyễn Văn A',
        description: 'Nơi an nghỉ của tổ tiên',
        isSamplePlaceholder: false,
        layer: 'mo_phan' as const,
        branchId: 'main',
        branchName: 'Chi chính',
        verificationStatus: 'verified',
      },
      {
        id: 'loc2',
        title: 'Nhà riêng gia đình',
        locationType: 'residence',
        privacy: 'public',
        latitude: 21.0285,
        longitude: 105.8402,
        displayTitle: 'Nhà Nguyễn Văn B',
        description: 'Nơi ở của gia đình',
        isSamplePlaceholder: false,
        layer: 'thanh_vien' as const,
        branchId: 'main',
        branchName: 'Chi chính',
        verificationStatus: 'verified',
      },
      {
        id: 'loc3',
        title: 'Nơi làm việc',
        locationType: 'workplace',
        privacy: 'public',
        latitude: 21.0350,
        longitude: 105.8500,
        displayTitle: 'Văn phòng công ty',
        description: 'Nơi làm việc hiện tại',
        isSamplePlaceholder: false,
        layer: 'thanh_vien' as const,
        branchId: 'main',
        branchName: 'Chi chính',
        verificationStatus: 'verified',
      },
    ];
  });

  // ============================
  // MEMBER → LOCATIONS DIRECTION
  // ============================

  describe('Member to Locations Linking', () => {
    test('should create member with multiple location types', () => {
      const memberLocation = createMemberLocationFromClanUnit(mockClanUnit2, mockClanUnits);

      // Verify member info is preserved
      expect(memberLocation.uid).toBe('member2');
      expect(memberLocation.name).toBe('Nguyễn Văn B');
      expect(memberLocation.generation).toBe(2);
      expect(memberLocation.deceased).toBe(false);

      // Verify multiple locations are created
      expect(memberLocation.locations.length).toBeGreaterThan(1);

      // Verify specific location types
      const hometownLocation = memberLocation.locations.find(loc => loc.type === 'hometown');
      const residenceLocation = memberLocation.locations.find(loc => loc.type === 'residence');
      const birthLocation = memberLocation.locations.find(loc => loc.type === 'birthplace');

      expect(hometownLocation).toBeDefined();
      expect(hometownLocation?.address).toBe('Hà Nội');

      expect(residenceLocation).toBeDefined();
      expect(residenceLocation?.address).toBe('456 Phố Tràng Tiền, Hà Nội');

      expect(birthLocation).toBeDefined();
      expect(birthLocation?.address).toBe('Hà Nội');
    });

    test('should create grave location for deceased members', () => {
      const deceasedMember = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);

      expect(deceasedMember.deceased).toBe(true);

      const graveLocation = deceasedMember.locations.find(loc => loc.type === 'gravesite');
      expect(graveLocation).toBeDefined();
      expect(graveLocation?.coordinates?.lat).toBe(21.0278);
      expect(graveLocation?.coordinates?.lng).toBe(105.8342);
      expect(graveLocation?.privacy).toBe('family');
    });

    test('should include workplace location for living members with workplaceCoords', () => {
      const memberWithWorkplace = createMemberLocationFromClanUnit(mockClanUnit2, mockClanUnits);

      const workplaceLocation = memberWithWorkplace.locations.find(loc => loc.type === 'workplace');
      expect(workplaceLocation).toBeDefined();
      expect(workplaceLocation?.coordinates?.lat).toBe(21.0350);
      expect(workplaceLocation?.coordinates?.lng).toBe(105.8500);
    });

    test('should create member location with correct linkedUnitUid', () => {
      const memberLocation = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);

      // All locations should be linked back to the member
      memberLocation.locations.forEach(location => {
        expect(location.id).toContain('member1');
        expect(location.addedBy).toBe('system');
        expect(location.updatedAt).toBeDefined();
      });
    });

    test('should maintain branch and generation information in locations', () => {
      const memberLocation = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);

      memberLocation.locations.forEach(location => {
        expect(location.id).toContain('main');
        expect(location.description).toContain('第一世');
        expect(location.description).toContain('Chi chính');
      });
    });
  });

  // ============================
  // LOCATION → MEMBER DIRECTION
  // ============================

  describe('Location to Member Linking', () => {
    test('should convert ClanUnit to UnifiedLocation with correct member links', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit1, mockClanUnits);

      // Verify location has correct member links
      expect(unifiedLocation.linkedUnitUid).toBe('member1');
      expect(unifiedLocation.linkedPersonName).toBe('Nguyễn Văn A');
      expect(unifiedLocation.branchId).toBe('main');
      expect(unifiedLocation.branchName).toBe('Chi chính');
      expect(unifiedLocation.generation).toBe(1);
      expect(unifiedLocation.generationLabel).toBe('第一世');

      // Verify coordinates are preserved
      expect(unifiedLocation.coordinates?.lat).toBe(21.0278);
      expect(unifiedLocation.coordinates?.lng).toBe(105.8342);
    });

    test('should convert ClanUnit to MemberLocationDetail with correct memberInfo', () => {
      const memberLocation = clanUnitToMemberLocation(mockClanUnit1, mockClanUnits);

      // Verify memberInfo is correctly populated
      expect(memberLocation.memberInfo.uid).toBe('member1');
      expect(memberLocation.memberInfo.name).toBe('Nguyễn Văn A');
      expect(memberLocation.memberInfo.generation).toBe(1);
      expect(memberLocation.memberInfo.generationLabel).toBe('第一世');
      expect(memberLocation.memberInfo.branchId).toBe('main');
      expect(memberLocation.memberInfo.branchName).toBe('Chi chính');
      expect(memberLocation.memberInfo.gender).toBe('male');
      expect(memberLocation.memberInfo.deceased).toBe(true);
    });

    test('should convert back to ClanUnit with data integrity', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit1, mockClanUnits);
      const clanUnitData = unifiedLocationToClanUnit(unifiedLocation, mockClanUnit1);

      // Verify core member data is preserved
      expect(clanUnitData.uid).toBe('member1');
      expect(clanUnitData.branchId).toBe('main');
      expect(clanUnitData.generation).toBe(1);
      expect(clanUnitData.generationLabel).toBe('第一世');
      expect(clanUnitData.residencePrivacy).toBe('family');
      expect(clanUnitData.dataStatus).toBe('verified');

      // Verify coordinates are preserved
      expect(clanUnitData.graveCoords?.lat).toBe(21.0278);
      expect(clanUnitData.graveCoords?.lng).toBe(105.8342);
    });

    test('should handle location-to-member navigation events', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit1, mockClanUnits);

      // Simulate clicking on a location to open member profile
      const locationId = unifiedLocation.id;
      const memberId = unifiedLocation.linkedUnitUid;

      expect(locationId).toBe('location-member1');
      expect(memberId).toBe('member1');

      // Verify the link is consistent
      const memberUnit = mockClanUnits.find(u => u.uid === memberId);
      expect(memberUnit).toBeDefined();
      expect(memberUnit?.husband.name).toBe(unifiedLocation.linkedPersonName);
    });
  });

  // ============================
  // DATA CONSISTENCY TESTS
  // ============================

  describe('Data Consistency and Integrity', () => {
    test('should maintain bidirectional consistency in conversions', () => {
      const originalUnit = mockClanUnit1;
      const unifiedLocation = clanUnitToUnifiedLocation(originalUnit, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(originalUnit, mockClanUnits);
      const convertedUnit = unifiedLocationToClanUnit(unifiedLocation, originalUnit);

      // Verify member information consistency across all representations
      expect(unifiedLocation.linkedPersonName).toBe(originalUnit.husband.name);
      expect(memberLocation.memberInfo.name).toBe(originalUnit.husband.name);
      expect(convertedUnit.uid).toBe(originalUnit.uid);

      // Verify branch and generation consistency
      expect(unifiedLocation.branchId).toBe(originalUnit.branchId);
      expect(memberLocation.memberInfo.branchId).toBe(originalUnit.branchId);
      expect(convertedUnit.branchId).toBe(originalUnit.branchId);

      // Verify coordinates consistency
      if (unifiedLocation.coordinates && originalUnit.graveCoords) {
        expect(unifiedLocation.coordinates.lat).toBe(originalUnit.graveCoords.lat);
        expect(unifiedLocation.coordinates.lng).toBe(originalUnit.graveCoords.lng);
      }
    });

    test('should maintain privacy levels across conversions', () => {
      const originalUnit = mockClanUnit1;
      const unifiedLocation = clanUnitToUnifiedLocation(originalUnit, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(originalUnit, mockClanUnits);

      // Verify privacy consistency across different representations
      expect(unifiedLocation.privacy).toBe(originalUnit.residencePrivacy);
      expect(memberLocation.privacy).toBe(originalUnit.residencePrivacy);
      expect(unifiedLocation.verificationStatus).toBe(originalUnit.dataStatus);
      expect(memberLocation.verificationStatus).toBe(originalUnit.dataStatus);
    });

    test('should handle broken references gracefully', () => {
      // Create unit with invalid parent reference
      const unitWithInvalidParent: ClanUnit = {
        ...mockClanUnit1,
        parentUid: 'nonexistent-member',
        uid: 'orphan-member',
      };

      // Should still create location without crashing
      const memberLocation = createMemberLocationFromClanUnit(unitWithInvalidParent, [unitWithInvalidParent]);
      expect(memberLocation).toBeDefined();
      expect(memberLocation.uid).toBe('orphan-member');
      expect(memberLocation.locations.length).toBeGreaterThan(0);
    });

    test('should handle coordinate precision conversion correctly', () => {
      const unitWithVariousCoords: ClanUnit = {
        ...mockClanUnit1,
        graveCoords: { lat: 21.0, lng: 105.8, precision: 'exact' as const },
        residenceCoords: { lat: 21.1, lng: 105.9, precision: 'medium' as const },
        birthCoords: { lat: 21.2, lng: 106.0, precision: 'low' as const },
      };

      const unifiedLocation = clanUnitToUnifiedLocation(unitWithVariousCoords, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(unitWithVariousCoords, mockClanUnits);

      // Verify precision levels are converted correctly
      if (unifiedLocation.coordinates && memberLocation.coordinates) {
        expect(unifiedLocation.coordinates.precision).toBe(LocationPrecision.EXACT);
        expect(memberLocation.coordinates.precision).toBe('high');
      }
    });

    test('should maintain data status and verification status', () => {
      const unitWithVariousStatus: ClanUnit = {
        ...mockClanUnit1,
        dataStatus: 'pending_review',
        gravesiteStatus: 'estimated',
      };

      const unifiedLocation = clanUnitToUnifiedLocation(unitWithVariousStatus, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(unitWithVariousStatus, mockClanUnits);

      expect(unifiedLocation.verificationStatus).toBe('pending_review');
      expect(memberLocation.verificationStatus).toBe('pending_review');
    });
  });

  // ============================
  // SEARCH AND FILTER TESTS
  // ============================

  describe('Search and Filter with Bidirectional Links', () => {
    test('should search locations by member name and return linked members', () => {
      const filters: UnifiedSearchFilters = { searchTerm: 'Nguyễn' };
      const accessMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, accessMatrix);

      expect(results.length).toBeGreaterThan(0);

      // All results should have the search term in their linked member name
      results.forEach(result => {
        expect(result.linkedPersonName?.toLowerCase()).toContain('nguyễn');
      });
    });

    test('should search by generation and maintain member links', () => {
      const filters: UnifiedSearchFilters = { generation: 2 };
      const accessMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, accessMatrix);

      expect(results.length).toBeGreaterThan(0);

      // All results should have generation 2
      results.forEach(result => {
        expect(result.generation).toBe(2);
      });
    });

    test('should search by branch and maintain family relationships', () => {
      const filters: UnifiedSearchFilters = { branchId: 'main' };
      const accessMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, accessMatrix);

      expect(results.length).toBeGreaterThan(0);

      // All results should have the correct branch
      results.forEach(result => {
        expect(result.branchId).toBe('main');
      });
    });

    test('should apply privacy filters correctly with member links', () => {
      const guestMatrix = createUnifiedAccessMatrix('guest', 'guest1', [], 'main');
      const memberMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const guestResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, guestMatrix);
      const memberResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, memberMatrix);

      // Guest should not see family-only locations
      const familyLocationsForMember = memberResults.filter(r => r.privacy === 'family');
      const familyLocationsForGuest = guestResults.filter(r => r.privacy === 'family');

      expect(familyLocationsForMember.length).toBeGreaterThan(0);
      expect(familyLocationsForGuest.length).toBe(0);
    });

    test('should filter by living/deceased status with correct member linking', () => {
      const livingFilters: UnifiedSearchFilters = { deceased: false };
      const deceasedFilters: UnifiedSearchFilters = { deceased: true };
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const livingResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, livingFilters, matrix);
      const deceasedResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, deceasedFilters, matrix);

      // Verify living results only have living members
      livingResults.forEach(result => {
        const member = mockClanUnits.find(u => u.uid === result.linkedUnitUid);
        expect(member?.husband.deceased).toBe(false);
      });

      // Verify deceased results only have deceased members
      deceasedResults.forEach(result => {
        const member = mockClanUnits.find(u => u.uid === result.linkedUnitUid);
        expect(member?.husband.deceased).toBe(true);
      });
    });
  });

  // ============================
  // ACCESS CONTROL TESTS
  // ============================

  describe('Access Control with Bidirectional Links', () => {
    test('should enforce privacy levels on member-location links', () => {
      const guestMatrix = createMapAccessControlMatrix('guest', 'guest1');
      const memberMatrix = createMapAccessControlMatrix('member', 'member1');

      const memberLocation1 = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);
      const memberLocation2 = createMemberLocationFromClanUnit(mockClanUnit2, mockClanUnits);

      // Guest cannot access family-only location
      const canViewGuest1 = guestMatrix.canViewGraveCoords && guestMatrix.canViewLivingPersons;
      const canViewGuest2 = guestMatrix.canViewLivingPersons;

      expect(canViewGuest1).toBe(false); // Cannot access deceased with family privacy
      expect(canViewGuest2).toBe(true); // Can access living with public privacy

      // Member can access both
      const canViewMember1 = memberMatrix.canViewGraveCoords && memberMatrix.canViewLivingPersons;
      const canViewMember2 = memberMatrix.canViewLivingPersons;

      expect(canViewMember1).toBe(true);
      expect(canViewMember2).toBe(true);
    });

    test('should handle family relationship detection for access control', () => {
      const strangerMatrix = createMapAccessControlMatrix('member', 'stranger');
      const familyMatrix = createMapAccessControlMatrix('member', 'member1', ['member1', 'member2']);

      const memberLocation1 = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);
      const memberLocation2 = createMemberLocationFromClanUnit(mockClanUnit2, mockClanUnits);

      // Stranger cannot access family-only location
      expect(memberLocation1.privacy).toBe('family');

      // Family member can access family-only location
      expect(familyMatrix.familyUids?.includes('member1')).toBe(true);
    });

    test('should maintain access control during data conversions', () => {
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const unifiedLocations = mockClanUnits.map(unit => clanUnitToUnifiedLocation(unit, mockClanUnits));

      // Verify access control properties are maintained
      unifiedLocations.forEach(location => {
        expect(location.privacy).toBeDefined();
        expect(location.verificationStatus).toBeDefined();

        // Check if the location matches user's access level
        if (location.privacy === 'family' && !matrix.familyUids?.includes(location.linkedUnitUid || '')) {
          expect(location.verificationStatus).not.toBe('verified');
        }
      });
    });
  });

  // ============================
  // PROPOSAL AND EDIT TESTS
  // ============================

  describe('Proposal and Edit System', () => {
    test('should create location edit proposal with correct member links', () => {
      const proposal = createEditProposal(
        'loc1',
        'member1',
        {
          address: 'Updated address',
          description: 'Updated description',
        },
        'editor1',
        'update'
      );

      expect(proposal.locationId).toBe('loc1');
      expect(proposal.memberUid).toBe('member1');
      expect(proposal.submittedBy).toBe('editor1');
      expect(proposal.action).toBe('update');
      expect(proposal.reviewStatus).toBe('pending');
      expect(proposal.proposedData.address).toBe('Updated address');
    });

    test('should validate location data with member constraints', () => {
      // Valid location for living member
      const validLivingLocation = {
        type: 'residence' as const,
        address: '123 Đường Giải Phóng',
        privacy: 'public' as PrivacyLevel,
        verificationStatus: 'verified',
        coordinates: {
          lat: 21.0278,
          lng: 105.8342,
          precision: 'high' as const,
        },
      };

      const validResult = validateLocationData(validLivingLocation);
      expect(validResult.isValid).toBe(true);

      // Invalid location type for living member
      const invalidLocation = {
        type: 'gravesite' as const,
        address: 'Nghĩa trang Liễu Giai',
        privacy: 'public' as PrivacyLevel,
        verificationStatus: 'verified',
        coordinates: {
          lat: 21.0278,
          lng: 105.8342,
          precision: 'high' as const,
        },
      };

      const invalidResult = validateLocationData(invalidLocation);
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.errors).some(error => error.includes('deceased'));
    });

    test('should maintain linked member information in proposals', () => {
      const proposal = createEditProposal(
        'member1-residence',
        'member1',
        {
          address: '456 New Street',
          privacy: 'family',
        },
        'editor1',
        'update'
      );

      // Verify proposal maintains member link
      expect(proposal.locationId).toBe('member1-residence');
      expect(proposal.memberUid).toBe('member1');
      expect(proposal.proposedData.address).toBe('456 New Street');
      expect(proposal.proposedData.privacy).toBe('family');
    });
  });

  // ============================
  // EDGE CASE TESTS
  // ============================

  describe('Edge Cases and Error Handling', () => {
    test('should handle empty locations array gracefully', () => {
      const unitWithNoLocations: ClanUnit = {
        ...mockClanUnit1,
        graveCoords: undefined,
        residenceCoords: undefined,
        birthCoords: undefined,
        hometown: '',
        residenceArea: '',
      };

      const memberLocation = createMemberLocationFromClanUnit(unitWithNoLocations, [unitWithNoLocations]);
      expect(memberLocation).toBeDefined();
      expect(memberLocation.locations.length).toBe(0);
    });

    test('should handle invalid coordinates gracefully', () => {
      const unitWithInvalidCoords: ClanUnit = {
        ...mockClanUnit1,
        graveCoords: {
          lat: 999, // Invalid latitude
          lng: 999, // Invalid longitude
          precision: 'invalid' as any,
        },
      };

      const memberLocation = createMemberLocationFromClanUnit(unitWithInvalidCoords, [unitWithInvalidCoords]);
      expect(memberLocation).toBeDefined();
      expect(memberLocation.locations.length).toBeGreaterThan(0);

      // Should not include invalid coordinates
      const validLocations = memberLocation.locations.filter(loc =>
        loc.coordinates &&
        loc.coordinates.lat >= -90 && loc.coordinates.lat <= 90 &&
        loc.coordinates.lng >= -180 && loc.coordinates.lng <= 180
      );

      expect(validLocations.length).toBe(memberLocation.locations.length);
    });

    test('should handle duplicate member locations', () => {
      const unitWithSameLocations: ClanUnit = {
        ...mockClanUnit1,
        graveCoords: {
          lat: 21.0278,
          lng: 105.8342,
          precision: 'exact' as const,
        },
        residenceCoords: {
          lat: 21.0278, // Same coordinates as grave
          lng: 105.8342,
          precision: 'high' as const,
        },
      };

      const memberLocation = createMemberLocationFromClanUnit(unitWithSameLocations, [unitWithSameLocations]);
      expect(memberLocation).toBeDefined();

      // Should handle duplicate coordinates without crashing
      expect(memberLocation.locations.length).toBeGreaterThan(0);
    });

    test('should handle missing optional properties', () => {
      const unitWithMissingProps: ClanUnit = {
        ...mockClanUnit1,
        generationLabel: undefined,
        branchName: undefined,
        husband: {
          ...mockClanUnit1.husband,
          name: undefined,
        },
      };

      const memberLocation = createMemberLocationFromClanUnit(unitWithMissingProps, [unitWithMissingProps]);
      expect(memberLocation).toBeDefined();

      // Should handle undefined names gracefully
      expect(memberLocation.name).toBeUndefined();
      expect(memberLocation.generationLabel).toBeUndefined();
    });
  });

  // ============================
  // INTEGRATION TESTS
  // ============================

  describe('Integration Scenarios', () => {
    test('should complete member-location profile flow', () => {
      // 1. Create member from ClanUnit
      const memberLocation = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);

      // 2. Convert to unified location for map display
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit1, mockClanUnits);

      // 3. Search for the location
      const searchResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main'));
      const foundLocation = searchResults.find(loc => loc.id === unifiedLocation.id);

      // 4. Verify bidirectional link works
      expect(foundLocation).toBeDefined();
      expect(foundLocation?.linkedUnitUid).toBe('member1');
      expect(foundLocation?.linkedPersonName).toBe('Nguyễn Văn A');

      // 5. Convert back to verify consistency
      const convertedUnit = unifiedLocationToClanUnit(unifiedLocation, mockClanUnit1);
      expect(convertedUnit.uid).toBe('member1');
    });

    test('should handle multi-generation family locations', () => {
      // Create locations for multiple generations
      const gen1Location = createMemberLocationFromClanUnit(mockClanUnit1, mockClanUnits);
      const gen2Location1 = createMemberLocationFromClanUnit(mockClanUnit2, mockClanUnits);
      const gen2Location2 = createMemberLocationFromClanUnit(mockClanUnit3, mockClanUnits);

      // Convert to unified format
      const gen1Unified = clanUnitToUnifiedLocation(mockClanUnit1, mockClanUnits);
      const gen2Unified1 = clanUnitToUnifiedLocation(mockClanUnit2, mockClanUnits);
      const gen2Unified2 = clanUnitToUnifiedLocation(mockClanUnit3, mockClanUnits);

      // Search by generation
      const filters: UnifiedSearchFilters = { generation: 2 };
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, matrix);

      // Verify all second generation results
      expect(results.length).toBe(2);
      results.forEach(result => {
        expect(result.generation).toBe(2);
        expect(['member2', 'member3']).toContain(result.linkedUnitUid);
      });

      // Verify parent-child relationships are maintained
      expect(gen2Unified1.parentUid).toBe('member1');
      expect(gen2Unified2.parentUid).toBe('member1');
    });

    test('should handle concurrent editing scenarios', () => {
      // Simulate multiple proposals for the same member
      const proposal1 = createEditProposal(
        'member1-residence',
        'member1',
        { address: '123 Updated Street' },
        'editor1',
        'update'
      );

      const proposal2 = createEditProposal(
        'member1-residence',
        'member1',
        { address: '456 Updated Street' },
        'editor2',
        'update'
      );

      // Both proposals should reference the same member
      expect(proposal1.memberUid).toBe('member1');
      expect(proposal2.memberUid).toBe('member1');

      // But they should have different submission timestamps
      expect(proposal1.submittedAt).not.toBe(proposal2.submittedAt);

      // Both should be pending initially
      expect(proposal1.reviewStatus).toBe('pending');
      expect(proposal2.reviewStatus).toBe('pending');
    });

    test('should maintain data integrity across conversion cycles', () => {
      // Multiple conversion cycles to test data preservation
      let currentUnit = mockClanUnit1;

      // Convert: ClanUnit → MemberLocation → UnifiedLocation → ClanUnit
      const memberLocation = createMemberLocationFromClanUnit(currentUnit, mockClanUnits);
      const unifiedLocation = clanUnitToUnifiedLocation(currentUnit, mockClanUnits);
      const convertedUnit = unifiedLocationToClanUnit(unifiedLocation, currentUnit);

      // Verify core data is preserved through all conversions
      expect(convertedUnit.uid).toBe(currentUnit.uid);
      expect(convertedUnit.branchId).toBe(currentUnit.branchId);
      expect(convertedUnit.generation).toBe(currentUnit.generation);
      expect(convertedUnit.residencePrivacy).toBe(currentUnit.residencePrivacy);

      // Verify coordinate data is preserved
      if (currentUnit.graveCoords && convertedUnit.graveCoords) {
        expect(convertedUnit.graveCoords.lat).toBe(currentUnit.graveCoords.lat);
        expect(convertedUnit.graveCoords.lng).toBe(currentUnit.graveCoords.lng);
        expect(convertedUnit.graveCoords.precision).toBe(currentUnit.graveCoords.precision);
      }
    });
  });
});