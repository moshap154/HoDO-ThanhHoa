import type {
  ClanUnit,
  Proposal,
  ProposalType,
  ProposalStatus,
  AuditLogEntry,
} from '../types/genealogy';

// Sample clan units for testing
export const sampleClanUnits: ClanUnit[] = [
  {
    uid: 'member1',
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
    updatedBy: 'system'
  },
  {
    uid: 'member2',
    paperId: '002',
    parentUid: 'member1',
    sheet: 'A',
    generation: 2,
    generationLabel: '第二世',
    branchId: 'main',
    branchName: 'Chi chính',
    isDaughterGroup: false,
    residencePrivacy: 'family',
    dataStatus: 'verified',
    husband: {
      title: 'Ông',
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
    updatedBy: 'system'
  }
];

// Sample proposals for testing
export const sampleProposals: Proposal[] = [
  {
    id: 'prop_1',
    type: 'edit_profile',
    targetUnitUid: 'member1',
    targetDisplayName: 'Nguyễn Văn A',
    submittedBy: 'Test User',
    submittedRole: 'editor' as const,
    submittedAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
    status: 'pending' as ProposalStatus,
    branchId: 'main',
    branchName: 'Chi chính',
    beforeSnapshot: {
      version: 1,
      unitData: sampleClanUnits[0]
    },
    afterSnapshot: {
      version: 2,
      unitData: {
        ...sampleClanUnits[0],
        husband: {
          ...sampleClanUnits[0].husband,
          name: 'Nguyễn Văn A (Đã sửa)'
        }
      }
    },
    reviewNote: '',
    reviewedBy: null,
    reviewedAt: null
  },
  {
    id: 'prop_2',
    type: 'add_member',
    targetUnitUid: null,
    targetDisplayName: 'Thêm thành viên mới',
    submittedBy: 'Another User',
    submittedRole: 'member' as const,
    submittedAt: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
    status: 'approved' as ProposalStatus,
    branchId: 'main',
    branchName: 'Chi chính',
    beforeSnapshot: null,
    afterSnapshot: null,
    reviewNote: 'Thông tin đầy đủ, được phê duyệt',
    reviewedBy: 'Admin',
    reviewedAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'prop_3',
    type: 'update_location',
    targetUnitUid: 'member2',
    targetDisplayName: 'Nguyễn Văn B',
    submittedBy: 'Test User',
    submittedRole: 'editor' as const,
    submittedAt: new Date(Date.now() - 259200000).toISOString(), // 3 days ago
    status: 'needs_info' as ProposalStatus,
    branchId: 'main',
    branchName: 'Chi chính',
    beforeSnapshot: {
      version: 1,
      unitData: sampleClanUnits[1]
    },
    afterSnapshot: {
      version: 2,
      unitData: {
        ...sampleClanUnits[1],
        residenceProvince: 'Hà Nội',
        residenceDistrict: 'Cầu Giấy'
      }
    },
    reviewNote: 'Cần xác minh thông tin địa chỉ mới',
    reviewedBy: 'Reviewer',
    reviewedAt: new Date(Date.now() - 172800000).toISOString()
  }
];

// Sample audit logs
export const sampleAuditLogs: AuditLogEntry[] = [
  {
    id: 'audit_1',
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    actor: 'Admin',
    actorRole: 'clan_admin',
    action: 'approve_proposal',
    targetUid: 'prop_2',
    summary: 'Phê duyệt đề xuất thêm thành viên mới',
    metadata: {
      proposalId: 'prop_2',
      decision: 'approved'
    }
  },
  {
    id: 'audit_2',
    timestamp: new Date(Date.now() - 172800000).toISOString(),
    actor: 'Reviewer',
    actorRole: 'editor',
    action: 'review_proposal',
    targetUid: 'prop_3',
    summary: 'Yêu cầu bổ sung thông tin địa chỉ',
    metadata: {
      proposalId: 'prop_3',
      decision: 'needs_info'
    }
  }
];

// Helper function to create new proposal
export const createSampleProposal = (type: ProposalType, targetUnitUid: string | null = null): Omit<Proposal, 'id' | 'submittedAt' | 'status'> => ({
  type,
  targetUnitUid,
  targetDisplayName: targetUnitUid ? `Member ${targetUnitUid}` : 'New Proposal',
  submittedBy: 'Test User',
  submittedRole: 'editor',
  branchId: 'main',
  branchName: 'Chi chính',
  beforeSnapshot: targetUnitUid ? {
    version: 1,
    unitData: sampleClanUnits.find(u => u.uid === targetUnitUid) || sampleClanUnits[0]
  } : null,
  afterSnapshot: null,
  reviewNote: ''
});