import React, { useMemo, useState } from 'react';
import { Download, Printer, ShieldCheck, X } from 'lucide-react';
import type { ClanProfileSettings, ClanUnit } from '../types/genealogy';
import { downloadPngFromSvgString, downloadSvgString } from '../utils/clanExport';
import { buildTreeV2SvgString, computeTreeV2Layout } from '../utils/treeV2Layout';

interface PrintPosterModalProps {
  open: boolean;
  units: ClanUnit[];
  clanProfile?: ClanProfileSettings;
  isPublicRole?: boolean;
  onClose: () => void;
}

export const PrintPosterModal: React.FC<PrintPosterModalProps> = ({
  open,
  units,
  clanProfile,
  isPublicRole = false,
  onClose,
}) => {
  const [paperSize, setPaperSize] = useState<'A4' | 'A3'>('A3');
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [mode, setMode] = useState<'single' | 'tiled'>('tiled');
  const [gridCols, setGridCols] = useState(3);
  const [gridRows, setGridRows] = useState(2);
  const [expandAllForPrint, setExpandAllForPrint] = useState(false);
  const [redactLivingPii, setRedactLivingPii] = useState(isPublicRole);

  const layout = useMemo(() => {
    const collapsed = expandAllForPrint
      ? new Set<string>()
      : new Set(units.filter((u) => u.generation >= 2).map((u) => u.uid));
    return computeTreeV2Layout(units, { collapsedUids: collapsed });
  }, [units, expandAllForPrint]);

  const exported = useMemo(
    () =>
      buildTreeV2SvgString(layout, {
        clanProfile,
        redactLivingPii,
        posterGridCols: mode === 'tiled' ? gridCols : 1,
        posterGridRows: mode === 'tiled' ? gridRows : 1,
      }),
    [layout, clanProfile, redactLivingPii, mode, gridCols, gridRows]
  );

  if (!open) return null;

  const handlePrintTiled = () => {
    const printWin = window.open('', '_blank', 'noopener,noreferrer');
    if (!printWin) {
      window.print();
      return;
    }
    const cols = mode === 'tiled' ? gridCols : 1;
    const rows = mode === 'tiled' ? gridRows : 1;
    const pageW = paperSize === 'A3'
      ? orientation === 'landscape' ? 420 : 297
      : orientation === 'landscape' ? 297 : 210;
    const pageH = paperSize === 'A3'
      ? orientation === 'landscape' ? 297 : 420
      : orientation === 'landscape' ? 210 : 297;

    const tilesHtml: string[] = [];
    const tileViewW = exported.width / cols;
    const tileViewH = exported.height / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const vbX = c * tileViewW;
        const vbY = r * tileViewH;
        const innerSvg = exported.svg
          .replace(/<\?xml[^>]*\?>/, '')
          .replace(
            /viewBox="[^"]*"/,
            `viewBox="${vbX} ${vbY} ${tileViewW} ${tileViewH}"`
          )
          .replace(/width="[^"]*"/, `width="100%"`)
          .replace(/height="[^"]*"/, `height="100%"`);

        tilesHtml.push(`
          <section class="page-tile">
            <div class="tile-svg">${innerSvg}</div>
            <div class="tile-footer">
              ${clanProfile?.displayName || 'Dòng Họ Đỗ Tự Huy'} · ${paperSize} ${orientation === 'landscape' ? 'Ngang' : 'Dọc'} · Tờ ${r + 1}-${c + 1} (tổng ${rows * cols} tờ)
            </div>
          </section>
        `);
      }
    }

    printWin.document.write(`<!doctype html>
      <html lang="vi">
      <head>
        <meta charset="utf-8" />
        <title>In Phả Đồ ${paperSize} (${cols}x${rows})</title>
        <style>
          @page { size: ${paperSize} ${orientation}; margin: 8mm; }
          body { margin: 0; font-family: sans-serif; background: #fff; }
          .page-tile {
            width: ${pageW - 16}mm;
            height: ${pageH - 16}mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            border: 0.5pt dashed #a8a29e;
            box-sizing: border-box;
            page-break-after: always;
            overflow: hidden;
            padding: 3mm;
          }
          .tile-svg { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
          .tile-svg svg { width: 100%; height: 100%; object-fit: contain; }
          .tile-footer { font-size: 8pt; color: #57534e; text-align: right; padding-top: 2mm; border-top: 0.5pt solid #e7e5e4; }
          @media print { .page-tile { border-color: #d6d3d1; } }
        </style>
      </head>
      <body>${tilesHtml.join('')}</body>
      </html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 250);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Xuất bản in khổ lớn"
      data-testid="print-poster-modal"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1917] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
            <h2 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
              Xuất bản in Sơ đồ cây V2
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp xuất bản in"
            className="p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-5">
          {/* Options */}
          <div className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-stone-600 dark:text-stone-400">Chế độ dàn trang</div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setMode('single')}
                  className={`py-1.5 text-xs font-medium rounded-sm ${
                    mode === 'single' ? 'bg-white dark:bg-stone-800 shadow-xs text-stone-950 dark:text-stone-50' : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  1 trang gọn
                </button>
                <button
                  type="button"
                  onClick={() => setMode('tiled')}
                  className={`py-1.5 text-xs font-medium rounded-sm ${
                    mode === 'tiled' ? 'bg-white dark:bg-stone-800 shadow-xs text-stone-950 dark:text-stone-50' : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  Cắt ghép treo tường
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-400">Khổ giấy</span>
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as 'A4' | 'A3')}
                  className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                >
                  <option value="A4">A4 (210×297)</option>
                  <option value="A3">A3 (297×420)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-stone-600 dark:text-stone-400">Hướng giấy</span>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as 'landscape' | 'portrait')}
                  className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                >
                  <option value="landscape">Ngang</option>
                  <option value="portrait">Dọc</option>
                </select>
              </label>
            </div>

            {mode === 'tiled' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-400">Số cột ngang</span>
                  <select
                    value={gridCols}
                    onChange={(e) => setGridCols(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                  >
                    {[2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} cột</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-medium text-stone-600 dark:text-stone-400">Số hàng dọc</span>
                  <select
                    value={gridRows}
                    onChange={(e) => setGridRows(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>{n} hàng</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <label className="flex items-start gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={expandAllForPrint}
                onChange={(e) => setExpandAllForPrint(e.target.checked)}
                className="mt-0.5 rounded border-stone-300 text-[#991B1B]"
              />
              <span className="text-xs text-stone-700 dark:text-stone-300">
                Mở rộng toàn bộ các đời (152 cụm · ~300 thẻ)
              </span>
            </label>

            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={redactLivingPii}
                onChange={(e) => setRedactLivingPii(e.target.checked)}
                className="mt-0.5 rounded border-stone-300 text-[#991B1B]"
              />
              <span className="text-xs text-stone-700 dark:text-stone-300">
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-700" aria-hidden="true" />
                Ẩn thông tin riêng của người còn sống
              </span>
            </label>

            <div className="pt-2 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
              Tổng số thẻ: <strong>{layout.cards.length}</strong> · Kích thước gốc: {exported.width}×{exported.height}px
              {mode === 'tiled' && (
                <div>Cắt thành: <strong>{gridCols * gridRows} tờ {paperSize}</strong></div>
              )}
            </div>
          </div>

          {/* Live SVG Preview */}
          <div className="rounded-md border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] p-3 flex flex-col gap-2 min-h-[260px]">
            <div className="text-xs text-stone-500 flex items-center justify-between">
              <span>Xem trước bản in {mode === 'tiled' ? `(${gridCols}×${gridRows} tờ ${paperSize})` : `(${paperSize})`}</span>
              <span className="tabular-nums">{layout.clusters.length} cụm</span>
            </div>
            <div className="flex-1 overflow-auto max-h-[380px] flex items-center justify-center p-2">
              <div className="relative inline-block border border-stone-300 rounded-xs bg-[#FBF9F5]">
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(exported.svg)}`}
                  alt="Xem trước Sơ đồ cây V2 để in"
                  className="block max-w-full max-h-[340px] object-contain"
                />
                {mode === 'tiled' && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none grid"
                    style={{
                      gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
                      gridTemplateRows: `repeat(${gridRows}, 1fr)`,
                    }}
                  >
                    {Array.from({ length: gridCols * gridRows }).map((_, idx) => {
                      const r = Math.floor(idx / gridCols) + 1;
                      const c = (idx % gridCols) + 1;
                      return (
                        <div
                          key={idx}
                          className="border border-dashed border-[#991B1B]/60 flex items-start justify-start p-1"
                        >
                          <span className="px-1 py-0.5 text-[9px] font-mono font-semibold bg-white/85 text-[#991B1B] rounded-xs">
                            {r}-{c}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-stone-50 dark:bg-stone-900/70 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSvgString(exported.svg, 'so-do-cay-v2', clanProfile)}
              className="px-3 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tải SVG vector</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPngFromSvgString(exported.width, exported.height, exported.svg, 'so-do-cay-v2', clanProfile)
              }
              className="px-3 py-2 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tải PNG nét cao</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handlePrintTiled}
              className="px-4 py-2 text-xs sm:text-sm font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>In / Lưu PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
