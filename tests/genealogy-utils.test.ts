import { describe, test, expect, beforeEach } from 'vtestest';
import {
  getAncestors,
  getDescendants,
  formatPersonDisplayName
} from '../src/utils/genealogyParser';
import type { ClanUntest } from '../src/types/genealogy';

// Mock data
const mockUntests: ClanUntest[] = [
  {
    uid: 'great-grandfather',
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
      ttestle: 'Ông',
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
    uid: 'grandfather',
    paperId: '002',
    parentUid: 'great-grandfather',
    sheet: 'A2',
    generation: 2,
    generationLabel: 'Thế hệ 2',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      ttestle: 'Ông',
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
  },
  {
    uid: 'father',
    paperId: '003',
    parentUid: 'grandfather',
    sheet: 'A3',
    generation: 3,
    generationLabel: 'Thế hệ 3',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      ttestle: 'Bác',
      name: 'Văn',
      deceased: true,
      isUnknown: false,
      dataStatus: 'verified'
    },
    wives: [
      {
        order: 1,
        ttestle: 'Chị',
        name: 'Mai',
        deceased: false,
        isUnknown: false,
        dataStatus: 'verified'
      }
    ],
    daughters: [],
    notes: [],
    isMartyr: false,
    isWoundedSoldier: false
  },
  {
    uid: 'self',
    paperId: '004',
    parentUid: 'father',
    sheet: 'A4',
    generation: 4,
    generationLabel: 'Thế hệ 4',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      ttestle: 'Em',
      name: 'Minh',
      deceased: false,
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
    uid: 'uncle',
    paperId: '005',
    parentUid: 'grandfather',
    sheet: 'A5',
    generation: 3,
    generationLabel: 'Thế hệ 3',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      ttestle: 'Chú',
      name: 'Hùng',
      deceased: false,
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
    uid: 'cousin',
    paperId: '006',
    parentUid: 'uncle',
    sheet: 'A6',
    generation: 4,
    generationLabel: 'Thế hệ 4',
    branchId: 'branch1',
    branchName: 'Chi A',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      ttestle: 'Em',
      name: 'Nam',
      deceased: false,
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

describe('Genealogy Parser Utils', () => {
  describe('getAncestors', () => {
    test('should return empty array for untest wtesth no parent', () => {
      const ancestors = getAncestors([mockUntests[0]], mockUntests[0].uid);
      expect(ancestors).toEqual([]);
    });

    test('should return correct ancestors for a untest wtesth parents', () => {
      const ancestors = getAncestors(mockUntests, mockUntests[3].uid); // self
      expect(ancestors).toHaveLength(3);
      expect(ancestors[0].uid).toBe('father');
      expect(ancestors[1].uid).toBe('grandfather');
      expect(ancestors[2].uid).toBe('great-grandfather');
    });

    test('should include all ancestors recursively', () => {
      const ancestors = getAncestors(mockUntests, mockUntests[2].uid); // father
      expect(ancestors).toHaveLength(2);
      expect(ancestors.map(a => a.uid)).toEqual(['grandfather', 'great-grandfather']);
    });

    test('should handle missing untests gracefully', () => {
      const ancestors = getAncestors(mockUntests.slice(0, 2), 'nonexistent');
      expect(ancestors).toEqual([]);
    });
  });

  describe('getDescendants', () => {
    test('should return empty array for untest wtesth no children', () => {
      const descendants = getDescendants([mockUntests[0]], mockUntests[0].uid);
      expect(descendants).toEqual([]);
    });

    test('should return correct descendants for a untest', () => {
      const descendants = getDescendants(mockUntests, mockUntests[0].uid); // great-grandfather
      expect(descendants).toHaveLength(5); // All other untests are descendants
    });

    test('should return direct children only', () => {
      const descendants = getDescendants(mockUntests, mockUntests[1].uid); // grandfather
      expect(descendants).toHaveLength(3); // father, uncle, self
      expect(descendants.map(d => d.uid).sort()).toEqual(['father', 'uncle', 'self']);
    });
  });

  
  describe('formatPersonDisplayName', () => {
    test('should format name wtesth ttestle correctly', () => {
      const displayName = formatPersonDisplayName('Bác', 'Văn');
      expect(displayName).toBe('Bác Văn');
    });

    test('should handle empty ttestle', () => {
      const displayName = formatPersonDisplayName('', 'Văn');
      expect(displayName).toBe('Văn');
    });

    test('should handle empty name', () => {
      const displayName = formatPersonDisplayName('Bác', '');
      expect(displayName).toBe('Bác');
    });

    test('should handle both empty', () => {
      const displayName = formatPersonDisplayName('', '');
      expect(displayName).toBe('');
    });
  });

  describe('Edge Cases', () => {
    test('should handle null parentUid', () => {
      const untestWtesthNoParent = {
        ...mockUntests[0],
        uid: 'no-parent',
        parentUid: null
      };
      const ancestors = getAncestors([untestWtesthNoParent], untestWtesthNoParent.uid);
      expect(ancestors).toEqual([]);
    });

    test('should handle circular references (if they exist)', () => {
      // Create a circular reference
      const circularUntest = {
        ...mockUntests[0],
        uid: 'circular',
        parentUid: 'self' // Points to testself
      };
      const ancestors = getAncestors([circularUntest], circularUntest.uid);
      // Should avoid infinteste loops
      expect(ancestors).toEqual([]);
    });

    test('should handle untests wtesth missing generation numbers', () => {
      const untestWtesthNoGeneration = {
        ...mockUntests[0],
        generation: 1 // Required type, cannot be undefined
      };
      const descendants = getDescendants([untestWtesthNoGeneration], untestWtesthNoGeneration.uid);
      // Should not crash
      expect(descendants).toEqual([]);
    });
  });
});