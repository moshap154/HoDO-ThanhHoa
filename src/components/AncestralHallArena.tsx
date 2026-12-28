import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coins,
  ExternalLink,
  Flame,
  Info,
  Landmark,
  MapPin,
  PackagePlus,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { VirtualShop } from './VirtualShop';
import { FamilyTreeConnections } from './FamilyTreeConnections';
import type {
  AutoOfferingRule,
  ClanEvent,
  HallPlacementSlot,
  IncenseTribute,
  MemberWallet,
  OfferingCategory,
  OfferingItem,
  OfferingPaymentMethod,
  PlacedHallOffering,
  PersonRecord,
} from '../types/genealogy';
import {
  getEligibleSlotsForItem,
  HALL_PLACEMENT_SLOTS,
  isSlotCompatibleWithItem,
  OFFERING_CATALOG,
} from '../utils/ancestralHallOfferings';
import { AncestralHall3DView } from './AncestralHall3DView';
import { OfferingSvgVisual } from './OfferingVisual';
import { WalletAnalyticsChart } from './WalletAnalyticsChart';
import { CoupletsDisplay } from './CoupletsDisplay';
import { PaymentMockOverlay } from './PaymentMockOverlay';
import { MockQRInterface } from './MockQRInterface';
import { confirmedCouplets, pendingCouplets, draftCouplets } from '../data/coupletsData';
import { createAccessControlMatrix, getVisiblePlacementSlots } from '../utils/accessControl';

export { OfferingSvgVisual };

interface AncestralHallArenaProps {
  wallet: MemberWallet;
  placedOfferings: PlacedHallOffering[];
  tributes?: IncenseTribute[];
  events: ClanEvent[];
  activeUserName: string;
  activeRole?: string;
  activeUnitUid?: string;
  allUnits?: any[];
  persons?: PersonRecord[];
  elderMode: boolean;
  reducedMotion: boolean;
  isOffline: boolean;
  onPlaceOffering: (params: {
    item: OfferingItem;
    slot: HallPlacementSlot;
    isAnonymous: boolean;
    dedicationNote: string;
    paymentMethod: OfferingPaymentMethod;
    eventContext?: { id: string; title: string };
  }) => { ok: boolean; message: string };
  onBuyToInventory?: (params: {
    item: OfferingItem;
    paymentMethod: Extract<OfferingPaymentMethod, 'free_ritual' | 'wallet_virtual' | 'wallet_vnd'>;
  }) => { ok: boolean; message: string; inventoryId?: string };
  onPlaceInventoryAtSlot?: (params: {
    inventoryItemId: string;
    slot: HallPlacementSlot;
    isAnonymous: boolean;
    dedicationNote: string;
    eventContext?: { id: string; title: string };
  }) => { ok: boolean; message: string };
  onTopUpWallet: (
    mode: 'virtual_merit' | 'vnd_sandbox' | 'vnd_bank_adapter',
    amount: number
  ) => { message: string; referenceCode?: string };
  onSaveAutoOfferingRule: (rule: AutoOfferingRule) => void;
  onRunAutoOfferingForCheckedEvents: (
    ruleDraft: AutoOfferingRule,
    forceReRun?: boolean
  ) => { processedCount: number; message: string };
  onInspectUnitProfile?: (unitUid: string) => void;
  onCoupletClick?: (coupletId: string) => void;
}

type ArenaTab = 'catalog' | 'connections' | 'wallet' | 'auto';
type HallViewMode = 'grid_3d' | 'svg_hall';

const CATEGORY_TABS: Array<{ id: 'all' | OfferingCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'nhang', label: 'Nhang' },
  { id: 'hoa', label: 'Hoa' },
  { id: 'den', label: 'Đèn' },
  { id: 'le_vat', label: 'Lễ vật' },
  { id: 'cong_duc', label: 'Công đức' },
];

const CATEGORY_LABEL_MAP: Record<OfferingCategory, string> = {
  nhang: 'Nhang hương',
  hoa: 'Hoa tươi',
  den: 'Đèn nến',
  le_vat: 'Lễ vật cúng',
  cong_duc: 'Vật phẩm công đức',
};

const SLOT_KIND_LABEL_MAP: Record<HallPlacementSlot['slotKind'], string> = {
  incense_burner: 'Bát hương chính',
  flower_vase: 'Lọ hoa gian thờ',
  lamp_stand: 'Đế đèn thờ',
  offering_tray: 'Mâm bồng trung tâm',
  sanctuary_pedestal: 'Bệ hạc công đức',
  courtyard_incense: 'Cây hương sân',
  branch_altar: 'Ban thờ Nhánh',
};

export const AncestralHallArena: React.FC<AncestralHallArenaProps> = ({
  wallet,
  placedOfferings,
  tributes = [],
  events,
  activeUserName,
  activeRole,
  activeUnitUid,
  allUnits,
  elderMode,
  reducedMotion,
  isOffline,
  onPlaceOffering,
  onBuyToInventory,
  onPlaceInventoryAtSlot,
  onTopUpWallet,
  onSaveAutoOfferingRule,
  onRunAutoOfferingForCheckedEvents,
  onInspectUnitProfile,
  onCoupletClick,
}) => {
  const [activeTab, setActiveTab] = useState<ArenaTab>('catalog');
  const [hallViewMode, setHallViewMode] = useState<HallViewMode>('grid_3d');
  const [categoryFilter, setCategoryFilter] = useState<'all' | OfferingCategory>('all');
  const [selectedItemId, setSelectedItemId] = useState<string>(OFFERING_CATALOG[0].id);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(HALL_PLACEMENT_SLOTS[0].id);
  const [inspectedSlotId, setInspectedSlotId] = useState<string>(HALL_PLACEMENT_SLOTS[0].id);
  const [activeInventoryId, setActiveInventoryId] = useState<string | null>(null);

  // Access control
  const accessControl = useMemo(() =>
    createAccessControlMatrix(activeRole || 'member' as any, activeUserName, activeUnitUid || '', allUnits || []),
    [activeRole, activeUserName, activeUnitUid, allUnits]
  );

  // Checkout state
  const [paymentMethod, setPaymentMethod] = useState<OfferingPaymentMethod>('free_ritual');
  const [dedicationNote, setDedicationNote] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [selectedEventIdForOffering, setSelectedEventIdForOffering] = useState<string>('');
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Couplets state
  const [coupletsDisplayMode, setCoupletsDisplayMode] = useState<'svg' | 'detailed'>('svg');
  const [expandedCouplet, setExpandedCouplet] = useState<string | null>(null);

  // Payment mock overlay state
  const [showPaymentMock, setShowPaymentMock] = useState(false);
  const [mockPaymentItem, setMockPaymentItem] = useState<OfferingItem | null>(null);
  const [mockPaymentAmount, setMockPaymentAmount] = useState(0);
  const [mockPaymentCurrency, setMockPaymentCurrency] = useState<'VND' | 'POINTS'>('VND');
  const [showQRInterface, setShowQRInterface] = useState(false);

  // Wallet top-up state
  const [bankTopUpAmount, setBankTopUpAmount] = useState<number>(500000);

  // Auto offering rule draft synced from wallet
  const [autoDraft, setAutoDraft] = useState<AutoOfferingRule>(wallet.autoOfferingRule);

  const selectedItem = useMemo(
    () => OFFERING_CATALOG.find((i) => i.id === selectedItemId) || OFFERING_CATALOG[0],
    [selectedItemId]
  );

  const eligibleSlots = useMemo(
    () => getVisiblePlacementSlots(
      getEligibleSlotsForItem(selectedItem, HALL_PLACEMENT_SLOTS),
      accessControl,
      activeUnitUid,
      allUnits
    ),
    [selectedItem, accessControl, activeUnitUid, allUnits]
  );

  const activePlacementSlot = useMemo(() => {
    const found = eligibleSlots.find((s) => s.id === selectedSlotId);
    return found || eligibleSlots[0];
  }, [eligibleSlots, selectedSlotId]);

  const inspectedSlot = useMemo(
    () =>
      HALL_PLACEMENT_SLOTS.find((s) => s.id === inspectedSlotId) ||
      HALL_PLACEMENT_SLOTS[0],
    [inspectedSlotId]
  );

  const offeringsBySlot = useMemo(() => {
    const map = new Map<string, PlacedHallOffering[]>();
    for (const pl of placedOfferings) {
      const list = map.get(pl.slotId) || [];
      list.push(pl);
      map.set(pl.slotId, list);
    }
    return map;
  }, [placedOfferings]);

  const filteredCatalog = useMemo(
    () =>
      categoryFilter === 'all'
        ? OFFERING_CATALOG
        : OFFERING_CATALOG.filter((i) => i.category === categoryFilter),
    [categoryFilter]
  );

  const autoItem = useMemo(
    () =>
      OFFERING_CATALOG.find((i) => i.id === autoDraft.offeringItemId) ||
      OFFERING_CATALOG[1],
    [autoDraft.offeringItemId]
  );

  const autoEligibleSlots = useMemo(
    () => getEligibleSlotsForItem(autoItem, HALL_PLACEMENT_SLOTS),
    [autoItem]
  );

  const handleSelectCatalogItem = (item: OfferingItem) => {
    setSelectedItemId(item.id);
    const compatible = getEligibleSlotsForItem(item, HALL_PLACEMENT_SLOTS);
    if (compatible.length > 0 && !compatible.some((s) => s.id === selectedSlotId)) {
      setSelectedSlotId(compatible[0].id);
      setInspectedSlotId(compatible[0].id);
    }
    if (item.isFreeOption) {
      setPaymentMethod('free_ritual');
    } else if (wallet.vndPrepaidBalance >= item.realValueVnd) {
      setPaymentMethod('wallet_vnd');
    } else if (wallet.virtualPointsBalance >= item.virtualMeritCost) {
      setPaymentMethod('wallet_virtual');
    } else {
      setPaymentMethod('direct_transfer_adapter');
    }
    setActionFeedback(null);
  };

  const handleClickHallSlot = (slot: HallPlacementSlot) => {
    setInspectedSlotId(slot.id);
    if (activeTab === 'catalog' && isSlotCompatibleWithItem(selectedItem, slot)) {
      setSelectedSlotId(slot.id);
    } else if (activeTab === 'auto' && isSlotCompatibleWithItem(autoItem, slot)) {
      setAutoDraft((prev) => ({ ...prev, slotId: slot.id }));
    }
  };

  const handlePlaceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlacementSlot) return;

    // Check if the linked member is deceased for offering placement
    if (activePlacementSlot.linkedUnitUid) {
      const linkedUnit = allUnits?.find(unit => unit.uid === activePlacementSlot.linkedUnitUid);
      const linkedPerson = linkedUnit ?
        (persons || []).find(person => person.unitUid === linkedUnit.uid) :
        null;

      // Only allow offering placement for deceased persons
      if (linkedPerson && !linkedPerson.deceased) {
        setActionFeedback({
          type: 'error',
          text: 'Không thể dâng lễ vật cho người đang sống. Chỉ có thể dâng lên bàn thờ cho người đã khuất.',
        });
        return;
      }
    }

    if (
      isOffline &&
      (paymentMethod === 'wallet_vnd' || paymentMethod === 'direct_transfer_adapter')
    ) {
      setActionFeedback({
        type: 'error',
        text: 'Không thực hiện giao dịch VNĐ hoặc chuyển khoản khi đang ngoại tuyến. Bạn vẫn có thể dâng Nén Hương Thành Tâm miễn phí.',
      });
      return;
    }

    const ev = selectedEventIdForOffering
      ? events.find((x) => x.id === selectedEventIdForOffering)
      : undefined;

    const result = onPlaceOffering({
      item: selectedItem,
      slot: activePlacementSlot,
      isAnonymous,
      dedicationNote,
      paymentMethod,
      eventContext: ev ? { id: ev.id, title: ev.title } : undefined,
    });

    if (result.ok) {
      setInspectedSlotId(activePlacementSlot.id);
      setDedicationNote('');
      setActionFeedback({ type: 'success', text: result.message });
    } else {
      setActionFeedback({ type: 'error', text: result.message });
    }
  };

  const handleToggleAutoEvent = (eventId: string) => {
    setAutoDraft((prev) => {
      const exists = prev.selectedEventIds.includes(eventId);
      const selectedEventIds = exists
        ? prev.selectedEventIds.filter((id) => id !== eventId)
        : [...prev.selectedEventIds, eventId];
      return { ...prev, selectedEventIds };
    });
  };

  const handleChangeAutoItem = (itemId: string) => {
    const nextItem = OFFERING_CATALOG.find((i) => i.id === itemId);
    if (!nextItem) return;
    const validSlots = getEligibleSlotsForItem(nextItem, HALL_PLACEMENT_SLOTS);
    setAutoDraft((prev) => ({
      ...prev,
      offeringItemId: itemId,
      slotId: validSlots.some((s) => s.id === prev.slotId)
        ? prev.slotId
        : validSlots[0]?.id || prev.slotId,
      paymentSource:
        prev.paymentSource === 'wallet_vnd' && nextItem.realValueVnd === 0
          ? 'wallet_virtual'
          : prev.paymentSource,
    }));
  };

  const purchasedInventory = wallet.purchasedInventory || [];
  const activeInventoryItem = useMemo(
    () => purchasedInventory.find((x) => x.id === activeInventoryId),
    [purchasedInventory, activeInventoryId]
  );

  const handleBuyIntoInventory = () => {
    if (!onBuyToInventory) return;
    if (paymentMethod === 'direct_transfer_adapter') {
      setActionFeedback({
        type: 'info',
        text: 'Chuyển khoản trực tiếp đặt thẳng vào vị trí ban thờ chờ đối soát. Dùng Điểm Công đức ảo, Ví VNĐ hoặc Miễn phí để mua vào Khay lễ vật.',
      });
      return;
    }
    if (isOffline && paymentMethod === 'wallet_vnd') {
      setActionFeedback({
        type: 'error',
        text: 'Không thực hiện giao dịch VNĐ khi đang ngoại tuyến.',
      });
      return;
    }
    const res = onBuyToInventory({
      item: selectedItem,
      paymentMethod,
    });
    if (res.ok && res.inventoryId) {
      setActiveInventoryId(res.inventoryId);
      setActionFeedback({ type: 'success', text: res.message });
    } else {
      setActionFeedback({ type: 'error', text: res.message });
    }
  };

  const handlePlaceInventoryItem = (slot: HallPlacementSlot) => {
    if (!activeInventoryItem || !onPlaceInventoryAtSlot) return;
    const ev = selectedEventIdForOffering
      ? events.find((x) => x.id === selectedEventIdForOffering)
      : undefined;
    const res = onPlaceInventoryAtSlot({
      inventoryItemId: activeInventoryItem.id,
      slot,
      isAnonymous,
      dedicationNote,
      eventContext: ev ? { id: ev.id, title: ev.title } : undefined,
    });
    if (res.ok) {
      setActiveInventoryId(null);
      setInspectedSlotId(slot.id);
      setSelectedSlotId(slot.id);
      setDedicationNote('');
      setActionFeedback({ type: 'success', text: res.message });
    } else {
      setActionFeedback({ type: 'error', text: res.message });
    }
  };

  const handleCoupletClick = (coupletId: string) => {
    setExpandedCouplet(expandedCouplet === coupletId ? null : coupletId);
    onCoupletClick?.(coupletId);
  };

  const handleToggleCoupletsDisplay = () => {
    setCoupletsDisplayMode(coupletsDisplayMode === 'svg' ? 'detailed' : 'svg');
    setExpandedCouplet(null);
  };

  const handleShowMockPayment = (item: OfferingItem, amount: number, currency: 'VND' | 'POINTS') => {
    setMockPaymentItem(item);
    setMockPaymentAmount(amount);
    setMockPaymentCurrency(currency);
    setShowPaymentMock(true);
  };

  const handleMockPaymentComplete = () => {
    // Simulate successful payment
    setActionFeedback({
      type: 'success',
      text: `Giao dịch thử nghiệm thành công! ${mockPaymentAmount.toLocaleString('vi-VN')} ${mockPaymentCurrency} đã được cộng.`
    });
  };

  const handleShowQRInterface = (item: OfferingItem, amount: number, currency: 'VND' | 'POINTS') => {
    setMockPaymentItem(item);
    setMockPaymentAmount(amount);
    setMockPaymentCurrency(currency);
    setShowQRInterface(true);
    setShowPaymentMock(false);
  };

  const handleQRPaymentComplete = () => {
    handleMockPaymentComplete();
    setShowQRInterface(false);
  };

  const inspectedOfferings = offeringsBySlot.get(inspectedSlot.id) || [];

  return (
    <section
      aria-label="Khuôn viên Nhà thờ Tổ tương tác và Ví dâng lễ"
      className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-5 sm:p-6 space-y-6"
    >
      {/* Header & Wallet Balance Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-[#991B1B] dark:text-red-400">
            <Landmark className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-stone-950 dark:text-stone-50">
              Khuôn Viên Nhà Thờ Tổ — Đặt Lễ Vật &amp; Ví Công Đức
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            Chọn nhang, hoa, đèn hoặc lễ vật đặt lên đúng tọa độ chỉ định trên sơ đồ Từ đường. Hỗ trợ Công đức ảo, Ví VNĐ nạp trước, tự động mua theo sự kiện đã đánh dấu và chuyển khoản đối soát.
          </p>

          {/* Virtual Points Notice */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">ĐP</span>
              </div>
              <div>
                <p className="font-medium text-blue-800 dark:text-blue-200 mb-1">
                  HỆ THỐNG ĐIỂM THÀNH TÂM ẢO
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  • Điểm ảo chỉ dùng để mua vật phẩm trong game, không có giá trị thật và không quy đổi tiền mặt
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                 • Liên kết cây gia phả và bản đồ chỉ hiển thị với quyền truy cập đã xác định
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  • Tài khoản quản trị có thể sử dụng VNĐ cho mục đích kiểm thử
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Unboxed KPI Strip (Tabular Numerals, Zero-Pill) */}
        <div className="grid grid-cols-3 gap-4 sm:gap-6 border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-md px-4 py-2.5 shrink-0">
          <div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400">
              Công đức ảo (Điểm)
            </div>
            <div
              data-testid="wallet-virtual-balance"
              className="text-sm sm:text-base font-semibold font-mono-tabular text-amber-800 dark:text-amber-300"
            >
              {wallet.virtualPointsBalance.toLocaleString('vi-VN')} điểm
            </div>
          </div>
          <div className="border-l border-stone-200 dark:border-stone-800 pl-4">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">
              Ví VNĐ trả trước
            </div>
            <div
              data-testid="wallet-vnd-balance"
              className="text-sm sm:text-base font-semibold font-mono-tabular text-emerald-800 dark:text-emerald-300"
            >
              {wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ
            </div>
          </div>
          <div className="border-l border-stone-200 dark:border-stone-800 pl-4">
            <div className="text-[11px] text-stone-500 dark:text-stone-400">
              Lễ vật đang bày
            </div>
            <div
              data-testid="hall-placed-count"
              className="text-sm sm:text-base font-semibold font-mono-tabular text-stone-900 dark:text-stone-100"
            >
              {placedOfferings.length} vật phẩm
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT: Interactive Architectural Scene of Nhà Thờ Tổ */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Scene Switcher: AncestralHall3DView (CSS Grid) vs SVG Panorama */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Chế độ hiển thị Nhà thờ Tổ"
              className="inline-flex p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1"
            >
              <button
                type="button"
                data-testid="hall-mode-grid-3d"
                onClick={() => setHallViewMode('grid_3d')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  hallViewMode === 'grid_3d'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Mặt bằng CSS Grid (3D / 2D)
              </button>
              <button
                type="button"
                data-testid="hall-mode-svg"
                onClick={() => setHallViewMode('svg_hall')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                  hallViewMode === 'svg_hall'
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                Toàn cảnh SVG Từ đường
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleCoupletsDisplay}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                coupletsDisplayMode === 'detailed'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-300 dark:hover:bg-stone-700'
              }`}
              title="Chuyển đổi hiển thị câu đối"
            >
              <Info className="w-3 h-3" />
              Câu đối {coupletsDisplayMode === 'detailed' ? '(Chi tiết)' : '(SVG)'}
            </button>

            {purchasedInventory.length > 0 && (
              <span className="text-xs font-medium text-[#991B1B] dark:text-amber-300 font-mono-tabular">
                Khay lễ vật chờ đặt: {purchasedInventory.length} món
              </span>
            )}
          </div>

          {hallViewMode === 'grid_3d' ? (
            <AncestralHall3DView
              slots={HALL_PLACEMENT_SLOTS}
              offeringsBySlot={offeringsBySlot}
              inspectedSlotId={inspectedSlot.id}
              selectedTargetSlotId={
                activeTab === 'catalog'
                  ? activePlacementSlot?.id
                  : activeTab === 'auto'
                  ? autoDraft.slotId
                  : undefined
              }
              activeOfferingItem={
                activeTab === 'catalog'
                  ? selectedItem
                  : activeTab === 'auto'
                  ? autoItem
                  : undefined
              }
              activeInventoryItem={activeInventoryItem}
              catalog={OFFERING_CATALOG}
              elderMode={elderMode}
              reducedMotion={reducedMotion}
              onSelectSlot={handleClickHallSlot}
              onPlaceInventoryAtSlot={handlePlaceInventoryItem}
            />
          ) : (
          <div
            data-testid="ancestral-hall-scene"
            className="relative w-full aspect-[16/11] min-h-[400px] sm:min-h-[450px] rounded-lg border border-stone-300 dark:border-stone-700 overflow-hidden bg-gradient-to-b from-[#EFE6D5] via-[#F7F1E5] to-[#DFCBB2] dark:from-[#211A16] dark:via-[#2A201B] dark:to-[#1C1613] select-none"
          >
            {/* Architectural SVG Layer: Roof eaves, Hoành phi, Câu đối, Altars & Red Brick Courtyard */}
            <svg
              viewBox="0 0 800 550"
              className="absolute inset-0 w-full h-full pointer-events-none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {/* Tile roof header */}
              <path
                d="M0 0 H800 V54 Q400 38 0 54 Z"
                className="fill-[#6B1D1D] dark:fill-[#4B1313]"
              />
              <path
                d="M36 52 H764"
                stroke="#D97706"
                strokeWidth="2.5"
                opacity="0.75"
              />

              {/* Hoành phi ĐỖ TỘC TỪ ĐƯỜNG */}
              <rect
                x="275"
                y="14"
                width="250"
                height="34"
                rx="3"
                fill="#7F1D1D"
                stroke="#F59E0B"
                strokeWidth="2"
              />
              <text
                x="400"
                y="36"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="16"
                fontWeight="700"
                fontFamily="serif"
                letterSpacing="2"
              >
                ĐỖ TỘC TỪ ĐƯỜNG
              </text>

              {/* Tả / Hữu Vu side wing wooden partitions */}
              <rect
                x="16"
                y="72"
                width="148"
                height="332"
                rx="6"
                className="fill-[#E7D8C3]/80 dark:fill-[#332720]/85 stroke-[#B45309]/40"
                strokeWidth="1.5"
              />
              <rect
                x="636"
                y="72"
                width="148"
                height="332"
                rx="6"
                className="fill-[#E7D8C3]/80 dark:fill-[#332720]/85 stroke-[#B45309]/40"
                strokeWidth="1.5"
              />

              {/* Central Sanctuary Floor */}
              <rect
                x="176"
                y="68"
                width="448"
                height="276"
                rx="6"
                className="fill-[#FBF6EE]/85 dark:fill-[#2B221D]/90 stroke-[#92400E]/45"
                strokeWidth="1.8"
              />

              {/* Câu đối vertical boards - clickable */}
              <g
                className="cursor-pointer hover:opacity-80 transition-opacity"
                onClick={handleToggleCoupletsDisplay}
              >
                <rect x="190" y="92" width="22" height="145" rx="2" fill="#7F1D1D" stroke="#D97706" strokeWidth="1" />
                <rect x="588" y="92" width="22" height="145" rx="2" fill="#7F1D1D" stroke="#D97706" strokeWidth="1" />
                <text x="201" y="164" textAnchor="middle" fill="#FDE68A" fontSize="9" fontWeight="600" transform="rotate(-90 201 164)">
                  TỔ ĐỨC LƯU QUANG
                </text>
                <text x="599" y="164" textAnchor="middle" fill="#FDE68A" fontSize="9" fontWeight="600" transform="rotate(90 599 164)">
                  TÔN CÔNG KẾ THỪA
                </text>
                {/* Click indicator */}
                <circle cx="400" cy="115" r="3" fill="#FDE68A" opacity="0.8">
                  <animate attributeName="opacity" values="0.8;0.3;0.8" dur="2s" repeatCount="indefinite" />
                </circle>
              </g>

              {/* Thượng Tổ Altar Table (Đời -2) */}
              <rect
                x="292"
                y="74"
                width="216"
                height="62"
                rx="4"
                className="fill-[#854D0E]/20 dark:fill-[#78350F]/45 stroke-[#92400E]/60"
                strokeWidth="1.5"
              />
              <text
                x="400"
                y="68"
                textAnchor="middle"
                className="fill-[#78350F] dark:fill-[#FDE68A]"
                fontSize="10.5"
                fontWeight="700"
              >
                HẬU CUNG · KHỞI TỔ (ĐỜI -2)
              </text>

              {/* Gian giữa Main Altar Table (Cao Cao Tổ Đời -1) */}
              <rect
                x="230"
                y="176"
                width="340"
                height="156"
                rx="5"
                className="fill-[#92400E]/15 dark:fill-[#78350F]/35 stroke-[#92400E]/55"
                strokeWidth="1.5"
              />
              <text
                x="400"
                y="168"
                textAnchor="middle"
                className="fill-[#78350F] dark:fill-[#FDE68A]"
                fontSize="10.5"
                fontWeight="700"
              >
                HƯƠNG ÁN CHÍNH · CAO CAO TỔ (ĐỜI -1)
              </text>

              {/* Red brick courtyard */}
              <rect
                x="16"
                y="376"
                width="768"
                height="158"
                rx="8"
                className="fill-[#C27D63]/25 dark:fill-[#44281E]/55 stroke-[#9A3412]/35"
                strokeWidth="1.5"
              />
              <text
                x="400"
                y="518"
                textAnchor="middle"
                className="fill-[#7C2D12] dark:fill-[#FDBA74]"
                fontSize="11"
                fontWeight="600"
              >
                SÂN GẠCH ĐỎ TỪ ĐƯỜNG &amp; HÀNG BAN THỜ 8 NHÁNH (ĐỜI 1)
              </text>
            </svg>

            {/* Zone labels for Wing 1-4 & 5-8 */}
            <div className="absolute left-3 top-[14%] text-[10px] font-semibold text-stone-700 dark:text-amber-200 pointer-events-none">
              Tả Vu · Nhánh 1–4
            </div>
            <div className="absolute right-3 top-[14%] text-[10px] font-semibold text-stone-700 dark:text-amber-200 pointer-events-none">
              Hữu Vu · Nhánh 5–8
            </div>

            {/* 18 Interactive Placement Slots */}
            {HALL_PLACEMENT_SLOTS.map((slot) => {
              const itemsHere = offeringsBySlot.get(slot.id) || [];
              const primaryItem = itemsHere[0];
              const isInspected = inspectedSlot.id === slot.id;
              const isSelectedTarget =
                (activeTab === 'catalog' && activePlacementSlot?.id === slot.id) ||
                (activeTab === 'auto' && autoDraft.slotId === slot.id);
              const isCompatible =
                activeTab === 'catalog'
                  ? isSlotCompatibleWithItem(selectedItem, slot)
                  : activeTab === 'auto'
                  ? isSlotCompatibleWithItem(autoItem, slot)
                  : true;
              const hasPending = itemsHere.some(
                (i) => i.status === 'pending_treasurer_check'
              );

              return (
                <button
                  key={slot.id}
                  type="button"
                  data-testid={`hall-slot-${slot.id}`}
                  aria-label={`Vị trí ${slot.label} (${itemsHere.length} vật phẩm)`}
                  onClick={() => handleClickHallSlot(slot)}
                  style={{
                    left: `${slot.xPercent}%`,
                    top: `${slot.yPercent}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[46px] min-h-[44px] px-1.5 py-1 rounded-md flex flex-col items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#991B1B] ${
                    isSelectedTarget
                      ? 'bg-[#991B1B]/15 dark:bg-red-900/40 border-2 border-[#991B1B] dark:border-red-400 shadow-sm z-20 scale-105'
                      : isInspected
                      ? 'bg-amber-100/90 dark:bg-amber-950/80 border-2 border-amber-700 dark:border-amber-400 z-20'
                      : isCompatible
                      ? 'bg-[#FBF9F5]/90 dark:bg-[#1E1B18]/90 border border-amber-800/45 dark:border-amber-500/45 hover:border-[#991B1B] z-10'
                      : 'bg-stone-200/60 dark:bg-stone-900/60 border border-stone-400/35 opacity-55 z-0'
                  } ${hasPending ? 'border-dashed' : ''}`}
                >
                  {primaryItem ? (
                    <div className="relative flex items-center justify-center">
                      <OfferingSvgVisual
                        kind={primaryItem.visualKind}
                        size={elderMode ? 36 : 30}
                        reducedMotion={reducedMotion}
                      />
                      {itemsHere.length > 1 && (
                        <span className="ml-0.5 text-[10px] font-mono-tabular font-bold text-[#991B1B] dark:text-amber-300">
                          ×{itemsHere.length}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] font-mono-tabular font-semibold text-stone-700 dark:text-stone-300">
                      {slot.shortCode}
                    </span>
                  )}
                  <span className="text-[9px] leading-none font-medium text-stone-700 dark:text-stone-300 whitespace-nowrap">
                    {slot.shortCode}
                    {hasPending ? ' · Chờ' : ''}
                  </span>
                </button>
              );
            })}
          </div>
          )}

          {/* Purchased Inventory Tray for Direct Coordinate Placement */}
          {purchasedInventory.length > 0 && (
            <div
              data-testid="purchased-inventory-tray"
              className="border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/25 rounded-md p-3.5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                  Khay lễ vật đã mua ({purchasedInventory.length}) — Chọn 1 món rồi bấm ô tọa độ trên sơ đồ để đặt
                </span>
                {activeInventoryItem && (
                  <button
                    type="button"
                    onClick={() => setActiveInventoryId(null)}
                    className="text-[11px] text-stone-600 dark:text-stone-300 underline"
                  >
                    Bỏ chọn
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {purchasedInventory.map((inv) => {
                  const selected = inv.id === activeInventoryId;
                  return (
                    <button
                      key={inv.id}
                      type="button"
                      data-testid={`inventory-item-${inv.id}`}
                      onClick={() =>
                        setActiveInventoryId(selected ? null : inv.id)
                      }
                      className={`px-2.5 py-1.5 rounded border text-xs flex items-center gap-2 transition-colors ${
                        selected
                          ? 'border-[#991B1B] bg-white dark:bg-stone-900 ring-1 ring-[#991B1B] font-semibold'
                          : 'border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-stone-900/70 hover:border-amber-700'
                      }`}
                    >
                      <OfferingSvgVisual
                        kind={inv.visualKind}
                        size={22}
                        reducedMotion={reducedMotion}
                      />
                      <span>{inv.itemName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Slot Inspector Panel beneath Scene */}
          <div
            data-testid="inspected-slot-panel"
            className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-md p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 pb-2.5">
              <div>
                <div className="text-xs text-stone-500 dark:text-stone-400">
                  Tọa độ <span className="font-mono-tabular font-semibold">{inspectedSlot.coordinateCode}</span> · {inspectedSlot.zoneLabel} · {SLOT_KIND_LABEL_MAP[inspectedSlot.slotKind]}
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#991B1B] dark:text-red-400 shrink-0" aria-hidden="true" />
                  <span>{inspectedSlot.label}</span>
                </h3>
              </div>

              {inspectedSlot.linkedUnitUid && onInspectUnitProfile && (
                <button
                  type="button"
                  onClick={() => onInspectUnitProfile(inspectedSlot.linkedUnitUid!)}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <span>Xem hồ sơ trên phả đồ</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {inspectedOfferings.length === 0 ? (
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Vị trí này hiện đang trống. Hãy chọn vật phẩm phù hợp ở khung bên phải để đặt lễ lên đây.
              </p>
            ) : (
              <ul className="divide-y divide-stone-200/80 dark:divide-stone-800">
                {inspectedOfferings.map((pl) => (
                  <li key={pl.id} className="py-2.5 flex items-start gap-3">
                    <div className="shrink-0 p-1.5 rounded border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900">
                      <OfferingSvgVisual
                        kind={pl.visualKind}
                        size={32}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {pl.itemName}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            pl.status === 'displayed_on_altar'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {pl.status === 'displayed_on_altar'
                            ? 'Đang bày trên ban'
                            : `Chờ thủ quỹ đối soát (${pl.referenceCode || ''})`}
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 dark:text-stone-300">
                        “{pl.dedicationNote}”
                      </p>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 font-mono-tabular">
                        {pl.isAnonymous ? 'Con cháu ẩn danh' : pl.donorName}
                        {' · '}
                        {pl.amountPaidVnd > 0
                          ? `${pl.amountPaidVnd.toLocaleString('vi-VN')} đ`
                          : pl.virtualPointsUsed > 0
                          ? `${pl.virtualPointsUsed} điểm ảo`
                          : 'Miễn phí tâm linh'}
                        {pl.eventTitle ? ` · ${pl.eventTitle}` : ''}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Couplets Display Section */}
        {coupletsDisplayMode === 'detailed' && (
          <div className="lg:col-span-7 bg-white dark:bg-stone-800 rounded-lg p-6 border border-stone-200 dark:border-stone-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
                Câu đối văn hóa Nhà thờ Tổ
              </h3>
              <button
                onClick={() => setCoupletsDisplayMode('svg')}
                className="p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-md transition-colors"
                title="Quay lại hiển thị SVG"
              >
                <X className="w-4 h-4 text-stone-500" />
              </button>
            </div>
            <CoupletsDisplay
              couplets={[...confirmedCouplets, ...pendingCouplets, ...draftCouplets]}
              onCoupletClick={handleCoupletClick}
              showDetails={true}
            />
          </div>
        )}

        {/* RIGHT: 3-Tab Action Console (Vật phẩm / Ví / Tự động mua) */}
        <div className="lg:col-span-5 border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-lg p-4 sm:p-5 flex flex-col gap-4">
          {/* Virtual Points Notice */}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                HỆ THỐNG ĐIỂM THÀNH TÂM ẢO - KHÔNG QUY ĐỔI TIỀN THẬT
              </span>
            </div>
          </div>
          {/* Segmented Mode Tabs */}
          <div
            role="tablist"
            aria-label="Chức năng Nhà thờ Tổ và Ví"
            className="grid grid-cols-3 gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-md"
          >
            {[
              { id: 'catalog', label: 'Vật phẩm' },
              { id: 'connections', label: 'Liên hệ' },
              { id: 'wallet', label: 'Ví & Nạp' },
              { id: 'auto', label: 'Mua tự động' },
            ].map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={activeTab === t.id}
                onClick={() => {
                  setActiveTab(t.id as ArenaTab);
                  setActionFeedback(null);
                }}
                className={`px-2.5 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                  activeTab === t.id
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-sm'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {actionFeedback && (
            <div
              role="status"
              data-testid="arena-feedback"
              className={`p-3 rounded-md border text-xs leading-relaxed ${
                actionFeedback.type === 'success'
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : actionFeedback.type === 'error'
                  ? 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200'
                  : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
              }`}
            >
              {actionFeedback.text}
            </div>
          )}

          {/* TAB 1: VIRTUAL SHOP */}
          {activeTab === 'catalog' && (
            <div className="space-y-4">
              <VirtualShop
                userId={activeUnitUid || ''}
                userName={activeUserName}
                userRole={activeRole || 'member'}
              />

              {/* Placement & Checkout Form */}
              <form
                onSubmit={handlePlaceSubmit}
                className="border-t border-stone-200 dark:border-stone-800 pt-3 space-y-3 text-xs sm:text-sm"
              >
                <div>
                  <label htmlFor="hall-slot-select" className="block font-medium mb-1">
                    Vị trí đặt chỉ định ({eligibleSlots.length} chỗ hợp lệ)
                  </label>
                  <select
                    id="hall-slot-select"
                    value={activePlacementSlot?.id || ''}
                    onChange={(e) => {
                      setSelectedSlotId(e.target.value);
                      setInspectedSlotId(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[42px]"
                  >
                    {eligibleSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        [{slot.shortCode}] {slot.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium mb-1">Hình thức thanh toán / dâng lễ</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {selectedItem.isFreeOption && (
                      <label className="flex items-center gap-2 p-2 rounded border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 cursor-pointer">
                        <input
                          type="radio"
                          name="offering-pay"
                          checked={paymentMethod === 'free_ritual'}
                          onChange={() => setPaymentMethod('free_ritual')}
                          className="accent-[#991B1B]"
                        />
                        <span>Miễn phí tâm linh (0 đ) — Đặt ngay lên ban thờ</span>
                      </label>
                    )}
                    {accessControl.canBuyWithVirtualPoints && selectedItem.virtualMeritCost > 0 && (
                      <label className="flex items-center justify-between gap-2 p-2 rounded border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 cursor-pointer">
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="offering-pay"
                            checked={paymentMethod === 'wallet_virtual'}
                            onChange={() => setPaymentMethod('wallet_virtual')}
                            className="accent-[#991B1B]"
                          />
                          <span>Ví Điểm Thành Tâm (Ảo)</span>
                        </span>
                        <span className="font-mono-tabular font-semibold text-amber-800 dark:text-amber-300">
                          {selectedItem.virtualMeritCost} điểm
                        </span>
                      </label>
                    )}
                    {accessControl.canBuyWithVnd && selectedItem.realValueVnd > 0 && (
                      <>
                        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mb-3">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse"></span>
                            <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
 THANH TOÁN THỬ NGHIỆM - KHÔNG T� TIỀN THẬT
                            </span>
                          </div>
                          <p className="text-xs text-amber-700 dark:text-amber-300">
                            Tất cả giao dịch VNĐ dưới đây là giao diện mô phỏng để kiểm thử UI. Không thực chuyển khoản.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleShowMockPayment(selectedItem, selectedItem.realValueVnd, 'VND')}
                          className="w-full flex items-center justify-between gap-2 p-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <div className="w-5 h-5 bg-emerald-500 rounded flex items-center justify-center">
                              <span className="text-white text-xs font-bold">VND</span>
                            </div>
                            <span className="font-medium">Thanh toán VND thử nghiệm</span>
                          </span>
                          <span className="font-mono-tabular font-semibold text-emerald-800 dark:text-emerald-300">
                            {selectedItem.realValueVnd.toLocaleString('vi-VN')} đ
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShowQRInterface(selectedItem, selectedItem.realValueVnd, 'VND')}
                          className="w-full flex items-center justify-between gap-2 p-3 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <div className="w-5 h-5 bg-blue-500 rounded flex items-center justify-center">
                              <span className="text-white text-xs font-bold">QR</span>
                            </div>
                            <span className="font-medium">Thanh toán QR thử nghiệm</span>
                          </span>
                          <span className="font-mono-tabular font-semibold text-blue-800 dark:text-blue-300">
                            {selectedItem.realValueVnd.toLocaleString('vi-VN')} đ
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="offering-event-link" className="block font-medium mb-1">
                      Gắn với dịp lễ (tùy chọn)
                    </label>
                    <select
                      id="offering-event-link"
                      value={selectedEventIdForOffering}
                      onChange={(e) => setSelectedEventIdForOffering(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
                    >
                      <option value="">Dâng lễ thường nhật</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="offering-note" className="block font-medium mb-1">
                      Lời khấn / Tri ân
                    </label>
                    <input
                      id="offering-note"
                      type="text"
                      value={dedicationNote}
                      onChange={(e) => setDedicationNote(e.target.value)}
                      placeholder="Con cháu thành kính dâng..."
                      className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="w-4 h-4 accent-[#991B1B]"
                  />
                  <span>Ẩn tên người dâng trên bảng chú thích ({activeUserName})</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="submit"
                    data-testid="place-offering-submit"
                    className="flex-1 px-4 py-2.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium min-h-[44px] flex items-center justify-center gap-2"
                  >
                    <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      Mua &amp; Đặt tại [{activePlacementSlot?.coordinateCode || ''}]
                    </span>
                  </button>
                  {onBuyToInventory && paymentMethod !== 'direct_transfer_adapter' && (
                    <button
                      type="button"
                      data-testid="buy-to-inventory-btn"
                      onClick={handleBuyIntoInventory}
                      className="px-3.5 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium text-xs min-h-[44px] flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <PackagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Mua vào Khay lễ vật</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}


          {/* TAB 3: MEMBER WALLET & HONEST TOP-UP */}
          {activeTab === 'wallet' && (
            <div className="space-y-4 flex-1 flex flex-col text-xs sm:text-sm">
              <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 rounded-md p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                    <span>Số dư Ví Thành Viên ({wallet.ownerName})</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1 font-mono-tabular">
                  <div className="p-2.5 rounded bg-[#FBF9F5] dark:bg-[#141210] border border-stone-200 dark:border-stone-800">
                    <div className="text-[11px] text-stone-500">Điểm Thành Tâm (Ảo)</div>
                    <div className="text-base font-bold text-amber-800 dark:text-amber-300">
                      {wallet.virtualPointsBalance.toLocaleString('vi-VN')} điểm
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FBF9F5] dark:bg-[#141210] border border-stone-200 dark:border-stone-800">
                    <div className="text-[11px] text-stone-500">Ví VNĐ Trả Trước</div>
                    <div className="text-base font-bold text-emerald-800 dark:text-emerald-300">
                      {wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ
                    </div>
                  </div>
                </div>
                {wallet.vndPendingBankTopup > 0 && (
                  <div className="text-xs text-amber-800 dark:text-amber-300 font-mono-tabular pt-1">
                    Chờ đối soát ngân hàng: {wallet.vndPendingBankTopup.toLocaleString('vi-VN')} đ (chỉ cộng sau khi thủ quỹ/webhook xác nhận).
                  </div>
                )}
              </div>

              {/* Top-up Actions */}
              <div className="space-y-2.5 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 rounded-md p-3.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span>Nạp Ví Điểm Ảo / Sandbox / Chuyển khoản</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="topup-virtual-btn"
                    onClick={() => {
                      const res = onTopUpWallet('virtual_merit', 200);
                      setActionFeedback({ type: 'success', text: res.message });
                    }}
                    className="px-3 py-2 rounded border border-amber-700/40 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100/70 text-amber-950 dark:text-amber-200 font-medium text-xs min-h-[40px]"
                  >
                    +200 Điểm Thành Tâm (Ảo)
                  </button>
                  <button
                    type="button"
                    data-testid="topup-sandbox-btn"
                    disabled={isOffline}
                    onClick={() => {
                      const res = onTopUpWallet('vnd_sandbox', 500000);
                      setActionFeedback({ type: 'info', text: res.message });
                    }}
                    className="px-3 py-2 rounded border border-emerald-700/40 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 text-emerald-950 dark:text-emerald-200 font-medium text-xs min-h-[40px] disabled:opacity-45"
                  >
                    Nạp thử Sandbox +500.000 đ
                  </button>
                </div>

                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
                  <div className="flex items-start gap-1.5 text-[11px] text-stone-600 dark:text-stone-400">
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      Nút <strong>Nạp thử Sandbox</strong> chỉ dùng để kiểm thử luồng trừ ví và tự động mua trên trình duyệt. Khi nạp tiền thật cần tạo mã chuyển khoản và chờ thủ quỹ/webhook đối soát.
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <label className="sr-only" htmlFor="bank-topup-amount">Số tiền nạp chuyển khoản</label>
                    <select
                      id="bank-topup-amount"
                      value={bankTopUpAmount}
                      onChange={(e) => setBankTopUpAmount(Number(e.target.value))}
                      className="px-2.5 py-2 rounded border border-stone-300 dark:border-stone-700 bg-[#FBF9F5] dark:bg-stone-950 font-mono-tabular text-xs min-h-[38px]"
                    >
                      <option value={200000}>200.000 đ</option>
                      <option value={500000}>500.000 đ</option>
                      <option value={1000000}>1.000.000 đ</option>
                    </select>
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => {
                        const res = onTopUpWallet('vnd_bank_adapter', bankTopUpAmount);
                        setActionFeedback({ type: 'info', text: res.message });
                      }}
                      className="flex-1 px-3 py-2 rounded bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 font-medium text-xs min-h-[38px] disabled:opacity-45"
                    >
                      Tạo mã nạp chuyển khoản ngân hàng
                    </button>
                  </div>
                </div>
              </div>

              {/* Compact D3 Bar Chart in Hall Wallet Tab */}
              <WalletAnalyticsChart
                wallet={wallet}
                placedOfferings={placedOfferings}
                tributes={tributes}
                compact
                reducedMotion={reducedMotion}
              />

              {/* Wallet Transactions Ledger */}
              <div className="space-y-2">
                <h4 className="font-semibold text-xs text-stone-700 dark:text-stone-300">
                  Lịch sử giao dịch Ví ({wallet.transactions.length})
                </h4>
                <div className="max-h-[210px] overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 rounded-md px-3">
                  {wallet.transactions.map((tx) => (
                    <div key={tx.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-stone-900 dark:text-stone-100">
                          {tx.summary}
                        </div>
                        <div className="text-[11px] text-stone-500 font-mono-tabular">
                          {new Date(tx.createdAt).toLocaleString('vi-VN')}
                          {tx.referenceCode ? ` · ${tx.referenceCode}` : ''}
                          {tx.status === 'awaiting_reconciliation' ? ' · Chờ đối soát' : ''}
                        </div>
                      </div>
                      <div className="font-mono-tabular font-semibold whitespace-nowrap shrink-0 text-right">
                        {tx.vndDelta !== 0 && (
                          <div className={tx.vndDelta > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#991B1B] dark:text-red-400'}>
                            {tx.vndDelta > 0 ? '+' : ''}
                            {tx.vndDelta.toLocaleString('vi-VN')} đ
                          </div>
                        )}
                        {tx.virtualPointsDelta !== 0 && (
                          <div className={tx.virtualPointsDelta > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-[#991B1B] dark:text-red-400'}>
                            {tx.virtualPointsDelta > 0 ? '+' : ''}
                            {tx.virtualPointsDelta} điểm
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AUTO-PURCHASE FOR CHECKED EVENTS */}
          {activeTab === 'auto' && (
            <div className="space-y-4 flex-1 flex flex-col text-xs sm:text-sm">
              <label className="flex items-center justify-between gap-3 p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 cursor-pointer">
                <span className="font-semibold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                  <span>Bật tự động mua lễ vật từ Ví cho sự kiện đã chọn</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoDraft.enabled}
                  onChange={(e) =>
                    setAutoDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#991B1B]"
                />
              </label>

              {/* Explicit Event Checklist with Checkboxes */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs flex items-center gap-1.5">
                    <CalendarCheck className="w-4 h-4 text-stone-500" aria-hidden="true" />
                    <span>
                      Đánh dấu chọn các sự kiện tự động mua ({autoDraft.selectedEventIds.length}/{events.length})
                    </span>
                  </span>
                </div>
                <div className="space-y-1.5 max-h-[185px] overflow-y-auto pr-0.5">
                  {events.map((ev) => {
                    const checked = autoDraft.selectedEventIds.includes(ev.id);
                    const alreadyTriggered =
                      wallet.autoOfferingRule.lastTriggeredEventIds.includes(ev.id);
                    return (
                      <label
                        key={ev.id}
                        data-testid={`auto-event-check-${ev.id}`}
                        className={`flex items-start gap-2.5 p-2.5 rounded-md border cursor-pointer transition-colors ${
                          checked
                            ? 'border-[#991B1B]/60 bg-white dark:bg-stone-900'
                            : 'border-stone-200 dark:border-stone-800 bg-white/60 dark:bg-stone-900/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleAutoEvent(ev.id)}
                          className="w-4 h-4 mt-0.5 accent-[#991B1B] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-stone-900 dark:text-stone-100">
                            {ev.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-stone-400">
                            {ev.originalDateText} · {ev.branchScope}
                            {alreadyTriggered ? ' · Đã mua tự động 1 lượt' : ''}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Auto-buy Offering Item, Designated Slot & Payment Wallet */}
              <div className="grid grid-cols-1 gap-2.5 border-t border-stone-200 dark:border-stone-800 pt-3">
                <div>
                  <label htmlFor="auto-offering-item" className="block text-xs font-medium mb-1">
                    Vật phẩm tự động mua
                  </label>
                  <select
                    id="auto-offering-item"
                    value={autoDraft.offeringItemId}
                    onChange={(e) => handleChangeAutoItem(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[40px]"
                  >
                    {OFFERING_CATALOG.filter((i) => !i.isFreeOption).map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.virtualMeritCost} điểm | {item.realValueVnd.toLocaleString('vi-VN')} đ)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="auto-slot-select" className="block text-xs font-medium mb-1">
                    Vị trí đặt trong Nhà thờ Tổ
                  </label>
                  <select
                    id="auto-slot-select"
                    value={autoDraft.slotId}
                    onChange={(e) => {
                      setAutoDraft((prev) => ({ ...prev, slotId: e.target.value }));
                      setInspectedSlotId(e.target.value);
                    }}
                    className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[40px]"
                  >
                    {autoEligibleSlots.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        [{slot.shortCode}] {slot.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="auto-payment-source" className="block text-xs font-medium mb-1">
                      Trừ từ Ví
                    </label>
                    <select
                      id="auto-payment-source"
                      value={autoDraft.paymentSource}
                      onChange={(e) =>
                        setAutoDraft((prev) => ({
                          ...prev,
                          paymentSource: e.target.value as 'wallet_virtual' | 'wallet_vnd',
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[40px]"
                    >
                      <option value="wallet_virtual">
                        Ví Điểm Ảo ({wallet.virtualPointsBalance} điểm)
                      </option>
                      <option value="wallet_vnd">
                        Ví VNĐ ({wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="auto-trigger-days" className="block text-xs font-medium mb-1">
                      Tự mua trước lễ
                    </label>
                    <select
                      id="auto-trigger-days"
                      value={autoDraft.triggerDaysBefore}
                      onChange={(e) =>
                        setAutoDraft((prev) => ({
                          ...prev,
                          triggerDaysBefore: Number(e.target.value),
                        }))
                      }
                      className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[40px]"
                    >
                      <option value={0}>Đúng ngày lễ</option>
                      <option value={1}>Trước 1 ngày</option>
                      <option value={3}>Trước 3 ngày</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="auto-dedication" className="block text-xs font-medium mb-1">
                    Mẫu lời khấn tự động
                  </label>
                  <input
                    id="auto-dedication"
                    type="text"
                    value={autoDraft.dedicationTemplate}
                    onChange={(e) =>
                      setAutoDraft((prev) => ({
                        ...prev,
                        dedicationTemplate: e.target.value,
                      }))
                    }
                    className="w-full px-2.5 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 min-h-[38px]"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  data-testid="save-auto-rule-btn"
                  onClick={() => {
                    onSaveAutoOfferingRule(autoDraft);
                    setActionFeedback({
                      type: 'success',
                      text: `Đã lưu danh sách ${autoDraft.selectedEventIds.length} sự kiện tự động mua "${autoItem.name}".`,
                    });
                  }}
                  className="px-3.5 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium text-xs min-h-[42px] flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Lưu lựa chọn</span>
                </button>
                <button
                  type="button"
                  data-testid="run-auto-events-btn"
                  disabled={isOffline && autoDraft.paymentSource === 'wallet_vnd'}
                  onClick={() => {
                    const res = onRunAutoOfferingForCheckedEvents(autoDraft, false);
                    setActionFeedback({
                      type: res.processedCount > 0 ? 'success' : 'info',
                      text: res.message,
                    });
                    if (res.processedCount > 0) {
                      setInspectedSlotId(autoDraft.slotId);
                    }
                  }}
                  className="flex-1 px-3.5 py-2.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium text-xs min-h-[42px] disabled:opacity-45 flex items-center justify-center gap-1.5"
                >
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Kích hoạt mua tự động cho sự kiện đã chọn</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Mock Overlay */}
      {showPaymentMock && mockPaymentItem && (
        <PaymentMockOverlay
          item={mockPaymentItem}
          amount={mockPaymentAmount}
          currency={mockPaymentCurrency}
          onClose={() => setShowPaymentMock(false)}
          onMockPayment={handleMockPaymentComplete}
        />
      )}

      {/* Mock QR Interface */}
      {showQRInterface && mockPaymentItem && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-stone-950 dark:text-stone-50">
                Thanh toán QR Mô Phỏng
              </h3>
              <button
                onClick={() => setShowQRInterface(false)}
                className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors"
              >
                <X className="w-5 h-5 text-stone-500" />
              </button>
            </div>
            <MockQRInterface
              item={mockPaymentItem}
              amount={mockPaymentAmount}
              currency={mockPaymentCurrency}
              onPaymentComplete={handleQRPaymentComplete}
            />
          </div>
        </div>
      )}
    </section>
  );
};
