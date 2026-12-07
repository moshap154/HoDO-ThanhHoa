import React, { useState } from 'react';
import { Check, FileWarning, History, MessageSquareWarning, X } from 'lucide-react';
import type {
  AuditLogEntry,
  ClanUnit,
  GeoPointInfo,
  MapLocationItem,
  Proposal,
  ProposalStatus,
  ProposalType,
  RoleId,
} from '../types/genealogy';
import { GEO_LAYER_META } from '../utils/clanMapUtils';
import { formatPersonDisplayName } from '../utils/genealogyParser';
import { getPrivacyLabelVi, sanitizeSafeMediaUrl } from '../utils/profileDossier';
import { canReviewBranch, ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { LocationQuickPicker } from './LocationQuickPicker';

interface ProposalCenterProps {
  units: ClanUnit[];
  proposals: Proposal[];
  auditLogs: AuditLogEntry[];
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope: string;
  onReviewProposal: (
    proposalId: string,
    decision: 'approved' | 'rejected' | 'needs_info',
    reviewNote: string
  ) => void;
  onOpenNewProposal: () => void;
}

const PROPOSAL_TYPE_LABELS: Record<ProposalType, string> = {
  add_member: 'Thêm hậu duệ / thành viên',
  edit_profile: 'Chỉnh sửa hồ sơ cá nhân',
  add_event: 'Bổ sung ngày giỗ / sự kiện',
  update_location: 'Cập nhật nơi ở / mộ phần',
  update_contact: 'Cập nhật SĐT / Zalo / MXH & Nhắc giỗ',
};

export const ProposalCenter: React.FC<ProposalCenterProps> = ({
  units,
  proposals,
  auditLogs,
  activeRole,
  activeBranchScope,
  onReviewProposal,
  onOpenNewProposal,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | Proposal['status']>('all');
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const perms = ROLE_PERMISSIONS[activeRole];

  const filtered = proposals.filter((p) =>
    statusFilter === 'all' ? true : p.status === statusFilter
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
        <div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
            Đề Xuất Chỉnh Sửa &amp; Nhật Ký Kiểm Toán
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Mọi đóng góp thông tin phả hệ đều được giữ ở trạng thái chờ duyệt kèm nguồn chứng cứ, không tự ghi đè dữ liệu đã xác nhận.
          </p>
        </div>

        {perms.canSubmitProposal && (
          <button
            type="button"
            onClick={onOpenNewProposal}
            className="px-4 py-2 text-sm font-medium bg-[#991B1B] hover:bg-[#7F1D1D] text-white rounded-md min-h-[40px] shrink-0"
          >
            + Tạo đề xuất mới
          </button>
        )}
      </div>

      {/* Role Notice */}
      <div className="border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/60 dark:bg-[#1E1B18] rounded-lg px-4 py-3 text-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          Vai trò hiện tại: <strong>{perms.label}</strong> ·{' '}
          <span className="text-stone-600 dark:text-stone-400">{perms.description}</span>
        </div>
        <div className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
          {perms.canApproveProposal ? 'Có quyền phê duyệt' : 'Chỉ xem / gửi đề xuất'}
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        role="group"
        aria-label="Lọc trạng thái đề xuất"
        className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1"
      >
        {(
          [
            { id: 'all', label: `Tất cả (${proposals.length})` },
            {
              id: 'pending',
              label: `Chờ duyệt (${proposals.filter((p) => p.status === 'pending').length})`,
            },
            {
              id: 'needs_info',
              label: `Cần bổ sung (${proposals.filter((p) => p.status === 'needs_info').length})`,
            },
            {
              id: 'approved',
              label: `Đã duyệt (${proposals.filter((p) => p.status === 'approved').length})`,
            },
            {
              id: 'rejected',
              label: `Từ chối (${proposals.filter((p) => p.status === 'rejected').length})`,
            },
            {
              id: 'draft',
              label: `Bản nháp (${proposals.filter((p) => p.status === 'draft').length})`,
            },
            {
              id: 'editing',
              label: `Đang chỉnh sửa (${proposals.filter((p) => p.status === 'editing').length})`,
            },
            {
              id: 'conflict',
              label: `Xung đột (${proposals.filter((p) => p.status === 'conflict').length})`,
            },
          ] as Array<{ id: 'all' | ProposalStatus; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors tabular-nums min-h-[34px] ${
              statusFilter === tab.id
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Proposals List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-8 text-center text-sm text-stone-500 dark:text-stone-400">
            Không có đề xuất nào trong trạng thái này.
          </div>
        ) : (
          filtered.map((p) => {
            const canApproveThis =
              (p.status === 'pending' || p.status === 'needs_info') &&
              canReviewBranch(activeRole, activeBranchScope, p.branchId);
            const mapDraft =
              p.afterSnapshot?.mapLocationDraft &&
              typeof p.afterSnapshot.mapLocationDraft === 'object'
                ? (p.afterSnapshot.mapLocationDraft as MapLocationItem)
                : null;

            return (
              <article
                key={p.id}
                className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-x-2">
                      <span>{PROPOSAL_TYPE_LABELS[p.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {new Date(p.submittedAt).toLocaleString('vi-VN')}
                      </span>
                      {p.isUrgent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#991B1B] dark:text-red-400 font-semibold">
                            Đề xuất khẩn cấp (vẫn cần người duyệt)
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg font-semibold text-stone-950 dark:text-stone-50 mt-1">
                      {p.targetDisplayName}
                    </h2>
                    <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                      Người đề xuất: <strong>{p.submittedBy}</strong> ({ROLE_PERMISSIONS[p.submittedRole].label})
                    </p>
                  </div>

                  <div className="text-xs font-semibold">
                    {p.status === 'pending' && (
                      <span className="text-amber-700 dark:text-amber-400">Trạng thái: Chờ duyệt</span>
                    )}
                    {p.status === 'approved' && (
                      <span className="text-emerald-700 dark:text-emerald-400">Trạng thái: Đã phê duyệt</span>
                    )}
                    {p.status === 'rejected' && (
                      <span className="text-red-700 dark:text-red-400">Trạng thái: Đã từ chối</span>
                    )}
                    {p.status === 'needs_info' && (
                      <span className="text-stone-700 dark:text-stone-300">Trạng thái: Yêu cầu bổ sung</span>
                    )}
                    {p.status === 'draft' && (
                      <span className="text-stone-600 dark:text-stone-400">Trạng thái: Bản nháp</span>
                    )}
                    {p.status === 'editing' && (
                      <span className="text-sky-700 dark:text-sky-400">Trạng thái: Đang chỉnh sửa</span>
                    )}
                    {p.status === 'conflict' && (
                      <span className="text-red-700 dark:text-red-400">Trạng thái: Xung đột phiên bản</span>
                    )}
                  </div>
                </div>

                {mapDraft && (
                  <div className="p-3.5 rounded-md border border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/50 dark:bg-stone-900/80 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-stone-950 dark:text-stone-50">
                        Đề xuất Bản đồ: {GEO_LAYER_META[mapDraft.layer]?.labelVi || mapDraft.layer} — {mapDraft.title}
                      </span>
                      <span className="font-mono-tabular text-stone-600 dark:text-stone-300">
                        {getPrivacyLabelVi(mapDraft.privacy)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-stone-700 dark:text-stone-300">
                      <div>
                        <span className="text-stone-500">Khu vực: </span>
                        {mapDraft.areaLabel}
                        {mapDraft.historicalPlaceName ? ` (Địa danh cổ: ${mapDraft.historicalPlaceName})` : ''}
                      </div>
                      <div className="font-mono-tabular">
                        <span className="text-stone-500">Tọa độ: </span>
                        {typeof mapDraft.lat === 'number' && typeof mapDraft.lng === 'number'
                          ? `${mapDraft.lat.toFixed(5)}, ${mapDraft.lng.toFixed(5)}`
                          : 'Chưa gắn tọa độ'}
                      </div>
                      {mapDraft.layer === 'di_cu' && mapDraft.fromArea && (
                        <div className="sm:col-span-2">
                          <span className="text-stone-500">Hành trình di cư: </span>
                          {mapDraft.fromArea} → {mapDraft.areaLabel}
                          {mapDraft.migrationPeriod ? ` (${mapDraft.migrationPeriod})` : ''}
                        </div>
                      )}
                      {mapDraft.layer === 'mo_phan' && (mapDraft.cemeteryName || mapDraft.localPlot?.plotCode) && (
                        <div className="sm:col-span-2">
                          <span className="text-stone-500">Nghĩa trang / Lô mộ: </span>
                          {[mapDraft.cemeteryName, mapDraft.localPlot?.plotCode].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {mapDraft.lastMileDirection && (
                        <div className="sm:col-span-2">
                          <span className="text-stone-500">Chỉ dẫn đoạn cuối: </span>
                          {mapDraft.lastMileDirection}
                        </div>
                      )}
                    </div>
                    {Array.isArray(mapDraft.imageUrls) && mapDraft.imageUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {mapDraft.imageUrls.map((rawUrl, idx) => {
                          const safe = sanitizeSafeMediaUrl(rawUrl);
                          if (!safe) return null;
                          return (
                            <img
                              key={idx}
                              src={safe}
                              alt={`Minh chứng vị trí ${idx + 1}`}
                              className="h-16 w-24 object-cover rounded border border-stone-300 dark:border-stone-700"
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 rounded-md bg-stone-50 dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-800">
                    <div className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                      Giá trị trước khi sửa
                    </div>
                    <pre className="text-xs font-mono-tabular whitespace-pre-wrap text-stone-700 dark:text-stone-300">
                      {JSON.stringify(p.beforeSnapshot, null, 2)}
                    </pre>
                  </div>
                  <div className="p-3 rounded-md bg-[#F3EFE6]/60 dark:bg-stone-900 border border-stone-300/80 dark:border-stone-700">
                    <div className="text-xs font-medium text-[#991B1B] dark:text-red-400 mb-1">
                      Giá trị đề xuất mới
                    </div>
                    <pre className="text-xs font-mono-tabular whitespace-pre-wrap text-stone-900 dark:text-stone-100">
                      {JSON.stringify(p.afterSnapshot, null, 2)}
                    </pre>
                  </div>
                </div>

                <div className="text-sm space-y-1 text-stone-700 dark:text-stone-300">
                  <div>
                    <span className="text-stone-500 dark:text-stone-400">Lý do: </span>
                    {p.reason}
                  </div>
                  <div>
                    <span className="text-stone-500 dark:text-stone-400">Nguồn chứng cứ: </span>
                    {p.sourceEvidence || 'Chưa đính kèm nguồn'}
                  </div>
                </div>

                {p.reviewedBy && (
                  <div className="text-xs text-stone-600 dark:text-stone-400 pt-2 border-t border-stone-200 dark:border-stone-800">
                    Người xử lý: <strong>{p.reviewedBy}</strong> ·{' '}
                    {p.reviewedAt ? new Date(p.reviewedAt).toLocaleString('vi-VN') : ''}
                    {p.reviewNote ? ` · Ghi chú: ${p.reviewNote}` : ''}
                  </div>
                )}

                {canApproveThis && (
                  <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                      type="text"
                      value={reviewNotes[p.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      aria-label={`Ghi chú duyệt cho đề xuất ${p.id}`}
                      placeholder="Ghi chú kiểm duyệt (tùy chọn)..."
                      className="flex-1 px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 min-h-[40px]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onReviewProposal(p.id, 'approved', reviewNotes[p.id] || '')
                        }
                        className="px-3.5 py-2 text-xs font-medium rounded-md bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 min-h-[40px]"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Phê duyệt &amp; Cập nhật</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onReviewProposal(p.id, 'needs_info', reviewNotes[p.id] || '')
                        }
                        className="px-3 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1.5 min-h-[40px]"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Yêu cầu bổ sung</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onReviewProposal(p.id, 'rejected', reviewNotes[p.id] || '')
                        }
                        className="px-3 py-2 text-xs font-medium rounded-md border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-1.5 min-h-[40px]"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Từ chối</span>
                      </button>
                    </div>
                  </div>
                )}

                {p.status === 'pending' && !canApproveThis && (
                  <div className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
                    <FileWarning className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Vai trò hiện tại ({perms.label}) không có quyền phê duyệt đề xuất thuộc phạm vi này.
                    </span>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Immutable Audit Log */}
      <section
        aria-label="Nhật ký kiểm toán"
        className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-3">
          <h2 className="font-serif-display text-xl font-semibold flex items-center gap-2">
            <History className="w-5 h-5 text-stone-500" aria-hidden="true" />
            <span>Nhật ký kiểm toán bất biến ({auditLogs.length})</span>
          </h2>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            Không cho phép thành viên thường xóa hoặc sửa lịch sử
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400">
                <th className="py-2.5 pr-4 font-semibold">Thời điểm</th>
                <th className="py-2.5 pr-4 font-semibold">Người thực hiện</th>
                <th className="py-2.5 pr-4 font-semibold">Hành động</th>
                <th className="py-2.5 font-semibold">Nội dung thay đổi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70 dark:divide-stone-800">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 font-mono-tabular whitespace-nowrap text-stone-600 dark:text-stone-400">
                    {new Date(log.timestamp).toLocaleString('vi-VN')}
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap font-medium">
                    {log.actor} · {ROLE_PERMISSIONS[log.actorRole].label}
                  </td>
                  <td className="py-2.5 pr-4 font-mono-tabular whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="py-2.5 text-stone-700 dark:text-stone-300">
                    {log.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

interface ProposalModalProps {
  isOpen: boolean;
  units: ClanUnit[];
  mapLocations?: MapLocationItem[];
  initialTargetUid: string | null;
  initialMode: ProposalType;
  activeUserName: string;
  activeRole: RoleId;
  onClose: () => void;
  onSubmit: (proposal: Omit<Proposal, 'id' | 'submittedAt' | 'status'>) => void;
}

export const ProposalModal: React.FC<ProposalModalProps> = ({
  isOpen,
  units,
  mapLocations = [],
  initialTargetUid,
  initialMode,
  activeUserName,
  activeRole,
  onClose,
  onSubmit,
}) => {
  const [type, setType] = useState<ProposalType>(initialMode);
  const [targetUid, setTargetUid] = useState<string>(
    initialTargetUid || units[1]?.uid || units[0]?.uid || ''
  );
  const [nameInput, setNameInput] = useState('');
  const [titleInput, setTitleInput] = useState('Ông');
  const [courtesyName, setCourtesyName] = useState('');
  const [solarBirthDate, setSolarBirthDate] = useState('');
  const [lunarBirthDate, setLunarBirthDate] = useState('');
  const [motherName, setMotherName] = useState('');
  const [hometown, setHometown] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [occupation, setOccupation] = useState('');
  const [wifeNameInput, setWifeNameInput] = useState('');
  const [lunarDeathDate, setLunarDeathDate] = useState('');
  const [biography, setBiography] = useState('');
  const [residenceArea, setResidenceArea] = useState('');
  const [residenceCoords, setResidenceCoords] = useState<GeoPointInfo | undefined>(undefined);
  const [gravesiteNote, setGravesiteNote] = useState('');
  const [graveCoords, setGraveCoords] = useState<GeoPointInfo | undefined>(undefined);
  const [contactPhone, setContactPhone] = useState('');
  const [contactZaloId, setContactZaloId] = useState('');
  const [contactSocialHandle, setContactSocialHandle] = useState('');
  const [notificationOptIn, setNotificationOptIn] = useState(true);
  const [deceased, setDeceased] = useState(false);
  const [reason, setReason] = useState('');
  const [sourceEvidence, setSourceEvidence] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const targetUnit = units.find((u) => u.uid === targetUid) || units[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUnit) return;
    if (!reason.trim()) {
      setErrorMsg('Vui lòng nhập lý do đề xuất chỉnh sửa/bổ sung.');
      return;
    }
    if (type === 'add_member' && !nameInput.trim()) {
      setErrorMsg('Vui lòng nhập họ tên thành viên mới.');
      return;
    }

    const beforeSnapshot: Record<string, string | boolean | string[] | GeoPointInfo> = {};
    const afterSnapshot: Record<string, string | boolean | string[] | GeoPointInfo> = {};

    if (type === 'add_member') {
      beforeSnapshot.parentUid = targetUnit.uid;
      afterSnapshot.title = titleInput.trim() || 'Ông';
      afterSnapshot.name = nameInput.trim();
      afterSnapshot.deceased = deceased;
      if (wifeNameInput.trim()) afterSnapshot.wifeName = wifeNameInput.trim();
      if (lunarDeathDate.trim()) afterSnapshot.lunarDeathDate = lunarDeathDate.trim();
    } else {
      if (nameInput.trim()) {
        beforeSnapshot.name = targetUnit.husband.name;
        afterSnapshot.name = nameInput.trim();
      }
      if (courtesyName.trim()) {
        beforeSnapshot.courtesyName = targetUnit.courtesyName || '';
        afterSnapshot.courtesyName = courtesyName.trim();
      }
      if (solarBirthDate.trim()) {
        beforeSnapshot.solarBirthDate = targetUnit.solarBirthDate || '';
        afterSnapshot.solarBirthDate = solarBirthDate.trim();
      }
      if (lunarBirthDate.trim()) {
        beforeSnapshot.lunarBirthDate = targetUnit.lunarBirthDate || '';
        afterSnapshot.lunarBirthDate = lunarBirthDate.trim();
      }
      if (motherName.trim()) {
        beforeSnapshot.motherName = targetUnit.motherName || '';
        afterSnapshot.motherName = motherName.trim();
      }
      if (hometown.trim()) {
        beforeSnapshot.hometown = targetUnit.hometown || '';
        afterSnapshot.hometown = hometown.trim();
      }
      if (birthPlace.trim()) {
        beforeSnapshot.birthPlace = targetUnit.birthPlace || '';
        afterSnapshot.birthPlace = birthPlace.trim();
      }
      if (occupation.trim()) {
        beforeSnapshot.occupation = targetUnit.occupation || '';
        afterSnapshot.occupation = occupation.trim();
      }
      if (lunarDeathDate.trim()) {
        beforeSnapshot.lunarDeathDate = targetUnit.lunarDeathDate || '';
        afterSnapshot.lunarDeathDate = lunarDeathDate.trim();
      }
      if (biography.trim()) {
        beforeSnapshot.biography = targetUnit.biography || '';
        afterSnapshot.biography = biography.trim();
      }
      if (residenceArea.trim()) {
        beforeSnapshot.residenceArea = targetUnit.residenceArea || '';
        afterSnapshot.residenceArea = residenceArea.trim();
        if (residenceCoords) {
          afterSnapshot.residenceCoords = residenceCoords;
        }
      }
      if (gravesiteNote.trim()) {
        beforeSnapshot.gravesiteNote = targetUnit.gravesiteNote || '';
        afterSnapshot.gravesiteNote = gravesiteNote.trim();
        if (graveCoords) {
          afterSnapshot.graveCoords = graveCoords;
        }
      }
      if (sourceEvidence.trim()) {
        beforeSnapshot.sourceProvider = targetUnit.sourceProvider || '';
        afterSnapshot.sourceProvider = activeUserName;
      }
      if (contactPhone.trim()) {
        beforeSnapshot.contactPhone = targetUnit.contactChannels?.phone || '';
        afterSnapshot.contactPhone = contactPhone.trim();
      }
      if (contactZaloId.trim()) {
        beforeSnapshot.contactZaloId = targetUnit.contactChannels?.zaloId || '';
        afterSnapshot.contactZaloId = contactZaloId.trim();
      }
      if (contactSocialHandle.trim()) {
        beforeSnapshot.contactSocialHandle = targetUnit.contactChannels?.socialHandle || '';
        afterSnapshot.contactSocialHandle = contactSocialHandle.trim();
      }
      if (type === 'update_contact') {
        beforeSnapshot.notificationOptIn = Boolean(
          targetUnit.contactChannels?.notificationOptIn
        );
        afterSnapshot.notificationOptIn = notificationOptIn;
      }
      if (Object.keys(afterSnapshot).length === 0) {
        setErrorMsg('Vui lòng nhập ít nhất một trường thông tin muốn cập nhật.');
        return;
      }
    }

    onSubmit({
      type,
      targetUnitUid: targetUnit.uid,
      targetDisplayName: formatPersonDisplayName(
        targetUnit.husband.title,
        targetUnit.husband.name
      ),
      branchId: targetUnit.branchId,
      isUrgent,
      submittedBy: activeUserName,
      submittedRole: activeRole,
      reason: reason.trim(),
      sourceEvidence: sourceEvidence.trim() || 'Thành viên tự cung cấp',
      beforeSnapshot,
      afterSnapshot,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-modal-title"
    >
      <div className="w-full max-w-xl bg-[#FBF9F5] dark:bg-[#181614] text-stone-900 dark:text-stone-100 rounded-lg border border-stone-200 dark:border-stone-800 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#FBF9F5] dark:bg-[#181614] border-b border-stone-200 dark:border-stone-800 px-6 py-4 flex items-center justify-between">
          <h2 id="proposal-modal-title" className="font-serif-display text-xl font-semibold">
            Đề Xuất Bổ Sung / Chỉnh Sửa Gia Phả
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại đề xuất"
            className="p-2 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-300 text-xs font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="prop-type" className="block font-medium mb-1">
              Loại đề xuất
            </label>
            <select
              id="prop-type"
              value={type}
              onChange={(e) => setType(e.target.value as ProposalType)}
              className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
            >
              <option value="edit_profile">Chỉnh sửa / bổ sung thông tin hồ sơ</option>
              <option value="add_member">Thêm con / hậu duệ mới vào nhánh</option>
              <option value="add_event">Bổ sung ngày giỗ âm lịch</option>
              <option value="update_location">Cập nhật nơi ở / vị trí mộ phần</option>
              <option value="update_contact">Cập nhật SĐT / Zalo / MXH &amp; Nhận nhắc giỗ</option>
            </select>
          </div>

          <div>
            <label htmlFor="prop-target" className="block font-medium mb-1">
              {type === 'add_member' ? 'Cha / Mẹ trực hệ' : 'Hồ sơ cần cập nhật'}
            </label>
            <select
              id="prop-target"
              value={targetUid}
              onChange={(e) => setTargetUid(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
            >
              {units.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.paperId ? `[${u.paperId}] ` : ''}
                  {formatPersonDisplayName(u.husband.title, u.husband.name)} — Đời {u.generation} ({u.sheet})
                </option>
              ))}
            </select>
          </div>

          {type === 'add_member' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prop-title" className="block font-medium mb-1">
                  Danh xưng / Tự Huy
                </label>
                <input
                  id="prop-title"
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Ông / Bà / Ông Tự Huy"
                  className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="prop-name" className="block font-medium mb-1">
                  Họ và tên thành viên mới *
                </label>
                <input
                  id="prop-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ví dụ: Đỗ Minh Khang"
                  className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                />
              </div>
              <div>
                <label htmlFor="prop-wife" className="block font-medium mb-1">
                  Phối ngẫu (nếu có)
                </label>
                <input
                  id="prop-wife"
                  type="text"
                  value={wifeNameInput}
                  onChange={(e) => setWifeNameInput(e.target.value)}
                  placeholder="Tên vợ / chồng"
                  className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deceased}
                    onChange={(e) => setDeceased(e.target.checked)}
                    className="w-4 h-4 accent-[#991B1B]"
                  />
                  <span>Đã khuất</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prop-edit-name" className="block font-medium mb-1">
                    Đính chính tên (để trống nếu giữ nguyên)
                  </label>
                  <input
                    id="prop-edit-name"
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder={targetUnit?.husband.name || ''}
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-courtesy" className="block font-medium mb-1">
                    Tên tự / Hiệu / Dị danh
                  </label>
                  <input
                    id="prop-courtesy"
                    type="text"
                    value={courtesyName}
                    onChange={(e) => setCourtesyName(e.target.value)}
                    placeholder={targetUnit?.courtesyName || 'Ví dụ: Tự Huy ...'}
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prop-solar-birth" className="block font-medium mb-1">
                    Ngày sinh (Dương lịch)
                  </label>
                  <input
                    id="prop-solar-birth"
                    type="text"
                    value={solarBirthDate}
                    onChange={(e) => setSolarBirthDate(e.target.value)}
                    placeholder="Ví dụ: 12/08/1968"
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-lunar-birth" className="block font-medium mb-1">
                    Ngày sinh (Âm lịch)
                  </label>
                  <input
                    id="prop-lunar-birth"
                    type="text"
                    value={lunarBirthDate}
                    onChange={(e) => setLunarBirthDate(e.target.value)}
                    placeholder="Ví dụ: 20/06 năm Mậu Thân"
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prop-hometown" className="block font-medium mb-1">
                    Quê quán
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="prop-hometown"
                      type="text"
                      value={hometown}
                      onChange={(e) => setHometown(e.target.value)}
                      placeholder="Xã/Huyện/Tỉnh"
                      className="flex-1 min-w-0 px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                    />
                    <LocationQuickPicker
                      testId="proposal-quick-hometown-btn"
                      fieldKind="hometown"
                      unit={targetUnit}
                      allUnits={units}
                      mapLocations={mapLocations}
                      onApply={(val) => setHometown(val)}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="prop-birthplace" className="block font-medium mb-1">
                    Nơi sinh
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="prop-birthplace"
                      type="text"
                      value={birthPlace}
                      onChange={(e) => setBirthPlace(e.target.value)}
                      placeholder="Nơi sinh"
                      className="flex-1 min-w-0 px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                    />
                    <LocationQuickPicker
                      testId="proposal-quick-birthplace-btn"
                      fieldKind="birthPlace"
                      unit={targetUnit}
                      allUnits={units}
                      mapLocations={mapLocations}
                      onApply={(val) => setBirthPlace(val)}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="prop-occupation" className="block font-medium mb-1">
                    Nghề nghiệp
                  </label>
                  <input
                    id="prop-occupation"
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="Nghề nghiệp / Công tác"
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prop-mother" className="block font-medium mb-1">
                    Họ tên Mẹ (nếu bổ sung)
                  </label>
                  <input
                    id="prop-mother"
                    type="text"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                    placeholder="Bà ..."
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
                <div>
                  <label htmlFor="prop-death" className="block font-medium mb-1">
                    Ngày giỗ (Âm lịch)
                  </label>
                  <input
                    id="prop-death"
                    type="text"
                    value={lunarDeathDate}
                    onChange={(e) => setLunarDeathDate(e.target.value)}
                    placeholder="Ví dụ: 15/02 Âm lịch"
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="prop-residence" className="block font-medium mb-1">
                    Khu vực nơi ở / công tác
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="prop-residence"
                      type="text"
                      value={residenceArea}
                      onChange={(e) => setResidenceArea(e.target.value)}
                      placeholder="Chỉ ghi cấp xã/quận để bảo mật"
                      className="flex-1 min-w-0 px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                    />
                    <LocationQuickPicker
                      testId="proposal-quick-residence-btn"
                      fieldKind="residence"
                      unit={targetUnit}
                      allUnits={units}
                      mapLocations={mapLocations}
                      onApply={(val, coords) => {
                        setResidenceArea(val);
                        if (coords) setResidenceCoords(coords);
                      }}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label htmlFor="prop-grave" className="block font-medium mb-1">
                  Vị trí mộ phần &amp; chỉ đường cuối
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="prop-grave"
                    type="text"
                    value={gravesiteNote}
                    onChange={(e) => setGravesiteNote(e.target.value)}
                    placeholder="Tên nghĩa trang, hàng mộ, ghi chú đoạn đường vào"
                    className="flex-1 min-w-0 px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  />
                  <LocationQuickPicker
                    testId="proposal-quick-gravesite-btn"
                    fieldKind="gravesite"
                    unit={targetUnit}
                    allUnits={units}
                    mapLocations={mapLocations}
                    onApply={(val, coords) => {
                      setGravesiteNote(val);
                      if (coords) setGraveCoords(coords);
                    }}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="prop-bio" className="block font-medium mb-1">
                  Tiểu sử / Ghi chú bổ sung
                </label>
                <textarea
                  id="prop-bio"
                  rows={2}
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  placeholder="Quá trình công tác, chữ Hán Nôm, công đức..."
                  className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                />
              </div>
              <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
                <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                  Thông tin liên hệ nhận nhắc giỗ tự động (tuỳ chọn, bảo mật riêng tư)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="prop-phone" className="block text-xs mb-1">
                      Số điện thoại (SMS)
                    </label>
                    <input
                      id="prop-phone"
                      type="text"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="09xxxxxxxx"
                      className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-zalo" className="block text-xs mb-1">
                      Zalo ID / SĐT Zalo
                    </label>
                    <input
                      id="prop-zalo"
                      type="text"
                      value={contactZaloId}
                      onChange={(e) => setContactZaloId(e.target.value)}
                      placeholder="Zalo"
                      className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-social" className="block text-xs mb-1">
                      MXH (Messenger/Telegram)
                    </label>
                    <input
                      id="prop-social"
                      type="text"
                      value={contactSocialHandle}
                      onChange={(e) => setContactSocialHandle(e.target.value)}
                      placeholder="@username"
                      className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
                    />
                  </div>
                </div>
                {type === 'update_contact' && (
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={notificationOptIn}
                      onChange={(e) => setNotificationOptIn(e.target.checked)}
                      className="w-4 h-4 accent-[#991B1B]"
                    />
                    <span>Đồng ý nhận nhắc giỗ tự động qua Zalo / MXH / SMS</span>
                  </label>
                )}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="prop-reason" className="block font-medium mb-1">
              Lý do đề xuất *
            </label>
            <textarea
              id="prop-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nêu rõ căn cứ hoặc bối cảnh thay đổi..."
              className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            />
          </div>

          <div>
            <label htmlFor="prop-source" className="block font-medium mb-1">
              Nguồn chứng cứ / Tài liệu đối chiếu
            </label>
            <input
              id="prop-source"
              type="text"
              value={sourceEvidence}
              onChange={(e) => setSourceEvidence(e.target.value)}
              placeholder="Ví dụ: Ảnh bia mộ, phả ký tờ 4, lời kể trưởng chi..."
              className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
            />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-stone-700 dark:text-stone-300">
            <input
              type="checkbox"
              checked={isUrgent}
              onChange={(e) => setIsUrgent(e.target.checked)}
              className="w-4 h-4 accent-[#991B1B]"
            />
            <span>Đánh dấu đề xuất khẩn cấp (vẫn yêu cầu người có thẩm quyền duyệt)</span>
          </label>

          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[40px]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium min-h-[40px]"
            >
              Gửi bản đề xuất
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
