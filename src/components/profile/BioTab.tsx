import React from 'react';
import type { ClanUnit, RoleId } from '../../types/genealogy';

interface BioTabProps {
  unit: ClanUnit;
  activeRole: RoleId;
  activeUserName: string;
  isEditing?: boolean;
  hasUnsavedChanges?: boolean;
  onStartEdit?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
}

export function BioTab({
  unit,
  activeRole,
  activeUserName,
  isEditing = false,
  hasUnsavedChanges = false,
  onStartEdit,
  onSave,
  onCancel,
}: BioTabProps) {
  // Build timeline from available data
  const timeline = [
    ...(unit.solarBirthDate ? [{
      title: 'Sinh',
      date: unit.solarBirthDate,
      description: 'Chào đời',
      type: 'birth'
    }] : []),
    ...(unit.occupation ? [{
      title: 'Nghề nghiệp',
      date: unit.careerTimeline?.[0]?.period || '',
      description: unit.occupation,
      type: 'career'
    }] : []),
    ...(unit.solarDeathDate ? [{
      title: 'Mất',
      date: unit.solarDeathDate,
      description: 'Qua đời',
      type: 'death'
    }] : []),
    ...(unit.careerTimeline ? unit.careerTimeline.map(item => ({
      title: item.title,
      date: item.period,
      description: item.note || '',
      location: item.location,
      type: 'career'
    })) : []),
  ].filter(item => item.date);

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
          Tiểu sử cuộc đời
        </h2>
      </div>

      {/* Biography Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">Tiểu sử</h3>

        {isEditing ? (
          <textarea
            value={unit.biography || unit.notes?.join('\n') || ''}
            rows={8}
            placeholder="Viết tiểu sử về cuộc đời, sự kiện quan trọng, thành tựu, đóng góp cho dòng họ..."
            className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
          />
        ) : (
          <div className="prose prose-sm max-w-none dark:prose-invert">
            {unit.biography || unit.notes?.length ? (
              <div className="text-stone-900 dark:text-stone-50 whitespace-pre-wrap">
                {unit.biography || unit.notes.join('\n')}
              </div>
            ) : (
              <p className="text-stone-600 dark:text-stone-400 italic">
                Chưa có tiểu sử. Nhấn "Chỉnh sửa tiểu sử" để thêm thông tin về cuộc đời.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Timeline */}
      {timeline.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">Dòng thời gian</h3>

          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-stone-200 dark:bg-stone-700"></div>

            <div className="space-y-6">
              {timeline.map((event, index) => (
                <div key={index} className="relative flex gap-4">
                  {/* Timeline dot */}
                  <div className="flex-shrink-0 w-16 h-16 rounded-full bg-white dark:bg-stone-800 border-4 border-stone-200 dark:border-stone-700 flex items-center justify-center z-10">
                    <div className={`w-3 h-3 rounded-full ${
                      event.type === 'birth' ? 'bg-[#059669]' :
                      event.type === 'death' ? 'bg-[#991B1B]' :
                      'bg-[#059669]'
                    }`}></div>
                  </div>

                  {/* Event content */}
                  <div className="flex-1 pb-6">
                    <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="font-medium text-stone-950 dark:text-stone-50">
                            {event.title}
                          </h4>
                          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                            {event.date}
                          </p>
                        </div>
                        {event.type && (
                          <span className="px-2 py-1 text-xs font-medium bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-300 rounded">
                            {event.type === 'birth' ? 'Sinh' :
                             event.type === 'death' ? 'Mất' : 'Sự nghiệp'}
                          </span>
                        )}
                      </div>
                      {event.description && (
                        <p className="text-stone-700 dark:text-stone-300 mt-2 text-sm">
                          {event.description}
                        </p>
                      )}
                      {'location' in event && event.location && (
                        <p className="text-stone-500 dark:text-stone-400 mt-1 text-xs">
                          📍 {event.location}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Additional Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h4 className="font-medium text-stone-950 dark:text-stone-50">Thông tin thêm</h4>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nơi cư trú hiện tại
            </label>
            {isEditing ? (
              <input
                type="text"
                value={unit.residenceArea || ''}
                placeholder="Ví dụ: Hà Nội"
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {unit.residenceArea || 'Chưa cập nhật'}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Thành tựu
            </label>
            {isEditing ? (
              <textarea
                value={unit.achievements?.join('\n') || ''}
                rows={3}
                placeholder="Các thành tựu nổi bật..."
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {unit.achievements?.join(', ') || 'Chưa cập nhật'}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Đóng góp cho dòng họ
            </label>
            {isEditing ? (
              <textarea
                value={unit.clanContributions?.join('\n') || ''}
                rows={3}
                placeholder="Các đóng góp cho dòng họ..."
                className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-md bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-50"
              />
            ) : (
              <p className="text-stone-900 dark:text-stone-50">
                {unit.clanContributions?.join(', ') || 'Chưa cập nhật'}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium text-stone-950 dark:text-stone-50">Thông tin khác</h4>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Ưu đãi đặc biệt
            </label>
            <p className="text-stone-900 dark:text-stone-50">
              {unit.isMartyr ? 'Anh hùng liệt sĩ' :
               unit.isWoundedSoldier ? 'Thương binh' :
               'Không'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Nơi quê quán
            </label>
            <p className="text-stone-900 dark:text-stone-50">
              {unit.hometown || 'Chưa cập nhật'}
            </p>
          </div>

          {unit.workplaceArea && (
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Nơi làm việc
              </label>
              <p className="text-stone-900 dark:text-stone-50">
                {unit.workplaceArea}
              </p>
            </div>
          )}

          {unit.contactChannels && (
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Liên hệ
              </label>
              <p className="text-stone-900 dark:text-stone-50">
                {unit.contactChannels.email || unit.contactChannels.phone || 'Chưa cập nhật'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Edit Controls */}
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
            Chỉnh sửa tiểu sử
          </button>
        )}
      </div>
    </div>
  );
}