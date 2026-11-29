import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ClanUnit, ParsedClanDataset } from '../types/genealogy';
import { filterUnits, formatPersonDisplayName } from '../utils/genealogyParser';

interface MemberDirectoryProps {
  dataset: ParsedClanDataset;
  elderMode: boolean;
  onSelectUnit: (uid: string) => void;
}

export const MemberDirectory: React.FC<MemberDirectoryProps> = ({
  dataset,
  elderMode,
  onSelectUnit,
}) => {
  const [query, setQuery] = useState('');
  const [branchId, setBranchId] = useState('all');
  const [generation, setGeneration] = useState<number | 'all'>('all');
  const [sheet, setSheet] = useState('all');
  const [vitalStatus, setVitalStatus] = useState<
    'all' | 'living' | 'deceased' | 'martyr' | 'unknown'
  >('all');

  const filtered = useMemo(() => {
    return filterUnits(dataset.units, {
      query,
      branchId,
      generation,
      sheet,
      vitalStatus,
    });
  }, [dataset.units, query, branchId, generation, sheet, vitalStatus]);

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-4">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-stone-950 dark:text-stone-50">
          Danh Bạ Thành Viên &amp; Cụm Gia Đình
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
          Tra cứu đầy đủ {dataset.stats.totalUnits} cụm gia đình và {dataset.stats.totalPersons} nhân khẩu từ bản phả gốc V1.1 theo tên húy, đời, nhánh và tờ phả.
        </p>
      </div>

      {/* Filters */}
      <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="dir-search" className="sr-only">
            Tìm kiếm thành viên
          </label>
          <input
            id="dir-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm họ tên, Tự Huy, Hiệu Từ, mã số..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 text-stone-900 dark:text-stone-100 min-h-[42px]"
          />
        </div>

        <div>
          <label htmlFor="dir-branch" className="sr-only">
            Nhánh
          </label>
          <select
            id="dir-branch"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="w-full text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 text-stone-900 dark:text-stone-100 px-3 py-2 min-h-[42px]"
          >
            <option value="all">Tất cả nhánh</option>
            {dataset.branches.map((b) => (
              <option key={b.branchId} value={b.branchId}>
                {b.branchName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dir-gen" className="sr-only">
            Thế hệ
          </label>
          <select
            id="dir-gen"
            value={generation === 'all' ? 'all' : String(generation)}
            onChange={(e) =>
              setGeneration(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="w-full text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 text-stone-900 dark:text-stone-100 px-3 py-2 min-h-[42px]"
          >
            <option value="all">Tất cả các đời</option>
            {dataset.stats.generations.map((g) => (
              <option key={g} value={String(g)}>
                Đời {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dir-sheet" className="sr-only">
            Tờ phả đồ
          </label>
          <select
            id="dir-sheet"
            value={sheet}
            onChange={(e) => setSheet(e.target.value)}
            className="w-full text-sm rounded-md border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-900 text-stone-900 dark:text-stone-100 px-3 py-2 min-h-[42px]"
          >
            <option value="all">Tất cả tờ phả</option>
            {dataset.stats.sheets.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Vital / Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Lọc theo tình trạng"
          className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1"
        >
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'living', label: 'Còn sống' },
            { id: 'deceased', label: 'Đã khuất' },
            { id: 'martyr', label: 'Liệt sĩ & Thương binh' },
            { id: 'unknown', label: 'Chưa đủ thông tin [?]' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                setVitalStatus(
                  opt.id as 'all' | 'living' | 'deceased' | 'martyr' | 'unknown'
                )
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap min-h-[34px] ${
                vitalStatus === opt.id
                  ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
          Hiển thị <strong>{filtered.length}</strong> / {dataset.units.length} cụm hồ sơ
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-10 text-center space-y-3">
          <p className="text-base font-medium text-stone-800 dark:text-stone-200">
            Không tìm thấy hồ sơ nào khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setBranchId('all');
              setGeneration('all');
              setSheet('all');
              setVitalStatus('all');
            }}
            className="px-4 py-2 text-sm font-medium rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 min-h-[40px]"
          >
            Xóa bộ lọc
          </button>
        </div>
      ) : elderMode ? (
        /* Elder-Friendly Large Card List */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((u: ClanUnit) => (
            <button
              key={u.uid}
              type="button"
              onClick={() => onSelectUnit(u.uid)}
              className="text-left p-5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1C1917] hover:border-[#991B1B] transition-colors space-y-2"
            >
              <div className="text-sm text-stone-500 dark:text-stone-400 flex justify-between gap-2">
                <span>
                  {u.generationLabel} · {u.branchName}
                </span>
                <span className="font-mono-tabular">{u.paperId || u.sheet}</span>
              </div>
              <div className="text-xl font-semibold text-stone-950 dark:text-stone-50">
                {u.isDaughterGroup
                  ? `${u.daughters.length} Con gái: ${u.daughters.map((d) => d.name).join(', ')}`
                  : formatPersonDisplayName(u.husband.title, u.husband.name)}
              </div>
              {!u.isDaughterGroup && u.wives.length > 0 && (
                <div className="text-base text-stone-700 dark:text-stone-300">
                  Phối ngẫu:{' '}
                  {u.wives
                    .map((w) => formatPersonDisplayName(w.title, w.name))
                    .join(' · ')}
                </div>
              )}
              {u.notes.length > 0 && (
                <div className="text-sm font-semibold text-[#991B1B] dark:text-red-400">
                  {u.notes.join(' · ')}
                </div>
              )}
            </button>
          ))}
        </div>
      ) : (
        /* High-Density Tabular Data Grid */
        <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 bg-[#F3EFE6]/60 dark:bg-stone-900/60 text-xs text-stone-600 dark:text-stone-400">
                <th className="py-3 px-4 font-semibold">Mã phả</th>
                <th className="py-3 px-4 font-semibold">Đời</th>
                <th className="py-3 px-4 font-semibold">Họ tên / Tự Huy</th>
                <th className="py-3 px-4 font-semibold">Phối ngẫu / Con gái</th>
                <th className="py-3 px-4 font-semibold">Nhánh &amp; Tờ gốc</th>
                <th className="py-3 px-4 font-semibold">Trạng thái</th>
                <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/80 dark:divide-stone-800">
              {filtered.map((u) => (
                <tr
                  key={u.uid}
                  className="hover:bg-stone-50 dark:hover:bg-stone-800/40 transition-colors"
                >
                  <td className="py-3 px-4 font-mono-tabular text-xs text-stone-600 dark:text-stone-400 whitespace-nowrap">
                    {u.paperId || '—'}
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs whitespace-nowrap">
                    Đời {u.generation}
                  </td>
                  <td className="py-3 px-4 font-medium text-stone-950 dark:text-stone-50">
                    <div>
                      {u.isDaughterGroup
                        ? `Nhóm ${u.daughters.length} Con gái`
                        : formatPersonDisplayName(u.husband.title, u.husband.name)}
                    </div>
                    {u.notes.length > 0 && (
                      <div className="text-xs text-[#991B1B] dark:text-red-400 mt-0.5">
                        {u.notes.join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-stone-700 dark:text-stone-300">
                    {u.isDaughterGroup
                      ? u.daughters
                          .map((d) => formatPersonDisplayName(d.title, d.name))
                          .join(', ')
                      : u.wives.length > 0
                      ? u.wives
                          .map((w) => formatPersonDisplayName(w.title, w.name))
                          .join(' · ')
                      : 'Chưa ghi nhận'}
                  </td>
                  <td className="py-3 px-4 text-xs text-stone-600 dark:text-stone-400">
                    <div>{u.branchName}</div>
                    <div>{u.sheet}</div>
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    {u.isDaughterGroup
                      ? 'Nhóm con gái'
                      : u.husband.deceased
                      ? 'Đã khuất'
                      : 'Còn sống'}{' '}
                    {u.dataStatus === 'uncollected' && (
                      <span className="text-amber-700 dark:text-amber-400 font-medium">
                        · Thiếu tin
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectUnit(u.uid)}
                      className="text-xs font-medium text-[#991B1B] dark:text-red-400 hover:underline underline-offset-4 px-2 py-1 min-h-[34px]"
                    >
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
