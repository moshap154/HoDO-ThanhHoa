import { test } from 'node:test';
import assert from 'node:assert';
import {
  createAccessControlMatrix,
  filterOfferingsByAccess,
  filterMapLocationsByAccess,
  getVisiblePlacementSlots,
  isFamilyRelated
} from '../src/utils/accessControl.js';

// Mock test data
const mockUnits = [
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

const mockOfferings = [
  {
    id: 'offering1',
    name: 'Hòa bình',
    category: 'basic',
    virtualMeritCost: 10,
    realValueVnd: 100000,
    isFreeOption: false,
    visualKind: 'incense_standing',
    shortDesc: 'Lễ vật bình thường',
    virtueMeaning: 'Gia hòa',
    durationHours: 24,
    allowedSlotKinds: ['HALL_PLACEMENT_SLOTS']
  },
  {
    id: 'offering2',
    name: 'Tế lễ lớn',
    category: 'special',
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

const mockLocations = [
  {
    id: 'loc1',
    locationType: 'gravesite',
    privacy: 'family',
    latitude: 20.5,
    longitude: 105.8,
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

const mockSlots = [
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
  const matrix = createAccessControlMatrix('guest', 'testuser');
  assert.strictEqual(matrix.canViewLivingPersons, false);
  assert.strictEqual(matrix.canViewGraveCoords, false);
  assert.strictEqual(matrix.canViewTombstoneImages, false);
  assert.strictEqual(matrix.canAccessAncestralHall, false);
  assert.strictEqual(matrix.canAccessShop, false);
});

test('createAccessControlMatrix creates correct matrix for admin role', () => {
  const matrix = createAccessControlMatrix('super_admin', 'testuser');
  assert.strictEqual(matrix.canViewLivingPersons, true);
  assert.strictEqual(matrix.canViewGraveCoords, true);
  assert.strictEqual(matrix.canViewTombstoneImages, true);
  assert.strictEqual(matrix.canAccessAncestralHall, true);
  assert.strictEqual(matrix.canAccessShop, true);
  assert.strictEqual(matrix.canBuyWithVnd, true);
});

test('filterOfferingsByAccess shows free offerings to all users', () => {
  const guestMatrix = createAccessControlMatrix('guest', 'testuser');
  const adminMatrix = createAccessControlMatrix('super_admin', 'testuser');

  const guestOfferings = filterOfferingsByAccess(mockOfferings, guestMatrix, 0);
  const adminOfferings = filterOfferingsByAccess(mockOfferings, adminMatrix, 0);

  // Should show the free offering to both
  assert.strictEqual(guestOfferings.length, 1);
  assert.strictEqual(adminOfferings.length, 1);
  assert.strictEqual(guestOfferings[0].id, 'offering2');
  assert.strictEqual(adminOfferings[0].id, 'offering2');
});

test('filterOfferingsByAccess shows purchasable offerings to users with virtual points', () => {
  const memberMatrix = createAccessControlMatrix('member', 'testuser');
  const guestMatrix = createAccessControlMatrix('guest', 'testuser');

  const memberOfferings = filterOfferingsByAccess(mockOfferings, memberMatrix, 20);
  const guestOfferings = filterOfferingsByAccess(mockOfferings, guestMatrix, 0);

  // Member should see both offerings (has enough points)
  assert.strictEqual(memberOfferings.length, 2);
  // Guest should see only free offering
  assert.strictEqual(guestOfferings.length, 1);
});

test('filterMapLocationsByAccess hides gravesite from guest users', () => {
  const guestMatrix = createAccessControlMatrix('guest', 'testuser');
  const adminMatrix = createAccessControlMatrix('super_admin', 'testuser');

  const guestLocations = filterMapLocationsByAccess(mockLocations, guestMatrix);
  const adminLocations = filterMapLocationsByAccess(mockLocations, adminMatrix);

  // Guest should only see public locations
  assert.strictEqual(guestLocations.length, 1);
  assert.strictEqual(guestLocations[0].id, 'loc2');
  // Admin should see all locations
  assert.strictEqual(adminLocations.length, 2);
});

test('getVisiblePlacementSlots shows unlinked slots to admin users', () => {
  const adminMatrix = createAccessControlMatrix('super_admin', 'testuser');
  const guestMatrix = createAccessControlMatrix('guest', 'testuser');

  const adminSlots = getVisiblePlacementSlots(mockSlots, adminMatrix);
  const guestSlots = getVisiblePlacementSlots(mockSlots, guestMatrix);

  // Admin should see all slots
  assert.strictEqual(adminSlots.length, 2);
  // Guest should see no slots (no hall access)
  assert.strictEqual(guestSlots.length, 0);
});

test('getVisiblePlacementSlots shows linked slots to family members', () => {
  const familyMatrix = createAccessControlMatrix('member', 'testuser', 'user1', mockUnits);
  const strangerMatrix = createAccessControlMatrix('member', 'stranger', 'stranger', mockUnits);

  const familySlots = getVisiblePlacementSlots(mockSlots, familyMatrix, 'user1', mockUnits);
  const strangerSlots = getVisiblePlacementSlots(mockSlots, strangerMatrix, 'stranger', mockUnits);

  // Family member should see their own slot
  assert.strictEqual(familySlots.length, 1);
  assert.strictEqual(familySlots[0].id, 'slot2');
  // Stranger should see no slots
  assert.strictEqual(strangerSlots.length, 0);
});

test('isFamilyRelated returns true for self', () => {
  const user = mockUnits[0];
  const isRelated = isFamilyRelated(user, user.uid, mockUnits);
  assert.strictEqual(isRelated, true);
});

test('isFamilyRelated returns true for spouse', () => {
  const user = mockUnits[0];
  const isRelated = isFamilyRelated(user, 'spouse1', mockUnits);
  assert.strictEqual(isRelated, true);
});

test('isFamilyRelated returns true for parent', () => {
  const child = mockUnits[0];
  const parent = { ...mockUnits[0], uid: 'parent', parentUid: null };
  const isRelated = isFamilyRelated(parent, child.uid, [parent, child]);
  assert.strictEqual(isRelated, true);
});

test('isFamilyRelated returns false for unrelated person', () => {
  const user = mockUnits[0];
  const isRelated = isFamilyRelated(user, 'stranger', mockUnits);
  assert.strictEqual(isRelated, false);
});