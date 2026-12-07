import { useState, useCallback } from 'react';
import type {
  Proposal,
  ProposalStatus,
  ProposalType,
  AuditLogEntry,
  ClanUnit,
  MapLocationItem,
} from '../types/genealogy';

export interface ProposalProviderState {
  proposals: Proposal[];
  auditLogs: AuditLogEntry[];
  isLoading: boolean;
  error: string | null;
  activeProposalId: string | null;
}

export interface ProposalProviderActions {
  createProposal: (proposal: Omit<Proposal, 'id' | 'submittedAt' | 'status'>) => void;
  updateProposal: (proposalId: string, updates: Partial<Proposal>) => void;
  deleteProposal: (proposalId: string) => void;
  reviewProposal: (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'needs_info',
    reviewNote: string,
    reviewer: string
  ) => void;
  setActiveProposal: (proposalId: string | null) => void;
  clearError: () => void;
  refreshData: () => Promise<void>;
}

export const useProposalProvider = (
  initialProposals: Proposal[] = [],
  initialAuditLogs: AuditLogEntry[] = []
) => {
  const [state, setState] = useState<ProposalProviderState>({
    proposals: initialProposals,
    auditLogs: initialAuditLogs,
    isLoading: false,
    error: null,
    activeProposalId: null,
  });

  const actions = useCallback<ProposalProviderActions>({
    createProposal: (proposalData) => {
      const newProposal: Proposal = {
        id: `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        submittedAt: new Date().toISOString(),
        status: 'draft',
        ...proposalData,
      };

      setState((prev) => ({
        ...prev,
        proposals: [...prev.proposals, newProposal],
      }));

      // Create audit log entry
      const auditLog: AuditLogEntry = {
        id: `audit_${newProposal.id}`,
        timestamp: new Date().toISOString(),
        actor: proposalData.submittedBy,
        actorRole: proposalData.submittedRole,
        action: 'IMPORT_STAGED',
        summary: `Đề xuất mới: ${proposalData.type} - ${proposalData.targetDisplayName}`,
        targetUid: newProposal.id,
        beforeValue: '',
        afterValue: proposalData.type,
      };

      setState((prev) => ({
        ...prev,
        auditLogs: [...prev.auditLogs, auditLog],
      }));
    },

    updateProposal: (proposalId, updates) => {
      setState((prev) => ({
        ...prev,
        proposals: prev.proposals.map((proposal) =>
          proposal.id === proposalId ? { ...proposal, ...updates } : proposal
        ),
      }));

      // Create audit log entry
      const proposal = state.proposals.find(p => p.id === proposalId);
      if (proposal) {
        const auditLog: AuditLogEntry = {
          id: `audit_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: proposal.submittedBy,
          actorRole: proposal.submittedRole,
          action: 'DASHBOARD_CONFIG_UPDATE',
          summary: `Cập nhật đề xuất: ${proposal.id}`,
          targetUid: proposalId,
          beforeValue: JSON.stringify(proposal),
          afterValue: JSON.stringify({ ...proposal, ...updates }),
        };

        setState((prev) => ({
          ...prev,
          auditLogs: [...prev.auditLogs, auditLog],
        }));
      }
    },

    deleteProposal: (proposalId) => {
      const proposal = state.proposals.find(p => p.id === proposalId);
      if (!proposal) return;

      setState((prev) => ({
        ...prev,
        proposals: prev.proposals.filter((p) => p.id !== proposalId),
      }));

      // Create audit log entry
      const auditLog: AuditLogEntry = {
        id: `audit_${Date.now()}`,
        timestamp: new Date().toISOString(),
        actor: proposal.submittedBy,
        actorRole: proposal.submittedRole,
        action: 'SYSTEM_SETTINGS_UPDATE',
        summary: `Xóa đề xuất: ${proposal.id} - ${proposal.targetDisplayName}`,
        targetUid: proposalId,
        beforeValue: JSON.stringify(proposal),
        afterValue: '',
      };

      setState((prev) => ({
        ...prev,
        auditLogs: [...prev.auditLogs, auditLog],
      }));
    },

    reviewProposal: (proposalId, decision, reviewNote, reviewer) => {
      setState((prev) => ({
        ...prev,
        proposals: prev.proposals.map((proposal) =>
          proposal.id === proposalId
            ? {
                ...proposal,
                status: decision as ProposalStatus,
                reviewedBy: reviewer,
                reviewedAt: new Date().toISOString(),
                reviewNote: reviewNote || undefined,
              }
            : proposal
        ),
      }));

      // Create audit log entry
      const proposal = state.proposals.find(p => p.id === proposalId);
      if (proposal) {
        const statusText = {
          approved: 'phê duyệt',
          rejected: 'từ chối',
          needs_info: 'cần bổ sung',
        }[decision];

        const auditLog: AuditLogEntry = {
          id: `audit_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: reviewer,
          actorRole: 'editor', // This should come from actual user role
          action: 'REQUEST_INFO',
          summary: `Xử lý đề xuất: ${proposal.id} - ${statusText}`,
          targetUid: proposalId,
          beforeValue: JSON.stringify(proposal),
          afterValue: decision,
        };

        setState((prev) => ({
          ...prev,
          auditLogs: [...prev.auditLogs, auditLog],
        }));
      }
    },

    setActiveProposal: (proposalId) => {
      setState((prev) => ({
        ...prev,
        activeProposalId: proposalId,
      }));
    },

    clearError: () => {
      setState((prev) => ({
        ...prev,
        error: null,
      }));
    },

    refreshData: async () => {
      setState((prev) => ({
        ...prev,
        isLoading: true,
        error: null,
      }));

      try {
        // In a real app, this would fetch from API
        // For now, simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 500));

        setState((prev) => ({
          ...prev,
          isLoading: false,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to refresh data',
        }));
      }
    },
  }, [state.proposals]);

  return {
    state,
    actions,
  };
};

export default useProposalProvider;