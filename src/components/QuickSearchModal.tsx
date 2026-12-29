import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, GitFork, Search, UserCheck, Users, X } from 'lucide-react';
import type { ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName, removeVietnameseTones } from '../utils/genealogyParser';

interface QuickSearchModalProps {
  open: boolean;
  units: ClanUnit[];
  onClose: () => void;
  onJumpToUnit: (uid: string) => void;
  onOpenProfile: (uid: string) => void;
  onSetRoot: (uid: string) => void;
  onOpenKinship: (uid: string) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  units,
  onClose,
  onJumpToUnit,
  onOpenProfile,
  onSetRoot,
  onOpenKinship,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = removeVietnameseTones(query.trim().toLowerCase());
    if (!q) {
      return units.slice(0, 12);
    }
    return units
      .filter((u) => {
        const haystack = [
          u.paperId,
          u.husband.title,
          u.husband.name,
          u.courtesyName || '',
          u.branchName,
          u.generationLabel,
          u.lunarDeathDate || '',
          ...u.wives.map((w) => `${w.title} ${w.name}`),
          ...u.daughters.map((d) => d.name),
        ]
          .join(' ')
          .toLowerCase();
        return removeVietnameseTones(haystack).includes(q);
      })
      .slice(0, 20);
  }, [units, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onJumpToUnit(results[activeIndex].uid);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tìm nhanh toàn hệ thống"
      data-testid="quick-search-modal"
    >
      <div
        className="w-full max-w-xl rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1917] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-stone-200 dark:border-stone-800">
          <Search className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh theo tên, tự/huy, mã số, vợ/chồng, chi nhánh..."
            aria-label="Từ khóa tìm nhanh"
            className="flex-1 bg-transparent text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded border border-stone-200 dark:border-stone-700 text-stone-500">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm nhanh"
            className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="max-h-[55vh] overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/70">
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-stone-500 dark:text-stone-400">
              Không tìm thấy thành viên khớp với “{query}”.
            </li>
          ) : (
            results.map((u, idx) => {
              const name = u.isDaughterGroup
                ? `${u.daughters.length} Con gái: ${u.daughters.map((d) => d.name).join(', ')}`
                : formatPersonDisplayName(u.husband.title, u.husband.name);
              const wivesSummary =
                !u.isDaughterGroup && u.wives.length > 0
                  ? u.wives.map((w) => w.name).filter(Boolean).join(', ')
                  : '';
              const active = idx === activeIndex;
              return (
                <li
                  key={u.uid}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-[#F3EFE6] dark:bg-stone-800/80' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToUnit(u.uid);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                      {name}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                      {u.generationLabel} · {u.branchName}
                      {u.paperId ? ` · Mã ${u.paperId}` : ''}
                      {wivesSummary ? ` · Vợ: ${wivesSummary}` : ''}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToUnit(u.uid);
                        onClose();
                      }}
                      title="Bay tới trên Cây V2"
                      aria-label={`Bay tới ${name}`}
                      className="p-1.5 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProfile(u.uid);
                        onClose();
                      }}
                      title="Mở hồ sơ"
                      aria-label={`Mở hồ sơ ${name}`}
                      className="p-1.5 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSetRoot(u.uid);
                        onClose();
                      }}
                      title="Đặt làm gốc cây"
                      aria-label={`Đặt ${name} làm gốc cây`}
                      className="p-1.5 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300"
                    >
                      <GitFork className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenKinship(u.uid);
                        onClose();
                      }}
                      title="Tính xưng hô"
                      aria-label={`Tính xưng hô với ${name}`}
                      className="p-1.5 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300"
                    >
                      <Users className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>

        <div className="px-4 py-2 bg-stone-50 dark:bg-stone-900/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
          <span>Dùng ↑ ↓ chọn · Enter bay tới vị trí trên cây</span>
          <span className="tabular-nums">{results.length} hiển thị</span>
        </div>
      </div>
    </div>
  );
};
