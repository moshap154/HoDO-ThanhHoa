import React from 'react';
import type { ClanUnit, RoleId, HeritageAsset } from '../../types/genealogy';


interface LegacyTabProps {
  unit: ClanUnit;
  assets: HeritageAsset[];
  activeRole: RoleId;
  activeUserName: string;
  onSelectAsset?: (assetId: string) => void;
}

export function LegacyTab({
  unit,
  assets,
  activeRole,
  activeUserName,
  onSelectAsset,
}: LegacyTabProps) {
  // Filter assets related to this unit
  const relatedAssets = assets.filter(asset =>
    asset.linkedUnitUid === unit.uid ||
    asset.linkedName === unit.husband.name ||
    asset.summary.toLowerCase().includes(unit.husband.name.toLowerCase())
  );

  const getAssetIcon = (category: string) => {
    switch (category) {
      case 'pha_ky':
        return '📜';
      case 'van_bia':
        return '🪨';
      case 'anh_tu_lieu':
        return '🖼️';
      case 'ghi_am':
        return '🎵';
      default:
        return '📄';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'pha_ky':
        return 'Phả ký';
      case 'van_bia':
        return 'Văn bia';
      case 'anh_tu_lieu':
        return 'Ảnh tư liệu';
      case 'ghi_am':
        return 'Ghi âm';
      default:
        return 'Khác';
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h2 className="font-serif-display text-xl font-semibold text-stone-950 dark:text-stone-50">
          Di sản & Tư liệu
        </h2>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Văn bản, hình ảnh, và tài liệu lưu giữ về cuộc đời
        </p>
      </div>

      {/* Biography Documents */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
          Hồ sơ tiểu sử
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DocumentCard
            title="Tiểu sử chính thức"
            description="Thông tin tiểu sử được duyệt bởi Ban liên lạc"
            type="official"
            unit={unit}
          />

          {unit.husband.deceased && (
            <DocumentCard
              title="Lễ truy điển"
              description="Thông tin về lễ truy điển và tưởng niệm"
              type="memorial"
              unit={unit}
            />
          )}
        </div>
      </div>

      {/* Heritage Assets */}
      {relatedAssets.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Tài liệu di sản ({relatedAssets.length})
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedAssets.map((asset) => (
              <HeritageAssetCard
                key={asset.id}
                asset={asset}
                onSelectAsset={onSelectAsset}
                getAssetIcon={getAssetIcon}
                getCategoryLabel={getCategoryLabel}
              />
            ))}
          </div>
        </div>
      )}

      {/* Add New Asset */}
      <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50 mb-4">
          Thêm tư liệu mới
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <span className="text-2xl">📷</span>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Tải lên ảnh
            </span>
          </button>

          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <span className="text-2xl">📄</span>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Tài liệu PDF
            </span>
          </button>

          <button className="flex flex-col items-center justify-center p-4 bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors">
            <div className="w-12 h-12 rounded-full bg-[#059669]/10 flex items-center justify-center mb-2">
              <span className="text-2xl">🎥</span>
            </div>
            <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
              Video
            </span>
          </button>
        </div>
      </div>

      {/* Family Traditions */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
          Truyền thống gia đình
        </h3>

        <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
          <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-3">
            Những giá trị được truyền lại
          </h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-[#059669] rounded-full mt-2 flex-shrink-0"></div>
              <p className="text-stone-700 dark:text-stone-300">
                {unit.notes?.find(note => note.includes('giáo dục')) ||
                 'Giáo dục con cháu về lòng hiếu thảo, sự trung thực và chăm chỉ.'}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-[#059669] rounded-full mt-2 flex-shrink-0"></div>
              <p className="text-stone-700 dark:text-stone-300">
                {unit.notes?.find(note => note.includes('truyền thống')) ||
                 'Duy trì truyền thống tôn sư trọng đạo, hiếu học với con cháu.'}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-[#059669] rounded-full mt-2 flex-shrink-0"></div>
              <p className="text-stone-700 dark:text-stone-300">
                {unit.notes?.find(note => note.includes('thờ cúng')) ||
                 'Gìn giữ phong tục thờ cúng tổ tiên vào ngày giỗ, Tết Nguyên đán.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements and Contributions */}
      {((unit.achievements?.length || 0) > 0 || (unit.clanContributions?.length || 0) > 0) && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium text-stone-950 dark:text-stone-50">
            Thành tựu & Đóng góp
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {unit.achievements && (unit.achievements as any)?.length > 0 && (
              <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
                <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-3">
                  Thành tựu cá nhân
                </h4>
                <ul className="space-y-2">
                  {unit.achievements.map((achievement, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-[#059669] mt-1">✓</span>
                      <span className="text-stone-700 dark:text-stone-300">{achievement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {unit.clanContributions && (unit.clanContributions as any)?.length > 0 && (
              <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
                <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-3">
                  Đóng góp cho dòng họ
                </h4>
                <ul className="space-y-2">
                  {unit.clanContributions.map((contribution, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-[#059669] mt-1">✓</span>
                      <span className="text-stone-700 dark:text-stone-300">{contribution}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface DocumentCardProps {
  title: string;
  description?: string;
  type?: 'official' | 'memorial';
  unit?: ClanUnit;
}

function DocumentCard({ title, description, type = 'official', unit }: DocumentCardProps) {
  return (
    <div className="bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700 hover:shadow-md transition-shadow cursor-pointer">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded bg-[#059669]/10 flex items-center justify-center flex-shrink-0">
          <span className="text-xl">
            {type === 'official' ? '📄' : '🕯️'}
          </span>
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-stone-950 dark:text-stone-50 mb-1">
            {title}
          </h4>
          {description && (
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {description}
            </p>
          )}
          {unit && (
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-2">
              Liên quan đến {unit.husband.name}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface HeritageAssetCardProps {
  asset: HeritageAsset;
  onSelectAsset?: (assetId: string) => void;
  getAssetIcon: (category: string) => string;
  getCategoryLabel: (category: string) => string;
}

function HeritageAssetCard({ asset, onSelectAsset, getAssetIcon, getCategoryLabel }: HeritageAssetCardProps) {
  return (
    <div
      className="bg-white dark:bg-stone-800 rounded-lg p-4 border border-stone-200 dark:border-stone-700 hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onSelectAsset?.(asset.id)}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded bg-[#059669]/10 flex items-center justify-center flex-shrink-0">
          <span className="text-lg">
            {getAssetIcon(asset.category)}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-stone-950 dark:text-stone-50 truncate">
            {asset.title}
          </h4>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
            {asset.summary}
          </p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs px-2 py-1 bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-400 rounded">
              {getCategoryLabel(asset.category)}
            </span>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {asset.periodLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}