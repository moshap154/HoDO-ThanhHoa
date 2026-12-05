import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Info,
  QrCode,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type {
  IncenseTribute,
  MemberWallet,
  PlacedHallOffering,
  WalletTransaction,
} from '../types/genealogy';
import { WalletAnalyticsChart } from './WalletAnalyticsChart';

interface MemberWalletSettingsPanelProps {
  wallet: MemberWallet;
  placedOfferings?: PlacedHallOffering[];
  tributes?: IncenseTribute[];
  reducedMotion?: boolean;
  canConfirmBankTopup: boolean;
  isOffline: boolean;
  onTopUpWallet: (
    mode: 'virtual_merit' | 'vnd_sandbox' | 'vnd_bank_adapter',
    amount: number,
    paymentChannelLabel?: string
  ) => { message: string; referenceCode?: string; transactionId?: string };
  onConfirmBankTopup: (transactionId: string) => { ok: boolean; message: string };
  onOpenAncestralHall: () => void;
}

type TxFilter = 'all' | 'purchases' | 'topups';
type TopUpChannelId = 'vietqr_bank' | 'ewallet_adapter' | 'sandbox_test';

const PRESET_VND_AMOUNTS = [100000, 200000, 500000, 1000000];

const CHANNEL_LABEL_MAP: Record<TopUpChannelId, string> = {
  vietqr_bank: 'Chuyển khoản VietQR Ngân hàng Dòng họ',
  ewallet_adapter: 'Cổng Ví điện tử (MoMo / ZaloPay / VNPay Adapter)',
  sandbox_test: 'Nạp thử nghiệm Sandbox trên trình duyệt',
};

const TX_TYPE_LABEL: Record<WalletTransaction['type'], string> = {
  topup_virtual_merit: 'Nạp Công đức ảo',
  topup_vnd_sandbox: 'Nạp thử Sandbox',
  topup_vnd_pending_bank: 'Lệnh nạp Công đức',
  topup_vnd_confirmed: 'Nạp Công đức đã đối soát',
  purchase_offering: 'Mua vật phẩm thờ cúng',
  auto_purchase_event: 'Mua tự động theo sự kiện',
  direct_transfer_pledge: 'Chuyển khoản dâng lễ trực tiếp',
};

export const MemberWalletSettingsPanel: React.FC<MemberWalletSettingsPanelProps> = ({
  wallet,
  placedOfferings = [],
  tributes = [],
  reducedMotion = false,
  canConfirmBankTopup,
  isOffline,
  onTopUpWallet,
  onConfirmBankTopup,
  onOpenAncestralHall,
}) => {
  const [txFilter, setTxFilter] = useState<TxFilter>('all');
  const [topUpOpen, setTopUpOpen] = useState<boolean>(false);
  const [topUpAmount, setTopUpAmount] = useState<number>(200000);
  const [topUpChannel, setTopUpChannel] = useState<TopUpChannelId>('vietqr_bank');
  const [stepFeedback, setStepFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
    referenceCode?: string;
  } | null>(null);

  const purchaseTransactions = useMemo(
    () =>
      wallet.transactions.filter(
        (t) =>
          t.type === 'purchase_offering' ||
          t.type === 'auto_purchase_event' ||
          t.type === 'direct_transfer_pledge'
      ),
    [wallet.transactions]
  );

  const filteredTransactions = useMemo(() => {
    if (txFilter === 'purchases') return purchaseTransactions;
    if (txFilter === 'topups') {
      return wallet.transactions.filter(
        (t) =>
          t.type === 'topup_virtual_merit' ||
          t.type === 'topup_vnd_sandbox' ||
          t.type === 'topup_vnd_pending_bank' ||
          t.type === 'topup_vnd_confirmed'
      );
    }
    return wallet.transactions;
  }, [wallet.transactions, purchaseTransactions, txFilter]);

  const previewBonusMerit = Math.floor(Math.max(0, topUpAmount) / 1000);
  const previewTransferMemo = `HODO NAP CONG DUC ${wallet.ownerName
    .split('(')[0]
    .trim()
    .toUpperCase()}`;

  const handleSubmitRealisticTopUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      setStepFeedback({
        type: 'error',
        text: 'Không thể khởi tạo lệnh nạp tiền khi đang ở chế độ ngoại tuyến.',
      });
      return;
    }
    if (topUpAmount < 10000) {
      setStepFeedback({
        type: 'error',
        text: 'Số tiền nạp tối thiểu là 10.000 đ.',
      });
      return;
    }

    if (topUpChannel === 'sandbox_test') {
      const res = onTopUpWallet('vnd_sandbox', topUpAmount, CHANNEL_LABEL_MAP.sandbox_test);
      setStepFeedback({
        type: 'success',
        text: res.message,
        referenceCode: res.referenceCode,
      });
      return;
    }

    const res = onTopUpWallet(
      'vnd_bank_adapter',
      topUpAmount,
      CHANNEL_LABEL_MAP[topUpChannel]
    );
    setStepFeedback({
      type: 'info',
      text: res.message,
      referenceCode: res.referenceCode,
    });
  };

  return (
    <section
      data-testid="settings-member-wallet-panel"
      aria-label="Ví thành viên, Công đức ảo và lịch sử giao dịch thờ cúng"
      className="space-y-6"
    >
      {/* Top Wallet Balance & Action Header */}
      <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#991B1B] dark:text-red-400 shrink-0" aria-hidden="true" />
              <span>Ví Thành Viên — {wallet.ownerName}</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1">
              Theo dõi số dư Công đức ảo, số dư Ví VNĐ trả trước, lịch sử mua vật phẩm thờ cúng và mô phỏng quy trình nạp Công đức minh bạch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="settings-topup-merit-btn"
              onClick={() => setTopUpOpen((v) => !v)}
              className="px-4 py-2 text-sm font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white flex items-center gap-2 min-h-[42px] whitespace-nowrap"
            >
              <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{topUpOpen ? 'Thu gọn khung Nạp Công đức' : 'Nạp Công đức'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAncestralHall}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
            >
              <span>Vào Nhà thờ Tổ đặt lễ</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3-Column Balance Summary Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-md p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">
              Số dư Công đức ảo (Điểm Thành Tâm)
            </div>
            <div
              data-testid="settings-wallet-merit-balance"
              className="text-2xl font-semibold font-mono-tabular text-amber-800 dark:text-amber-300 mt-1"
            >
              {wallet.virtualPointsBalance.toLocaleString('vi-VN')} điểm
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
              Dùng để dâng hương, hoa, đèn và lễ vật trong Nhà thờ Tổ trực tuyến.
            </div>
          </div>

          <div className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-md p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">
              Số dư Ví VNĐ trả trước
            </div>
            <div
              data-testid="settings-wallet-vnd-balance"
              className="text-2xl font-semibold font-mono-tabular text-emerald-800 dark:text-emerald-300 mt-1"
            >
              {wallet.vndPrepaidBalance.toLocaleString('vi-VN')} đ
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 font-mono-tabular">
              Đang chờ đối soát ngân hàng: {wallet.vndPendingBankTopup.toLocaleString('vi-VN')} đ
            </div>
          </div>

          <div className="border border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-md p-4">
            <div className="text-xs text-stone-500 dark:text-stone-400">
              Lượt mua vật phẩm thờ cúng
            </div>
            <div
              data-testid="settings-wallet-purchase-count"
              className="text-2xl font-semibold font-mono-tabular text-stone-950 dark:text-stone-50 mt-1"
            >
              {purchaseTransactions.length} giao dịch
            </div>
            <div className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
              Tổng cộng {wallet.transactions.length} bút toán ghi nhận trong Ví.
            </div>
          </div>
        </div>

        {/* Realistic Top-Up Simulation Drawer / Inline Form */}
        {topUpOpen && (
          <form
            onSubmit={handleSubmitRealisticTopUp}
            data-testid="realistic-topup-panel"
            className="border border-amber-300 dark:border-amber-800 bg-[#FBF9F5] dark:bg-[#141210] rounded-lg p-5 space-y-5"
          >
            {/* Warning Banner */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white text-xs font-bold">!</span>
                </div>
                <div>
                  <h4 className="font-medium text-red-800 dark:text-red-200 mb-1">
                    ⚠️ GIAO DỊCH CHỈ DÙNG ĐỂ KIỂM THỬ
                  </h4>
                  <p className="text-sm text-red-700 dark:text-red-300">
                    Tất cả chức năng thanh toán tiền thật (VNĐ, QR code) chỉ là giao diện mô phỏng.
                    Không thực hiện chuyển khoản hay thanh toán thật. Dữ liệu chỉ để kiểm thử UI/UX.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div>
                <h3 className="text-base font-semibold text-stone-950 dark:text-stone-50">
                  MÔ PHỎNG Quy trình Nạp Công đức Thực tế
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  Chọn mức nạp, xem thông tin chuyển khoản/QR đối soát và tạo lệnh giao dịch GIẢ LẬP.
                  <span className="text-red-600 dark:text-red-400 font-medium">
                    KHÔNG THỰC CHUYỂN KHOẢN THẬT.
                  </span>
                </p>
              </div>
              <button
                type="button"
                data-testid="quick-free-merit-btn"
                onClick={() => {
                  const res = onTopUpWallet('virtual_merit', 200);
                  setStepFeedback({ type: 'success', text: res.message });
                }}
                className="px-3 py-1.5 text-xs font-medium rounded border border-amber-700/40 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 hover:bg-amber-100/70 whitespace-nowrap"
              >
                +200 Điểm Công đức ảo (Sinh hoạt)
              </button>
            </div>

            {stepFeedback && (
              <div
                role="status"
                data-testid="topup-feedback-banner"
                className={`p-3 rounded-md border text-xs leading-relaxed ${
                  stepFeedback.type === 'success'
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    : stepFeedback.type === 'error'
                    ? 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-950 dark:text-amber-200'
                }`}
              >
                <div>{stepFeedback.text}</div>
                {stepFeedback.referenceCode && (
                  <div className="mt-1 font-mono-tabular font-semibold">
                    Mã tham chiếu giao dịch: {stepFeedback.referenceCode}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Step 1: Amount & Method */}
              <div className="lg:col-span-7 space-y-4 text-xs sm:text-sm">
                <div>
                  <div className="font-medium mb-2">Bước 1: Chọn mức Công đức (VNĐ)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5">
                    {PRESET_VND_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTopUpAmount(amt)}
                        className={`px-3 py-2 rounded-md border font-mono-tabular text-xs font-semibold min-h-[40px] transition-colors ${
                          topUpAmount === amt
                            ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-950'
                            : 'bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 hover:border-stone-500'
                        }`}
                      >
                        {amt.toLocaleString('vi-VN')} đ
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label htmlFor="custom-topup-vnd" className="text-xs text-stone-600 dark:text-stone-400 shrink-0">
                      Hoặc nhập số tiền khác:
                    </label>
                    <input
                      id="custom-topup-vnd"
                      type="number"
                      min={10000}
                      step={10000}
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="px-3 py-2 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono-tabular text-xs min-h-[38px] w-44"
                    />
                    <span className="text-xs text-amber-800 dark:text-amber-300 font-mono-tabular">
                      Quy đổi thưởng: +{previewBonusMerit.toLocaleString('vi-VN')} điểm Công đức ảo
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-medium">Bước 2: Chọn kênh thanh toán / đối soát</div>
                  <label className="flex items-start gap-2.5 p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 cursor-pointer">
                    <input
                      type="radio"
                      name="topup-channel"
                      checked={topUpChannel === 'vietqr_bank'}
                      onChange={() => setTopUpChannel('vietqr_bank')}
                      className="mt-0.5 accent-[#991B1B]"
                    />
                    <div className="text-xs">
                      <div className="font-semibold flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                        <span>Chuyển khoản VietQR Ngân hàng Dòng họ (Quy trình thực tế)</span>
                      </div>
                      <div className="text-stone-500 dark:text-stone-400 mt-0.5">
                        Sinh mã tham chiếu <code>HODO-NAP-...</code> ở trạng thái chờ đối soát. Tiền chỉ cộng vào số dư khi Thủ quỹ / Webhook xác nhận.
                      </div>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 cursor-pointer">
                    <input
                      type="radio"
                      name="topup-channel"
                      checked={topUpChannel === 'ewallet_adapter'}
                      onChange={() => setTopUpChannel('ewallet_adapter')}
                      className="mt-0.5 accent-[#991B1B]"
                    />
                    <div className="text-xs">
                      <div className="font-semibold flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                        <span>Cổng Ví điện tử MoMo / ZaloPay / VNPay (Adapter)</span>
                      </div>
                      <div className="text-stone-500 dark:text-stone-400 mt-0.5">
                        Tạo phiên chờ thanh toán cổng trung gian (yêu cầu gắn API Merchant tại máy chủ khi triển khai thật).
                      </div>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 cursor-pointer">
                    <input
                      type="radio"
                      name="topup-channel"
                      checked={topUpChannel === 'sandbox_test'}
                      onChange={() => setTopUpChannel('sandbox_test')}
                      className="mt-0.5 accent-[#991B1B]"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                        Nạp thử Sandbox (Cộng ngay để kiểm thử trên trình duyệt)
                      </div>
                      <div className="text-stone-500 dark:text-stone-400 mt-0.5">
                        Không phát sinh giao dịch tiền thật — chỉ dùng để test ngay việc mua vật phẩm trên Nhà thờ Tổ.
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Step 2 Preview Card: Transfer / Adapter Slip */}
              <div className="lg:col-span-5 border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 rounded-md p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2">
                  <span className="font-semibold flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#991B1B] dark:text-red-400" aria-hidden="true" />
                    <span>Phiếu thông tin nạp Công đức</span>
                  </span>
                  <span className="font-mono-tabular text-[11px] text-stone-500">
                    Adapter mẫu
                  </span>
                </div>

                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Đơn vị thụ hưởng:</dt>
                    <dd className="font-medium text-right">Quỹ Từ Đường Họ Đỗ Tự Huy</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Số tiền nạp:</dt>
                    <dd className="font-mono-tabular font-bold text-stone-950 dark:text-stone-50">
                      {topUpAmount.toLocaleString('vi-VN')} đ
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Điểm Công đức ảo cộng thêm:</dt>
                    <dd className="font-mono-tabular font-semibold text-amber-800 dark:text-amber-300">
                      +{previewBonusMerit.toLocaleString('vi-VN')} điểm
                    </dd>
                  </div>
                  <div className="pt-1">
                    <dt className="text-stone-500 mb-0.5">Nội dung chuyển khoản gợi ý:</dt>
                    <dd className="font-mono-tabular p-2 rounded bg-[#FBF9F5] dark:bg-stone-950 border border-stone-200 dark:border-stone-800 break-all">
                      {previewTransferMemo}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-start gap-1.5 text-[11px] text-stone-600 dark:text-stone-400 pt-1">
                  <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    Hệ thống không lưu số thẻ ngân hàng hoặc mã PIN. Khi bấm xác nhận, lệnh sẽ xuất hiện ở bảng lịch sử bên dưới để Thủ quỹ đối soát.
                  </span>
                </div>

                <button
                  type="submit"
                  data-testid="submit-realistic-topup-btn"
                  disabled={isOffline}
                  className="w-full px-4 py-2.5 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-medium min-h-[42px] disabled:opacity-45"
                >
                  {topUpChannel === 'sandbox_test'
                    ? 'Xác nhận Nạp thử Sandbox ngay'
                    : 'Xác nhận tạo lệnh Nạp Công đức (Chờ đối soát)'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* D3 Bar Chart: Công đức Accumulation & Incense Frequency (Month / Quarter / Year) */}
      <WalletAnalyticsChart
        wallet={wallet}
        placedOfferings={placedOfferings}
        tributes={tributes}
        reducedMotion={reducedMotion}
      />

      {/* Transaction History Section */}
      <div className="border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
          <div>
            <h3 className="font-serif-display text-lg font-semibold text-stone-950 dark:text-stone-50">
              Lịch sử giao dịch Ví &amp; Mua vật phẩm thờ cúng
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Hiển thị đầy đủ các lần mua nhang, hoa, đèn, lễ vật đặt tại tọa độ Nhà thờ Tổ và các lệnh nạp Công đức.
            </p>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-md bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 gap-1">
            {[
              { id: 'all' as const, label: `Tất cả (${wallet.transactions.length})` },
              {
                id: 'purchases' as const,
                label: `Mua vật phẩm thờ cúng (${purchaseTransactions.length})`,
              },
              {
                id: 'topups' as const,
                label: `Nạp Công đức (${wallet.transactions.length - purchaseTransactions.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`wallet-tx-filter-${tab.id}`}
                onClick={() => setTxFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap ${
                  txFilter === tab.id
                    ? 'bg-white dark:bg-stone-800 text-stone-950 dark:text-stone-50 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-8 text-center text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            Chưa có giao dịch nào trong nhóm đã chọn. Hãy dâng lễ tại Nhà thờ Tổ Trực tuyến hoặc nạp Công đức ở trên.
          </div>
        ) : (
          <div
            data-testid="settings-wallet-tx-list"
            className="divide-y divide-stone-200 dark:divide-stone-800"
          >
            {filteredTransactions.map((tx) => {
              const isAwaitingTopUp =
                tx.type === 'topup_vnd_pending_bank' &&
                tx.status === 'awaiting_reconciliation';

              return (
                <div
                  key={tx.id}
                  data-testid={`wallet-tx-row-${tx.id}`}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-stone-700 dark:text-stone-300">
                        {TX_TYPE_LABEL[tx.type]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {new Date(tx.createdAt).toLocaleString('vi-VN')}
                      </span>
                      {tx.coordinateCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular font-medium text-[#991B1B] dark:text-amber-300">
                            Tọa độ {tx.coordinateCode}
                          </span>
                        </>
                      )}
                      {tx.referenceCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">Mã: {tx.referenceCode}</span>
                        </>
                      )}
                    </div>

                    <div className="font-medium text-stone-950 dark:text-stone-50">
                      {tx.summary}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {tx.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hoàn tất</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            Chờ thủ quỹ / webhook đối soát
                            {tx.pendingVndAmount
                              ? ` (${tx.pendingVndAmount.toLocaleString('vi-VN')} đ)`
                              : ''}
                          </span>
                        </span>
                      )}
                      {tx.paymentChannelLabel && (
                        <span className="text-stone-500 dark:text-stone-400">
                          · {tx.paymentChannelLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0 md:text-right">
                    <div className="font-mono-tabular font-semibold text-xs sm:text-sm">
                      {tx.vndDelta !== 0 && (
                        <div
                          className={
                            tx.vndDelta > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-[#991B1B] dark:text-red-400'
                          }
                        >
                          {tx.vndDelta > 0 ? '+' : ''}
                          {tx.vndDelta.toLocaleString('vi-VN')} đ
                        </div>
                      )}
                      {tx.virtualPointsDelta !== 0 && (
                        <div
                          className={
                            tx.virtualPointsDelta > 0
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-[#991B1B] dark:text-red-400'
                          }
                        >
                          {tx.virtualPointsDelta > 0 ? '+' : ''}
                          {tx.virtualPointsDelta.toLocaleString('vi-VN')} điểm
                        </div>
                      )}
                      {tx.vndDelta === 0 && tx.virtualPointsDelta === 0 && tx.pendingVndAmount && (
                        <div className="text-amber-700 dark:text-amber-300">
                          +{tx.pendingVndAmount.toLocaleString('vi-VN')} đ (Chờ)
                        </div>
                      )}
                    </div>

                    {isAwaitingTopUp && canConfirmBankTopup && (
                      <button
                        type="button"
                        data-testid={`confirm-topup-${tx.id}`}
                        onClick={() => {
                          const res = onConfirmBankTopup(tx.id);
                          setStepFeedback({
                            type: res.ok ? 'success' : 'error',
                            text: res.message,
                          });
                        }}
                        className="px-3 py-1.5 rounded border border-emerald-700/45 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/70 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center gap-1.5 min-h-[34px] whitespace-nowrap"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Xác nhận đối soát</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
