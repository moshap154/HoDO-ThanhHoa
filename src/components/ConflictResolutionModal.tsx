import React, { useState } from 'react';
import { AlertTriangle, Check, GitMerge, Server, Smartphone, X } from 'lucide-react';
import type { OfflineQueueItem } from '../types/genealogy';

interface ConflictResolutionModalProps {
  item: OfflineQueueItem | null;
  onClose: () => void;
  onResolve: (
    itemId: string,
    strategy: 'keep_local' | 'keep_server' | 'merge',
    mergedSnapshot?: Record<string, unknown>
  ) => void;
}

const FIELD_LABEL_MAP: Record<string, string> = {
  parentUid: 'Nút cha/tổ phụ (Huyết thống P0)',
  generation: 'Đời thứ (P0)',
  branchId: 'Chi / Nhánh (P0)',
  hometown: 'Quê quán (P1)',
  lunarDeathDate: 'Ngày giỗ Âm lịch (P1)',
  gravesiteNote: 'Vị trí mộ phần (P1/Bản đồ)',
  residenceArea: 'Nơi cư trú (P2)',
  occupation: 'Nghề nghiệp (P2)',
  biography: 'Tiểu sử (P2)',
  husband: 'Thông tin nhân thân chính (P0)',
};

export const ConflictResolutionModal: React.FC<ConflictResolutionModalProps> = ({
  item,
  onClose,
  onResolve,
}) => {
  const fields = item?.conflictFields || Object.keys(item?.conflictLocalSnapshot || {});
  const [fieldChoices, setFieldChoices] = useState<Record<string, 'local' | 'server'>>(() => {
    const initial: Record<string, 'local' | 'server'> = {};
    for (const f of fields) {
      initial[f] = 'server';
    }
    return initial;
  });

  if (!item) return null;

  const localSnap = item.conflictLocalSnapshot || {};
  const serverSnap = item.conflictServerSnapshot || {};

  const formatValue = (val: unknown): string => {
    if (val === undefined || val === null || val === '') return 'Chưa cập nhật';
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      return String(val);
    }
    return JSON.stringify(val);
  };

  const handleApplyMerged = () => {
    const merged: Record<string, unknown> = { ...serverSnap };
    for (const field of fields) {
      merged[field] =
        fieldChoices[field] === 'local' ? localSnap[field] : serverSnap[field];
    }
    onResolve(item.id, 'merge', merged);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xử lý xung đột đồng bộ ngoại tuyến"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-stone-800 rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#991B1B] dark:text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
                Phát hiện Xung đột Dữ liệu — Không Tự động Ghi đè
              </h2>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              {item.summary} · {item.conflictReason || 'Dữ liệu trên máy chủ đã thay đổi trước khi thiết bị đồng bộ trở lại.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại xử lý xung đột"
            className="p-2 rounded-md border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Field-by-field comparison table */}
        <div className="overflow-x-auto border border-stone-200 dark:border-stone-800 rounded-md">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300">
                <th className="py-2.5 px-3 font-semibold">Trường dữ liệu</th>
                <th className="py-2.5 px-3 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    Bản trên thiết bị (Local)
                  </span>
                </th>
                <th className="py-2.5 px-3 font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Server className="w-3.5 h-3.5" aria-hidden="true" />
                    Bản trên máy chủ (Server)
                  </span>
                </th>
                <th className="py-2.5 px-3 font-semibold">Chọn giữ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {fields.map((field) => {
                const selected = fieldChoices[field] || 'server';
                return (
                  <tr key={field}>
                    <td className="py-3 px-3 font-medium text-stone-900 dark:text-stone-100">
                      {FIELD_LABEL_MAP[field] || field}
                    </td>
                    <td className="py-3 px-3 text-amber-900 dark:text-amber-200 break-words max-w-[200px]">
                      {formatValue(localSnap[field])}
                    </td>
                    <td className="py-3 px-3 text-emerald-900 dark:text-emerald-200 break-words max-w-[200px]">
                      {formatValue(serverSnap[field])}
                    </td>
                    <td className="py-3 px-3">
                      <div className="inline-flex p-0.5 rounded bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setFieldChoices((prev) => ({ ...prev, [field]: 'local' }))
                          }
                          className={`px-2 py-1 rounded-xs text-[11px] font-medium whitespace-nowrap ${
                            selected === 'local'
                              ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                              : 'text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          Bản máy
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFieldChoices((prev) => ({ ...prev, [field]: 'server' }))
                          }
                          className={`px-2 py-1 rounded-xs text-[11px] font-medium whitespace-nowrap ${
                            selected === 'server'
                              ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                              : 'text-stone-600 dark:text-stone-400'
                          }`}
                        >
                          Máy chủ
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-200 dark:border-stone-800">
          <button
            type="button"
            data-testid="conflict-keep-server"
            onClick={() => onResolve(item.id, 'keep_server')}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[38px] whitespace-nowrap"
          >
            Giữ toàn bộ bản máy chủ
          </button>
          <button
            type="button"
            data-testid="conflict-apply-merge"
            onClick={handleApplyMerged}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-amber-700/50 text-amber-900 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
          >
            <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gộp theo từng trường đã chọn</span>
          </button>
          <button
            type="button"
            data-testid="conflict-keep-local"
            onClick={() => onResolve(item.id, 'keep_local')}
            className="px-4 py-2 text-xs font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Xác nhận giữ bản thiết bị &amp; Gửi duyệt</span>
          </button>
        </div>
      </div>
    </div>
  );
};
