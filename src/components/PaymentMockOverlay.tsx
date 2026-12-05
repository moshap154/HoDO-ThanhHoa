import React, { useState } from 'react';
import { AlertCircle, CreditCard, Smartphone, Wallet, X } from 'lucide-react';
import type { OfferingItem } from '../types/genealogy';

interface PaymentMockOverlayProps {
  item: OfferingItem;
  amount: number;
  currency: 'VND' | 'POINTS';
  onClose: () => void;
  onMockPayment?: () => void;
}

export function PaymentMockOverlay({
  item,
  amount,
  currency,
  onClose,
  onMockPayment
}: PaymentMockOverlayProps) {
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [processing, setProcessing] = useState(false);

  const isRealMoney = currency === 'VND';
  const mockMethods = [
    {
      id: 'sandbox_test',
      name: 'Nạp thử nghiệm (Mô phỏng)',
      icon: Smartphone,
      description: 'Mô phỏng giao dịch trong môi trường sandbox',
      color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200',
      note: 'Tự động thành công cho mục đích kiểm thử'
    },
    {
      id: 'mock_bank',
      name: 'Ngân hàng giả lập',
      icon: CreditCard,
      description: 'Sử dụng thông tin thẻ thử nghiệm',
      color: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      note: 'Sử dụng: 4012 1234 5678 9012 - CVV: 123 - Hết hạn: 12/25'
    },
    {
      id: 'mock_wallet',
      name: 'Ví điện tử giả lập',
      icon: Wallet,
      description: 'Sử dụng ví MoMo/ZaloPay thử nghiệm',
      color: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      note: 'Tài khoản thử nghiệm: user@test.com - Số dư: 10,000,000đ'
    }
  ];

  const handleMockPayment = async () => {
    setProcessing(true);

    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    setProcessing(false);
    onMockPayment?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-900 rounded-lg max-w-md w-full p-6 relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-stone-950 dark:text-stone-50">
            {isRealMoney ? 'Giao dịch thử nghiệm' : 'Thanh toán điểm ảo'}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors"
          >
            <X className="w-5 h-5 text-stone-500" />
          </button>
        </div>

        {/* Warning Banner */}
        <div className="mb-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-amber-800 dark:text-amber-200 mb-1">
                {isRealMoney ? 'GIAO DỊCH GIẢ LẬP' : 'THANH TOÁN MÔ PHỎNG'}
              </h4>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                {isRealMoney
                  ? 'Đây là giao dịch giả lập chỉ để kiểm thử giao diện. Không thực chuyển khoản thật.'
                  : 'Điểm ảo dùng để kiểm thử chức năng. Không có giá trị thực.'
                }
              </p>
            </div>
          </div>
        </div>

        {/* Item Details */}
        <div className="bg-stone-50 dark:bg-stone-800 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-lg bg-[#059669]/10 flex items-center justify-center flex-shrink-0">
              <div className="w-6 h-6 bg-[#059669] rounded"></div>
            </div>
            <div className="flex-1">
              <h4 className="font-medium text-stone-950 dark:text-stone-50">
                {item.name}
              </h4>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                {item.shortDesc}
              </p>
              <div className="mt-2">
                <span className="text-lg font-semibold text-stone-950 dark:text-stone-50">
                  {amount.toLocaleString('vi-VN')} {currency}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="space-y-3 mb-6">
          <h4 className="font-medium text-stone-950 dark:text-stone-50">
            Chọn phương thức thanh toán thử nghiệm
          </h4>

          {mockMethods.map((method) => (
            <button
              key={method.id}
              onClick={() => setSelectedMethod(method.id)}
              className={`w-full text-left p-4 rounded-lg border transition-colors ${
                selectedMethod === method.id
                  ? 'border-[#059669] bg-[#059669]/5 dark:bg-[#059669]/10'
                  : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${method.color}`}>
                  <method.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-stone-950 dark:text-stone-50">
                    {method.name}
                  </div>
                  <div className="text-sm text-stone-600 dark:text-stone-400 mt-1">
                    {method.description}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                    {method.note}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 rounded-md hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleMockPayment}
            disabled={!selectedMethod || processing}
            className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[#059669] rounded-md hover:bg-[#059669]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {processing ? 'Đang xử lý...' : 'Xác nhận giao dịch thử nghiệm'}
          </button>
        </div>

        {/* Footer Note */}
        <div className="mt-4 text-center">
          <p className="text-xs text-stone-500 dark:text-stone-400">
            ⚠️ Giao dịch này sẽ không tính tiền thật. Dữ liệu chỉ để kiểm thử UI.
          </p>
        </div>
      </div>
    </div>
  );
}