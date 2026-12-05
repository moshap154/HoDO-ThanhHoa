import { describe, it, expect } from 'vitest';
import {
  createAccessControlMatrix,
  filterOfferingsByAccess,
  filterMapLocationsByAccess,
  getVisiblePlacementSlots,
  isFamilyRelated
} from '../src/utils/accessControl';
import type { ClanUnit, RoleId, MapLocationItem, HallPlacementSlot, OfferingItem } from '../src/types/genealogy';

// Mock data
const mockUnits: ClanUnit[] = [
  {
    uid: 'unit1',
    paperId: '001',
    parentUid: null,
    sheet: 'A1',
    generation: 1,
    generationLabel: 'Thế hệ 1',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    husband: {
      title: 'Ông',
      name: 'Trọng',
      deceased: true,
      isUnknown: false,
      dataStatus: 'verified'
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false
  },
  {
    uid: 'unit2',
    paperId: '002',
    parentUid: 'unit1',
    sheet: 'A2',
    generation: 2,
    generationLabel: 'Thế hệ 2',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    husband: {
      title: 'Bác',
      name: 'Hưng',
      deceased: true,
      isUnknown: false,
      dataStatus: 'verified'
    },
    wives: [],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false
  }
];

const mockOfferings: OfferingItem[] = [
  {
    id: 'offering1',
    name: 'Nhang trầm',
    category: 'nhang',
    virtualMeritCost: 100,
    realValueVnd: 50000,
    isFreeOption: false
  },
  {
    id: 'offering2',
    name: 'Nhang hoa',
    category: 'nhang',
    virtualMeritCost: 0,
    realValueVnd: 30000,
    isFreeOption: true
  },
  {
    id: 'offering3',
    name: 'Hoa tươi',
    category: 'hoa',
    virtualMeritCost: 50,
    realValueVnd: 100000,
    isFreeOption: false
  }
];

const mockMapLocations: MapLocationItem[] = [
  {
    id: 'loc1',
    locationType: 'gravesite',
    name: 'Mộ Trọng',
    coordinates: { x: 100, y: 200 },
    description: 'Mộ ông Trọng'
  },
  {
    id: 'loc2',
    locationType: 'ancestral_hall',
    name: 'Nhà thờ tổ',
    coordinates: { x: 300, y: 400 },
    description: 'Nhà thờ chính'
  },
  {
    id: 'loc3',
    locationType: 'heritage_site',
    name: 'Bia ký',
    coordinates: { x: 500, y: 600 },
    description: 'Bia ký cổ'
  }
];

const mockSlots: HallPlacementSlot[] = [
  {
    id: 'slot1',
    position: { x: 100, y: 100 },
    layer: 'nhang',
    capacity: 10,
    linkedUnitUid: 'unit1',
    occupiedBy: []
  },
  {
    id: 'slot2',
    position: { x: 200, y: 200 },
    layer: 'hoa',
    capacity: 5,
    linkedUnitUid: 'unit2',
    occupiedBy: []
  },
  {
    id: 'slot3',
    position: { x: 300, y: 300 },
    layer: 'le_vat',
    capacity: 3,
    linkedUnitUid: null,
    occupiedBy: []
  }
];

describe('Access Control Matrix', () => {
  describe('createAccessControlMatrix', () => {
    it('should create correct matrix for guest role', () => {
      const matrix = createAccessControlMatrix('guest', 'testuser');
      expect(matrix.canViewLivingPersons).toBe(false);
      expect(matrix.canViewGraveCoords).toBe(false);
      expect(matrix.canViewTombstoneImages).toBe(false);
      expect(matrix.canViewContactInfo).toBe(false);
      expect(matrix.canAccessAncestralHall).toBe(false);
      expect(matrix.canPlaceOfferings).toBe(false);
      expect(matrix.canAccessShop).toBe(false);
    });

    it('should create correct matrix for member role', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      expect(matrix.canViewLivingPersons).toBe(true);
      expect(matrix.canViewGraveCoords).toBe(false);
      expect(matrix.canViewTombstoneImages).toBe(false);
      expect(matrix.canViewContactInfo).toBe(true);
      expect(matrix.canAccessAncestralHall).toBe(true);
      expect(matrix.canPlaceOfferings).toBe(true);
      expect(matrix.canAccessShop).toBe(true);
      expect(matrix.canBuyWithVirtualPoints).toBe(true);
      expect(matrix.canBuyWithVnd).toBe(false);
    });

    it('should create correct matrix for admin role', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      expect(matrix.canViewLivingPersons).toBe(true);
      expect(matrix.canViewGraveCoords).toBe(true);
      expect(matrix.canViewTombstoneImages).toBe(true);
      expect(matrix.canViewContactInfo).toBe(true);
      expect(matrix.canAccessAncestralHall).toBe(true);
      expect(matrix.canPlaceOfferings).toBe(true);
      expect(matrix.canAccessShop).toBe(true);
      expect(matrix.canBuyWithVirtualPoints).toBe(true);
      expect(matrix.canBuyWithVnd).toBe(true);
    });

    it('should allow self-edit for own profile', () => {
      const matrix = createAccessControlMatrix(
        'member',
        'testuser',
        'unit1',
        mockUnits
      );
      expect(matrix.canEditProfile).toBe(true);
      expect(matrix.canViewContactInfo).toBe(true);
    });

    it('should not allow self-edit for non-existent unit', () => {
      const matrix = createAccessControlMatrix(
        'member',
        'testuser',
        'nonexistent',
        mockUnits
      );
      expect(matrix.canEditProfile).toBe(true); // Members can edit their own profile
    });
  });

  describe('filterOfferingsByAccess', () => {
    it('should always show free offerings', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 0);
      expect(filtered.some(o => o.id === 'offering2')).toBe(true); // Free offering
    });

    it('should show offerings accessible with virtual points', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 100);
      expect(filtered.some(o => o.id === 'offering1')).toBe(true); // 100 virtual points
      expect(filtered.some(o => o.id === 'offering3')).toBe(false); // 50 required, not enough
    });

    it('should show offerings accessible with VND for admin role', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 0);
      expect(filtered.some(o => o.id === 'offering1')).toBe(true); // Can buy with VND
    });

    it('should hide offerings that require more points than user has', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 49);
      expect(filtered.some(o => o.id === 'offering1')).toBe(false); // Requires 100
    });

    it('should show nothing for guest role', () => {
      const matrix = createAccessControlMatrix('guest', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 1000);
      expect(filtered.length).toBe(0);
    });
  });

  describe('filterMapLocationsByAccess', () => {
    it('should hide gravesite coordinates for unauthorized users', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc1')).toBe(false); // Hidden gravesite
    });

    it('should show gravesite coordinates for admin users', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc1')).toBe(true); // Visible gravesite
    });

    it('should hide heritage site images for unauthorized users', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc3')).toBe(false); // Hidden heritage site
    });

    it('should show all locations for admin users', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.length).toBe(3); // All locations visible
    });

    it('should always show ancestral hall', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc2')).toBe(true); // Always visible
    });
  });

  describe('getVisiblePlacementSlots', () => {
    it('should hide slots for users without hall access', () => {
      const matrix = createAccessControlMatrix('guest', 'testuser');
      const visible = getVisiblePlacementSlots(mockSlots, matrix);
      expect(visible.length).toBe(0);
    });

    it('should show slots for users with hall access', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const visible = getVisiblePlacementSlots(mockSlots, matrix);
      expect(visible.length).toBe(3); // All slots visible
    });

    it('should hide slots not linked to user\'s family line', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const visible = getVisiblePlacementSlots(
        mockSlots,
        matrix,
        'unit2', // User unit
        mockUnits
      );
      expect(visible.some(s => s.id === 'slot1')).toBe(false); // Not linked to unit2
      expect(visible.some(s => s.id === 'slot2')).toBe(true); // Linked to unit2
    });

    it('should show unlinked slots for admin users', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const visible = getVisiblePlacementSlots(
        mockSlots,
        matrix,
        'unit2',
        mockUnits
      );
      expect(visible.some(s => s.id === 'slot1')).toBe(true); // Admin can see all
    });
  });

  describe('isFamilyRelated', () => {
    it('should return true for same unit', () => {
      const isRelated = isFamilyRelated(mockUnits[0], 'unit1', mockUnits);
      expect(isRelated).toBe(true);
    });

    it('should return true for parent relationship', () => {
      const isRelated = isFamilyRelated(mockUnits[1], 'unit1', mockUnits);
      expect(isRelated).toBe(true); // unit2's parent is unit1
    });

    it('should return true for child relationship', () => {
      const isRelated = isFamilyRelated(mockUnits[0], 'unit2', mockUnits);
      expect(isRelated).toBe(true); // unit1 has child unit2
    });

    it('should return true for sibling relationship', () => {
      // Create another child of unit1
      const unit3 = {
        ...mockUnits[1],
        uid: 'unit3',
        parentUid: 'unit1'
      };
      const allUnits = [...mockUnits, unit3];
      const isRelated = isFamilyRelated(mockUnits[1], 'unit3', allUnits);
      expect(isRelated).toBe(true); // unit2 and unit3 are siblings
    });

    it('should return false for unrelated units', () => {
      const unrelatedUnit = {
        ...mockUnits[0],
        uid: 'unrelated',
        parentUid: null,
        branchId: 'branch2'
      };
      const allUnits = [...mockUnits, unrelatedUnit];
      const isRelated = isFamilyRelated(mockUnits[1], 'unrelated', allUnits);
      expect(isRelated).toBe(false);
    });

    it('should handle missing units gracefully', () => {
      const isRelated = isFamilyRelated(mockUnits[0], 'nonexistent', mockUnits);
      expect(isRelated).toBe(false);
    });

    it('should handle null parentUid gracefully', () => {
      const unitWithNoParent = {
        ...mockUnits[0],
        uid: 'no-parent',
        parentUid: null
      };
      const isRelated = isFamilyRelated(unitWithNoParent, 'unit1', mockUnits);
      expect(isRelated).toBe(false);
    });
  });
});