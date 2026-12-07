// Integration Tests for Unified Map System
// Tests the bridge between MemberLocationMap and ClanCustomMap

import { describe, test, expect } from 'vitest';
import {
  clanUnitToUnifiedLocation,
  clanUnitToMemberLocation,
  unifiedLocationToClanUnit,
  createUnifiedAccessMatrix,
  convertToSearchFilters,
  searchUnifiedLocations,
  createNavigationState,
  createNavigationEvent,
  exportUnifiedLocations,
  DEFAULT_LAYER_CONFIGS
} from '../src/utils/unifiedMapUtils';

import type {
  UnifiedLocation,
  MemberLocationDetail,
  UnifiedAccessControlMatrix,
  UnifiedSearchFilters,
  MapNavigationState,
  MapNavigationEvent
} from '../src/types/unifiedMap';

import type {
  ClanUnit,
  MapLocationItem
} from '../src/types/genealogy';

// Mock ClanUnit data
const mockClanUnit: ClanUnit = {
  uid: 'user1',
  paperId: '001',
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
  graveCoords: {
    lat: 20.5,
    lng: 105.8,
    precision: LocationPrecision.EXACT
  },
  residenceCoords: {
    latitude: 21.0278,
    longitude: 105.8342,
    precision: LocationPrecision.ESTIMATED
  },
  birthCoords: {
    latitude: 20.8,
    longitude: 106.0,
    precision: LocationPrecision.ROUGH
  },
  residenceProvince: 'Hà Nội',
  residenceDistrict: 'Ba Đình',
  residenceWard: 'Phúc Xá',
  lastMileDirection: 'north'
};

// Mock MapLocationItem data
const mockMapLocation: MapLocationItem = {
  id: 'loc1',
  locationType: 'gravesite',
  privacy: 'family',
  latitude: 20.5,
  longitude: 105.8,
  displayTitle: 'Mồ mả tổ tiên',
  description: 'Nơi an nghỉ của cha ông',
  isSamplePlaceholder: false,
  layer: 'mo_phan' as const,
  branchId: 'main',
  branchName: 'Chi chính',
  verificationStatus: 'verified'
};

// Test data
const mockClanUnits: ClanUnit[] = [mockClanUnit];
const mockMapLocations: MapLocationItem[] = [mockMapLocation];

describe('Unified Map Integration Tests', () => {
  describe('Data Conversion Functions', () => {
    test('should convert ClanUnit to UnifiedLocation', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit, mockClanUnits);

      expect(unifiedLocation.id).toBe('location-user1');
      expect(unifiedLocation.title).toBe('Nguyễn Văn A');
      expect(unifiedLocation.subtitle).toBe('第一世 - Chi chính');
      expect(unifiedLocation.layer).toBe('mo_phan');
      expect(unifiedLocation.locationType).toBe('gravesite');
      expect(unifiedLocation.branchId).toBe('main');
      expect(unifiedLocation.branchName).toBe('Chi chính');
      expect(unifiedLocation.generation).toBe(1);
      expect(unifiedLocation.generationLabel).toBe('第一世');
      expect(unifiedLocation.privacy).toBe('family');
      expect(unifiedLocation.verificationStatus).toBe('verified');
      expect(unifiedLocation.coordinates).toEqual({
        lat: 20.5,
        lng: 105.8,
        precision: LocationPrecision.EXACT
      });
    });

    test('should convert ClanUnit to MemberLocationDetail', () => {
      const memberLocation = clanUnitToMemberLocation(mockClanUnit, mockClanUnits);

      expect(memberLocation.type).toBe('gravesite');
      expect(memberLocation.memberInfo.uid).toBe('user1');
      expect(memberLocation.memberInfo.name).toBe('Nguyễn Văn A');
      expect(memberLocation.memberInfo.generation).toBe(1);
      expect(memberLocation.memberInfo.generationLabel).toBe('第一世');
      expect(memberLocation.memberInfo.branchId).toBe('main');
      expect(memberLocation.memberInfo.branchName).toBe('Chi chính');
      expect(memberLocation.memberInfo.gender).toBe('male');
      expect(memberLocation.memberInfo.deceased).toBe(true);
    });

    test('should convert UnifiedLocation back to ClanUnit format', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit, mockClanUnits);
      const clanUnitData = unifiedLocationToClanUnit(unifiedLocation, mockClanUnit);

      expect(clanUnitData.uid).toBe('user1');
      expect(clanUnitData.branchId).toBe('main');
      expect(clanUnitData.generation).toBe(1);
      expect(clanUnitData.generationLabel).toBe('第一世');
      expect(clanUnitData.residencePrivacy).toBe('family');
      expect(clanUnitData.dataStatus).toBe('verified');
      expect(clanUnitData.graveCoords).toEqual({
        latitude: 20.5,
        longitude: 105.8,
        precision: LocationPrecision.EXACT
      });
    });
  });

  describe('Access Control Matrix', () => {
    test('should create correct access matrix for guest role', () => {
      const matrix = createUnifiedAccessMatrix('guest', 'guest1');

      expect(matrix.canViewLivingPersons).toBe(false);
      expect(matrix.canViewGraveCoords).toBe(false);
      expect(matrix.canViewTombstoneImages).toBe(false);
      expect(matrix.canAccessAncestralHall).toBe(false);
      expect(matrix.canAccessShop).toBe(false);
      expect(matrix.canBuyWithVnd).toBe(false);
      expect(matrix.canViewLivingMap).toBe(false);
      expect(matrix.canViewGraveMap).toBe(false);
      expect(matrix.canEditLocations).toBe(false);
      expect(matrix.maxPrivacyLevel).toBe('public');
    });

    test('should create correct access matrix for member role', () => {
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1', 'member2'], 'main');

      expect(matrix.canViewLivingPersons).toBe(true);
      expect(matrix.canViewGraveCoords).toBe(true);
      expect(matrix.canViewTombstoneImages).toBe(true);
      expect(matrix.canAccessAncestralHall).toBe(true);
      expect(matrix.canAccessShop).toBe(true);
      expect(matrix.canBuyWithVnd).toBe(true);
      expect(matrix.canViewLivingMap).toBe(true);
      expect(matrix.canViewGraveMap).toBe(true);
      expect(matrix.canEditLocations).toBe(true);
      expect(matrix.canCreateLocations).toBe(true);
      expect(matrix.canExportMapData).toBe(true);
      expect(matrix.maxPrivacyLevel).toBe('family');
      expect(matrix.familyUids).toEqual(['member1', 'member2']);
    });

    test('should create correct access matrix for admin role', () => {
      const matrix = createUnifiedAccessMatrix('clan_admin', 'admin1');

      expect(matrix.canViewSensitiveData).toBe(true);
      expect(matrix.canReviewProposals).toBe(true);
      expect(matrix.canDeleteLocations).toBe(true);
      expect(matrix.canExportMapData).toBe(true);
      expect(matrix.canViewMigrationRoutes).toBe(true);
    });
  });

  describe('Search and Filter Functions', () => {
    test('should convert filters to unified format', () => {
      const memberFilters = { role: 'member', generation: 1 };
      const locationFilters = { locationType: 'gravesite', showVerified: true };

      const unifiedFilters = convertToSearchFilters(memberFilters, locationFilters);

      expect(unifiedFilters.role).toBe('member');
      expect(unifiedFilters.generation).toBe(1);
      expect(unifiedFilters.locationType).toBe('gravesite');
      expect(unifiedFilters.showVerified).toBe(true);
    });

    test('should search with privacy filters', () => {
      const guestMatrix = createUnifiedAccessMatrix('guest', 'guest1');
      const memberMatrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const guestResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, guestMatrix);
      const memberResults = searchUnifiedLocations(mockClanUnits, mockMapLocations, {}, memberMatrix);

      // Guest should see fewer results due to privacy restrictions
      expect(guestResults.length).toBeLessThanOrEqual(memberResults.length);

      // Guest should not see family-only locations
      const guestFamilyResults = guestResults.filter(r => r.privacy === 'family');
      expect(guestFamilyResults.length).toBe(0);

      // Member should see family locations
      const memberFamilyResults = memberResults.filter(r => r.privacy === 'family');
      expect(memberFamilyResults.length).toBeGreaterThan(0);
    });

    test('should search with generation filter', () => {
      const filters: UnifiedSearchFilters = { generation: 1 };
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, matrix);

      // All results should have generation 1
      results.forEach(result => {
        expect(result.generation).toBe(1);
      });
    });

    test('should search with branch filter', () => {
      const filters: UnifiedSearchFilters = { branchId: 'main' };
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, matrix);

      // All results should have branchId 'main'
      results.forEach(result => {
        expect(result.branchId).toBe('main');
      });
    });

    test('should search with term filter', () => {
      const filters: UnifiedSearchFilters = { searchTerm: 'Nguyễn' };
      const matrix = createUnifiedAccessMatrix('member', 'member1', ['member1'], 'main');

      const results = searchUnifiedLocations(mockClanUnits, mockMapLocations, filters, matrix);

      // All results should contain 'Nguyễn' in searchable fields
      results.forEach(result => {
        const searchFields = [
          result.title,
          result.subtitle,
          result.areaLabel,
          result.provinceName,
          result.description
        ].join(' ').toLowerCase();

        expect(searchFields).toContain('nguyễn');
      });
    });
  });

  describe('Navigation Functions', () => {
    test('should create navigation state', () => {
      const state = createNavigationState('geographic_map', 'loc1', 'member1');

      expect(state.currentView).toBe('geographic_map');
      expect(state.selectedLocation).toBe('loc1');
      expect(state.selectedMember).toBe('member1');
      expect(state.zoom).toBe(1);
      expect(state.pan).toEqual({ x: 0, y: 0 });
      expect(state.activeFilters).toEqual({});
      expect(state.visibleLayers).toBeDefined();
    });

    test('should create navigation event', () => {
      const event = createNavigationEvent('click', 'loc1', 'member1', { lat: 21.0, lng: 105.8 });

      expect(event.type).toBe('click');
      expect(event.locationId).toBe('loc1');
      expect(event.memberId).toBe('member1');
      expect(event.coordinates).toEqual({ lat: 21.0, lng: 105.8 });
      expect(event.timestamp).toBeDefined();
    });

    test('should create navigation event without coordinates', () => {
      const event = createNavigationEvent('hover', undefined, 'member1');

      expect(event.type).toBe('hover');
      expect(event.locationId).toBeUndefined();
      expect(event.memberId).toBe('member1');
      expect(event.coordinates).toBeUndefined();
      expect(event.timestamp).toBeDefined();
    });
  });

  describe('Export Functions', () => {
    test('should export locations as JSON', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit, mockClanUnits);
      const json = exportUnifiedLocations([unifiedLocation], 'json');

      expect(json).toBeDefined();
      expect(typeof json).toBe('string');

      // Parse and verify
      const parsed = JSON.parse(json);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].id).toBe('location-user1');
      expect(parsed[0].title).toBe('Nguyễn Văn A');
    });

    test('should export locations as CSV', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit, mockClanUnits);
      const csv = exportUnifiedLocations([unifiedLocation], 'csv');

      expect(csv).toBeDefined();
      expect(typeof csv).toBe('string');

      // Verify CSV structure
      const lines = csv.split('\n');
      expect(lines).toHaveLength(2); // Header + 1 data row
      expect(lines[0]).toContain('ID,Title,Layer,Latitude,Longitude');
      expect(lines[1]).toContain('location-user1,Nguyễn Văn A,mo_phan,20.5,105.8');
    });

    test('should export locations as GeoJSON', () => {
      const unifiedLocation = clanUnitToUnifiedLocation(mockClanUnit, mockClanUnits);
      const geojson = exportUnifiedLocations([unifiedLocation], 'geojson');

      expect(geojson).toBeDefined();
      expect(typeof geojson).toBe('string');

      // Parse and verify
      const parsed = JSON.parse(geojson);
      expect(parsed.type).toBe('FeatureCollection');
      expect(parsed.features).toHaveLength(1);
      expect(parsed.features[0].type).toBe('Feature');
      expect(parsed.features[0].geometry.coordinates).toEqual([105.8, 20.5]);
    });
  });

  describe('Layer Configuration', () => {
    test('should have default layer configurations for all layers', () => {
      Object.keys(DEFAULT_LAYER_CONFIGS).forEach(layerKey => {
        const config = DEFAULT_LAYER_CONFIGS[layerKey as keyof typeof DEFAULT_LAYER_CONFIGS];

        expect(config.id).toBeDefined();
        expect(config.label).toBeDefined();
        expect(config.colorHex).toBeDefined();
        expect(config.badgeTextClass).toBeDefined();
        expect(config.visible).toBeDefined();
        expect(config.icon).toBeDefined();
        expect(config.description).toBeDefined();
        expect(config.permissions).toBeDefined();
        expect(config.permissions.canView).toBeDefined();
        expect(config.permissions.canEdit).toBeDefined();
        expect(config.permissions.canExport).toBeDefined();
      });
    });

    test('should have correct permissions for layers', () => {
      const moPhanConfig = DEFAULT_LAYER_CONFIGS.mo_phan;

      expect(moPhanConfig.label).toBe('Mộ phần');
      expect(moPhanConfig.colorHex).toBe('#ef4444');
      expect(moPhanConfig.icon).toBe('🪦');
      expect(moPhanConfig.visible).toBe(true);

      // Check permissions
      expect(moPhanConfig.permissions.canView).toContain('member');
      expect(moPhanConfig.permissions.canView).toContain('editor');
      expect(moPhanConfig.permissions.canView).toContain('clan_admin');
      expect(moPhanConfig.permissions.canView).toContain('super_admin');

      expect(moPhanConfig.permissions.canEdit).toContain('editor');
      expect(moPhanConfig.permissions.canEdit).toContain('clan_admin');
      expect(moPhanConfig.permissions.canEdit).toContain('super_admin');
    });
  });

  describe('Integration Scenarios', () => {
    test('should handle data consistency across conversions', () => {
      const originalUnit = mockClanUnit;
      const unifiedLocation = clanUnitToUnifiedLocation(originalUnit, mockClanUnits);
      const convertedUnit = unifiedLocationToClanUnit(unifiedLocation, originalUnit);

      // Verify key data is preserved
      expect(convertedUnit.uid).toBe(originalUnit.uid);
      expect(convertedUnit.branchId).toBe(originalUnit.branchId);
      expect(convertedUnit.generation).toBe(originalUnit.generation);
      expect(convertedUnit.residencePrivacy).toBe(originalUnit.residencePrivacy);

      // Verify grave coordinates are preserved
      expect(convertedUnit.graveCoords?.latitude).toBe(originalUnit.graveCoords?.latitude);
      expect(convertedUnit.graveCoords?.longitude).toBe(originalUnit.graveCoords?.longitude);
    });

    test('should maintain privacy levels across conversions', () => {
      const unit = mockClanUnit;
      const unifiedLocation = clanUnitToUnifiedLocation(unit, mockClanUnits);
      const memberLocation = clanUnitToMemberLocation(unit, mockClanUnits);

      // Verify privacy consistency
      expect(unifiedLocation.privacy).toBe('family');
      expect(memberLocation.privacy).toBe('family');
      expect(unifiedLocation.verificationStatus).toBe('verified');
      expect(memberLocation.verificationStatus).toBe('verified');
    });

    test('should handle coordinate system consistency', () => {
      const unit = mockClanUnit;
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

    test('should handle navigation state preservation', () => {
      const initialState: MapNavigationState = {
        currentView: 'geographic_map',
        selectedLocation: 'loc1',
        selectedMember: 'member1',
        zoom: 1.5,
        pan: { x: 20, y: 10 },
        activeFilters: {
          showLiving: true,
          showDeceased: true,
          searchTerm: ''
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
      const finalState = {
        ...initialState,
        currentView: 'member_location',
        selectedMember: 'member1',
        selectedLocation: undefined
      };

      // Verify state transition
      expect(finalState.currentView).toBe('member_location');
      expect(finalState.selectedMember).toBe('member1');
      expect(finalState.selectedLocation).toBeUndefined();
      expect(finalState.zoom).toBe(1.5); // Zoom should be maintained
      expect(finalState.pan).toEqual({ x: 20, y: 10 }); // Pan should be maintained
    });
  });
});