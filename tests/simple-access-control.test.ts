import { test, expect } from 'vitest';
import {
  createAccessControlMatrix,
  filterOfferingsByAccess,
  filterMapLocationsByAccess,
  getVisiblePlacementSlots,
  isFamilyRelated
} from '../src/utils/accessControl';
import type { ClanUnit, MapLocationItem, HallPlacementSlot, OfferingItem } from '../src/types/genealogy';

// Mock test data
const mockUnits: ClanUnit[] = [
  {
    uid: 'user1',
    paperId: '001',
    parentUid: null,
    sheet: 'A',
    generation: 1,
    generationLabel: '第一世',
    branchId: 'main',
    branchName: 'Chi chính',
    isDaughterGroup: false,
    residencePrivacy: 'public',
    dataStatus: 'verified',
    husband: {
      title: 'Ông',
      name: 'Nguyễn Văn A',
      deceased: true,
      isUnknown: false,
      dataStatus: 'verified'
    },
    wives: [
      {
        order: 1,
        title: 'Bà',
        name: 'Trần Thị B',
        uid: 'spouse1',
        deceased: true,
        isUnknown: false,
        dataStatus: 'verified'
      }
    ],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false,
    gender: 'male'
  }
];

const mockOfferings: OfferingItem[] = [
  {
    id: 'offering1',
    name: 'Hòa bình',
    category: 'nhang' as const,
    virtualMeritCost: 10,
    realValueVnd: 100000,
    isFreeOption: false,
    visualKind: 'incense_single' as const,
    shortDesc: 'Lễ vật bình thường',
    virtueMeaning: 'Gia hòa',
    durationHours: 24,
    allowedSlotKinds: ['HALL_PLACEMENT_SLOTS']
  },
  {
    id: 'offering2',
    name: 'Tế lễ lớn',
    category: 'le_vat' as const,
    virtualMeritCost: 0,
    realValueVnd: 500000,
    isFreeOption: true,
    visualKind: 'incense_burning',
    shortDesc: 'Lễ vật cao cấp',
    virtueMeaning: 'Thành kính',
    durationHours: 72,
    allowedSlotKinds: ['HALL_PLACEMENT_SLOTS']
  }
];

const mockLocations: MapLocationItem[] = [
  {
    id: 'loc1',
    locationType: 'gravesite',
    privacy: 'family',
    lat: 20.5,
    lng: 105.8,
    displayTitle: 'Mồ mả tổ tiên',
    description: 'Nơi an nghỉ của cha ông',
    isSamplePlaceholder: false
  },
  {
    id: 'loc2',
    locationType: 'ancestral_hall',
    privacy: 'public',
    latitude: 20.6,
    longitude: 105.9,
    displayTitle: 'Nhà thờ họ',
    description: 'Nghi thức thờ cúng',
    isSamplePlaceholder: false
  }
];

const mockSlots: HallPlacementSlot[] = [
  {
    id: 'slot1',
    gridRow: 1,
    gridCol: 1,
    coordinateCode: 'A-1-1',
    linkedUnitUid: undefined,
    shortCode: 'A1'
  },
  {
    id: 'slot2',
    gridRow: 2,
    gridCol: 2,
    coordinateCode: 'A-2-2',
    linkedUnitUid: 'user1',
    shortCode: 'A2'
  }
];

test('createAccessControlMatrix creates correct matrix for guest role', () => {
    test('createAccessControlMatrix creates correct matrix for guest role', () => {
    const matrix = createAccessControlMatrix('guest', 'testuser');
    expect(matrix.canViewLivingPersons).toBe(false);
    expect(matrix.canViewGraveCoords).toBe(false);
    expect(matrix.canViewTombstoneImages).toBe(false);
    expect(matrix.canAccessAncestralHall).toBe(false);
    expect(matrix.canAccessShop).toBe(false);
  });

  test('createAccessControlMatrix creates correct matrix for admin role', () => {
    const matrix = createAccessControlMatrix('super_admin', 'testuser');
    expect(matrix.canViewLivingPersons).toBe(true);
    expect(matrix.canViewGraveCoords).toBe(true);
    expect(matrix.canViewTombstoneImages).toBe(true);
    expect(matrix.canAccessAncestralHall).toBe(true);
    expect(matrix.canAccessShop).toBe(true);
    expect(matrix.canBuyWithVnd).toBe(true);
  });

  test('filterOfferingsByAccess shows free offerings to all users', () => {
    const guestMatrix = createAccessControlMatrix('guest', 'testuser');
    const adminMatrix = createAccessControlMatrix('super_admin', 'testuser');

    const guestOfferings = filterOfferingsByAccess(mockOfferings, guestMatrix, 0);
    const adminOfferings = filterOfferingsByAccess(mockOfferings, adminMatrix, 0);

    // Should show the free offering to both
    expect(guestOfferings.length).toBe(1);
    expect(adminOfferings.length).toBe(1);
    expect(guestOfferings[0].id).toBe('offering2');
    expect(adminOfferings[0].id).toBe('offering2');
  });

  test('filterOfferingsByAccess shows purchasable offerings to users with virtual points', () => {
    const memberMatrix = createAccessControlMatrix('member', 'testuser');
    const guestMatrix = createAccessControlMatrix('guest', 'testuser');

    const memberOfferings = filterOfferingsByAccess(mockOfferings, memberMatrix, 20);
    const guestOfferings = filterOfferingsByAccess(mockOfferings, guestMatrix, 0);

    // Member should see both offerings (has enough points)
    expect(memberOfferings.length).toBe(2);
    // Guest should see only free offering
    expect(guestOfferings.length).toBe(1);
  });

  test('filterMapLocationsByAccess hides gravesite from guest users', () => {
    const guestMatrix = createAccessControlMatrix('guest', 'testuser');
    const adminMatrix = createAccessControlMatrix('super_admin', 'testuser');

    const guestLocations = filterMapLocationsByAccess(mockLocations, guestMatrix);
    const adminLocations = filterMapLocationsByAccess(mockLocations, adminMatrix);

    // Guest should only see public locations
    expect(guestLocations.length).toBe(1);
    expect(guestLocations[0].id).toBe('loc2');
    // Admin should see all locations
    expect(adminLocations.length).toBe(2);
  });

  test('getVisiblePlacementSlots shows unlinked slots to admin users', () => {
    const adminMatrix = createAccessControlMatrix('super_admin', 'testuser');
    const guestMatrix = createAccessControlMatrix('guest', 'testuser');

    const adminSlots = getVisiblePlacementSlots(mockSlots, adminMatrix);
    const guestSlots = getVisiblePlacementSlots(mockSlots, guestMatrix);

    // Admin should see all slots
    expect(adminSlots.length).toBe(2);
    // Guest should see no slots (no hall access)
    expect(guestSlots.length).toBe(0);
  });

  test('getVisiblePlacementSlots shows linked slots to family members', () => {
    const familyMatrix = createAccessControlMatrix('member', 'testuser', 'user1', mockUnits);
    const strangerMatrix = createAccessControlMatrix('member', 'stranger', 'stranger', mockUnits);

    const familySlots = getVisiblePlacementSlots(mockSlots, familyMatrix, 'user1', mockUnits);
    const strangerSlots = getVisiblePlacementSlots(mockSlots, strangerMatrix, 'stranger', mockUnits);

    // Family member should see their own slot
    expect(familySlots.length).toBe(1);
    expect(familySlots[0].id).toBe('slot2');
    // Stranger should see no slots
    expect(strangerSlots.length).toBe(0);
  });

  test('isFamilyRelated returns true for self', () => {
    const user = mockUnits[0];
    const isRelated = isFamilyRelated(user, user.uid, mockUnits);
    expect(isRelated).toBe(true);
  });

  test('isFamilyRelated returns true for spouse', () => {
    const user = mockUnits[0];
    const isRelated = isFamilyRelated(user, 'spouse1', mockUnits);
    expect(isRelated).toBe(true);
  });

  test('isFamilyRelated returns true for parent', () => {
    const child = mockUnits[0];
    const parent = { ...mockUnits[0], uid: 'parent', parentUid: null };
    const isRelated = isFamilyRelated(parent, child.uid, [parent, child]);
    expect(isRelated).toBe(true);
  });

    test('isFamilyRelated returns false for unrelated person', () => {
    const user = mockUnits[0];
    const isRelated = isFamilyRelated(user, 'stranger', mockUnits);
    expect(isRelated).toBe(false);
  });
});