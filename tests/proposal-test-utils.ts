import { vi } from 'vitest';
import { useProposalProvider } from '../src/hooks/useProposalProvider';
import type { Proposal, AuditLogEntry, ClanUnit } from '../src/types/genealogy';

// Mock the useProposalProvider hook to work in test environment
export const createMockProposalProvider = (initialProposals: Proposal[] = [], initialAuditLogs: AuditLogEntry[] = []) => {
  // Mutable state
  let currentProposals = [...initialProposals];
  let currentAuditLogs = [...initialAuditLogs];
  let currentLoading = false;
  let currentError = null;
  let currentActiveProposalId = null;

  // Use vi.fn to create mock behavior
  const mockActions = {
    createProposal: vi.fn((proposal: any) => {
      // Simulate creating a proposal
      const newProposal = {
        id: `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        submittedAt: new Date().toISOString(),
        status: 'draft' as const,
        ...proposal,
      };

      // Add to proposals array
      currentProposals.push(newProposal);

      // Create audit log
      const newAuditLog = {
        id: `audit_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: proposal.submittedBy,
        actorRole: proposal.submittedRole,
        action: 'IMPORT_STAGED',
        summary: `Tạo đề xuất: ${proposal.type}`,
        targetUid: newProposal.id,
        beforeValue: '',
        afterValue: proposal.type,
      };
      currentAuditLogs.push(newAuditLog);

      return newProposal;
    }),

    updateProposal: vi.fn((proposalId: string, updates: any) => {
      // Find and update proposal
      const index = currentProposals.findIndex(p => p.id === proposalId);
      if (index !== -1) {
        currentProposals[index] = { ...currentProposals[index], ...updates };

        // Create audit log
        const auditLog = {
          id: `audit_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'system',
          actorRole: 'system',
          action: 'DASHBOARD_CONFIG_UPDATE',
          summary: `Cập nhật đề xuất: ${proposalId}`,
          targetUid: proposalId,
          beforeValue: JSON.stringify(currentProposals[index]),
          afterValue: JSON.stringify({ ...currentProposals[index], ...updates }),
        };
        currentAuditLogs.push(auditLog);

        return currentProposals[index];
      }
      return null;
    }),

    deleteProposal: vi.fn((proposalId: string) => {
      // Find and delete proposal
      const index = currentProposals.findIndex(p => p.id === proposalId);
      if (index !== -1) {
        const deletedProposal = currentProposals[index];
        currentProposals.splice(index, 1);

        // Create audit log
        const auditLog = {
          id: `audit_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'system',
          actorRole: 'system',
          action: 'SYSTEM_SETTINGS_UPDATE',
          summary: `Xóa đề xuất: ${proposalId}`,
          targetUid: proposalId,
          beforeValue: JSON.stringify(deletedProposal),
          afterValue: '',
        };
        currentAuditLogs.push(auditLog);
      }
    }),

    reviewProposal: vi.fn((proposalId: string, decision: any, reviewNote: string, reviewer: string) => {
      // Find and update proposal
      const index = currentProposals.findIndex(p => p.id === proposalId);
      if (index !== -1) {
        const updatedProposal = {
          ...currentProposals[index],
          status: decision,
          reviewedBy: reviewer,
          reviewNote: reviewNote || undefined,
          reviewedAt: new Date().toISOString(),
        };
        currentProposals[index] = updatedProposal;

        // Create audit log
        const statusText = {
          approved: 'phê duyệt',
          rejected: 'từ chối',
          needs_info: 'cần bổ sung',
        }[decision];

        const auditLog = {
          id: `audit_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: reviewer,
          actorRole: 'editor',
          action: 'REQUEST_INFO',
          summary: `Xử lý đề xuất: ${statusText}`,
          targetUid: proposalId,
          beforeValue: JSON.stringify(currentProposals[index]),
          afterValue: decision,
        };
        currentAuditLogs.push(auditLog);

        return updatedProposal;
      }
      return null;
    }),

    setActiveProposal: vi.fn((proposalId: string | null) => {
      currentActiveProposalId = proposalId;
    }),

    clearError: vi.fn(() => {
      currentError = null;
    }),

    refreshData: vi.fn(async () => {
      currentLoading = true;
      await new Promise(resolve => setTimeout(resolve, 100));
      currentLoading = false;
    }),
  };

  return {
    state: {
      get proposals() { return [...currentProposals]; },
      get auditLogs() { return [...currentAuditLogs]; },
      get isLoading() { return currentLoading; },
      get error() { return currentError; },
      get activeProposalId() { return currentActiveProposalId; },
      set proposals(value) { currentProposals = value; },
      set auditLogs(value) { currentAuditLogs = value; },
      set isLoading(value) { currentLoading = value; },
      set error(value) { currentError = value; },
      set activeProposalId(value) { currentActiveProposalId = value; },
    },
    actions: mockActions,
  };
};

// Test data generators
export const generateMockProposal = (overrides: Partial<Proposal> = {}): Proposal => ({
  id: `prop_${Date.now()}`,
  type: 'edit_profile',
  targetUnitUid: 'test1',
  targetDisplayName: 'Test Member',
  submittedBy: 'user1',
  submittedRole: 'editor',
  submittedAt: new Date().toISOString(),
  status: 'pending',
  branchId: 'main',
  branchName: 'Chi chính',
  beforeSnapshot: {
    'version': '1',
    unitData: {} as ClanUnit,
  },
  afterSnapshot: {
    'version': '2',
    unitData: {} as ClanUnit,
  },
  reviewNote: '',
  reviewedBy: undefined,
  reviewedAt: undefined,
  ...overrides,
});

export const generateMockAuditLog = (overrides: Partial<AuditLogEntry> = {}): AuditLogEntry => ({
  id: `audit_${Date.now()}`,
  timestamp: new Date().toISOString(),
  actor: 'user1',
  actorRole: 'editor',
  action: 'IMPORT_STAGED',
  summary: 'Test action',
  targetUid: 'prop_001',
  beforeValue: '',
  afterValue: '',
  ...overrides,
});

export const generateMockUnit = (overrides: Partial<ClanUnit> = {}): ClanUnit => ({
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
  updatedBy: 'test',
  ...overrides,
});