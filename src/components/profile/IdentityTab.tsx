import React from 'react';
import type { ClanUnit, RoleId } from '../../types/genealogy';
import { formatPersonDisplayName } from '../../utils/genealogyParser';
import { ROLE_PERMISSIONS } from '../../utils/rbacAndState';

interface IdentityTabProps {
  unit: ClanUnit;
  activeRole: RoleId;
  activeUserName: string;
  activeBranchScope?: string;
  isEditing?: boolean;
  hasUnsavedChanges?: boolean;
  onStartEdit?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
}

export function IdentityTab({
  unit,
  activeRole,
  activeUserName,
  activeBranchScope,
  isEditing = false,
  hasUnsavedChanges = false,
  onStartEdit,
  onSave,
  onCancel,
}: IdentityTabProps) {
  const perms = ROLE_PERMISSIONS[activeRole];
  const canEditProfile = perms.canEditDirect || perms.canSubmitProposal;

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
          Thông tin cá nhân
        </h2>
      </div>

      {/* Avatar and Basic Info */}
      <div className="flex flex-col sm:flex-row gap-6">
        <div className="flex-shrink-0">
          <div className="w-32 h-32 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center border-4 border-white dark:border-stone-900 shadow-lg">
            {(unit.husband as any).portraitUrl ? (
              <img
                src={(unit.husband as any).portraitUrl}
                alt={formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-4xl font-bold text-stone-600 dark:text-stone-400">
                {formatPersonDisplayName(unit.husband.title, unit.husband.name).charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <div>
            <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
              {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {unit.branchName && `${unit.branchName} `}
              {unit.branchId && `Chi ${unit.branchId}`}
            </p>
          </div>

          {unit.wives && unit.wives.length > 0 && (
            <div>
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                Vợ:
              </p>
              <div className="flex gap-2">
                {unit.wives.map((wife, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-stone-100 dark:bg-stone-700 text-sm rounded-full"
                  >
                    {formatPersonDisplayName(wife.title, wife.name)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {unit.daughters && unit.daughters.length > 0 && (
            <div>
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                Con gái: {unit.daughters.length} người
              </p>
              <div className="flex flex-wrap gap-2">
                {unit.daughters.slice(0, 5).map((daughter, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-stone-100 dark:bg-stone-700 text-sm rounded-full"
                  >
                    {formatPersonDisplayName(daughter.title, daughter.name)}
                  </span>
                ))}
                {unit.daughters.length > 5 && (
                  <span className="px-3 py-1 bg-stone-100 dark:bg-stone-700 text-sm rounded-full">
                    +{unit.daughters.length - 5} người
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h4 className="font-medium text-stone-950 dark:text-stone-50">Thông tin cơ bản</h4>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Tên đầy đủ
            </label>
            {isEditing ? (
              <input
                type="text"
                value={formatPersonDisplayName(unit.husband.title, unit.husband.name)}
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {formatPersonDisplayName(unit.husband.title, unit.husband.name)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Ngày sinh
            </label>
            {isEditing ? (
              <input
                type="text"
                value={unit.solarBirthDate || ''}
                placeholder="Ví dụ: 15/03/1945"
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {unit.solarBirthDate || unit.lunarBirthDate || 'Chưa cập nhật'}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nơi sinh
            </label>
            {isEditing ? (
              <input
                type="text"
                value={unit.birthPlace || ''}
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {unit.birthPlace || 'Chưa cập nhật'}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nghề nghiệp
            </label>
            {isEditing ? (
              <textarea
                value={unit.occupation || ''}
                rows={2}
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {unit.occupation || 'Chưa cập nhật'}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium text-stone-950 dark:text-stone-50">Thông tin dòng họ</h4>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Thứ tự thế hệ
            </label>
            <p className="text-stone-900 dark:text-stone-50">
              {unit.generationLabel || unit.generation || 'Chưa xác định'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nhánh / Chi
            </label>
            <p className="text-stone-900 dark:text-stone-50">
              {unit.branchName || `Chi ${unit.branchId}`}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Tình trạng
            </label>
            <p className="text-stone-900 dark:text-stone-50">
              {unit.husband.deceased ? 'Đã qua đời' : 'Còn sống'}
            </p>
          </div>

          {unit.husband.deceased && (
            <>
              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Ngày mất
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={unit.solarDeathDate || unit.lunarDeathDate || ''}
                    placeholder="Ví dụ: 15/03/2020"
                    className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
                  />
                ) : (
                  <p className="text-stone-900 dark:text-stone-50">
                    {unit.solarDeathDate || unit.lunarDeathDate || 'Chưa cập nhật'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Nơi an táng
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={unit.gravesiteNote || ''}
                    placeholder="Ví dụ: Nghĩa trang gia đình tại Hà Nội"
                    className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
                  />
                ) : (
                  <p className="text-stone-900 dark:text-stone-50">
                    {unit.gravesiteNote || 'Chưa cập nhật'}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit Controls */}
      {canEditProfile && (
        <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-800">
          {isEditing ? (
            <>
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 rounded-md hover:bg-stone-50 dark:hover:bg-stone-700"
              >
                Hủy
              </button>
              <button
                onClick={onSave}
                disabled={!hasUnsavedChanges}
                className="px-4 py-2 text-sm font-medium text-white bg-[#059669] rounded-md hover:bg-[#059669]/90 disabled:bg-[#059669]/50 disabled:cursor-not-allowed"
              >
                Lưu thay đổi
              </button>
            </>
          ) : (
            <button
              onClick={onStartEdit}
              className="px-4 py-2 text-sm font-medium text-white bg-[#059669] rounded-md hover:bg-[#059669]/90"
            >
              Chỉnh sửa thông tin
            </button>
          )}
        </div>
      )}
    </div>
  );
}