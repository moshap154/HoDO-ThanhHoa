import { test } from 'vitest';
import assert from 'node:assert/strict';
import type { ClanEvent, MemberWallet } from '../types/genealogy';
import {
  buyOfferingToInventory,
  confirmPendingBankTopupTransaction,
  executeAutoOfferingForCheckedEvents,
  getEligibleSlotsForItem,
  HALL_PLACEMENT_SLOTS,
  OFFERING_CATALOG,
  placeInventoryOfferingAtSlot,
  purchaseAndPlaceOffering,
  topUpMemberWallet,
} from './ancestralHallOfferings';

const SAMPLE_EVENTS: ClanEvent[] = [
  {
    id: 'evt_gio_to',
    title: 'Lễ Giỗ Tổ Dòng Họ Đỗ Tự Huy',
    category: 'gio_to',
    calendarType: 'lunar',
    originalDateText: '15/02 Âm lịch',
    solarEquivalent: '22/03 Dương lịch',
    locationName: 'Nhà thờ Tổ',
    organizer: 'Hội đồng Gia tộc',
    branchScope: 'Toàn dòng họ',
    description: 'Giỗ tổ',
    rsvpGoing: 10,
    rsvpDeclined: 0,
    rsvpUnsure: 0,
    livestreamConfigured: false,
    livestreamStatusNote: '',
  },
  {
    id: 'evt_chap_mo',
    title: 'Lễ Tảo Mộ & Chạp Họ',
    category: 'chap_mo',
    calendarType: 'lunar',
    originalDateText: '20 tháng Chạp',
    solarEquivalent: 'Tháng 01 Dương lịch',
    locationName: 'Khu mộ tổ',
    organizer: 'Ban liên lạc',
    branchScope: 'Toàn dòng họ',
    description: 'Chạp mộ',
    rsvpGoing: 5,
    rsvpDeclined: 0,
    rsvpUnsure: 0,
    livestreamConfigured: false,
    livestreamStatusNote: '',
  },
  {
    id: 'evt_tri_an',
    title: 'Lễ Tri Ân 7 Liệt Sĩ',
    category: 'le_tet',
    calendarType: 'solar',
    originalDateText: '27/07 Dương lịch',
    solarEquivalent: '27/07 hằng năm',
    locationName: 'Từ đường',
    organizer: 'Ban biên tập',
    branchScope: 'Nhánh 2, 6, 8',
    description: 'Tri ân',
    rsvpGoing: 8,
    rsvpDeclined: 0,
    rsvpUnsure: 0,
    livestreamConfigured: false,
    livestreamStatusNote: '',
  },
];

function createTestWallet(overrides: Partial<MemberWallet> = {}): MemberWallet {
  return {
    ownerName: 'Đỗ Hoàng Hiệp',
    virtualPointsBalance: 600,
    vndPrepaidBalance: 500000,
    vndPendingBankTopup: 0,
    transactions: [],
    purchasedInventory: [],
    autoOfferingRule: {
      enabled: true,
      selectedEventIds: ['evt_gio_to', 'evt_chap_mo'],
      offeringItemId: 'off_lang_hoa_sen',
      slotId: 'slot_lo_hoa_ta',
      paymentSource: 'wallet_vnd',
      triggerDaysBefore: 1,
      isAnonymous: false,
      dedicationTemplate: 'Thành kính dâng lễ từ xa',
      lastTriggeredEventIds: [],
    },
    ...overrides,
  };
}

test('every offering item in catalog maps to at least one compatible real placement slot in Nhà thờ Tổ', () => {
  assert.ok(OFFERING_CATALOG.length >= 9);
  for (const item of OFFERING_CATALOG) {
    const eligible = getEligibleSlotsForItem(item, HALL_PLACEMENT_SLOTS);
    assert.ok(
      eligible.length > 0,
      `Item ${item.id} has no compatible designated placement slots`
    );
  }
});

test('all 18 HALL_PLACEMENT_SLOTS have unique CSS Grid (gridRow, gridCol) coordinates', () => {
  assert.equal(HALL_PLACEMENT_SLOTS.length, 18);
  const seenCoords = new Set<string>();
  for (const slot of HALL_PLACEMENT_SLOTS) {
    assert.ok(slot.gridRow >= 1 && slot.gridRow <= 6);
    assert.ok(slot.gridCol >= 1 && slot.gridCol <= 9);
    const key = `${slot.gridRow}-${slot.gridCol}`;
    assert.equal(seenCoords.has(key), false, `Duplicate grid coordinate ${key} on ${slot.id}`);
    seenCoords.add(key);
  }
});

test('purchaseAndPlaceOffering rejects incompatible slot placement and insufficient wallet funds', () => {
  const wallet = createTestWallet({ vndPrepaidBalance: 10000 });
  const bronzeCranes = OFFERING_CATALOG.find((i) => i.id === 'off_hac_dong_cong_duc')!;
  const incenseSlot = HALL_PLACEMENT_SLOTS.find((s) => s.id === 'slot_khoi_to_bat_huong')!;
  const pedestalSlot = HALL_PLACEMENT_SLOTS.find((s) => s.id === 'slot_hac_ta')!;

  const badSlotRes = purchaseAndPlaceOffering({
    item: bronzeCranes,
    slot: incenseSlot,
    wallet,
    donorName: 'Đỗ Hoàng Hiệp',
    isAnonymous: false,
    dedicationNote: 'Kính dâng',
    paymentMethod: 'wallet_vnd',
  });
  assert.equal(badSlotRes.ok, false);

  const insufficientRes = purchaseAndPlaceOffering({
    item: bronzeCranes,
    slot: pedestalSlot,
    wallet,
    donorName: 'Đỗ Hoàng Hiệp',
    isAnonymous: false,
    dedicationNote: 'Kính dâng',
    paymentMethod: 'wallet_vnd',
  });
  assert.equal(insufficientRes.ok, false);
});

test('purchaseAndPlaceOffering deducts wallet balance and places offering at exact designated slot', () => {
  const wallet = createTestWallet();
  const fiveFruits = OFFERING_CATALOG.find((i) => i.id === 'off_mam_ngu_qua')!;
  const traySlot = HALL_PLACEMENT_SLOTS.find((s) => s.id === 'slot_mam_bong_giua')!;

  const res = purchaseAndPlaceOffering({
    item: fiveFruits,
    slot: traySlot,
    wallet,
    donorName: 'Đỗ Hoàng Hiệp',
    isAnonymous: false,
    dedicationNote: 'Con cháu Nhánh 2 kính dâng',
    paymentMethod: 'wallet_vnd',
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.wallet.vndPrepaidBalance, 200000);
  assert.equal(res.placedOffering.slotId, 'slot_mam_bong_giua');
  assert.equal(res.placedOffering.coordinateCode, 'H4-C5');
  assert.equal(res.placedOffering.status, 'displayed_on_altar');
  assert.equal(res.wallet.transactions[0].vndDelta, -300000);
});

test('buyOfferingToInventory + placeInventoryOfferingAtSlot places purchased item onto exact grid coordinate', () => {
  const wallet = createTestWallet();
  const lotus = OFFERING_CATALOG.find((i) => i.id === 'off_lang_hoa_sen')!;
  const incenseSlot = HALL_PLACEMENT_SLOTS.find((s) => s.id === 'slot_khoi_to_bat_huong')!;
  const vaseSlot = HALL_PLACEMENT_SLOTS.find((s) => s.id === 'slot_lo_hoa_huu')!;

  const invRes = buyOfferingToInventory({
    item: lotus,
    wallet,
    paymentMethod: 'wallet_virtual',
  });
  assert.equal(invRes.ok, true);
  if (!invRes.ok) return;
  assert.equal(invRes.wallet.virtualPointsBalance, 600 - lotus.virtualMeritCost);
  assert.equal(invRes.wallet.purchasedInventory?.length, 1);

  const wrongSlot = placeInventoryOfferingAtSlot({
    inventoryItemId: invRes.inventoryItem.id,
    slot: incenseSlot,
    wallet: invRes.wallet,
    donorName: 'Đỗ Hoàng Hiệp',
    isAnonymous: false,
    dedicationNote: 'Kính dâng',
  });
  assert.equal(wrongSlot.ok, false);

  const placedRes = placeInventoryOfferingAtSlot({
    inventoryItemId: invRes.inventoryItem.id,
    slot: vaseSlot,
    wallet: invRes.wallet,
    donorName: 'Đỗ Hoàng Hiệp',
    isAnonymous: false,
    dedicationNote: 'Đặt lẵng hoa sen tại lọ hoa Hữu',
  });
  assert.equal(placedRes.ok, true);
  if (!placedRes.ok) return;
  assert.equal(placedRes.wallet.purchasedInventory?.length, 0);
  assert.equal(placedRes.placedOffering.coordinateCode, 'H3-C7');
  assert.equal(placedRes.wallet.transactions[0]?.coordinateCode, 'H3-C7');
});

test('direct transfer adapter keeps item in pending_treasurer_check and emits FundContribution draft', () => {
  const wallet = createTestWallet();
  const lotus = OFFERING_CATALOG.find((i) => i.id === 'off_lang_hoa_sen')!;
  const vaseSlot = HALL_PLACEMENT_SLOTS.find((s) => s.id === 'slot_lo_hoa_huu')!;

  const res = purchaseAndPlaceOffering({
    item: lotus,
    slot: vaseSlot,
    wallet,
    donorName: 'Đỗ Xuân Cảnh',
    isAnonymous: true,
    dedicationNote: 'Công đức ngày giỗ',
    paymentMethod: 'direct_transfer_adapter',
  });

  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.wallet.vndPrepaidBalance, 500000);
  assert.equal(res.placedOffering.status, 'pending_treasurer_check');
  assert.equal(res.placedOffering.donorName, 'Con cháu ẩn danh');
  assert.ok(res.contributionDraft);
  assert.equal(res.contributionDraft?.amountVnd, 150000);
});

test('executeAutoOfferingForCheckedEvents only processes checked events and deducts wallet sequentially', () => {
  const wallet = createTestWallet({ vndPrepaidBalance: 350000 });
  const outcome = executeAutoOfferingForCheckedEvents({
    wallet,
    events: SAMPLE_EVENTS,
    donorName: 'Đỗ Hoàng Hiệp',
  });

  assert.equal(outcome.newPlacedOfferings.length, 2);
  assert.equal(outcome.processedEvents.length, 2);
  assert.equal(outcome.wallet.vndPrepaidBalance, 50000);
  assert.equal(outcome.newPlacedOfferings[0].slotId, 'slot_lo_hoa_ta');
  assert.equal(outcome.newPlacedOfferings[0].eventId, 'evt_gio_to');
  assert.equal(outcome.newPlacedOfferings[1].eventId, 'evt_chap_mo');

  const secondRun = executeAutoOfferingForCheckedEvents({
    wallet: outcome.wallet,
    events: SAMPLE_EVENTS,
    donorName: 'Đỗ Hoàng Hiệp',
  });
  assert.equal(secondRun.newPlacedOfferings.length, 0);
});

test('topUpMemberWallet and confirmPendingBankTopupTransaction handle realistic pending-to-confirmed flow', () => {
  const w = createTestWallet({ virtualPointsBalance: 100, vndPrepaidBalance: 0 });
  const virt = topUpMemberWallet(w, 'virtual_merit', 200);
  assert.equal(virt.wallet.virtualPointsBalance, 300);

  const sbx = topUpMemberWallet(virt.wallet, 'vnd_sandbox', 500000);
  assert.equal(sbx.wallet.vndPrepaidBalance, 500000);
  assert.equal(sbx.wallet.virtualPointsBalance, 800);

  const bank = topUpMemberWallet(sbx.wallet, 'vnd_bank_adapter', 1000000);
  assert.equal(bank.wallet.vndPrepaidBalance, 500000);
  assert.equal(bank.wallet.vndPendingBankTopup, 1000000);
  assert.ok(bank.referenceCode?.startsWith('HODO-NAP-'));
  assert.ok(bank.transactionId);

  const confirm = confirmPendingBankTopupTransaction(bank.wallet, bank.transactionId!);
  assert.equal(confirm.ok, true);
  if (!confirm.ok) return;
  assert.equal(confirm.wallet.vndPrepaidBalance, 1500000);
  assert.equal(confirm.wallet.vndPendingBankTopup, 0);
  assert.equal(confirm.wallet.virtualPointsBalance, 1800);
  assert.equal(confirm.wallet.transactions[0].status, 'completed');
});
