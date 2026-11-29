import React, { useMemo, useState } from 'react';
import { Compass, Layers, MapPin, PackageCheck } from 'lucide-react';
import type {
  HallPlacementSlot,
  OfferingItem,
  PlacedHallOffering,
  PurchasedInventoryItem,
} from '../types/genealogy';
import { isSlotCompatibleWithItem } from '../utils/ancestralHallOfferings';
import { OfferingSvgVisual } from './OfferingVisual';

interface AncestralHall3DViewProps {
  slots: HallPlacementSlot[];
  offeringsBySlot: Map<string, PlacedHallOffering[]>;
  inspectedSlotId: string;
  selectedTargetSlotId?: string;
  activeOfferingItem?: OfferingItem;
  activeInventoryItem?: PurchasedInventoryItem;
  catalog: OfferingItem[];
  elderMode: boolean;
  reducedMotion: boolean;
  onSelectSlot: (slot: HallPlacementSlot) => void;
  onPlaceInventoryAtSlot?: (slot: HallPlacementSlot) => void;
}

export const AncestralHall3DView: React.FC<AncestralHall3DViewProps> = ({
  slots,
  offeringsBySlot,
  inspectedSlotId,
  selectedTargetSlotId,
  activeOfferingItem,
  activeInventoryItem,
  catalog,
  elderMode,
  reducedMotion,
  onSelectSlot,
  onPlaceInventoryAtSlot,
}) => {
  const [perspective3D, setPerspective3D] = useState<boolean>(!elderMode && !reducedMotion);

  const inventoryCatalogItem = useMemo(() => {
    if (!activeInventoryItem) return undefined;
    return catalog.find((c) => c.id === activeInventoryItem.itemId);
  }, [activeInventoryItem, catalog]);

  const effectiveCompatibilityItem = inventoryCatalogItem || activeOfferingItem;
  const is3DActive = perspective3D && !elderMode && !reducedMotion;

  return (
    <div
      data-testid="ancestral-hall-3d-view"
      className="border border-stone-300 dark:border-stone-700 rounded-lg bg-[#F5EFE4] dark:bg-[#1E1815] overflow-hidden"
    >
      {/* Top Architectural Header & 3D/2D Floor Plan Toggle */}
      <div className="px-4 py-3 border-b border-stone-300/80 dark:border-stone-800 bg-[#EDE3D2] dark:bg-[#271F1A] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#7F1D1D] dark:text-amber-300">
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mặt Bằng Khuôn Viên Từ Đường (CSS Grid 9×6 Tọa Độ Thực Tế)</span>
          </div>
          <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-0.5">
            {activeInventoryItem
              ? `Đang cầm "${activeInventoryItem.itemName}" từ Khay lễ vật — bấm vào ô tọa độ sáng để đặt lên ban.`
              : 'Bấm trực tiếp vào ô tọa độ (H1-C5, H3-C5...) trên mặt bằng để xem lễ vật đang bày hoặc chọn vị trí đặt.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-md bg-stone-200/80 dark:bg-stone-900 border border-stone-300/80 dark:border-stone-700 shrink-0">
          <button
            type="button"
            data-testid="hall-3d-toggle-btn"
            disabled={elderMode || reducedMotion}
            onClick={() => setPerspective3D(true)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              is3DActive
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            } disabled:opacity-45`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Phối cảnh 3D</span>
          </button>
          <button
            type="button"
            data-testid="hall-2d-toggle-btn"
            onClick={() => setPerspective3D(false)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              !is3DActive
                ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Mặt bằng 2D
          </button>
        </div>
      </div>

      {/* Active Inventory Placement Banner */}
      {activeInventoryItem && (
        <div
          role="status"
          data-testid="active-inventory-banner"
          className="px-4 py-2.5 bg-amber-100/80 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-100 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 font-medium">
            <PackageCheck className="w-4 h-4 text-[#991B1B] dark:text-amber-300 shrink-0" aria-hidden="true" />
            <span>
              Sẵn sàng đặt: <strong>{activeInventoryItem.itemName}</strong> — Hãy chọn một ô tọa độ tương thích có viền nổi bật trên mặt bằng.
            </span>
          </span>
          <span className="font-mono-tabular text-[11px] text-amber-800 dark:text-amber-300">
            {slots.filter((s) => inventoryCatalogItem && isSlotCompatibleWithItem(inventoryCatalogItem, s)).length} tọa độ phù hợp
          </span>
        </div>
      )}

      {/* CSS Grid Floor Plan Canvas with Optional 3D Perspective */}
      <div className="p-3 sm:p-5 overflow-x-auto">
        <div
          className="min-w-[660px] mx-auto"
          style={
            is3DActive
              ? { perspective: '1200px', perspectiveOrigin: '50% 25%' }
              : undefined
          }
        >
          {/* Roof Beam / Hoành Phi Header above Grid */}
          <div className="mb-2.5 mx-auto max-w-md rounded-md border-2 border-amber-600/80 bg-[#7F1D1D] px-4 py-2 text-center shadow-sm">
            <div className="font-serif-display text-sm sm:text-base font-bold tracking-[0.18em] text-amber-100">
              ĐỖ TỘC TỪ ĐƯỜNG
            </div>
            <div className="text-[10px] text-amber-200/85 tracking-wide">
              Tổ Đức Lưu Quang · Tôn Công Kế Thừa
            </div>
          </div>

          {/* 9 Columns x 6 Rows CSS Grid Architectural Floor Plan */}
          <div
            data-testid="ancestral-hall-css-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
              gridTemplateRows: 'repeat(6, minmax(66px, auto))',
              gap: '8px',
              transform: is3DActive ? 'rotateX(16deg)' : 'none',
              transformOrigin: 'center bottom',
              transition: reducedMotion ? 'none' : 'transform 250ms cubic-bezier(0.16, 1, 0.3, 1)',
              boxShadow: is3DActive
                ? '0 18px 28px -12px rgba(68, 36, 22, 0.35)'
                : undefined,
            }}
            className="relative p-3 rounded-lg border-2 border-amber-900/35 dark:border-amber-700/40 bg-gradient-to-b from-[#FAF4EA] via-[#F4EBD9] to-[#E6CFBA] dark:from-[#261E19] dark:via-[#221B17] dark:to-[#1A1411]"
          >
            {/* Architectural Zone Backdrop Regions in CSS Grid */}
            <div
              aria-hidden="true"
              style={{ gridColumn: '1 / 2', gridRow: '1 / 7' }}
              className="rounded-md border border-amber-800/25 bg-[#EADBC6]/65 dark:bg-[#31251E]/60 pointer-events-none flex flex-col justify-start items-center pt-1.5"
            >
              <span className="text-[9px] font-semibold text-stone-700 dark:text-amber-200/80 text-center px-1">
                Tả Vu
              </span>
            </div>

            <div
              aria-hidden="true"
              style={{ gridColumn: '9 / 10', gridRow: '1 / 7' }}
              className="rounded-md border border-amber-800/25 bg-[#EADBC6]/65 dark:bg-[#31251E]/60 pointer-events-none flex flex-col justify-start items-center pt-1.5"
            >
              <span className="text-[9px] font-semibold text-stone-700 dark:text-amber-200/80 text-center px-1">
                Hữu Vu
              </span>
            </div>

            <div
              aria-hidden="true"
              style={{ gridColumn: '3 / 8', gridRow: '1 / 2' }}
              className="rounded-md border border-[#92400E]/45 bg-[#854D0E]/12 dark:bg-[#78350F]/35 pointer-events-none flex items-center justify-between px-3"
            >
              <span className="text-[10px] font-semibold text-[#78350F] dark:text-amber-200">
                Hậu Cung
              </span>
              <span className="text-[10px] font-semibold text-[#78350F] dark:text-amber-200">
                Thượng Tổ (Đời -2)
              </span>
            </div>

            <div
              aria-hidden="true"
              style={{ gridColumn: '2 / 9', gridRow: '2 / 5' }}
              className="rounded-md border-2 border-[#92400E]/40 bg-[#FBF6EE]/75 dark:bg-[#2B221D]/75 pointer-events-none flex flex-col justify-start p-1.5"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#78350F] dark:text-amber-200 px-1">
                <span>Tổ Đức Lưu Quang</span>
                <span>Gian Giữa · Hương Án Chính (Đời -1)</span>
                <span>Tôn Công Kế Thừa</span>
              </div>
            </div>

            <div
              aria-hidden="true"
              style={{ gridColumn: '2 / 9', gridRow: '5 / 7' }}
              className="rounded-md border border-[#9A3412]/35 bg-[#C27D63]/20 dark:bg-[#44281E]/45 pointer-events-none flex items-start justify-center pt-3"
            >
              <span className="text-[10px] font-semibold text-[#7C2D12] dark:text-amber-300/90">
                Sân Gạch Đỏ Từ Đường &amp; Lối Vào Tiền Tế
              </span>
            </div>

            {/* 18 Interactive Coordinate Slots Positioned by Exact CSS Grid Row/Column */}
            {slots.map((slot) => {
              const itemsHere = offeringsBySlot.get(slot.id) || [];
              const primaryItem = itemsHere[0];
              const isInspected = inspectedSlotId === slot.id;
              const isSelectedTarget = selectedTargetSlotId === slot.id;
              const isCompatible = effectiveCompatibilityItem
                ? isSlotCompatibleWithItem(effectiveCompatibilityItem, slot)
                : true;
              const hasPending = itemsHere.some(
                (i) => i.status === 'pending_treasurer_check'
              );
              const canInstantPlaceFromInventory =
                Boolean(activeInventoryItem && onPlaceInventoryAtSlot && isCompatible);

              return (
                <button
                  key={slot.id}
                  type="button"
                  data-testid={`grid-slot-${slot.id}`}
                  data-coordinate={slot.coordinateCode}
                  style={{
                    gridRow: slot.gridRow,
                    gridColumn: slot.gridCol,
                  }}
                  aria-label={`Tọa độ ${slot.coordinateCode}: ${slot.label} (${itemsHere.length} vật phẩm)`}
                  onClick={() => {
                    onSelectSlot(slot);
                    if (canInstantPlaceFromInventory && onPlaceInventoryAtSlot) {
                      onPlaceInventoryAtSlot(slot);
                    }
                  }}
                  className={`relative z-10 min-h-[58px] rounded-md px-1 py-1 flex flex-col items-center justify-center gap-0.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B] ${
                    canInstantPlaceFromInventory
                      ? 'bg-amber-50 dark:bg-amber-950/75 border-2 border-[#991B1B] dark:border-amber-400 shadow-sm hover:scale-[1.04] cursor-pointer'
                      : isSelectedTarget
                      ? 'bg-[#991B1B]/15 dark:bg-red-950/60 border-2 border-[#991B1B] dark:border-red-400 shadow-sm'
                      : isInspected
                      ? 'bg-amber-100/95 dark:bg-amber-950/85 border-2 border-amber-700 dark:border-amber-400'
                      : isCompatible
                      ? 'bg-white/95 dark:bg-[#1E1B18]/95 border border-amber-800/45 dark:border-amber-500/40 hover:border-[#991B1B]'
                      : 'bg-stone-200/65 dark:bg-stone-900/55 border border-stone-400/35 opacity-50'
                  } ${hasPending ? 'border-dashed' : ''}`}
                >
                  <span className="text-[9px] font-mono-tabular leading-none text-stone-500 dark:text-stone-400">
                    {slot.coordinateCode}
                  </span>

                  {primaryItem ? (
                    <div className="flex items-center justify-center">
                      <OfferingSvgVisual
                        kind={primaryItem.visualKind}
                        size={elderMode ? 32 : 26}
                        reducedMotion={reducedMotion}
                      />
                      {itemsHere.length > 1 && (
                        <span className="text-[10px] font-mono-tabular font-bold text-[#991B1B] dark:text-amber-300">
                          ×{itemsHere.length}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] font-mono-tabular font-semibold text-stone-800 dark:text-stone-200">
                      {slot.shortCode}
                    </span>
                  )}

                  <span className="text-[9px] leading-tight font-medium text-stone-600 dark:text-stone-300 truncate max-w-full">
                    {primaryItem
                      ? `${slot.shortCode}${canInstantPlaceFromInventory ? ' · Đặt' : hasPending ? ' · Chờ' : ''}`
                      : canInstantPlaceFromInventory
                      ? 'Đặt tại đây'
                      : 'Trống'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Coordinate Legend Strip */}
      <div className="px-4 py-2.5 border-t border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-600 dark:text-stone-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
            <span>Tọa độ: H(Hàng 1–6) - C(Cột 1–9)</span>
          </span>
          <span>Viền đỏ: Vị trí đang chọn đặt</span>
          <span>Viền nét đứt: Chờ thủ quỹ đối soát</span>
        </div>
        <span className="font-mono-tabular">
          Tổng vị trí chỉ định: {slots.length} ô
        </span>
      </div>
    </div>
  );
};
