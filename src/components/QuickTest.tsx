import React from 'react';
import { ProposalCenter } from './ProposalCenter';
import type { ClanUnit, Proposal, AuditLogEntry, RoleId } from '../types/genealogy';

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

const testProposals: Proposal[] = [
  {
    id: 'test_prop_1',
    type: 'edit_profile',
    targetUnitUid: 'test1',
    targetDisplayName: 'Nguyễn Văn Test',
    submittedBy: 'Test User',
    submittedRole: 'editor' as const,
    submittedAt: new Date().toISOString(),
    status: 'pending' as const,
    branchId: 'main',
    branchName: 'Chi chính',
    beforeSnapshot: {
      'version': '1',
      unitData: JSON.parse(JSON.stringify(testUnits[0]))
    },
    afterSnapshot: {
      'version': '2',
      unitData: JSON.parse(JSON.stringify({
        ...testUnits[0],
        husband: {
          ...testUnits[0].husband,
          name: 'Nguyễn Văn Test (Đã sửa)'
        }
      }))
    },
    reviewNote: '',
    reviewedBy: undefined,
    reviewedAt: undefined
  }
];

const testAuditLogs: AuditLogEntry[] = [];

export const QuickTest: React.FC = () => {
  const [proposals, setProposals] = React.useState(testProposals);
  const [auditLogs, setAuditLogs] = React.useState(testAuditLogs);
  const [activeRole] = React.useState<RoleId>('editor');
  const [activeUserName] = React.useState('Test User');
  const [activeBranchScope] = React.useState('main');

  const handleReviewProposal = (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'needs_info',
    reviewNote: string
  ) => {
    console.log(`Reviewing proposal ${proposalId}:`, { decision, reviewNote });
    alert(`Đã ${decision} đề xuất với ghi chú: ${reviewNote}`);

    setProposals(prev => prev.map(p =>
      p.id === proposalId
        ? {
            ...p,
            status: decision,
            reviewNote: reviewNote || undefined,
            reviewedBy: activeUserName,
            reviewedAt: new Date().toISOString()
          }
        : p
    ));
  };

  const handleOpenNewProposal = () => {
    console.log('Opening new proposal');
    alert('Mở modal đề xuất mới');
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Quick Test - Proposal Center</h2>
      <ProposalCenter
        units={testUnits}
        proposals={proposals}
        auditLogs={auditLogs}
        activeRole={activeRole}
        activeUserName={activeUserName}
        activeBranchScope={activeBranchScope}
        onReviewProposal={handleReviewProposal}
        onOpenNewProposal={handleOpenNewProposal}
      />
    </div>
  );
};