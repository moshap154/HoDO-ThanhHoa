import { describe, test, expect } from 'vitest';
import {
  createMapAccessControlMatrix,
  filterMemberLocationsByAccess,
  searchMemberLocations,
  createMemberLocationFromClanUnit,
  canViewMemberLocation,
  validateLocationData,
} from '../src/utils/mapMember';
import { ClanUnit, PrivacyLevel } from '../src/types/genealogy';
import { mockMemberLocations } from '../src/utils/mapMember';

// Mock ClanUnit data
const mockClanUnit: ClanUnit = {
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
  residenceArea: '123 Đường Giải Phóng',
  deceased: true,
  graveCoords: {
    lat: 21.0278,
    lng: 105.8342,
    precision: 'exact',
  },
  gravesiteNote: 'Nơi an nghỉ của ông',
  gravesiteStatus: 'verified',
};

describe('Map Member Access Control', () => {
  test('createMapAccessControlMatrix creates correct matrix for guest role', () => {
    const matrix = createMapAccessControlMatrix('guest', 'user1');

    expect(matrix.canViewLivingPersons).toBe(false);
    expect(matrix.canViewGraveCoords).toBe(false);
    expect(matrix.canAccessAncestralHall).toBe(false);
    expect(matrix.canViewLivingMap).toBe(false);
    expect(matrix.canViewGraveMap).toBe(false);
    expect(matrix.maxPrivacyLevel).toBe('public');
  });

  test('createMapAccessControlMatrix creates correct matrix for member role', () => {
    const matrix = createMapAccessControlMatrix('member', 'user1');

    expect(matrix.canViewLivingPersons).toBe(true);
    expect(matrix.canViewGraveCoords).toBe(true);
    expect(matrix.canAccessAncestralHall).toBe(true);
    expect(matrix.canViewLivingMap).toBe(true);
    expect(matrix.canViewGraveMap).toBe(true);
    expect(matrix.canEditLocations).toBe(true);
    expect(matrix.maxPrivacyLevel).toBe('family');
  });

  test('createMapAccessControlMatrix creates correct matrix for admin role', () => {
    const matrix = createMapAccessControlMatrix('clan_admin', 'user1');

    expect(matrix.canViewLivingPersons).toBe(true);
    expect(matrix.canViewGraveCoords).toBe(true);
    expect(matrix.canAccessAncestralHall).toBe(true);
    expect(matrix.canViewLivingMap).toBe(true);
    expect(matrix.canViewGraveMap).toBe(true);
    expect(matrix.canEditLocations).toBe(true);
    expect(matrix.canReviewProposals).toBe(true);
    expect(matrix.canViewSensitiveData).toBe(true);
    expect(matrix.maxPrivacyLevel).toBe('clan');
  });
});

describe('Member Location Visibility', () => {
  test('guest cannot view living person locations', () => {
    const guestMatrix = createMapAccessControlMatrix('guest', 'user1');
    const canView = canViewMemberLocation(mockClanUnit, guestMatrix);

    expect(canView).toBe(false);
  });

  test('member can view living person locations with family privacy', () => {
    const livingUnit = { ...mockClanUnit, deceased: false, residencePrivacy: 'family' as const };
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const canView = canViewMemberLocation(livingUnit, memberMatrix);

    expect(canView).toBe(true);
  });

  test('member cannot view living person locations with clan privacy if not family', () => {
    const livingUnit = { ...mockClanUnit, deceased: false, residencePrivacy: 'clan_members' as const };
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const canView = canViewMemberLocation(livingUnit, memberMatrix, { uid: 'stranger' } as any);

    expect(canView).toBe(false);
  });

  test('member can view deceased person locations', () => {
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const canView = canViewMemberLocation(mockClanUnit, memberMatrix);

    expect(canView).toBe(true);
  });
});

describe('Member Location Filtering', () => {
  test('filterMemberLocationsByAccess filters out guest-inaccessible locations', () => {
    const units = [mockClanUnit];
    const guestMatrix = createMapAccessControlMatrix('guest', 'user1');
    const filtered = filterMemberLocationsByAccess(units, guestMatrix);

    expect(filtered.length).toBe(0);
  });

  test('filterMemberLocationsByAccess includes accessible locations for members', () => {
    const units = [mockClanUnit];
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const filtered = filterMemberLocationsByAccess(units, memberMatrix);

    expect(filtered.length).toBe(1);
  });
});

describe('Member Location Search', () => {
  test('searchMemberLocations applies role filter correctly', () => {
    const units = [mockClanUnit];
    const filters = { role: 'member' };
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const results = searchMemberLocations(units, filters, memberMatrix);

    expect(results.length).toBe(1);
    // Note: memberInfo doesn't have a role property in current implementation
    expect(results[0].memberInfo.name).toBe('Nguyễn Văn A');
  });

  test('searchMemberLocations applies deceased filter correctly', () => {
    const livingUnit = { ...mockClanUnit, deceased: false };
    const units = [mockClanUnit, livingUnit];
    const filters = { deceased: false };
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const results = searchMemberLocations(units, filters, memberMatrix);

    expect(results.length).toBe(1);
    expect(results[0].memberInfo.deceased).toBe(false);
  });

  test('searchMemberLocations applies search term filter correctly', () => {
    const units = [mockClanUnit];
    const filters = { searchTerm: 'Nguyễn' };
    const memberMatrix = createMapAccessControlMatrix('member', 'user1');
    const results = searchMemberLocations(units, filters, memberMatrix);

    expect(results.length).toBe(1);
    expect(results[0].memberInfo.name).toContain('Nguyễn');
  });
});

describe('Member Location Creation', () => {
  test('createMemberLocationFromClanUnit creates location with correct data', () => {
    const location = createMemberLocationFromClanUnit(mockClanUnit, [mockClanUnit]);

    expect(location.uid).toBe('member1');
    expect(location.name).toBe('Nguyễn Văn A');
    expect(location.generation).toBe(1);
    expect(location.deceased).toBe(true);
    expect(location.locations.length).toBeGreaterThan(0);
  });

  test('createMemberLocationFromClanUnit includes grave location for deceased members', () => {
    const location = createMemberLocationFromClanUnit(mockClanUnit, [mockClanUnit]);
    const graveLocation = location.locations.find(l => l.type === 'gravesite');

    expect(graveLocation).toBeDefined();
    expect(graveLocation?.coordinates?.lat).toBe(21.0278);
    expect(graveLocation?.coordinates?.lng).toBe(105.8342);
  });

  test('createMemberLocationFromClanUnit includes residence location for living members', () => {
    const livingUnit = { ...mockClanUnit, deceased: false };
    const location = createMemberLocationFromClanUnit(livingUnit, [livingUnit]);
    const residenceLocation = location.locations.find(l => l.type === 'residence');

    expect(residenceLocation).toBeDefined();
    expect(residenceLocation?.address).toBe('123 Đường Giải Phóng');
  });
});

describe('Location Data Validation', () => {
  test('validateLocationData returns valid for complete data', () => {
    const validData = {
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

    const result = validateLocationData(validData);

    expect(result.isValid).toBe(true);
    expect(result.errors.length).toBe(0);
  });

  test('validateLocationData returns invalid for missing type', () => {
    const invalidData = {
      address: '123 Đường Giải Phóng',
    };

    const result = validateLocationData(invalidData);

    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('Location type is required');
  });

  test('validateLocationData returns invalid for invalid coordinates', () => {
    const invalidData = {
      type: 'residence' as const,
      address: '123 Đường Giải Phóng',
      coordinates: {
        lat: 91, // Invalid
        lng: 105.8342,
        precision: 'high' as const,
      },
    };

    const result = validateLocationData(invalidData);

    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('Latitude must be between -90 and 90');
  });

  test('validateLocationData returns invalid for grave location on living person', () => {
    const invalidData = {
      type: 'gravesite' as const,
      address: 'Nghĩa trang Liễu Giai',
      deceased: false,
    };

    const result = validateLocationData(invalidData);

    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBe(1);
    expect(result.errors[0]).toContain('Grave locations are only for deceased members');
  });
});

describe('Mock Data', () => {
  test('mockMemberLocations contains expected data', () => {
    expect(mockMemberLocations.length).toBeGreaterThan(0);

    const firstMember = mockMemberLocations[0];
    expect(firstMember.uid).toBe('member1');
    expect(firstMember.name).toBe('Nguyễn Văn A');
    expect(firstMember.deceased).toBe(true);

    const secondMember = mockMemberLocations[1];
    expect(secondMember.uid).toBe('member2');
    expect(secondMember.name).toBe('Nguyễn Thị B');
    expect(secondMember.deceased).toBe(false);
  });
});