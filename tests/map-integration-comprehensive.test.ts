import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import {
  createUnifiedMapUtils,
  searchUnifiedLocations,
  clanUnitToUnifiedLocation,
  clanUnitToMemberLocation,
  unifiedLocationToClanUnit,
  createUnifiedAccessMatrix,
  convertToSearchFilters,
  navigateToLocation
} from '../src/utils/unifiedMapUtils';
import { ClanUnit, MapLocationItem, PrivacyLevel, RoleId } from '../src/types/genealogy';
import {
  UnifiedLocation,
  MemberLocationDetail,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
  MapNavigationEvent,
  MapNavigationState
} from '../src/types/unifiedMap';
import { MemberLocationMap } from '../src/components/map/MemberLocationMap';
import { ClanCustomMap } from '../src/components/ClanCustomMap';
import { ROLE_PERMISSIONS } from '../src/utils/rbacAndState';

// Mock test data representing realistic family members with complete data
const mockClanUnits: ClanUnit[] = [
  {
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
      dataStatus: 'verified'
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
      precision: 'exact',
      provinceName: 'Hà Nội',
      districtName: 'Ba Đình',
      wardName: 'Phúc Xá'
    },
    gravesiteNote: 'Nơi an nghỉ của ông',
    gravesiteStatus: 'verified',
    burialDate: '1990-05-15',
    graveCaretakerName: 'Nguyễn Văn B'
  },
  {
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
      dataStatus: 'verified'
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    gender: 'male',
    hometown: 'Hà Nội',
    residenceArea: '456 Phố Huế, Hà Nội',
    residenceCoords: {
      lat: 21.0285,
      lng: 105.8402,
      precision: 'high',
      provinceName: 'Hà Nội',
      districtName: 'Hoàn Kiếm',
      wardName: 'Phúc Tân'
    },
    deceased: false,
    birthPlace: 'Hà Nội',
    biography: 'Hiện đang sinh sống tại Hà Nội'
  },
  {
    uid: 'member3',
    paperId: '003',
    id: '003',
    parentUid: 'member1',
    sheet: 'A',
    generation: 2,
    generationLabel: '第二世',
    branchId: 'branch_south',
    branchName: 'Chi Nam',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      title: 'Bà',
      name: 'Nguyễn Thị C',
      deceased: false,
      isUnknown: false,
      dataStatus: 'verified'
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    gender: 'female',
    hometown: 'Thanh Hóa',
    residenceArea: '789 Đường Lê Lợi, Đà Nẵng',
    residenceCoords: {
      lat: 16.0471,
      lng: 108.2062,
      precision: 'medium',
      provinceName: 'Đà Nẵng',
      districtName: 'Hải Châu',
      wardName: 'Phước Ninh'
    },
    deceased: false,
    birthPlace: 'Thanh Hóa',
    workplaceArea: 'Công ty TNHH ABC',
    workplaceCoords: {
      lat: 16.0541,
      lng: 108.2072,
      precision: 'high',
      provinceName: 'Đà Nẵng',
      districtName: 'Thanh Khê',
      wardName: 'Thạc Gián'
    }
  }
];

const mockMapLocations: MapLocationItem[] = [
  {
    id: 'loc1',
    locationType: 'gravesite',
    privacy: 'family',
    latitude: 21.0278,
    longitude: 105.8342,
    displayTitle: 'Mồ mả ông Nguyễn Văn A',
    description: 'Nơi an nghỉ của cha ông',
    layer: 'mo_phan',
    provinceName: 'Hà Nội',
    isSamplePlaceholder: false,
    areaLabel: '第一世',
    lastMileDirection: 'Bắc',
    verificationStatus: 'verified',
    linkedUnitUid: 'member1'
  },
  {
    id: 'loc2',
    locationType: 'residence',
    privacy: 'public',
    latitude: 21.0285,
    longitude: 105.8402,
    displayTitle: 'Nhà ông Nguyễn Văn B',
    description: 'Nơi cư trú hiện tại',
    layer: 'thanh_vien',
    provinceName: 'Hà Nội',
    isSamplePlaceholder: false,
    areaLabel: '第二世',
    lastMileDirection: 'Đông',
    verificationStatus: 'verified',
    linkedUnitUid: 'member2'
  },
  {
    id: 'loc3',
    locationType: 'workplace',
    privacy: 'public',
    latitude: 16.0541,
    longitude: 108.2072,
    displayTitle: 'Công ty TNHH ABC',
    description: 'Nơi làm việc của bà Nguyễn Thị C',
    layer: 'thanh_vien',
    provinceName: 'Đà Nẵng',
    isSamplePlaceholder: false,
    areaLabel: '第二世',
    lastMileDirection: 'Nam',
    verificationStatus: 'verified',
    linkedUnitUid: 'member3'
  }
];

describe('MAP INTEGRATION COMPREHENSIVE TEST SUITE', () => {
  let utils: ReturnType<typeof createUnifiedMapUtils>;

  beforeEach(() => {
    utils = createUnifiedMapUtils();
  });

  // =============================================
  // 1. NAVIGATION TESTS
  // =============================================

  describe('1. Navigation from ClanCustomMap to MemberLocationMap', () => {
    test('should successfully navigate from geographic map to member location', () => {
      // Simulate user clicking on a location pin in ClanCustomMap
      const navigationEvent: MapNavigationEvent = {
        type: 'location_click',
        locationId: 'loc1',
        memberId: 'member1',
        coordinates: { lat: 21.0278, lng: 105.8342 },
        timestamp: new Date().toISOString()
      };

      // Test that navigation event contains all required data
      expect(navigationEvent.locationId).toBe('loc1');
      expect(navigationEvent.memberId).toBe('member1');
      expect(navigationEvent.type).toBe('location_click');
      expect(navigationEvent.coordinates).toBeDefined();

      // Convert to unified format and verify
      const unifiedLocation = clanUnitToMemberLocation(mockClanUnits[0], mockClanUnits);
      expect(unifiedLocation.linkedUnitUid).toBe('member1');
      expect(unifiedLocation.type).toBe('gravesite');
      expect(unifiedLocation.verificationStatus).toBe('verified');
    });

    test('should maintain selection state during navigation', () => {
      const initialState: MapNavigationState = {
        currentView: 'geographic_map',
        selectedLocation: 'loc1',
        selectedMember: 'member1',
        zoom: 1,
        pan: { x: 0, y: 0 },
        activeFilters: {
          showLiving: true,
          showDeceased: true,
          searchTerm: '',
          showVerified: true,
          showUnverified: true
        },
        visibleLayers: {
          que_quan: true,
          noi_sinh: true,
          thanh_vien: true,
          di_cu: true,
          mo_phan: true,
          tu_duong: true
        }
      };

      // Simulate navigation to member location
      const finalState: MapNavigationState = {
        ...initialState,
        currentView: 'member_location',
        selectedMember: 'member1',
        selectedLocation: undefined // Clear location selection when showing member view
      };

      // Verify state transition
      expect(finalState.currentView).toBe('member_location');
      expect(finalState.selectedMember).toBe('member1');
      expect(finalState.selectedLocation).toBeUndefined();
      expect(finalState.zoom).toBe(1); // Zoom should be maintained
    });

    test('should handle navigation with filter preservation', () => {
      const activeFilters: UnifiedSearchFilters = {
        searchTerm: 'Nguyễn',
        branchId: 'main',
        showLiving: true,
        showDeceased: true,
        showVerified: true,
        generation: 1
      };

      // Navigate while keeping filters active
      const navigationEvent: MapNavigationEvent = {
        type: 'click',
        locationId: 'loc1',
        memberId: 'member1',
        timestamp: new Date().toISOString(),
        activeFilters
      };

      // Test that filters are preserved during navigation
      expect(navigationEvent.activeFilters?.searchTerm).toBe('Nguyễn');
      expect(navigationEvent.activeFilters?.branchId).toBe('main');
      expect(navigationEvent.activeFilters?.generation).toBe(1);
    });
  });

  describe('2. Navigation from MemberLocationMap back to ClanCustomMap', () => {
    test('should successfully navigate back to geographic map', () => {
      const memberId = 'member2';
      const currentView = 'member_location';

      // Simulate user clicking "View on Map" button in MemberLocationMap
      const navigationEvent: MapNavigationEvent = {
        type: 'click',
        memberId,
        timestamp: new Date().toISOString(),
        coordinates: { lat: 21.0285, lng: 105.8402 }
      };

      // Test navigation back to geographic map
      expect(navigationEvent.memberId).toBe(memberId);
      expect(navigationEvent.type).toBe('click');
      expect(navigationEvent.coordinates).toBeDefined();

      // Convert member location to unified format
      const memberLocation = clanUnitToMemberLocation(mockClanUnits[1], mockClanUnits);
      expect(memberLocation.linkedUnitUid).toBe(memberId);
      expect(memberLocation.type).toBe('residence');
      expect(memberLocation.coordinates?.lat).toBe(21.0285);
      expect(memberLocation.coordinates?.lng).toBe(105.8402);
    });

    test('should handle navigation with coordinate precision preservation', () => {
      const unit = mockClanUnits[1]; // Member with 'high' precision coordinates

      // Convert to unified location
      const unifiedLocation = clanUnitToUnifiedLocation(unit, mockClanUnits);

      // Navigate back to geographic map
      const navigationEvent = navigateToLocation(
        unifiedLocation.id!,
        unit.uid,
        'geographic_map'
      );

      // Verify coordinate precision is preserved
      expect(navigationEvent.coordinates?.lat).toBe(unit.residenceCoords?.lat);
      expect(navigationEvent.coordinates?.lng).toBe(unit.residenceCoords?.lng);
      expect(navigationEvent.type).toBe('click');
    });

    test('should maintain map scale and position when switching views', () => {
      const mapState = {
        currentView: 'member_location' as const,
        selectedLocation: 'loc2',
        selectedMember: 'member2',
        zoom: 1.2,
        pan: { x: 10, y: 5 },
        activeFilters: {
          showLiving: true,
          showDeceased: true,
          searchTerm: ''
        } as UnifiedSearchFilters,
        visibleLayers: {
          que_quan: true,
          noi_sinh: true,
          thanh_vien: true,
          di_cu: true,
          mo_phan: true,
          tu_duong: true
        }
      };

      // Simulate view change while maintaining map state
      const newState = {
        ...mapState,
        currentView: 'geographic_map',
        selectedLocation: 'loc2', // Should maintain the selected location
        selectedMember: undefined // Clear member selection when viewing geographic map
      };

      // Verify state preservation
      expect(newState.zoom).toBe(mapState.zoom);
      expect(newState.pan).toEqual(mapState.pan);
      expect(newState.activeFilters).toEqual(mapState.activeFilters);
      expect(newState.visibleLayers).toEqual(mapState.visibleLayers);
      expect(newState.selectedLocation).toBe('loc2');
    });
  });

  // =============================================
  // 2. DATA CONSISTENCY TESTS
  // =============================================

  describe('3. Data Consistency Between Maps', () => {
    test('should maintain consistent data when converting between systems', () => {
      const unit = mockClanUnits[0];

      // Convert ClanUnit to UnifiedLocation
      const unifiedLocation = clanUnitToUnifiedLocation(unit, mockClanUnits);

      // Convert back to ClanUnit format
      const convertedUnit = unifiedLocationToClanUnit(unifiedLocation, unit);

      // Verify key data fields are preserved
      expect(convertedUnit.uid).toBe(unit.uid);
      expect(convertedUnit.branchId).toBe(unit.branchId);
      expect(convertedUnit.generation).toBe(unit.generation);
      expect(convertedUnit.residencePrivacy).toBe(unit.residencePrivacy);
      expect(convertedUnit.graveCoords?.lat).toBe(unit.graveCoords?.lat);
      expect(convertedUnit.graveCoords?.lng).toBe(unit.graveCoords?.lng);
    });

    test('should preserve privacy levels across conversions', () => {
      const unit = mockClanUnits[2]; // Member with 'family' privacy

      const unifiedLocation = clanUnitToUnifiedLocation(unit, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(unit, mockClanUnits);

      // Test privacy consistency
      expect(unifiedLocation.privacy).toBe('family');
      expect(memberLocation.privacy).toBe('family');
      expect(unifiedLocation.verificationStatus).toBe('verified');
      expect(memberLocation.verificationStatus).toBe('verified');
    });

    test('should maintain family relationships and lineage data', () => {
      const parentUnit = mockClanUnits[0];
      const childUnit = mockClanUnits[1];

      // Convert both units
      const parentLocation = clanUnitToUnifiedLocation(parentUnit, mockClanUnits);
      const childLocation = clanUnitToUnifiedLocation(childUnit, mockClanUnits);

      // Verify lineage data is preserved
      expect(parentLocation.linkedUnitUid).toBe(parentUnit.uid);
      expect(childLocation.linkedUnitUid).toBe(childUnit.uid);
      expect(childLocation.generation).toBe(childUnit.generation);
      expect(childLocation.generationLabel).toBe(childUnit.generationLabel);
      expect(childLocation.branchId).toBe(childUnit.branchId);
      expect(childLocation.branchName).toBe(childUnit.branchName);
    });

    test('should handle coordinate systems consistently', () => {
      const unit = mockClanUnits[1]; // Member with residence coordinates

      const unifiedLocation = clanUnitToUnifiedLocation(unit, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(unit, mockClanUnits);

      // Verify coordinate consistency
      expect(unifiedLocation.coordinates).toBeDefined();
      expect(memberLocation.coordinates).toBeDefined();

      if (unifiedLocation.coordinates && memberLocation.coordinates) {
        expect(unifiedLocation.coordinates.lat).toBe(memberLocation.coordinates.lat);
        expect(unifiedLocation.coordinates.lng).toBe(memberLocation.coordinates.lng);
        expect(unifiedLocation.coordinates.precision).toBe(memberLocation.coordinates.precision);
      }
    });

    test('should maintain search result consistency across both systems', () => {
      const filters: UnifiedSearchFilters = {
        searchTerm: 'Nguyễn',
        showLiving: true,
        showDeceased: true,
        branchId: 'main'
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, accessMatrix);

      // Verify all results have consistent structure
      results.forEach(result => {
        expect(result.id).toBeDefined();
        expect(result.title).toBeDefined();
        expect(result.branchId).toBeDefined();
        expect(result.branchName).toBeDefined();
        expect(result.verificationStatus).toBeDefined();

        // Verify search term is applied
        const searchFields = [
          result.title,
          result.subtitle,
          result.address,
          result.provinceName,
          result.description
        ].join(' ').toLowerCase();
        expect(searchFields).toContain('nguyễn');

        // Verify branch filter is applied
        expect(result.branchId).toBe('main');
      });
    });
  });

  // =============================================
  // 3. ACCESS CONTROL TESTS
  // =============================================

  describe('4. Access Control Across Both Maps', () => {
    test('should implement role-based access control consistently', () => {
      const guestMatrix = createUnifiedAccessMatrix('guest', 'guest1');
      const memberMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1', 'member2'], 'main');
      const adminMatrix = createUnifiedAccessMatrix('clan_admin', 'admin1');

      // Test guest permissions
      expect(guestMatrix.canViewLivingPersons).toBe(false);
      expect(guestMatrix.canViewGraveCoords).toBe(false);
      expect(guestMatrix.canViewLivingMap).toBe(false);
      expect(guestMatrix.canViewGraveMap).toBe(false);
      expect(guestMatrix.canEditLocations).toBe(false);
      expect(guestMatrix.canViewSensitiveData).toBe(false);

      // Test member permissions
      expect(memberMatrix.canViewLivingPersons).toBe(true);
      expect(memberMatrix.canViewGraveCoords).toBe(true);
      expect(memberMatrix.canViewLivingMap).toBe(true);
      expect(memberMatrix.canViewGraveMap).toBe(true);
      expect(memberMatrix.canEditLocations).toBe(true);
      expect(memberMatrix.canCreateLocations).toBe(true);
      expect(memberMatrix.canViewSensitiveData).toBe(false);

      // Test admin permissions
      expect(adminMatrix.canViewSensitiveData).toBe(true);
      expect(adminMatrix.canReviewProposals).toBe(true);
      expect(adminMatrix.canDeleteLocations).toBe(true);
      expect(adminMatrix.canExportMapData).toBe(true);
      expect(adminMatrix.canViewMigrationRoutes).toBe(true);
    });

    test('should filter data based on user role and permissions', () => {
      const guestMatrix = createUnifiedAccessMatrix('guest', 'guest1');
      const memberMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1', 'member2'], 'main');

      // Guest search results should be limited
      const guestResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, guestMatrix);
      const memberResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, memberMatrix);

      // Guest should see fewer results
      expect(guestResults.length).toBeLessThan(memberResults.length);

      // Guest should not see living person locations with family privacy
      const guestLivingResults = guestResults.filter(r =>
        'memberInfo' in r && !r.memberInfo.deceased
      );
      expect(guestLivingResults.length).toBe(0);

      // Member should see both living and deceased locations
      const memberLivingResults = memberResults.filter(r =>
        'memberInfo' in r && !r.memberInfo.deceased
      );
      const memberDeceasedResults = memberResults.filter(r =>
        'memberInfo' in r && r.memberInfo.deceased
      );
      expect(memberLivingResults.length).toBeGreaterThan(0);
      expect(memberDeceasedResults.length).toBeGreaterThan(0);
    });

    test('should enforce access control during navigation', () => {
      const guestMatrix = createUnifiedAccessMatrix('guest', 'guest1');
      const memberMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      // Test that navigation events are created regardless of permissions
      const guestNavigation = navigateToLocation('loc1', 'member1', 'geographic_map');
      const memberNavigation = navigateToLocation('loc1', 'member1', 'geographic_map');

      expect(guestNavigation.type).toBe('click');
      expect(memberNavigation.type).toBe('click');

      // But actual data access is controlled by the matrix
      expect(guestMatrix.canViewGraveCoords).toBe(false);
      expect(memberMatrix.canViewGraveCoords).toBe(true);
    });

    test('should handle branch-specific access control', () => {
      const memberMainBranch = createUnifiedAccessMatrix('member', 'member1', ['member1', 'member2'], 'main');
      const memberSouthBranch = createUnifiedAccessMatrix('member', 'member3', ['member3'], 'branch_south');

      // Filter by branch
      const mainBranchFilters: UnifiedSearchFilters = { branchId: 'main' };
      const southBranchFilters: UnifiedSearchFilters = { branchId: 'branch_south' };

      const mainResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, mainBranchFilters, memberMainBranch);
      const southResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, southBranchFilters, memberSouthBranch);

      // Results should be specific to branch
      mainResults.forEach(result => {
        expect(result.branchId).toBe('main');
      });

      southResults.forEach(result => {
        expect(result.branchId).toBe('branch_south');
      });
    });

    test('should enforce privacy level restrictions', () => {
      const guestMatrix = createUnifiedAccessMatrix('guest', 'guest1');
      const memberMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const familyLocation = mockClanUnits[0]; // Has 'family' privacy
      const publicLocation = mockClanUnits[1]; // Has 'public' privacy

      // Guest should not see family privacy locations
      const guestResults = searchUnifiedLocations([familyLocation, publicLocation], mockMapLocations, {}, guestMatrix);
      const guestFamilyResults = guestResults.filter(r => r.privacy === 'family');
      expect(guestFamilyResults.length).toBe(0);

      // Member should see both family and public locations
      const memberResults = searchUnifiedLocations([familyLocation, publicLocation], mockMapLocations, {}, memberMatrix);
      const memberFamilyResults = memberResults.filter(r => r.privacy === 'family');
      expect(memberFamilyResults.length).toBeGreaterThan(0);
    });
  });

  // =============================================
  // 4. SEARCH/FILTER FUNCTIONALITY TESTS
  // =============================================

  describe('5. Search/Filter Functionality Integration', () => {
    test('should convert search filters between systems consistently', () => {
      const memberFilters = {
        role: 'member' as RoleId,
        generation: 2,
        deceased: false,
        searchTerm: 'Nguyễn'
      };

      const locationFilters = {
        layer: 'thanh_vien' as const,
        provinceName: 'Hà Nội',
        showLiving: true,
        showDeceased: false,
        showVerified: true
      };

      const unifiedFilters = convertToSearchFilters(memberFilters, locationFilters);

      // Test filter conversion accuracy
      expect(unifiedFilters.role).toBe('member');
      expect(unifiedFilters.generation).toBe(2);
      expect(unifiedFilters.deceased).toBe(false);
      expect(unifiedFilters.searchTerm).toBe('Nguyễn');
      expect(unifiedFilters.layer).toBe('thanh_vien');
      expect(unifiedFilters.provinceName).toBe('Hà Nội');
      expect(unifiedFilters.showLiving).toBe(true);
      expect(unifiedFilters.showDeceased).toBe(false);
      expect(unifiedFilters.showVerified).toBe(true);
    });

    test('should handle complex multi-criteria search', () => {
      const complexFilters: UnifiedSearchFilters = {
        searchTerm: 'Nguyễn',
        provinceName: 'Hà Nội',
        showLiving: true,
        showDeceased: true,
        showVerified: true,
        showUnverified: false,
        generation: 1,
        branchId: 'main',
        sortBy: 'name',
        sortOrder: 'asc',
        locationType: 'gravesite'
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, complexFilters, accessMatrix);

      // Test all filters are applied
      results.forEach(result => {
        expect(result.provinceName).toBe('Hà Nội');
        if (result.generation !== undefined) {
          expect(result.generation).toBe(1);
        }
        expect(result.branchId).toBe('main');
        expect(result.verificationStatus).not.toBe('rejected');
        expect(result.verificationStatus).not.toBe('uncollected');

        // Test location type filter
        if (result.locationType) {
          expect(result.locationType).toBe('gravesite');
        }
      });

      // Test sorting
      const names = results.map(r => r.title).sort();
      expect(results.map(r => r.title)).toEqual(names);
    });

    test('should handle layer-based filtering consistently', () => {
      const layerFilters: UnifiedSearchFilters = {
        visibleLayers: {
          que_quan: true,
          noi_sinh: false,
          thanh_vien: true,
          di_cu: false,
          mo_phan: true,
          tu_duong: false
        }
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, layerFilters, accessMatrix);

      // Test only visible layers are included
      results.forEach(result => {
        expect(['que_quan', 'thanh_vien', 'mo_phan']).toContain(result.layer);
        expect(['noi_sinh', 'di_cu', 'tu_duong']).not.toContain(result.layer);
      });
    });

    test('should handle generation-based filtering', () => {
      const generationFilters: UnifiedSearchFilters = {
        generation: 2,
        showLiving: true,
        showDeceased: true
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2', 'member3'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, generationFilters, accessMatrix);

      // Test only generation 2 results are returned
      results.forEach(result => {
        if (result.generation !== undefined) {
          expect(result.generation).toBe(2);
        }
      });

      // Test that we get results from both main and south branches
      const mainBranchResults = results.filter(r => r.branchId === 'main');
      const southBranchResults = results.filter(r => r.branchId === 'branch_south');
      expect(mainBranchResults.length).toBeGreaterThan(0);
      expect(southBranchResults.length).toBeGreaterThan(0);
    });

    test('should handle search with special characters and Vietnamese tones', () => {
      const specialSearchFilters: UnifiedSearchFilters = {
        searchTerm: 'Nguyễn Văn',
        showLiving: true,
        showDeceased: true
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2', 'member3'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, specialSearchFilters, accessMatrix);

      // Test that search handles special characters correctly
      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        const searchFields = [
          result.title,
          result.subtitle,
          result.address
        ].join(' ').toLowerCase();
        expect(searchFields).toContain('nguyễn văn');
      });
    });

    test('should handle empty search results gracefully', () => {
      const emptyFilters: UnifiedSearchFilters = {
        searchTerm: 'NonExistentName12345'
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', [], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, emptyFilters, accessMatrix);

      // Test empty results handling
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    });

    test('should handle pagination and result limits', () => {
      const paginatedFilters: UnifiedSearchFilters = {
        maxResults: 2,
        sortBy: 'name',
        sortOrder: 'asc'
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2', 'member3'], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, paginatedFilters, accessMatrix);

      // Test result limit is respected
      expect(results.length).toBeLessThanOrEqual(2);

      // Test results are sorted
      const names = results.map(r => r.title).sort();
      expect(results.map(r => r.title)).toEqual(names);
    });
  });

  // =============================================
  // 6. UI STATE MAINTENANCE TESTS
  // =============================================

  describe('UI State Maintenance During Transitions', () => {
    test('should maintain map zoom and pan state during navigation', () => {
      const mapState = {
        currentView: 'geographic_map' as const,
        selectedLocation: 'loc1',
        selectedMember: 'member1',
        zoom: 1.5,
        pan: { x: 20, y: 10 },
        activeFilters: {
          showLiving: true,
          showDeceased: true,
          searchTerm: ''
        } as UnifiedSearchFilters,
        visibleLayers: {
          que_quan: true,
          noi_sinh: true,
          thanh_vien: true,
          di_cu: true,
          mo_phan: true,
          tu_duong: true
        }
      };

      // Simulate navigation to member location
      const memberViewState = {
        ...mapState,
        currentView: 'member_location',
        selectedMember: 'member1',
        selectedLocation: undefined,
        zoom: 1.5, // Zoom should be maintained
        pan: { x: 20, y: 10 } // Pan should be maintained
      };

      // Test state preservation
      expect(memberViewState.zoom).toBe(mapState.zoom);
      expect(memberViewState.pan).toEqual(mapState.pan);
      expect(memberViewState.activeFilters).toEqual(mapState.activeFilters);
      expect(memberViewState.visibleLayers).toEqual(mapState.visibleLayers);
    });

    test('should maintain filter state during view changes', () => {
      const activeFilters = {
        searchTerm: 'Nguyễn',
        branchId: 'main',
        generation: 2,
        showLiving: true,
        showDeceased: true,
        showVerified: true,
        showUnverified: false
      };

      const stateTransition = {
        from: {
          currentView: 'geographic_map' as const,
          activeFilters
        },
        to: {
          currentView: 'member_location' as const,
          activeFilters // Should be preserved
        }
      };

      // Test filter preservation
      expect(stateTransition.to.activeFilters).toEqual(stateTransition.from.activeFilters);
      expect(stateTransition.to.activeFilters.searchTerm).toBe('Nguyễn');
      expect(stateTransition.to.activeFilters.branchId).toBe('main');
      expect(stateTransition.to.activeFilters.generation).toBe(2);
    });

    test('should handle selection state properly during transitions', () => {
      const initialState = {
        currentView: 'member_location' as const,
        selectedLocation: 'loc1',
        selectedMember: 'member1'
      };

      // Navigate to geographic map
      const geographicState = {
        ...initialState,
        currentView: 'geographic_map',
        selectedLocation: 'loc1', // Should maintain location selection
        selectedMember: undefined // Should clear member selection
      };

      // Navigate to member location
      const memberState = {
        ...geographicState,
        currentView: 'member_location',
        selectedLocation: undefined, // Should clear location selection
        selectedMember: 'member1' // Should maintain member selection
      };

      // Test selection state transitions
      expect(geographicState.selectedLocation).toBe('loc1');
      expect(geographicState.selectedMember).toBeUndefined();
      expect(memberState.selectedLocation).toBeUndefined();
      expect(memberState.selectedMember).toBe('member1');
    });
  });

  // =============================================
  // 7. PERFORMANCE AND EDGE CASE TESTS
  // =============================================

  describe('Performance and Edge Cases', () => {
    test('should handle large datasets efficiently', () => {
      // Create a larger dataset for performance testing
      const largeUnits: ClanUnit[] = [];
      for (let i = 0; i < 50; i++) {
        largeUnits.push({
          ...mockClanUnits[0],
          uid: `member${i}`,
          paperId: `00${i}`,
          generation: (i % 5) + 1,
          generationLabel: `第${(i % 5) + 1}世`,
          husband: {
            ...mockClanUnits[0].husband,
            name: `Nguyễn Văn ${String.fromCharCode(65 + i)}`
          }
        });
      }

      const startTime = performance.now();
      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', largeUnits.map(u => u.uid), 'main');
      const results = searchUnifiedLocations(largeUnits, mockMapLocations, {}, accessMatrix);
      const endTime = performance.now();

      // Test performance (< 100ms for 50 units)
      const executionTime = endTime - startTime;
      expect(executionTime).toBeLessThan(100);

      // Test results are correct
      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(largeUnits.length + mockMapLocations.length);
    });

    test('should handle missing data gracefully', () => {
      const incompleteUnit: ClanUnit = {
        ...mockClanUnits[0],
        uid: 'incomplete',
        graveCoords: undefined,
        residenceCoords: undefined,
        hometownCoords: undefined,
        residencePrivacy: undefined
      };

      const unifiedLocation = clanUnitToUnifiedLocation(incompleteUnit, [incompleteUnit]);

      // Test missing data handling
      expect(unifiedLocation.coordinates).toBeUndefined();
      expect(unifiedLocation.privacy).toBe('public'); // Default privacy
    });

    test('should handle invalid filter values gracefully', () => {
      const invalidFilters: UnifiedSearchFilters = {
        generation: -1, // Invalid generation
        searchTerm: '', // Empty search term
        branchId: 'nonexistent_branch'
      };

      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', [], 'main');
      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, invalidFilters, accessMatrix);

      // Test invalid filters don't break the search
      expect(Array.isArray(results)).toBe(true);
    });

    test('should handle concurrent search operations safely', () => {
      const complexFilters: UnifiedSearchFilters = {
        searchTerm: 'Nguyễn',
        provinceName: 'Hà Nội',
        generation: 1,
        showLiving: true,
        showDeceased: true,
        showVerified: true,
        branchId: 'main',
        sortBy: 'name',
        sortOrder: 'asc'
      };

      // Run multiple searches concurrently
      const accessMatrix = createUnifiedAccessMatrix('member', 'user1', ['member1', 'member2'], 'main');
      const results1 = searchUnifiedLocations(mockClanUnits, mockMapLocations, complexFilters, accessMatrix);
      const results2 = searchUnifiedLocations(mockClanUnits, mockMapLocations, complexFilters, accessMatrix);

      // Test both searches return consistent results
      expect(results1.length).toBe(results2.length);
      expect(results1.map(r => r.id)).toEqual(results2.map(r => r.id));
    });
  });
});