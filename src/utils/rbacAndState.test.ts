import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseRawClanJson } from './genealogyParser';
import { applyProposalToUnits, canReviewBranch } from './rbacAndState';
import type { Proposal, RawClanExport } from '../types/genealogy';

const jsonPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/gia_pha_ho_do_v1.1_152_thanh_vien_48a7105e.json'
);
const rawData = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as RawClanExport;

test('RBAC prevents regular member from approving and scopes branch_admin properly', () => {
  assert.equal(canReviewBranch('member', 'all', 'branch_2'), false);
  assert.equal(canReviewBranch('branch_admin', 'branch_2', 'branch_2'), true);
  assert.equal(canReviewBranch('branch_admin', 'branch_2', 'branch_8'), false);
  assert.equal(canReviewBranch('clan_admin', 'branch_2', 'branch_8'), true);
});

test('applyProposalToUnits updates official records only on approval and emits audit log', () => {
  const parsed = parseRawClanJson(rawData);
  const proposal: Proposal = {
    id: 'prop_test_1',
    type: 'edit_profile',
    targetUnitUid: 'n_clan_root',
    targetDisplayName: 'CAO CAO TỔ - ĐỖ QUÝ CÔNG - TỰ HUY GIÁM',
    branchId: 'root_cao_cao_to',
    isUrgent: false,
    submittedBy: 'Đỗ Văn Dũng',
    submittedRole: 'member',
    submittedAt: '2026-11-24T08:00:00.000Z',
    reason: 'Bổ sung ngày giỗ theo bản phả chữ Hán',
    sourceEvidence: 'Phả ký bản gốc tờ 1',
    beforeSnapshot: { lunarDeathDate: '' },
    afterSnapshot: { lunarDeathDate: '15/02 Âm lịch' },
    status: 'pending',
  };

  const rejected = applyProposalToUnits(
    parsed.units,
    proposal,
    'Trưởng tộc',
    'clan_admin',
    'rejected',
    'Cần đối chiếu thêm bia ký'
  );
  assert.equal(rejected.updatedUnits.find((u) => u.uid === 'n_clan_root')?.lunarDeathDate, undefined);
  assert.equal(rejected.auditEntry.action, 'REJECT_PROPOSAL');

  const approved = applyProposalToUnits(
    parsed.units,
    proposal,
    'Trưởng tộc',
    'clan_admin',
    'approved',
    'Đã xác minh'
  );
  assert.equal(
    approved.updatedUnits.find((u) => u.uid === 'n_clan_root')?.lunarDeathDate,
    '15/02 Âm lịch'
  );
  assert.equal(approved.auditEntry.action, 'APPROVE_PROPOSAL');
});
