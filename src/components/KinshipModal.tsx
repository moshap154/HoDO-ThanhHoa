import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Crosshair, Users, X } from 'lucide-react';
import type { ClanUnit } from '../types/genealogy';
import { formatPersonDisplayName, removeVietnameseTones } from '../utils/genealogyParser';
import { calculateVietnameseKinship } from '../utils/kinshipCalculator';

interface KinshipModalProps {
  open: boolean;
  units: ClanUnit[];
  initialUnitAUid?: string | null;
  onClose: () => void;
  onHighlightPathOnTree: (pathUids: string[], focusUid: string) => void;
}

export const KinshipModal: React.FC<KinshipModalProps> = ({
  open,
  units,
  initialUnitAUid,
  onClose,
  onHighlightPathOnTree,
}) => {
  const defaultA = initialUnitAUid || units[0]?.uid || '';
  const defaultB = units.find((u) => u.uid !== defaultA && u.generation >= 1)?.uid || units[1]?.uid || defaultA;

  const [unitAUid, setUnitAUid] = useState(defaultA);
  const [unitBUid, setUnitBUid] = useState(defaultB);
  const [searchA, setSearchA] = useState('');
  const [searchB, setSearchB] = useState('');

  React.useEffect(() => {
    if (open && initialUnitAUid) {
      setUnitAUid(initialUnitAUid);
    }
  }, [open, initialUnitAUid]);

  const filterOptions = (q: string) => {
    const norm = removeVietnameseTones(q.trim().toLowerCase());
    if (!norm) return units.slice(0, 60);
    return units
      .filter((u) =>
        removeVietnameseTones(
          `${u.paperId} ${u.husband.title} ${u.husband.name} ${u.branchName} ${u.generationLabel}`.toLowerCase()
        ).includes(norm)
      )
      .slice(0, 40);
  };

  const optionsA = useMemo(() => filterOptions(searchA), [units, searchA]);
  const optionsB = useMemo(() => filterOptions(searchB), [units, searchB]);

  const result = useMemo(
    () =>
      calculateVietnameseKinship(
        units,
        { unitUid: unitAUid, role: 'husband' },
        { unitUid: unitBUid, role: 'husband' }
      ),
    [units, unitAUid, unitBUid]
  );

  if (!open) return null;

  const swapPeople = () => {
    setUnitAUid(unitBUid);
    setUnitBUid(unitAUid);
  };

  const renderLabel = (u: ClanUnit) =>
    `${u.paperId ? `[${u.paperId}] ` : ''}${
      u.isDaughterGroup
        ? `${u.daughters.length} Con gái`
        : formatPersonDisplayName(u.husband.title, u.husband.name)
    } · ${u.generationLabel}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu cách xưng hô"
      data-testid="kinship-modal"
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1917] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
            <h2 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
              Tra cứu cách xưng hô
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp tra cứu xưng hô"
            className="p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Two selectors */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
            <div className="space-y-1.5">
              <label htmlFor="kinship-a-select" className="text-xs font-medium text-stone-600 dark:text-stone-400">
                Người A
              </label>
              <input
                type="search"
                value={searchA}
                onChange={(e) => setSearchA(e.target.value)}
                placeholder="Lọc tên người A..."
                className="w-full px-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900"
              />
              <select
                id="kinship-a-select"
                value={unitAUid}
                onChange={(e) => setUnitAUid(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
              >
                {!optionsA.some((o) => o.uid === unitAUid) &&
                  units.find((u) => u.uid === unitAUid) && (
                    <option value={unitAUid}>
                      {renderLabel(units.find((u) => u.uid === unitAUid)!)}
                    </option>
                  )}
                {optionsA.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {renderLabel(u)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={swapPeople}
              aria-label="Đổi vai A và B"
              title="Đổi vai A ↔ B"
              className="mx-auto p-2.5 rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="space-y-1.5">
              <label htmlFor="kinship-b-select" className="text-xs font-medium text-stone-600 dark:text-stone-400">
                Người B
              </label>
              <input
                type="search"
                value={searchB}
                onChange={(e) => setSearchB(e.target.value)}
                placeholder="Lọc tên người B..."
                className="w-full px-3 py-1.5 text-xs rounded-md border border-stone-200 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900"
              />
              <select
                id="kinship-b-select"
                value={unitBUid}
                onChange={(e) => setUnitBUid(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
              >
                {!optionsB.some((o) => o.uid === unitBUid) &&
                  units.find((u) => u.uid === unitBUid) && (
                    <option value={unitBUid}>
                      {renderLabel(units.find((u) => u.uid === unitBUid)!)}
                    </option>
                  )}
                {optionsB.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {renderLabel(u)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Result Summary */}
          <div
            data-testid="kinship-result-box"
            className="rounded-md border border-stone-200 dark:border-stone-700 bg-[#FBF9F5] dark:bg-[#141210] p-4 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1E1B18]">
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {result.labelA} gọi {result.labelB} là
                </div>
                <div className="mt-1 text-xl font-semibold text-[#991B1B] dark:text-red-400">
                  {result.aCallsB}
                </div>
              </div>
              <div className="p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1E1B18]">
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  {result.labelB} gọi {result.labelA} là
                </div>
                <div className="mt-1 text-xl font-semibold text-stone-900 dark:text-stone-50">
                  {result.bCallsA}
                </div>
              </div>
            </div>

            <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              {result.relationshipSummary}
            </p>

            {result.steps.length > 0 && (
              <ul className="space-y-1 text-xs text-stone-500 dark:text-stone-400 border-t border-stone-200 dark:border-stone-800 pt-3">
                {result.steps.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={!result.valid || result.pathUids.length === 0}
              onClick={() => {
                onHighlightPathOnTree(result.pathUids, result.lcaUid || unitAUid);
                onClose();
              }}
              className="px-4 py-2 text-xs sm:text-sm font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] disabled:opacity-45 text-white inline-flex items-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tô sáng đường quan hệ trên cây</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
