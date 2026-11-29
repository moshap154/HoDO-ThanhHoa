import type {
  ClanEvent,
  FundContribution,
  HallPlacementSlot,
  MemberWallet,
  OfferingItem,
  OfferingPaymentMethod,
  PlacedHallOffering,
  PurchasedInventoryItem,
  WalletTransaction,
} from '../types/genealogy';

export const OFFERING_CATALOG: OfferingItem[] = [
  {
    id: 'off_nhang_tam_linh',
    name: 'Nén Hương Thành Tâm',
    category: 'nhang',
    visualKind: 'incense_single',
    shortDesc: 'Thắp 1 nén hương thơm dâng lên bàn thờ tổ tiên (miễn phí).',
    virtueMeaning: 'Kết nối tâm linh thành kính cho con cháu ở xa.',
    virtualMeritCost: 0,
    realValueVnd: 0,
    durationHours: 24,
    allowedSlotKinds: ['incense_burner', 'courtyard_incense', 'branch_altar'],
    isFreeOption: true,
  },
  {
    id: 'off_bo_nhang_tram',
    name: 'Bó Nhang Trầm Bắc Bộ',
    category: 'nhang',
    visualKind: 'incense_bundle',
    shortDesc: 'Ba nén trầm hương thơm dịu, giữ khói ấm gian thờ suốt 3 ngày.',
    virtueMeaning: 'Tưởng nhớ công đức Khởi Tổ Tự Huy Uyển & Cao Cao Tổ.',
    virtualMeritCost: 50,
    realValueVnd: 20000,
    durationHours: 72,
    allowedSlotKinds: ['incense_burner', 'courtyard_incense', 'branch_altar'],
  },
  {
    id: 'off_cap_den_dau',
    name: 'Cặp Đèn Dầu Thờ Cổ',
    category: 'den',
    visualKind: 'oil_lamp',
    shortDesc: 'Thắp sáng đôi đèn dầu đồng bên tả/hữu bàn thờ chính.',
    virtueMeaning: 'Ánh sáng soi đường, giữ ấm hương hỏa truyền đời.',
    virtualMeritCost: 80,
    realValueVnd: 50000,
    durationHours: 72,
    allowedSlotKinds: ['lamp_stand', 'branch_altar'],
  },
  {
    id: 'off_doi_nen_sen',
    name: 'Đôi Nến Sen Vàng',
    category: 'den',
    visualKind: 'wax_candles',
    shortDesc: 'Đôi nến tạo hình hoa sen đặt trang nghiêm trên đế đèn.',
    virtueMeaning: 'Cầu bình an, sáng suốt và hiếu thuận trong gia đạo.',
    virtualMeritCost: 120,
    realValueVnd: 80000,
    durationHours: 120,
    allowedSlotKinds: ['lamp_stand', 'branch_altar'],
  },
  {
    id: 'off_hoa_cuc_vang',
    name: 'Bình Hoa Cúc Vàng Tiến Tổ',
    category: 'hoa',
    visualKind: 'chrysanthemum_vase',
    shortDesc: 'Bình hoa cúc vàng tươi đặt lọ hoa tả/hữu gian thờ.',
    virtueMeaning: 'Biểu trưng cho lòng hiếu thảo và sự trường tồn của dòng tộc.',
    virtualMeritCost: 150,
    realValueVnd: 100000,
    durationHours: 120,
    allowedSlotKinds: ['flower_vase', 'branch_altar'],
  },
  {
    id: 'off_lang_hoa_sen',
    name: 'Lẵng Hoa Sen Tịnh Khiết',
    category: 'hoa',
    visualKind: 'lotus_vase',
    shortDesc: 'Hoa sen hồng thanh tịnh dâng dịp giỗ tổ, lễ lớn.',
    virtueMeaning: 'Tấm lòng thanh cao hướng về cội nguồn Tiên Tổ.',
    virtualMeritCost: 220,
    realValueVnd: 150000,
    durationHours: 168,
    allowedSlotKinds: ['flower_vase', 'branch_altar'],
  },
  {
    id: 'off_trau_cau_le',
    name: 'Đĩa Trầu Cau Cánh Phượng',
    category: 'le_vat',
    visualKind: 'betel_areca',
    shortDesc: 'Cơi trầu têm cánh phượng truyền thống miền Bắc.',
    virtueMeaning: 'Khởi đầu lễ nghi trang trọng, gắn kết tình thân họ hàng.',
    virtualMeritCost: 100,
    realValueVnd: 60000,
    durationHours: 72,
    allowedSlotKinds: ['offering_tray', 'branch_altar', 'courtyard_incense'],
  },
  {
    id: 'off_xoi_che_gio',
    name: 'Mâm Xôi Gấc & Chè Đỗ Truyền Thống',
    category: 'le_vat',
    visualKind: 'sticky_rice_sweet',
    shortDesc: 'Lễ cúng giỗ thuần Việt đặt trên mâm bồng hoặc ban thờ nhánh.',
    virtueMeaning: 'Dâng hương vị quê hương kính lên ngày kỵ các bậc tiền nhân.',
    virtualMeritCost: 250,
    realValueVnd: 200000,
    durationHours: 168,
    allowedSlotKinds: ['offering_tray', 'branch_altar'],
  },
  {
    id: 'off_mam_ngu_qua',
    name: 'Mâm Ngũ Quả Ngũ Phúc',
    category: 'le_vat',
    visualKind: 'five_fruits',
    shortDesc: 'Mâm ngũ quả đầy đặn dâng mâm bồng trung tâm Nhà thờ Tổ.',
    virtueMeaning: 'Tượng trưng cho Ngũ Phúc lâm môn, con cháu sum vầy.',
    virtualMeritCost: 320,
    realValueVnd: 300000,
    durationHours: 168,
    allowedSlotKinds: ['offering_tray', 'branch_altar'],
  },
  {
    id: 'off_hac_dong_cong_duc',
    name: 'Đôi Hạc Đồng Chầu Công Đức',
    category: 'cong_duc',
    visualKind: 'bronze_cranes',
    shortDesc: 'Vật phẩm công đức lâu dài đặt tại bệ hạc hai bên hương án chính.',
    virtueMeaning: 'Ghi danh công đức tu sửa và gìn giữ hương khỏa Từ đường.',
    virtualMeritCost: 800,
    realValueVnd: 1000000,
    durationHours: 720,
    allowedSlotKinds: ['sanctuary_pedestal'],
  },
];

export const HALL_PLACEMENT_SLOTS: HallPlacementSlot[] = [
  {
    id: 'slot_khoi_to_bat_huong',
    label: 'Bát hương chính Khởi Tổ (Đời -2)',
    zoneLabel: 'Hậu cung · Bàn thờ Thượng Tổ',
    slotKind: 'incense_burner',
    xPercent: 50,
    yPercent: 19.5,
    gridRow: 1,
    gridCol: 5,
    coordinateCode: 'H1-C5',
    linkedUnitUid: 'n_ancestor_gen_minus_2',
    shortCode: 'KT',
  },
  {
    id: 'slot_cao_cao_to_bat_huong',
    label: 'Bát hương Cao Cao Tổ (Đời -1)',
    zoneLabel: 'Gian giữa · Hương án chính',
    slotKind: 'incense_burner',
    xPercent: 50,
    yPercent: 40,
    gridRow: 3,
    gridCol: 5,
    coordinateCode: 'H3-C5',
    linkedUnitUid: 'n_clan_root',
    shortCode: 'CCT',
  },
  {
    id: 'slot_mam_bong_giua',
    label: 'Mâm bồng trung tâm Gian thờ chính',
    zoneLabel: 'Gian giữa · Hương án chính',
    slotKind: 'offering_tray',
    xPercent: 50,
    yPercent: 53.5,
    gridRow: 4,
    gridCol: 5,
    coordinateCode: 'H4-C5',
    linkedUnitUid: 'n_clan_root',
    shortCode: 'MB',
  },
  {
    id: 'slot_lo_hoa_ta',
    label: 'Lọ hoa Tả (Gian thờ chính)',
    zoneLabel: 'Gian giữa · Cánh Tả',
    slotKind: 'flower_vase',
    xPercent: 34,
    yPercent: 40,
    gridRow: 3,
    gridCol: 3,
    coordinateCode: 'H3-C3',
    shortCode: 'HT',
  },
  {
    id: 'slot_lo_hoa_huu',
    label: 'Lọ hoa Hữu (Gian thờ chính)',
    zoneLabel: 'Gian giữa · Cánh Hữu',
    slotKind: 'flower_vase',
    xPercent: 66,
    yPercent: 40,
    gridRow: 3,
    gridCol: 7,
    coordinateCode: 'H3-C7',
    shortCode: 'HH',
  },
  {
    id: 'slot_den_ta',
    label: 'Đế đèn Tả (Gian thờ chính)',
    zoneLabel: 'Gian giữa · Cánh Tả',
    slotKind: 'lamp_stand',
    xPercent: 39,
    yPercent: 51.5,
    gridRow: 4,
    gridCol: 4,
    coordinateCode: 'H4-C4',
    shortCode: 'ĐT',
  },
  {
    id: 'slot_den_huu',
    label: 'Đế đèn Hữu (Gian thờ chính)',
    zoneLabel: 'Gian giữa · Cánh Hữu',
    slotKind: 'lamp_stand',
    xPercent: 61,
    yPercent: 51.5,
    gridRow: 4,
    gridCol: 6,
    coordinateCode: 'H4-C6',
    shortCode: 'ĐH',
  },
  {
    id: 'slot_hac_ta',
    label: 'Bệ Hạc chầu Tả (Công đức)',
    zoneLabel: 'Cung thờ chính · Bệ Tả',
    slotKind: 'sanctuary_pedestal',
    xPercent: 25,
    yPercent: 51.5,
    gridRow: 4,
    gridCol: 2,
    coordinateCode: 'H4-C2',
    shortCode: 'BHT',
  },
  {
    id: 'slot_hac_huu',
    label: 'Bệ Hạc chầu Hữu (Công đức)',
    zoneLabel: 'Cung thờ chính · Bệ Hữu',
    slotKind: 'sanctuary_pedestal',
    xPercent: 75,
    yPercent: 51.5,
    gridRow: 4,
    gridCol: 8,
    coordinateCode: 'H4-C8',
    shortCode: 'BHH',
  },
  {
    id: 'slot_cay_huong_san',
    label: 'Cây hương ngoài Sân gạch đỏ',
    zoneLabel: 'Sân Từ đường · Ngoài trời',
    slotKind: 'courtyard_incense',
    xPercent: 50,
    yPercent: 80,
    gridRow: 6,
    gridCol: 5,
    coordinateCode: 'H6-C5',
    shortCode: 'CH',
  },
  {
    id: 'slot_ban_nhanh_1',
    label: 'Ban thờ Nhánh 1 (Ông Tự Huy Mai)',
    zoneLabel: 'Tả Vu · Hàng Nhánh 1–4',
    slotKind: 'branch_altar',
    xPercent: 11,
    yPercent: 32,
    gridRow: 1,
    gridCol: 1,
    coordinateCode: 'H1-C1',
    linkedUnitUid: 'n_1',
    shortCode: 'N1',
  },
  {
    id: 'slot_ban_nhanh_2',
    label: 'Ban thờ Nhánh 2 (Ông Tự Huy Phình)',
    zoneLabel: 'Tả Vu · Hàng Nhánh 1–4',
    slotKind: 'branch_altar',
    xPercent: 11,
    yPercent: 49,
    gridRow: 3,
    gridCol: 1,
    coordinateCode: 'H3-C1',
    linkedUnitUid: 'n_2',
    shortCode: 'N2',
  },
  {
    id: 'slot_ban_nhanh_3',
    label: 'Ban thờ Nhánh 3 (Ông Tự Huy Đàn)',
    zoneLabel: 'Tả Vu · Hàng Nhánh 1–4',
    slotKind: 'branch_altar',
    xPercent: 11,
    yPercent: 66,
    gridRow: 5,
    gridCol: 1,
    coordinateCode: 'H5-C1',
    linkedUnitUid: 'n_3',
    shortCode: 'N3',
  },
  {
    id: 'slot_ban_nhanh_4',
    label: 'Ban thờ Nhánh 4 (Ông Tự Huy Ngang)',
    zoneLabel: 'Tả Vu · Hàng Nhánh 1–4',
    slotKind: 'branch_altar',
    xPercent: 22,
    yPercent: 78,
    gridRow: 6,
    gridCol: 2,
    coordinateCode: 'H6-C2',
    linkedUnitUid: 'n_4',
    shortCode: 'N4',
  },
  {
    id: 'slot_ban_nhanh_5',
    label: 'Ban thờ Nhánh 5 (Ông Tự Huy Nịnh)',
    zoneLabel: 'Hữu Vu · Hàng Nhánh 5–8',
    slotKind: 'branch_altar',
    xPercent: 78,
    yPercent: 78,
    gridRow: 6,
    gridCol: 8,
    coordinateCode: 'H6-C8',
    linkedUnitUid: 'n_5',
    shortCode: 'N5',
  },
  {
    id: 'slot_ban_nhanh_6',
    label: 'Ban thờ Nhánh 6 (Ông Tự Huy Nuôi)',
    zoneLabel: 'Hữu Vu · Hàng Nhánh 5–8',
    slotKind: 'branch_altar',
    xPercent: 89,
    yPercent: 66,
    gridRow: 5,
    gridCol: 9,
    coordinateCode: 'H5-C9',
    linkedUnitUid: 'n_6',
    shortCode: 'N6',
  },
  {
    id: 'slot_ban_nhanh_7',
    label: 'Ban thờ Nhánh 7 (Ông Tự Huy Phởn)',
    zoneLabel: 'Hữu Vu · Hàng Nhánh 5–8',
    slotKind: 'branch_altar',
    xPercent: 89,
    yPercent: 49,
    gridRow: 3,
    gridCol: 9,
    coordinateCode: 'H3-C9',
    linkedUnitUid: 'n_7',
    shortCode: 'N7',
  },
  {
    id: 'slot_ban_nhanh_8',
    label: 'Ban thờ Nhánh 8 (Uy hiệu Cao Minh)',
    zoneLabel: 'Hữu Vu · Hàng Nhánh 5–8',
    slotKind: 'branch_altar',
    xPercent: 89,
    yPercent: 32,
    gridRow: 1,
    gridCol: 9,
    coordinateCode: 'H1-C9',
    linkedUnitUid: 'n_8',
    shortCode: 'N8',
  },
];

export function getEligibleSlotsForItem(
  item: OfferingItem,
  slots: HallPlacementSlot[] = HALL_PLACEMENT_SLOTS
): HallPlacementSlot[] {
  return slots.filter((s) => item.allowedSlotKinds.includes(s.slotKind));
}

export function isSlotCompatibleWithItem(
  item: OfferingItem,
  slot: HallPlacementSlot
): boolean {
  return item.allowedSlotKinds.includes(slot.slotKind);
}

export type PurchaseOfferingResult =
  | {
      ok: true;
      wallet: MemberWallet;
      placedOffering: PlacedHallOffering;
      contributionDraft?: Omit<
        FundContribution,
        'id' | 'createdAt' | 'status' | 'referenceCode'
      > & { referenceCode: string };
    }
  | {
      ok: false;
      error: string;
    };

export function purchaseAndPlaceOffering(params: {
  item: OfferingItem;
  slot: HallPlacementSlot;
  wallet: MemberWallet;
  donorName: string;
  isAnonymous: boolean;
  dedicationNote: string;
  paymentMethod: OfferingPaymentMethod;
  eventContext?: { id: string; title: string };
  isAutoPurchase?: boolean;
}): PurchaseOfferingResult {
  const {
    item,
    slot,
    wallet,
    donorName,
    isAnonymous,
    dedicationNote,
    paymentMethod,
    eventContext,
    isAutoPurchase,
  } = params;

  if (!isSlotCompatibleWithItem(item, slot)) {
    return {
      ok: false,
      error: `Vật phẩm "${item.name}" không phù hợp đặt tại vị trí "${slot.label}". Vui lòng chọn đúng vị trí chỉ định.`,
    };
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + item.durationHours * 3600 * 1000
  ).toISOString();

  let nextWallet: MemberWallet = {
    ...wallet,
    transactions: [...wallet.transactions],
  };

  let amountPaidVnd = 0;
  let virtualPointsUsed = 0;
  let status: PlacedHallOffering['status'] = 'displayed_on_altar';
  let referenceCode: string | undefined;
  let contributionDraft:
    | (Omit<FundContribution, 'id' | 'createdAt' | 'status' | 'referenceCode'> & {
        referenceCode: string;
      })
    | undefined;

  if (paymentMethod === 'free_ritual') {
    if (!item.isFreeOption && item.virtualMeritCost > 0) {
      return {
        ok: false,
        error: `Vật phẩm "${item.name}" cần dùng Điểm Thành Tâm, Số dư Ví VNĐ hoặc Chuyển khoản công đức.`,
      };
    }
  } else if (paymentMethod === 'wallet_virtual') {
    if (wallet.virtualPointsBalance < item.virtualMeritCost) {
      return {
        ok: false,
        error: `Số dư Điểm Thành Tâm (${wallet.virtualPointsBalance}) chưa đủ để dâng "${item.name}" (cần ${item.virtualMeritCost} điểm).`,
      };
    }
    virtualPointsUsed = item.virtualMeritCost;
    nextWallet.virtualPointsBalance =
      wallet.virtualPointsBalance - virtualPointsUsed;

    const tx: WalletTransaction = {
      id: `wtx_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      createdAt: now.toISOString(),
      type: isAutoPurchase ? 'auto_purchase_event' : 'purchase_offering',
      summary: `${isAutoPurchase ? '[Tự động sự kiện] ' : ''}Dâng ${item.name} tại ${slot.label} (${slot.coordinateCode})`,
      virtualPointsDelta: -virtualPointsUsed,
      vndDelta: 0,
      status: 'completed',
      itemName: item.name,
      slotLabel: slot.label,
      coordinateCode: slot.coordinateCode,
    };
    nextWallet.transactions = [tx, ...nextWallet.transactions];
  } else if (paymentMethod === 'wallet_vnd') {
    if (item.realValueVnd <= 0) {
      return {
        ok: false,
        error: 'Vật phẩm này hoàn toàn miễn phí, không cần trừ số dư VNĐ.',
      };
    }
    if (wallet.vndPrepaidBalance < item.realValueVnd) {
      return {
        ok: false,
        error: `Số dư Ví VNĐ (${wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ) chưa đủ (cần ${item.realValueVnd.toLocaleString('vi-VN')} đ). Hãy nạp thêm vào Ví hoặc chọn chuyển khoản trực tiếp.`,
      };
    }
    amountPaidVnd = item.realValueVnd;
    nextWallet.vndPrepaidBalance = wallet.vndPrepaidBalance - amountPaidVnd;
    referenceCode = `HODO-WAL-${Math.floor(100000 + Math.random() * 900000)}`;

    const tx: WalletTransaction = {
      id: `wtx_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      createdAt: now.toISOString(),
      type: isAutoPurchase ? 'auto_purchase_event' : 'purchase_offering',
      summary: `${isAutoPurchase ? '[Tự động sự kiện] ' : ''}Mua & đặt ${item.name} tại ${slot.label} (${slot.coordinateCode})`,
      virtualPointsDelta: 0,
      vndDelta: -amountPaidVnd,
      status: 'completed',
      referenceCode,
      itemName: item.name,
      slotLabel: slot.label,
      coordinateCode: slot.coordinateCode,
    };
    nextWallet.transactions = [tx, ...nextWallet.transactions];
  } else if (paymentMethod === 'direct_transfer_adapter') {
    amountPaidVnd = item.realValueVnd;
    referenceCode = `HODO-LP-${Math.floor(100000 + Math.random() * 900000)}`;
    status = item.realValueVnd > 0 ? 'pending_treasurer_check' : 'displayed_on_altar';

    if (item.realValueVnd > 0) {
      const tx: WalletTransaction = {
        id: `wtx_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        createdAt: now.toISOString(),
        type: 'direct_transfer_pledge',
        summary: `Chuyển khoản trực tiếp dâng ${item.name} tại ${slot.label} (${slot.coordinateCode})`,
        virtualPointsDelta: 0,
        vndDelta: 0,
        status: 'awaiting_reconciliation',
        referenceCode,
        itemName: item.name,
        slotLabel: slot.label,
        coordinateCode: slot.coordinateCode,
        pendingVndAmount: item.realValueVnd,
      };
      nextWallet.transactions = [tx, ...nextWallet.transactions];

      contributionDraft = {
        campaignId: 'camp_tu_duong',
        contributorName: isAnonymous ? 'Thành viên ẩn danh' : donorName,
        isAnonymous,
        amountVnd: item.realValueVnd,
        note: `Lễ phẩm Nhà thờ Tổ: ${item.name} tại ${slot.label} (${slot.coordinateCode})`,
        referenceCode,
      };
    }
  }

  const placedOffering: PlacedHallOffering = {
    id: `pl_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    itemId: item.id,
    itemName: item.name,
    category: item.category,
    visualKind: item.visualKind,
    slotId: slot.id,
    slotLabel: slot.label,
    coordinateCode: slot.coordinateCode,
    donorName: isAnonymous ? 'Con cháu ẩn danh' : donorName,
    isAnonymous,
    dedicationNote:
      dedicationNote.trim() ||
      `Thành kính dâng ${item.name} tại ${slot.label}.`,
    paymentMethod,
    amountPaidVnd,
    virtualPointsUsed,
    status,
    placedAt: now.toISOString(),
    expiresAt,
    eventId: eventContext?.id,
    eventTitle: eventContext?.title,
    referenceCode,
  };

  return {
    ok: true,
    wallet: nextWallet,
    placedOffering,
    contributionDraft,
  };
}

export function buyOfferingToInventory(params: {
  item: OfferingItem;
  wallet: MemberWallet;
  paymentMethod: Extract<OfferingPaymentMethod, 'free_ritual' | 'wallet_virtual' | 'wallet_vnd'>;
}):
  | { ok: true; wallet: MemberWallet; inventoryItem: PurchasedInventoryItem; message: string }
  | { ok: false; error: string } {
  const { item, wallet, paymentMethod } = params;
  const now = new Date().toISOString();
  const existingInventory = wallet.purchasedInventory || [];
  let nextWallet: MemberWallet = {
    ...wallet,
    transactions: [...wallet.transactions],
    purchasedInventory: [...existingInventory],
  };

  let amountPaidVnd = 0;
  let virtualPointsUsed = 0;
  let referenceCode: string | undefined;
  let createdTxId: string | undefined;

  if (paymentMethod === 'free_ritual') {
    if (!item.isFreeOption && item.virtualMeritCost > 0) {
      return {
        ok: false,
        error: `Vật phẩm "${item.name}" cần dùng Điểm Công đức ảo hoặc Ví VNĐ.`,
      };
    }
    createdTxId = `wtx_inv_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    nextWallet.transactions = [
      {
        id: createdTxId,
        createdAt: now,
        type: 'purchase_offering',
        summary: `Chuẩn bị "${item.name}" (Thành tâm) vào Khay lễ vật chờ đặt tọa độ`,
        virtualPointsDelta: 0,
        vndDelta: 0,
        status: 'completed',
        itemName: item.name,
      },
      ...nextWallet.transactions,
    ];
  } else if (paymentMethod === 'wallet_virtual') {
    if (wallet.virtualPointsBalance < item.virtualMeritCost) {
      return {
        ok: false,
        error: `Số dư Công đức ảo (${wallet.virtualPointsBalance} điểm) chưa đủ để mua "${item.name}" (cần ${item.virtualMeritCost} điểm).`,
      };
    }
    virtualPointsUsed = item.virtualMeritCost;
    nextWallet.virtualPointsBalance = wallet.virtualPointsBalance - virtualPointsUsed;
    createdTxId = `wtx_inv_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    nextWallet.transactions = [
      {
        id: createdTxId,
        createdAt: now,
        type: 'purchase_offering',
        summary: `Mua "${item.name}" vào Khay lễ vật chờ đặt tọa độ`,
        virtualPointsDelta: -virtualPointsUsed,
        vndDelta: 0,
        status: 'completed',
        itemName: item.name,
      },
      ...nextWallet.transactions,
    ];
  } else if (paymentMethod === 'wallet_vnd') {
    if (item.realValueVnd <= 0) {
      return { ok: false, error: 'Vật phẩm này miễn phí.' };
    }
    if (wallet.vndPrepaidBalance < item.realValueVnd) {
      return {
        ok: false,
        error: `Số dư Ví VNĐ (${wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ) chưa đủ (cần ${item.realValueVnd.toLocaleString('vi-VN')} đ).`,
      };
    }
    amountPaidVnd = item.realValueVnd;
    referenceCode = `HODO-KHO-${Math.floor(100000 + Math.random() * 900000)}`;
    nextWallet.vndPrepaidBalance = wallet.vndPrepaidBalance - amountPaidVnd;
    createdTxId = `wtx_inv_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    nextWallet.transactions = [
      {
        id: createdTxId,
        createdAt: now,
        type: 'purchase_offering',
        summary: `Mua "${item.name}" vào Khay lễ vật chờ đặt tọa độ`,
        virtualPointsDelta: 0,
        vndDelta: -amountPaidVnd,
        status: 'completed',
        referenceCode,
        itemName: item.name,
      },
      ...nextWallet.transactions,
    ];
  }

  const inventoryItem: PurchasedInventoryItem = {
    id: `inv_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    itemId: item.id,
    itemName: item.name,
    category: item.category,
    visualKind: item.visualKind,
    purchasedAt: now,
    paymentMethod,
    amountPaidVnd,
    virtualPointsUsed,
    referenceCode,
    transactionId: createdTxId,
  };

  nextWallet.purchasedInventory = [inventoryItem, ...existingInventory];
  return {
    ok: true,
    wallet: nextWallet,
    inventoryItem,
    message: `Đã mua "${item.name}" vào Khay lễ vật. Chọn một ô tọa độ tương thích trên sơ đồ Từ đường để đặt.`,
  };
}

export function placeInventoryOfferingAtSlot(params: {
  inventoryItemId: string;
  slot: HallPlacementSlot;
  wallet: MemberWallet;
  donorName: string;
  isAnonymous: boolean;
  dedicationNote: string;
  eventContext?: { id: string; title: string };
  catalog?: OfferingItem[];
}):
  | { ok: true; wallet: MemberWallet; placedOffering: PlacedHallOffering }
  | { ok: false; error: string } {
  const {
    inventoryItemId,
    slot,
    wallet,
    donorName,
    isAnonymous,
    dedicationNote,
    eventContext,
    catalog = OFFERING_CATALOG,
  } = params;

  const inventory = wallet.purchasedInventory || [];
  const invItem = inventory.find((x) => x.id === inventoryItemId);
  if (!invItem) {
    return { ok: false, error: 'Không tìm thấy vật phẩm này trong Khay lễ vật.' };
  }

  const catalogItem = catalog.find((i) => i.id === invItem.itemId);
  if (!catalogItem || !isSlotCompatibleWithItem(catalogItem, slot)) {
    return {
      ok: false,
      error: `Vật phẩm "${invItem.itemName}" không phù hợp đặt tại tọa độ ${slot.coordinateCode} (${slot.label}).`,
    };
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + catalogItem.durationHours * 3600 * 1000
  ).toISOString();

  const placedOffering: PlacedHallOffering = {
    id: `pl_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    itemId: catalogItem.id,
    itemName: catalogItem.name,
    category: catalogItem.category,
    visualKind: catalogItem.visualKind,
    slotId: slot.id,
    slotLabel: slot.label,
    coordinateCode: slot.coordinateCode,
    donorName: isAnonymous ? 'Con cháu ẩn danh' : donorName,
    isAnonymous,
    dedicationNote:
      dedicationNote.trim() ||
      `Thành kính đặt ${catalogItem.name} tại tọa độ ${slot.coordinateCode} (${slot.label}).`,
    paymentMethod: invItem.paymentMethod,
    amountPaidVnd: invItem.amountPaidVnd,
    virtualPointsUsed: invItem.virtualPointsUsed,
    status: 'displayed_on_altar',
    placedAt: now.toISOString(),
    expiresAt,
    eventId: eventContext?.id,
    eventTitle: eventContext?.title,
    referenceCode: invItem.referenceCode,
  };

  const updatedTransactions = invItem.transactionId
    ? wallet.transactions.map((tx) =>
        tx.id === invItem.transactionId
          ? {
              ...tx,
              summary: `Mua & đặt "${catalogItem.name}" tại ${slot.label} (${slot.coordinateCode})`,
              slotLabel: slot.label,
              coordinateCode: slot.coordinateCode,
            }
          : tx
      )
    : wallet.transactions;

  return {
    ok: true,
    wallet: {
      ...wallet,
      transactions: updatedTransactions,
      purchasedInventory: inventory.filter((x) => x.id !== inventoryItemId),
    },
    placedOffering,
  };
}

export function topUpMemberWallet(
  wallet: MemberWallet,
  mode: 'virtual_merit' | 'vnd_sandbox' | 'vnd_bank_adapter',
  amount: number,
  paymentChannelLabel = 'Chuyển khoản VietQR Ngân hàng Dòng họ'
): { wallet: MemberWallet; referenceCode?: string; transactionId?: string; message: string } {
  const safeAmount = Math.max(0, Math.round(amount));
  if (safeAmount <= 0) {
    return { wallet, message: 'Số tiền hoặc điểm nạp phải lớn hơn 0.' };
  }

  const now = new Date().toISOString();

  if (mode === 'virtual_merit') {
    const txId = `wtx_top_${Date.now()}`;
    const tx: WalletTransaction = {
      id: txId,
      createdAt: now,
      type: 'topup_virtual_merit',
      summary: `Nạp +${safeAmount.toLocaleString('vi-VN')} điểm Công đức ảo (sinh hoạt Từ đường)`,
      virtualPointsDelta: safeAmount,
      vndDelta: 0,
      status: 'completed',
      paymentChannelLabel: 'Công đức ảo nội bộ',
    };
    return {
      wallet: {
        ...wallet,
        virtualPointsBalance: wallet.virtualPointsBalance + safeAmount,
        transactions: [tx, ...wallet.transactions],
      },
      transactionId: txId,
      message: `Đã cộng +${safeAmount.toLocaleString('vi-VN')} điểm Công đức ảo vào ví.`,
    };
  }

  if (mode === 'vnd_sandbox') {
    const ref = `HODO-SBX-${Math.floor(100000 + Math.random() * 900000)}`;
    const txId = `wtx_top_${Date.now()}`;
    const bonusMerit = Math.floor(safeAmount / 1000);
    const tx: WalletTransaction = {
      id: txId,
      createdAt: now,
      type: 'topup_vnd_sandbox',
      summary: `Nạp thử nghiệm Sandbox vào Ví VNĐ (+${safeAmount.toLocaleString('vi-VN')} đ & +${bonusMerit} điểm Công đức ảo)`,
      virtualPointsDelta: bonusMerit,
      vndDelta: safeAmount,
      status: 'completed',
      referenceCode: ref,
      paymentChannelLabel: 'Sandbox kiểm thử trình duyệt',
    };
    return {
      wallet: {
        ...wallet,
        virtualPointsBalance: wallet.virtualPointsBalance + bonusMerit,
        vndPrepaidBalance: wallet.vndPrepaidBalance + safeAmount,
        transactions: [tx, ...wallet.transactions],
      },
      referenceCode: ref,
      transactionId: txId,
      message: `Đã nạp thử nghiệm ${safeAmount.toLocaleString('vi-VN')} đ (+${bonusMerit} điểm Công đức ảo) vào Ví ở chế độ Sandbox.`,
    };
  }

  const ref = `HODO-NAP-${Math.floor(100000 + Math.random() * 900000)}`;
  const txId = `wtx_top_${Date.now()}`;
  const tx: WalletTransaction = {
    id: txId,
    createdAt: now,
    type: 'topup_vnd_pending_bank',
    summary: `Lệnh nạp Công đức qua ${paymentChannelLabel} (${safeAmount.toLocaleString('vi-VN')} đ — Chờ đối soát)`,
    virtualPointsDelta: 0,
    vndDelta: 0,
    pendingVndAmount: safeAmount,
    status: 'awaiting_reconciliation',
    referenceCode: ref,
    paymentChannelLabel,
  };
  return {
    wallet: {
      ...wallet,
      vndPendingBankTopup: wallet.vndPendingBankTopup + safeAmount,
      transactions: [tx, ...wallet.transactions],
    },
    referenceCode: ref,
    transactionId: txId,
    message: `Đã tạo lệnh nạp Công đức mã ${ref} (${safeAmount.toLocaleString('vi-VN')} đ). Số dư Ví chỉ cộng sau khi Thủ quỹ / Webhook ngân hàng xác nhận.`,
  };
}

export function confirmPendingBankTopupTransaction(
  wallet: MemberWallet,
  transactionId: string
): { ok: true; wallet: MemberWallet; confirmedVnd: number; bonusMerit: number } | { ok: false; error: string } {
  const target = wallet.transactions.find((t) => t.id === transactionId);
  if (!target) {
    return { ok: false, error: 'Không tìm thấy giao dịch chờ đối soát.' };
  }
  if (target.type !== 'topup_vnd_pending_bank' || target.status !== 'awaiting_reconciliation') {
    return { ok: false, error: 'Giao dịch này không ở trạng thái chờ đối soát nạp ví.' };
  }

  const confirmedVnd = Math.max(0, target.pendingVndAmount || 0);
  if (confirmedVnd <= 0) {
    return { ok: false, error: 'Số tiền chờ đối soát không hợp lệ.' };
  }

  const bonusMerit = Math.floor(confirmedVnd / 1000);
  const now = new Date().toISOString();

  const updatedTransactions = wallet.transactions.map((t) =>
    t.id === transactionId
      ? {
          ...t,
          type: 'topup_vnd_confirmed' as const,
          summary: `Đã đối soát nạp Công đức ${confirmedVnd.toLocaleString('vi-VN')} đ (+${bonusMerit} điểm Công đức ảo)`,
          vndDelta: confirmedVnd,
          virtualPointsDelta: bonusMerit,
          status: 'completed' as const,
          createdAt: now,
        }
      : t
  );

  return {
    ok: true,
    confirmedVnd,
    bonusMerit,
    wallet: {
      ...wallet,
      vndPrepaidBalance: wallet.vndPrepaidBalance + confirmedVnd,
      vndPendingBankTopup: Math.max(0, wallet.vndPendingBankTopup - confirmedVnd),
      virtualPointsBalance: wallet.virtualPointsBalance + bonusMerit,
      transactions: updatedTransactions,
    },
  };
}

export function executeAutoOfferingForCheckedEvents(params: {
  wallet: MemberWallet;
  events: ClanEvent[];
  catalog?: OfferingItem[];
  slots?: HallPlacementSlot[];
  donorName: string;
  forceIncludeAlreadyTriggered?: boolean;
}): {
  wallet: MemberWallet;
  newPlacedOfferings: PlacedHallOffering[];
  processedEvents: string[];
  stoppedReason?: string;
} {
  const {
    wallet,
    events,
    catalog = OFFERING_CATALOG,
    slots = HALL_PLACEMENT_SLOTS,
    donorName,
    forceIncludeAlreadyTriggered = false,
  } = params;

  const rule = wallet.autoOfferingRule;
  if (!rule.enabled) {
    return {
      wallet,
      newPlacedOfferings: [],
      processedEvents: [],
      stoppedReason: 'Quy tắc tự động mua lễ vật hiện đang tắt.',
    };
  }

  const selectedEvents = events.filter((ev) =>
    rule.selectedEventIds.includes(ev.id)
  );
  if (selectedEvents.length === 0) {
    return {
      wallet,
      newPlacedOfferings: [],
      processedEvents: [],
      stoppedReason: 'Chưa đánh dấu chọn sự kiện nào trong danh sách.',
    };
  }

  const item = catalog.find((i) => i.id === rule.offeringItemId);
  const slot = slots.find((s) => s.id === rule.slotId);
  if (!item || !slot) {
    return {
      wallet,
      newPlacedOfferings: [],
      processedEvents: [],
      stoppedReason: 'Chưa chọn vật phẩm hoặc vị trí đặt hợp lệ.',
    };
  }

  let workingWallet = wallet;
  const newPlacedOfferings: PlacedHallOffering[] = [];
  const processedEvents: string[] = [];
  let stoppedReason: string | undefined;

  for (const ev of selectedEvents) {
    if (
      !forceIncludeAlreadyTriggered &&
      workingWallet.autoOfferingRule.lastTriggeredEventIds.includes(ev.id)
    ) {
      continue;
    }

    const dedication = `${rule.dedicationTemplate || 'Thành kính dâng lễ nhân dịp'} — ${ev.title} (${ev.originalDateText})`;

    const res = purchaseAndPlaceOffering({
      item,
      slot,
      wallet: workingWallet,
      donorName,
      isAnonymous: rule.isAnonymous,
      dedicationNote: dedication,
      paymentMethod: rule.paymentSource,
      eventContext: { id: ev.id, title: ev.title },
      isAutoPurchase: true,
    });

    if (!res.ok) {
      stoppedReason = res.error;
      break;
    }

    workingWallet = {
      ...res.wallet,
      autoOfferingRule: {
        ...res.wallet.autoOfferingRule,
        lastTriggeredEventIds: Array.from(
          new Set([
            ...res.wallet.autoOfferingRule.lastTriggeredEventIds,
            ev.id,
          ])
        ),
      },
    };
    newPlacedOfferings.push(res.placedOffering);
    processedEvents.push(ev.title);
  }

  return {
    wallet: workingWallet,
    newPlacedOfferings,
    processedEvents,
    stoppedReason,
  };
}
