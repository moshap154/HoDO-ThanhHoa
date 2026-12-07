import type {
  AuditLogEntry,
  ClanUnit,
  DataVerificationStatus,
  Proposal,
  RoleId,
} from '../types/genealogy';
import { formatPersonDisplayName, getGenerationLabel } from './genealogyParser';

export interface RolePermissions {
  label: string;
  description: string;
  canViewPrivateFields: boolean;
  canSubmitProposal: boolean;
  canApproveProposal: boolean;
  canEditDirect: boolean;
  canModerateTributes: boolean;
  canReconcileFunds: boolean;
  canImportData: boolean;
  canExportData: boolean;
  canManageSystemSettings: boolean;
}

export const ROLE_PERMISSIONS: Record<RoleId, RolePermissions> = {
  super_admin: {
    label: 'Quản trị nền tảng (Super Admin)',
    description: 'Quản trị toàn hệ thống, phân quyền tài khoản, cấu hình widget, thu hồi phiên và sao lưu.',
    canViewPrivateFields: true,
    canSubmitProposal: true,
    canApproveProposal: true,
    canEditDirect: true,
    canModerateTributes: true,
    canReconcileFunds: true,
    canImportData: true,
    canExportData: true,
    canManageSystemSettings: true,
  },
  clan_admin: {
    label: 'Quản trị dòng họ',
    description: 'Toàn quyền quản lý phả hệ, duyệt đề xuất, cài đặt hệ thống và nhập xuất dữ liệu.',
    canViewPrivateFields: true,
    canSubmitProposal: true,
    canApproveProposal: true,
    canEditDirect: true,
    canModerateTributes: true,
    canReconcileFunds: true,
    canImportData: true,
    canExportData: true,
    canManageSystemSettings: true,
  },
  branch_admin: {
    label: 'Trưởng chi / Ban liên lạc',
    description: 'Duyệt đề xuất trong phạm vi chi, điều phối sự kiện giỗ chạp và xác minh tư liệu.',
    canViewPrivateFields: true,
    canSubmitProposal: true,
    canApproveProposal: true,
    canEditDirect: false,
    canModerateTributes: true,
    canReconcileFunds: false,
    canImportData: false,
    canExportData: true,
    canManageSystemSettings: false,
  },
  editor: {
    label: 'Biên tập viên / Nghiên cứu',
    description: 'Nhập tư liệu Hán Nôm, bóc tách phả cũ và gửi đề xuất chỉnh sửa kèm nguồn.',
    canViewPrivateFields: false,
    canSubmitProposal: true,
    canApproveProposal: false,
    canEditDirect: false,
    canModerateTributes: false,
    canReconcileFunds: false,
    canImportData: true,
    canExportData: true,
    canManageSystemSettings: false,
  },
  member: {
    label: 'Thành viên dòng họ',
    description: 'Tra cứu cây gia phả, gửi đề xuất bổ sung, xác nhận họp họ và thắp hương tri ân.',
    canViewPrivateFields: false,
    canSubmitProposal: true,
    canApproveProposal: false,
    canEditDirect: false,
    canModerateTributes: false,
    canReconcileFunds: false,
    canImportData: false,
    canExportData: true,
    canManageSystemSettings: false,
  },
  guest: {
    label: 'Khách (Public)',
    description: 'Xem phả đồ công khai và thông tin sự kiện giỗ tổ mở, không xem thông tin riêng tư.',
    canViewPrivateFields: false,
    canSubmitProposal: false,
    canApproveProposal: false,
    canEditDirect: false,
    canModerateTributes: false,
    canReconcileFunds: false,
    canImportData: false,
    canExportData: false,
    canManageSystemSettings: false,
  },
};

export function canReviewBranch(
  role: RoleId,
  reviewerBranchScope: string,
  targetBranchId: string
): boolean {
  if (role === 'clan_admin' || role === 'super_admin') return true;
  if (role === 'branch_admin') {
    if (!reviewerBranchScope || reviewerBranchScope === 'all') return true;
    return reviewerBranchScope === targetBranchId;
  }
  return false;
}

export function applyProposalToUnits(
  units: ClanUnit[],
  proposal: Proposal,
  reviewerName: string,
  reviewerRole: RoleId,
  decision: 'approved' | 'rejected' | 'needs_info',
  reviewNote?: string
): {
  updatedUnits: ClanUnit[];
  updatedProposal: Proposal;
  auditEntry: AuditLogEntry;
} {
  const now = new Date().toISOString();
  const updatedProposal: Proposal = {
    ...proposal,
    status: decision,
    reviewedBy: reviewerName,
    reviewedAt: now,
    reviewNote: reviewNote || '',
  };

  if (decision !== 'approved') {
    return {
      updatedUnits: units,
      updatedProposal,
      auditEntry: {
        id: `aud_${Date.now()}`,
        timestamp: now,
        actor: reviewerName,
        actorRole: reviewerRole,
        action: decision === 'rejected' ? 'REJECT_PROPOSAL' : 'REQUEST_INFO',
        targetUid: proposal.targetUnitUid,
        summary: `${decision === 'rejected' ? 'Từ chối' : 'Yêu cầu bổ sung'} đề xuất cho ${proposal.targetDisplayName}`,
        beforeValue: JSON.stringify(proposal.beforeSnapshot),
        afterValue: reviewNote || '',
      },
    };
  }

  let nextUnits = [...units];

  if (proposal.type === 'add_member') {
    const parentUnit = units.find((u) => u.uid === proposal.targetUnitUid);
    const newUid = `n_prop_${Date.now()}`;
    const newName = String(proposal.afterSnapshot.name || 'Thành viên mới');
    const newTitle = String(proposal.afterSnapshot.title || 'Ông');
    const generation = parentUnit ? (parentUnit.generation === -1 ? 1 : parentUnit.generation + 1) : 6;
    const deceased = Boolean(proposal.afterSnapshot.deceased);
    const notesStr = String(proposal.afterSnapshot.notes || '').trim();
    const wifeName = String(proposal.afterSnapshot.wifeName || '').trim();

    const newUnit: ClanUnit = {
      uid: newUid,
      paperId: String(proposal.afterSnapshot.paperId || ''),
      parentUid: parentUnit ? parentUnit.uid : proposal.targetUnitUid,
      sheet: parentUnit ? parentUnit.sheet : 'Bổ sung số hóa',
      generation,
      generationLabel: getGenerationLabel(generation),
      branchId: parentUnit ? parentUnit.branchId : proposal.branchId,
      branchName: parentUnit ? parentUnit.branchName : 'Bổ sung mới',
      isDaughterGroup: false,
      husband: {
        title: newTitle,
        name: newName,
        deceased,
        isUnknown: false,
        dataStatus: 'verified',
      },
      wives: wifeName
        ? [
            {
              uid: 'wife-1',
              order: 1,
              title: 'Bà',
              name: wifeName,
              deceased: false,
              isUnknown: false,
              dataStatus: 'verified',
            },
          ]
        : [],
      daughters: [],
      notes: notesStr ? [notesStr] : [],
      isMartyr: false,
      isWoundedSoldier: false,
      biography: String(proposal.afterSnapshot.biography || ''),
      lunarDeathDate: String(proposal.afterSnapshot.lunarDeathDate || ''),
      residenceArea: String(proposal.afterSnapshot.residenceArea || ''),
      residencePrivacy: 'clan_members',
      dataStatus: 'verified',
    };
    nextUnits = [...nextUnits, newUnit];
  } else {
    nextUnits = nextUnits.map((unit) => {
      if (unit.uid !== proposal.targetUnitUid) return unit;

      const nextName = proposal.afterSnapshot.name !== undefined
        ? String(proposal.afterSnapshot.name)
        : unit.husband.name;
      const nextTitle = proposal.afterSnapshot.title !== undefined
        ? String(proposal.afterSnapshot.title)
        : unit.husband.title;
      const nextDeceased = proposal.afterSnapshot.deceased !== undefined
        ? Boolean(proposal.afterSnapshot.deceased)
        : unit.husband.deceased;
      const nextCourtesyName = proposal.afterSnapshot.courtesyName !== undefined
        ? String(proposal.afterSnapshot.courtesyName)
        : unit.courtesyName;
      const nextSolarBirth = proposal.afterSnapshot.solarBirthDate !== undefined
        ? String(proposal.afterSnapshot.solarBirthDate)
        : unit.solarBirthDate;
      const nextLunarBirth = proposal.afterSnapshot.lunarBirthDate !== undefined
        ? String(proposal.afterSnapshot.lunarBirthDate)
        : unit.lunarBirthDate;
      const nextSolarDeath = proposal.afterSnapshot.solarDeathDate !== undefined
        ? String(proposal.afterSnapshot.solarDeathDate)
        : unit.solarDeathDate;
      const nextLunarDeathDate = proposal.afterSnapshot.lunarDeathDate !== undefined
        ? String(proposal.afterSnapshot.lunarDeathDate)
        : unit.lunarDeathDate;
      const nextBirthPlace = proposal.afterSnapshot.birthPlace !== undefined
        ? String(proposal.afterSnapshot.birthPlace)
        : unit.birthPlace;
      const nextHometown = proposal.afterSnapshot.hometown !== undefined
        ? String(proposal.afterSnapshot.hometown)
        : unit.hometown;
      const nextOccupation = proposal.afterSnapshot.occupation !== undefined
        ? String(proposal.afterSnapshot.occupation)
        : unit.occupation;
      const nextMotherName = proposal.afterSnapshot.motherName !== undefined
        ? String(proposal.afterSnapshot.motherName)
        : unit.motherName;
      const nextBio = proposal.afterSnapshot.biography !== undefined
        ? String(proposal.afterSnapshot.biography)
        : unit.biography;
      const nextResidence = proposal.afterSnapshot.residenceArea !== undefined
        ? String(proposal.afterSnapshot.residenceArea)
        : unit.residenceArea;
      const nextGravesite = proposal.afterSnapshot.gravesiteNote !== undefined
        ? String(proposal.afterSnapshot.gravesiteNote)
        : unit.gravesiteNote;
      const nextResidenceCoords =
        proposal.afterSnapshot.residenceCoords &&
        typeof proposal.afterSnapshot.residenceCoords === 'object'
          ? (proposal.afterSnapshot.residenceCoords as ClanUnit['residenceCoords'])
          : unit.residenceCoords;
      const nextGraveCoords =
        proposal.afterSnapshot.graveCoords &&
        typeof proposal.afterSnapshot.graveCoords === 'object'
          ? (proposal.afterSnapshot.graveCoords as ClanUnit['graveCoords'])
          : unit.graveCoords;
      const nextBirthCoords =
        proposal.afterSnapshot.birthCoords &&
        typeof proposal.afterSnapshot.birthCoords === 'object'
          ? (proposal.afterSnapshot.birthCoords as ClanUnit['birthCoords'])
          : unit.birthCoords;
      const nextHometownCoords =
        proposal.afterSnapshot.hometownCoords &&
        typeof proposal.afterSnapshot.hometownCoords === 'object'
          ? (proposal.afterSnapshot.hometownCoords as ClanUnit['hometownCoords'])
          : unit.hometownCoords;
      const nextWorkplaceArea =
        proposal.afterSnapshot.workplaceArea !== undefined
          ? String(proposal.afterSnapshot.workplaceArea)
          : unit.workplaceArea;
      const nextWorkplaceCoords =
        proposal.afterSnapshot.workplaceCoords &&
        typeof proposal.afterSnapshot.workplaceCoords === 'object'
          ? (proposal.afterSnapshot.workplaceCoords as ClanUnit['workplaceCoords'])
          : unit.workplaceCoords;
      const nextWorkplacePrivacy =
        proposal.afterSnapshot.workplacePrivacy !== undefined
          ? (String(proposal.afterSnapshot.workplacePrivacy) as ClanUnit['workplacePrivacy'])
          : unit.workplacePrivacy;
      const nextMigrationHistory = Array.isArray(proposal.afterSnapshot.migrationHistory)
        ? (proposal.afterSnapshot.migrationHistory as ClanUnit['migrationHistory'])
        : unit.migrationHistory;
      const nextBurialDate =
        proposal.afterSnapshot.burialDate !== undefined
          ? String(proposal.afterSnapshot.burialDate)
          : unit.burialDate;
      const nextGraveCaretaker =
        proposal.afterSnapshot.graveCaretakerName !== undefined
          ? String(proposal.afterSnapshot.graveCaretakerName)
          : unit.graveCaretakerName;
      const nextTombstoneUrl =
        proposal.afterSnapshot.tombstoneImageUrl !== undefined
          ? String(proposal.afterSnapshot.tombstoneImageUrl)
          : unit.tombstoneImageUrl;
      const nextSourceProvider = proposal.afterSnapshot.sourceProvider !== undefined
        ? String(proposal.afterSnapshot.sourceProvider)
        : unit.sourceProvider || proposal.submittedBy;
      const nextNote = proposal.afterSnapshot.notes !== undefined
        ? String(proposal.afterSnapshot.notes).trim()
        : '';

      const nextPhone = proposal.afterSnapshot.contactPhone !== undefined
        ? String(proposal.afterSnapshot.contactPhone).trim()
        : unit.contactChannels?.phone;
      const nextZalo = proposal.afterSnapshot.contactZaloId !== undefined
        ? String(proposal.afterSnapshot.contactZaloId).trim()
        : unit.contactChannels?.zaloId;
      const nextSocial = proposal.afterSnapshot.contactSocialHandle !== undefined
        ? String(proposal.afterSnapshot.contactSocialHandle).trim()
        : unit.contactChannels?.socialHandle;
      const nextOptIn = proposal.afterSnapshot.notificationOptIn !== undefined
        ? Boolean(proposal.afterSnapshot.notificationOptIn)
        : Boolean(unit.contactChannels?.notificationOptIn);

      const hasContactPatch =
        proposal.afterSnapshot.contactPhone !== undefined ||
        proposal.afterSnapshot.contactZaloId !== undefined ||
        proposal.afterSnapshot.contactSocialHandle !== undefined ||
        proposal.afterSnapshot.notificationOptIn !== undefined;

      const updatedNotes = nextNote && !unit.notes.includes(nextNote)
        ? [...unit.notes, nextNote]
        : unit.notes;

      const updatedStatus: DataVerificationStatus = 'verified';

      return {
        ...unit,
        version: (unit.version || 1) + 1,
        updatedAt: now,
        updatedBy: reviewerName,
        husband: {
          ...unit.husband,
          title: nextTitle,
          name: nextName,
          deceased: nextDeceased,
          isUnknown: false,
          dataStatus: updatedStatus,
        },
        courtesyName: nextCourtesyName,
        solarBirthDate: nextSolarBirth,
        lunarBirthDate: nextLunarBirth,
        solarDeathDate: nextSolarDeath,
        lunarDeathDate: nextLunarDeathDate,
        birthPlace: nextBirthPlace,
        birthCoords: nextBirthCoords,
        hometown: nextHometown,
        hometownCoords: nextHometownCoords,
        occupation: nextOccupation,
        workplaceArea: nextWorkplaceArea,
        workplaceCoords: nextWorkplaceCoords,
        workplacePrivacy: nextWorkplacePrivacy,
        motherName: nextMotherName,
        biography: nextBio,
        residenceArea: nextResidence,
        migrationHistory: nextMigrationHistory,
        gravesiteNote: nextGravesite,
        gravesiteStatus: nextGravesite || nextGraveCoords ? 'verified' : unit.gravesiteStatus,
        burialDate: nextBurialDate,
        graveCaretakerName: nextGraveCaretaker,
        tombstoneImageUrl: nextTombstoneUrl,
        residenceCoords: nextResidenceCoords,
        graveCoords: nextGraveCoords,
        sourceProvider: nextSourceProvider,
        verifiedBy: reviewerName,
        verifiedAt: now,
        contactChannels: hasContactPatch
          ? {
              ...(unit.contactChannels || {
                contactPrivacy: 'private',
                notificationOptIn: false,
                dataStatus: 'uncollected',
              }),
              phone: nextPhone || undefined,
              zaloId: nextZalo || undefined,
              socialHandle: nextSocial || undefined,
              notificationOptIn: nextDeceased ? false : nextOptIn,
              dataStatus:
                nextPhone || nextZalo || nextSocial ? 'verified' : 'uncollected',
            }
          : unit.contactChannels,
        notes: updatedNotes,
        dataStatus: updatedStatus,
      };
    });
  }

  const targetAfter = nextUnits.find((u) => u.uid === proposal.targetUnitUid);
  const summaryName = targetAfter
    ? formatPersonDisplayName(targetAfter.husband.title, targetAfter.husband.name)
    : proposal.targetDisplayName;

  return {
    updatedUnits: nextUnits,
    updatedProposal,
    auditEntry: {
      id: `aud_${Date.now()}`,
      timestamp: now,
      actor: reviewerName,
      actorRole: reviewerRole,
      action: 'APPROVE_PROPOSAL',
      targetUid: proposal.targetUnitUid,
      summary: `Phê duyệt đề xuất (${proposal.type}) cho ${summaryName}`,
      beforeValue: JSON.stringify(proposal.beforeSnapshot),
      afterValue: JSON.stringify(proposal.afterSnapshot),
    },
  };
}

export interface PriorityChecklistItem {
  code: string;
  label: string;
  completed: boolean;
  detail: string;
}

export function computeProfilePriorityChecklist(
  unit: ClanUnit,
  parent: ClanUnit | undefined,
  childrenCount: number
): PriorityChecklistItem[] {
  const hasBirthDates = Boolean(
    (unit.solarBirthDate || '').trim() || (unit.lunarBirthDate || '').trim()
  );
  const hasOriginOrResidence = Boolean(
    (unit.hometown || '').trim() ||
      (unit.birthPlace || '').trim() ||
      (unit.residenceArea || '').trim()
  );
  const hasPortraitOrBio = Boolean(
    (unit.portraitUrl || '').trim() && (unit.biography || '').trim()
  );
  const hasProvenance = Boolean(
    (unit.sourceProvider || '').trim() && (unit.verifiedBy || '').trim()
  );

  return [
    {
      code: '01',
      label: 'Ngày tháng năm sinh (Âm lịch & Dương lịch)',
      completed: hasBirthDates,
      detail: hasBirthDates
        ? [unit.solarBirthDate ? `DL: ${unit.solarBirthDate}` : '', unit.lunarBirthDate ? `ÂL: ${unit.lunarBirthDate}` : '']
            .filter(Boolean)
            .join(' · ')
        : 'Chưa cập nhật ngày sinh âm/dương lịch',
    },
    {
      code: '02',
      label: 'Cha, mẹ và danh sách các con',
      completed: Boolean(parent && (unit.motherName || parent.wives.length > 0)) && childrenCount > 0,
      detail: [
        parent ? `Cha: ${formatPersonDisplayName(parent.husband.title, parent.husband.name)}` : 'Chưa rõ cha',
        unit.motherName
          ? `Mẹ: ${unit.motherName}`
          : parent?.wives[0]
          ? `Mẹ: ${formatPersonDisplayName(parent.wives[0].title, parent.wives[0].name)}`
          : 'Chưa rõ mẹ',
        `Con/nhánh trực thuộc: ${childrenCount}`,
      ].join(' · '),
    },
    {
      code: '03',
      label: 'Quê quán, nơi sinh và nơi cư trú',
      completed: hasOriginOrResidence,
      detail: hasOriginOrResidence
        ? [unit.hometown ? `Quê: ${unit.hometown}` : '', unit.birthPlace ? `Sinh: ${unit.birthPlace}` : '', unit.residenceArea ? `Cư trú: ${unit.residenceArea}` : '']
            .filter(Boolean)
            .join(' · ')
        : 'Chưa cập nhật quê quán, nơi sinh hoặc nơi cư trú',
    },
    {
      code: '04',
      label: 'Ảnh chân dung và tiểu sử tóm tắt',
      completed: hasPortraitOrBio,
      detail: [
        unit.portraitUrl ? 'Đã có ảnh chân dung' : 'Chưa có ảnh chân dung',
        unit.biography ? 'Đã có tiểu sử' : 'Chưa có tiểu sử tóm tắt',
      ].join(' · '),
    },
    {
      code: '05',
      label: 'Nguồn cung cấp thông tin và người xác minh',
      completed: hasProvenance,
      detail: hasProvenance
        ? `Cung cấp: ${unit.sourceProvider} · Xác minh: ${unit.verifiedBy}`
        : `Nguồn phả: ${unit.sourceName || 'Bản gốc V1.1'} · Chưa ghi rõ người cung cấp/xác minh`,
    },
  ];
}

