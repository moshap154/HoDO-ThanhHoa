import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createMockProposalProvider, generateMockProposal, generateMockAuditLog } from './proposal-test-utils';
import type { ClanUnit } from '../src/types/genealogy';

// Mock data
const mockUnits: ClanUnit[] = [
  {
    uid: 'test1',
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
      name: 'Nguyễn Văn Test',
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
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: 'test'
  }
];

describe('Proposal Workflow Integration', () => {
  let mockProvider: ReturnType<typeof createMockProposalProvider>;
  let initialProposals: any[];
  let initialAuditLogs: any[];

  beforeEach(() => {
    initialProposals = [
      generateMockProposal({
        id: 'prop_001',
        targetDisplayName: 'Nguyễn Văn Test',
        beforeSnapshot: {
          version: 1,
          unitData: JSON.parse(JSON.stringify(mockUnits[0]))
        },
        afterSnapshot: {
          version: 2,
          unitData: {
            ...mockUnits[0],
            husband: {
              ...mockUnits[0].husband,
              name: 'Nguyễn Văn Test (Đã sửa)'
            }
          }
        }
      })
    ];

    initialAuditLogs = [
      generateMockAuditLog({
        id: 'audit_001',
        summary: 'Tạo đề xuất chỉnh sửa hồ sơ: Nguyễn Văn Test',
        targetUid: 'prop_001',
        afterValue: 'edit_profile'
      })
    ];

    mockProvider = createMockProposalProvider(initialProposals, initialAuditLogs);
  });

  it('should initialize with proposals and audit logs', () => {
    const { state } = mockProvider;

    expect(state.proposals).toHaveLength(1);
    expect(state.proposals[0].id).toBe('prop_001');
    expect(state.proposals[0].status).toBe('pending');
    expect(state.auditLogs).toHaveLength(1);
    expect(state.auditLogs[0].action).toBe('IMPORT_STAGED');
  });

  it('should create a new proposal', () => {
    const { actions, state } = mockProvider;

    const newProposal = {
      type: 'update_location',
      targetUnitUid: 'test1',
      targetDisplayName: 'Nguyễn Văn Test',
      submittedBy: 'user2',
      submittedRole: 'editor',
      branchId: 'main',
      branchName: 'Chi chính',
      beforeSnapshot: {
        version: 1,
        unitData: JSON.parse(JSON.stringify(mockUnits[0]))
      },
      afterSnapshot: {
        version: 2,
        unitData: {
          ...mockUnits[0],
          residenceArea: '123 Đải Lac, Hà Nội'
        }
      }
    };

    actions.createProposal(newProposal);

    expect(state.proposals).toHaveLength(2);
    const createdProposal = state.proposals.find((p: any) => p.id !== 'prop_001');
    expect(createdProposal?.type).toBe('update_location');
    expect(createdProposal?.status).toBe('draft');

    // Check audit log
    expect(state.auditLogs).toHaveLength(2);
    const newAuditLog = state.auditLogs.find((a: any) => a.id !== 'audit_001');
    expect(newAuditLog?.action).toBe('IMPORT_STAGED');
  });

  it('should update a proposal', () => {
    const { actions, state } = mockProvider;

    const updates = {
      reviewNote: 'Cần bổ sung thêm thông tin'
    };

    actions.updateProposal('prop_001', updates);

    const proposal = state.proposals.find((p: any) => p.id === 'prop_001');
    expect(proposal?.reviewNote).toBe('Cần bổ sung thêm thông tin');

    // Check audit log
    const auditLog = state.auditLogs.find((a: any) => a.id !== 'audit_001');
    expect(auditLog?.action).toBe('DASHBOARD_CONFIG_UPDATE');
  });

  it('should review and approve a proposal', () => {
    const { actions, state } = mockProvider;

    actions.reviewProposal('prop_001', 'approved', 'Đã phê duyệt', 'admin');

    const proposal = state.proposals.find((p: any) => p.id === 'prop_001');
    expect(proposal?.status).toBe('approved');
    expect(proposal?.reviewedBy).toBe('admin');
    expect(proposal?.reviewNote).toBe('Đã phê duyệt');

    // Check audit log
    const auditLog = state.auditLogs.find((a: any) => a.id !== 'audit_001');
    expect(auditLog?.action).toBe('REQUEST_INFO');
  });

  it('should reject a proposal', () => {
    const { actions, state } = mockProvider;

    actions.reviewProposal('prop_001', 'rejected', 'Thông tin không chính xác', 'admin');

    const proposal = state.proposals.find((p: any) => p.id === 'prop_001');
    expect(proposal?.status).toBe('rejected');
    expect(proposal?.reviewNote).toBe('Thông tin không chính xác');
  });

  it('should require info for a proposal', () => {
    const { actions, state } = mockProvider;

    actions.reviewProposal('prop_001', 'needs_info', 'Cần bổ sung giấy tờ chứng minh', 'admin');

    const proposal = state.proposals.find((p: any) => p.id === 'prop_001');
    expect(proposal?.status).toBe('needs_info'); // Status becomes needs_info
    expect(proposal?.reviewNote).toBe('Cần bổ sung giấy tờ chứng minh');
  });

  it('should delete a proposal', () => {
    const { actions, state } = mockProvider;

    actions.deleteProposal('prop_001');

    expect(state.proposals).toHaveLength(0);

    // Check audit log
    const auditLog = state.auditLogs.find((a: any) => a.id !== 'audit_001');
    expect(auditLog?.action).toBe('SYSTEM_SETTINGS_UPDATE');
  });

  it('should set active proposal', () => {
    const { actions, state } = mockProvider;

    actions.setActiveProposal('prop_001');

    expect(state.activeProposalId).toBe('prop_001');
  });

  it('should clear errors', () => {
    const { actions, state } = mockProvider;

    // Simulate an error state
    state.error = 'Test error';
    actions.clearError();

    expect(state.error).toBeNull();
  });

  it('should handle refresh data', async () => {
    const { actions, state } = mockProvider;

    await actions.refreshData();

    expect(state.isLoading).toBe(false);
    // In a real app, this would fetch new data
  });

  it('should maintain data integrity after multiple operations', () => {
    const { actions, state } = mockProvider;

    // Create
    actions.createProposal({
      type: 'add_member',
      targetUnitUid: 'test2',
      targetDisplayName: 'New Member',
      submittedBy: 'user1',
      submittedRole: 'editor',
      branchId: 'main',
      branchName: 'Chi chính'
    });

    // Update
    actions.updateProposal('prop_001', {
      reviewNote: 'Updated note'
    });

    // Review
    actions.reviewProposal('prop_001', 'approved', 'Approved', 'admin');

    // Delete
    actions.deleteProposal('prop_001');

    // Final state should have 1 proposal (the new one)
    expect(state.proposals).toHaveLength(1);
    expect(state.proposals[0].type).toBe('add_member');

    // Should have multiple audit logs
    expect(state.auditLogs).toHaveLength(5); // Initial + create + update + review + delete
  });

  it('should handle invalid proposal ID gracefully', () => {
    const { actions, state } = mockProvider;

    // Try to update non-existent proposal
    actions.updateProposal('invalid_id', { reviewNote: 'test' });

    // Should not throw and should not affect state
    expect(state.proposals).toHaveLength(1);
  });

  it('should audit all proposal changes', () => {
    const { actions, state } = mockProvider;

    // Perform multiple operations
    actions.createProposal({
      type: 'add_event',
      targetUnitUid: 'test1',
      targetDisplayName: 'New Event',
      submittedBy: 'user1',
      submittedRole: 'editor',
      branchId: 'main',
      branchName: 'Chi chính'
    });

    actions.updateProposal('prop_001', { reviewNote: 'Update 1' });
    actions.updateProposal('prop_001', { reviewNote: 'Update 2' });

    // Should have audit logs for all operations
    expect(state.auditLogs).toHaveLength(4); // Initial + create + 2 updates
  });
});