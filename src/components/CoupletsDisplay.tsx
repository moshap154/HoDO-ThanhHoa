import React, { useState } from 'react';
import { Info, AlertCircle } from 'lucide-react';
import type { CulturalCouplet } from '../data/coupletsData';

interface CoupletsDisplayProps {
  couplets: CulturalCouplet[];
  onCoupletClick?: (coupletId: string) => void;
  showDetails?: boolean;
}

export function CoupletsDisplay({
  couplets,
  onCoupletClick,
  showDetails = false
}: CoupletsDisplayProps) {
  const [expandedCouplet, setExpandedCouplet] = useState<string | null>(null);

  const getStatusBadge = (status: CulturalCouplet['status']) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full">
            Đã xác nhận
          </span>
        );
      case 'pending':
        return (
          <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 rounded-full flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Cần xác nhận
          </span>
        );
      case 'draft':
        return (
          <span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200 rounded-full">
            Nội dung nháp
          </span>
        );
    }
  };

  const renderCouplet = (couplet: CulturalCouplet) => {
    const isExpanded = expandedCouplet === couplet.id;

    return (
      <div
        key={couplet.id}
        className={`bg-white dark:bg-stone-800 rounded-lg border p-4 cursor-pointer transition-all ${
          couplet.status === 'pending' ? 'border-yellow-300 dark:border-yellow-700' :
          couplet.status === 'draft' ? 'border-gray-300 dark:border-gray-700' :
          'border-green-300 dark:border-green-700'
        } hover:shadow-md`}
        onClick={() => {
          onCoupletClick?.(couplet.id);
          setExpandedCouplet(isExpanded ? null : couplet.id);
        }}
      >
        {/* Header with status */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-stone-900 dark:text-stone-50">
            Câu đối {couplet.category}
          </h3>
          {getStatusBadge(couplet.status)}
          {couplet.culturalNote && (
            <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400 text-xs">
              <AlertCircle className="w-4 h-4" />
              {couplet.culturalNote}
            </div>
          )}
        </div>

        {/* Couplets display */}
        <div className="grid grid-cols-2 gap-8 mb-4">
          {/* Left couplet (Tả) */}
          <div className="text-center">
            <div className="text-lg font-serif font-bold text-stone-800 dark:text-stone-200 mb-1">
              {couplet.left.vietnamese}
            </div>
            <div className="text-sm text-stone-600 dark:text-stone-400 italic mb-2">
              {couplet.left.phonetic}
            </div>
            {couplet.left.hanNom && (
              <div className="text-sm text-stone-700 dark:text-stone-300 font-serif mb-2">
                {couplet.left.hanNom}
              </div>
            )}
          </div>

          {/* Right couplet (Hữu) */}
          <div className="text-center">
            <div className="text-lg font-serif font-bold text-stone-800 dark:text-stone-200 mb-1">
              {couplet.right.vietnamese}
            </div>
            <div className="text-sm text-stone-600 dark:text-stone-400 italic mb-2">
              {couplet.right.phonetic}
            </div>
            {couplet.right.hanNom && (
              <div className="text-sm text-stone-700 dark:text-stone-300 font-serif mb-2">
                {couplet.right.hanNom}
              </div>
            )}
          </div>
        </div>

        {/* Usage information */}
        <div className="text-sm text-stone-600 dark:text-stone-400 mb-2">
          <strong>Ứng dụng:</strong> {couplet.usage}
        </div>

        {/* Expandable details */}
        {showDetails && isExpanded && (
          <div className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-700 space-y-3">
            <div>
              <h4 className="font-medium text-stone-900 dark:text-stone-50 mb-1">Giải thích ý nghĩa:</h4>
              <p className="text-sm text-stone-700 dark:text-stone-300">
                {couplet.left.meaning}
              </p>
            </div>

            <div>
              <h4 className="font-medium text-stone-900 dark:text-stone-50 mb-1">Nghĩa chi tiết:</h4>
              <p className="text-sm text-stone-700 dark:text-stone-300">
                {couplet.left.explanation}
              </p>
            </div>

            <div>
              <h4 className="font-medium text-stone-900 dark:text-stone-50 mb-1">Ý nghĩa câu phải:</h4>
              <p className="text-sm text-stone-700 dark:text-stone-300">
                {couplet.right.meaning}
              </p>
            </div>

            {couplet.culturalNote && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                      Lưu ý văn hóa:
                    </p>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      {couplet.culturalNote}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Expand/Collapse indicator */}
        {couplet.left.explanation || couplet.right.explanation || couplet.culturalNote ? (
          <div className="mt-2 text-center">
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {isExpanded ? 'Thu gọn ↑' : 'Xem chi tiết ↓'}
            </span>
          </div>
        ) : null}
      </div>
    );
  };

  if (couplets.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-stone-500 dark:text-stone-400">
          Chưa có câu đối nào
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {couplets.map(renderCouplet)}
    </div>
  );
}