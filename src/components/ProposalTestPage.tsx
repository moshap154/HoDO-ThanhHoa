import React, { useState } from 'react';
import { ProposalCenter } from './ProposalCenter';
import { useProposalProvider } from '../hooks/useProposalProvider';
import type { ClanUnit, Proposal, AuditLogEntry, RoleId } from '../types/genealogy';
import { QuickTest } from './QuickTest';

// Test data
const testUnits: ClanUnit[] = [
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
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: 'test'
  },
  {
    uid: 'test2',
    paperId: '002',
    parentUid: 'test1',
    sheet: 'A',
    generation: 2,
    generationLabel: '第二世',
    branchId: 'main',
    branchName: 'Chi chính',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      title: 'Bác',
      name: 'Nguyễn Văn B',
      deceased: false,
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

const initialProposals: Proposal[] = [
  {
    id: 'prop_001',
    type: 'edit_profile',
    targetUnitUid: 'test1',
    targetDisplayName: 'Nguyễn Văn A',
    submittedBy: 'user1',
    submittedRole: 'editor' as RoleId,
    submittedAt: new Date('2024-12-01T10:00:00Z').toISOString(),
    status: 'pending' as const,
    branchId: 'main',
    branchName: 'Chi chính',
    beforeSnapshot: {
      'version': '1',
      unitData: JSON.parse(JSON.stringify(testUnits[0]))
    },
    afterSnapshot: {
      'version': '2',
      unitData: {
        ...testUnits[0],
        husband: {
          ...testUnits[0].husband,
          name: 'Nguyễn Văn A (Đã sửa)'
        }
      }
    },
    reviewNote: '',
    reviewedBy: undefined,
    reviewedAt: undefined
  },
  {
    id: 'prop_002',
    type: 'update_location',
    targetUnitUid: 'test2',
    targetDisplayName: 'Nguyễn Văn B',
    submittedBy: 'user2',
    submittedRole: 'editor' as RoleId,
    submittedAt: new Date('2024-12-02T14:30:00Z').toISOString(),
    status: 'approved' as const,
    branchId: 'main',
    branchName: 'Chi chính',
    beforeSnapshot: {
      'version': '1',
      unitData: JSON.parse(JSON.stringify(testUnits[1]))
    },
    afterSnapshot: {
      'version': '2',
      unitData: {
        ...testUnits[1],
        residenceArea: '456 Đường Lê Quý Đôn, Hà Nội'
      }
    },
    reviewNote: 'Đã phê duyệt cập nhật địa chỉ',
    reviewedBy: 'admin',
    reviewedAt: new Date('2024-12-02T15:00:00Z').toISOString()
  }
];

const initialAuditLogs: AuditLogEntry[] = [
  {
    id: 'audit_001',
    timestamp: new Date('2024-12-01T10:00:00Z').toISOString(),
    actor: 'user1',
    actorRole: 'editor',
    action: 'IMPORT_STAGED',
    summary: 'Tạo đề xuất chỉnh sửa hồ sơ: Nguyễn Văn A',
    targetUid: 'prop_001',
    beforeValue: '',
    afterValue: 'edit_profile'
  },
  {
    id: 'audit_002',
    timestamp: new Date('2024-12-02T14:30:00Z').toISOString(),
    actor: 'user2',
    actorRole: 'editor',
    action: 'DASHBOARD_CONFIG_UPDATE',
    summary: 'Cập nhật đề xuất: prop_002',
    targetUid: 'prop_002',
    beforeValue: JSON.stringify(initialProposals[0]),
    afterValue: JSON.stringify(initialProposals[1])
  }
];

export const ProposalTestPage: React.FC = () => {
  const [activeRole, setActiveRole] = useState<RoleId>('editor');
  const [activeUserName, setActiveUserName] = useState('Nguyễn Văn Test');
  const [activeBranchScope, setActiveBranchScope] = useState('main');

  // Initialize proposal provider
  const { state, actions } = useProposalProvider(initialProposals, initialAuditLogs);

  const handleReviewProposal = (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'needs_info',
    reviewNote: string
  ) => {
    console.log(`Reviewing proposal ${proposalId}:`, { decision, reviewNote });
    alert(`Đã ${decision} đề xuất với ghi chú: ${reviewNote}`);

    actions.reviewProposal(proposalId, decision, reviewNote, 'admin');
  };

  const handleOpenNewProposal = () => {
    console.log('Opening new proposal');
    alert('Mở modal đề xuất mới - sẽ được implement sau');
  };

  const handleRoleChange = (role: RoleId) => {
    setActiveRole(role);
  };

  return (
    <div className="p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-4">Proposal System Test Page</h1>

        {/* Role Selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Select Role:</label>
          <select
            value={activeRole}
            onChange={(e) => handleRoleChange(e.target.value as RoleId)}
            className="px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="guest">Guest</option>
            <option value="member">Member</option>
            <option value="editor">Editor</option>
            <option value="clan_admin">Clan Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>

        {/* User Info */}
        <div className="mb-4 p-3 bg-gray-100 rounded-md">
          <p><strong>Current Role:</strong> {activeRole}</p>
          <p><strong>User Name:</strong> {activeUserName}</p>
          <p><strong>Branch Scope:</strong> {activeBranchScope}</p>
        </div>
      </div>

      <ProposalCenter
        units={testUnits}
        proposals={state.proposals}
        auditLogs={state.auditLogs}
        activeRole={activeRole}
        activeUserName={activeUserName}
        activeBranchScope={activeBranchScope}
        onReviewProposal={handleReviewProposal}
        onOpenNewProposal={handleOpenNewProposal}
      />

      {/* Debug Info */}
      <div className="mt-8 p-4 bg-gray-50 rounded-md">
        <h2 className="text-lg font-semibold mb-2">Debug Information</h2>
        <div className="text-sm space-y-1">
          <p>Total Proposals: {state.proposals.length}</p>
          <p>Pending: {state.proposals.filter(p => p.status === 'pending').length}</p>
          <p>Approved: {state.proposals.filter(p => p.status === 'approved').length}</p>
          <p>Rejected: {state.proposals.filter(p => p.status === 'rejected').length}</p>
          <p>Total Audit Logs: {state.auditLogs.length}</p>
          {state.error && <p className="text-red-600">Error: {state.error}</p>}
        </div>
      </div>
    </div>
  );
};