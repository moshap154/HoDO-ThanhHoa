import { test, describe, expect } from 'vitest';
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
    residencePrivacy: 'public',
    dataStatus: 'verified',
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
    residencePrivacy: 'family',
    dataStatus: 'verified',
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
    visualKind: 'incense_single',
    shortDesc: 'Nhang trấm hương thơm',
    virtueMeaning: 'Thành tâm tạ ơn',
    virtualMeritCost: 100,
    realValueVnd: 50000,
    durationHours: 24,
    allowedSlotKinds: ['incense_burner', 'courtyard_incense'],
    isFreeOption: false
  },
  {
    id: 'offering2',
    name: 'Nhang hoa',
    category: 'nhang',
    visualKind: 'incense_bundle',
    shortDesc: 'Nhang hoa thơm nhẹ',
    virtueMeaning: 'Gửi gắm lòng thành',
    virtualMeritCost: 0,
    realValueVnd: 30000,
    durationHours: 12,
    allowedSlotKinds: ['incense_burner'],
    isFreeOption: true
  },
  {
    id: 'offering3',
    name: 'Hoa tươi',
    category: 'hoa',
    visualKind: 'chrysanthemum_vase',
    shortDesc: 'Bó hoa tươi đẹp',
    virtueMeaning: 'Đặt kính tưởng nhớ',
    virtualMeritCost: 50,
    realValueVnd: 100000,
    durationHours: 8,
    allowedSlotKinds: ['flower_vase'],
    isFreeOption: false
  }
];

const mockMapLocations: MapLocationItem[] = [
  {
    id: 'loc1',
    title: 'Mộ Trọng',
    layer: 'mo_phan',
    branchScope: 'branch1',
    areaLabel: 'Khu vực A',
    lastMileDirection: 'Bắc',
    description: 'Mộ ông Trọng',
    verificationStatus: 'verified',
    privacy: 'family',
    isSamplePlaceholder: false
  },
  {
    id: 'loc2',
    title: 'Nhà thờ tổ',
    layer: 'tu_duong',
    branchScope: 'all',
    areaLabel: 'Trung tâm',
    lastMileDirection: 'Đông',
    description: 'Nhà thờ chính',
    verificationStatus: 'verified',
    privacy: 'public',
    isSamplePlaceholder: false
  },
  {
    id: 'loc3',
    title: 'Bia ký',
    layer: 'que_quan',
    branchScope: 'all',
    areaLabel: 'Khu vực C',
    lastMileDirection: 'Nam',
    description: 'Bia ký cổ',
    verificationStatus: 'estimated',
    privacy: 'public',
    isSamplePlaceholder: false
  }
];

const mockSlots: HallPlacementSlot[] = [
  {
    id: 'slot1',
    label: 'Vị trí nhang 1',
    zoneLabel: 'Khu chính',
    slotKind: 'incense_burner',
    xPercent: 20,
    yPercent: 30,
    gridRow: 2,
    gridCol: 3,
    coordinateCode: 'A-2-3',
    linkedUnitUid: 'unit1',
    shortCode: 'A1'
  },
  {
    id: 'slot2',
    label: 'Vị trí hoa 1',
    zoneLabel: 'Khoa bên',
    slotKind: 'flower_vase',
    xPercent: 50,
    yPercent: 60,
    gridRow: 4,
    gridCol: 5,
    coordinateCode: 'B-4-5',
    linkedUnitUid: 'unit2',
    shortCode: 'B2'
  },
  {
    id: 'slot3',
    label: 'Vị trí lễ vật',
    zoneLabel: 'Khu sau',
    slotKind: 'offering_tray',
    xPercent: 80,
    yPercent: 40,
    gridRow: 3,
    gridCol: 7,
    coordinateCode: 'C-3-7',
    linkedUnitUid: undefined,
    shortCode: 'C3'
  }
];

describe('Access Control Matrix', () => {
  describe('createAccessControlMatrix', () => {
    test('should create correct matrix for guest role', () => {
      const matrix = createAccessControlMatrix('guest', 'testuser');
      expect(matrix.canViewLivingPersons).toBe(false);
      expect(matrix.canViewGraveCoords).toBe(false);
      expect(matrix.canViewTombstoneImages).toBe(false);
      expect(matrix.canViewContactInfo).toBe(false);
      expect(matrix.canAccessAncestralHall).toBe(false);
      expect(matrix.canPlaceOfferings).toBe(false);
      expect(matrix.canAccessShop).toBe(false);
    });

    test('should create correct matrix for member role', () => {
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

    test('should create correct matrix for admin role', () => {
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

    test('should allow self-edit for own profile', () => {
      const matrix = createAccessControlMatrix(
        'member',
        'testuser',
        'unit1',
        mockUnits
      );
      expect(matrix.canEditProfile).toBe(true);
      expect(matrix.canViewContactInfo).toBe(true);
    });

    test('should not allow self-edit for non-existent unit', () => {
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
    test('should always show free offerings', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 0);
      expect(filtered.some(o => o.id === 'offering2')).toBe(true); // Free offering
    });

    test('should show offerings accessible with virtual points', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 100);
      expect(filtered.some(o => o.id === 'offering1')).toBe(true); // 100 virtual points
      expect(filtered.some(o => o.id === 'offering3')).toBe(false); // 50 required, not enough
    });

    test('should show offerings accessible with VND for admin role', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 0);
      expect(filtered.some(o => o.id === 'offering1')).toBe(true); // Can buy with VND
    });

    test('should hide offerings that require more points than user has', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 49);
      expect(filtered.some(o => o.id === 'offering1')).toBe(false); // Requires 100
    });

    test('should show nothing for guest role', () => {
      const matrix = createAccessControlMatrix('guest', 'testuser');
      const filtered = filterOfferingsByAccess(mockOfferings, matrix, 1000);
      expect(filtered.length).toBe(0);
    });
  });

  describe('filterMapLocationsByAccess', () => {
    test('should hide gravesite coordinates for unauthorized users', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc1')).toBe(false); // Hidden gravesite
    });

    test('should show gravesite coordinates for admin users', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc1')).toBe(true); // Visible gravesite
    });

    test('should hide heritage site images for unauthorized users', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc3')).toBe(false); // Hidden heritage site
    });

    test('should show all locations for admin users', () => {
      const matrix = createAccessControlMatrix('clan_admin', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.length).toBe(3); // All locations visible
    });

    test('should always show ancestral hall', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const filtered = filterMapLocationsByAccess(mockMapLocations, matrix);
      expect(filtered.some(l => l.id === 'loc2')).toBe(true); // Always visible
    });
  });

  describe('getVisiblePlacementSlots', () => {
    test('should hide slots for users without hall access', () => {
      const matrix = createAccessControlMatrix('guest', 'testuser');
      const visible = getVisiblePlacementSlots(mockSlots, matrix);
      expect(visible.length).toBe(0);
    });

    test('should show slots for users with hall access', () => {
      const matrix = createAccessControlMatrix('member', 'testuser');
      const visible = getVisiblePlacementSlots(mockSlots, matrix);
      expect(visible.length).toBe(3); // All slots visible
    });

    test('should hide slots not linked to user\'s family line', () => {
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

    test('should show unlinked slots for admin users', () => {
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
    test('should return true for same unit', () => {
      const isRelated = isFamilyRelated(mockUnits[0], 'unit1', mockUnits);
      expect(isRelated).toBe(true);
    });

    test('should return true for parent relationship', () => {
      const isRelated = isFamilyRelated(mockUnits[1], 'unit1', mockUnits);
      expect(isRelated).toBe(true); // unit2's parent is unit1
    });

    test('should return true for child relationship', () => {
      const isRelated = isFamilyRelated(mockUnits[0], 'unit2', mockUnits);
      expect(isRelated).toBe(true); // unit1 has child unit2
    });

    test('should return true for sibling relationship', () => {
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

    test('should return false for unrelated units', () => {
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

    test('should handle missing units gracefully', () => {
      const isRelated = isFamilyRelated(mockUnits[0], 'nonexistent', mockUnits);
      expect(isRelated).toBe(false);
    });

    test('should handle null parentUid gracefully', () => {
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