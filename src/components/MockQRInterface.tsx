import React, { useState, useEffect } from 'react';
import { CreditCard, Smartphone, Wallet, QrCode, AlertTriangle, Copy, Check } from 'lucide-react';
import type { OfferingItem } from '../types/genealogy';

interface MockQRInterfaceProps {
  item: OfferingItem;
  amount: number;
  currency: 'VND' | 'POINTS';
  onPaymentComplete?: () => void;
}

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ComponentType<any>;
  description: string;
  isQR: boolean;
  note: string;
}

export function MockQRInterface({ item, amount, currency, onPaymentComplete }: MockQRInterfaceProps) {
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [showQR, setShowQR] = useState(false);
  const [qrData, setQrData] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);

  const isRealMoney = currency === 'VND';

  const mockPaymentMethods: PaymentMethod[] = [
    {
      id: 'qr_mock',
      name: 'QR Code Mô Phỏng',
      icon: QrCode,
      description: 'Quét mã QR để thanh toán thử nghiệm',
      isQR: true,
      note: 'Mã QR tự động tạo, dùng để kiểm tra giao diện'
    },
    {
      id: 'bank_transfer_mock',
      name: 'Chuyển Ngân Hàng Mô Phỏng',
      icon: CreditCard,
      description: 'Sử dụng tài khoản ngân hàng thử nghiệm',
      isQR: false,
      note: 'STK: 123456789 - Ngân hàng: Mô Phỏng - Chủ TK: Dòng Họ Đỗ'
    },
    {
      id: 'ewallet_mock',
      name: 'Ví Điện Tử Mô Phỏng',
      icon: Smartphone,
      description: 'Sử dụng ví MoMo/ZaloPay thử nghiệm',
      isQR: false,
      note: 'Tài khoản: test@demo.vn - Số dư: 10,000,000đ'
    }
  ];

  useEffect(() => {
    if (selectedMethod && showQR) {
      // Generate mock QR data
      const mockRefCode = `MERIT_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      const mockQRContent = JSON.stringify({
        type: 'payment_mock',
        refCode: mockRefCode,
        amount: amount,
        currency: currency,
        itemName: item.name,
        timestamp: new Date().toISOString(),
        mock: true
      });
      setQrData(mockQRContent);

      // Auto-success after 2 seconds for demo
      const timer = setTimeout(() => {
        handlePaymentSuccess();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [selectedMethod, showQR, amount, currency, item.name]);

  const handleSelectMethod = (methodId: string) => {
    setSelectedMethod(methodId);
    setShowQR(methodId === 'qr_mock');
  };

  const handleCopyQR = async () => {
    try {
      await navigator.clipboard.writeText(qrData);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy QR data:', err);
    }
  };

  const handlePaymentSuccess = () => {
    setProcessing(false);
    onPaymentComplete?.();
  };

  const handleConfirmPayment = () => {
    setProcessing(true);

    // Simulate payment processing
    setTimeout(() => {
      handlePaymentSuccess();
    }, 1500);
  };

  const selectedPaymentMethod = mockPaymentMethods.find(m => m.id === selectedMethod);

  return (
    <div className="space-y-6">
      {/* Mock Warning Banner */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-medium text-amber-800 dark:text-amber-200 mb-1">
              {isRealMoney ? 'THANH TOÁN THỬ NGHIỆM' : 'NẠP ĐIỂM MÔ PHỎNG'}
            </h4>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              {isRealMoney
                ? 'Giao dịch này chỉ để kiểm tra giao diện. Không thực tế chuyển khoản.'
                : 'Điểm ảo dùng trong game, không có giá trị thật và không quy đổi.'
              }
            </p>
          </div>
        </div>
      </div>

      {/* Item Details */}
      <div className="bg-stone-50 dark:bg-stone-800 rounded-lg p-4">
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
      <div className="space-y-3">
        <h4 className="font-medium text-stone-950 dark:text-stone-50">
          Chọn phương thức thanh toán thử nghiệm
        </h4>

        {mockPaymentMethods.map((method) => (
          <button
            key={method.id}
            onClick={() => handleSelectMethod(method.id)}
            className={`w-full text-left p-4 rounded-lg border transition-colors ${
              selectedMethod === method.id
                ? 'border-[#059669] bg-[#059669]/5 dark:bg-[#059669]/10'
                : 'border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 bg-stone-100 dark:bg-stone-700">
                <method.icon className="w-5 h-5 text-stone-600 dark:text-stone-400" />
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
                {method.isQR && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                    <QrCode className="w-3 h-3" />
                    <span>Yêu cầu quét mã QR</span>
                  </div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* QR Code Display */}
      {showQR && selectedPaymentMethod && (
        <div className="bg-white dark:bg-stone-900 rounded-lg border border-stone-200 dark:border-stone-800 p-6">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="w-48 h-48 bg-gray-100 dark:bg-stone-800 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <QrCode className="w-24 h-24 mx-auto text-gray-400 dark:text-stone-600" />
                  <p className="text-xs text-gray-500 dark:text-stone-400 mt-2">
                    Mã QR mô phỏng
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Mã tham chiếu: <span className="font-mono text-blue-600 dark:text-blue-400">
                  {qrData.split('refCode":')[1]?.split(',')[0]?.replace(/"/g, '') || 'MERIT_MOCK'}
                </span>
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Quét mã này bằng ứng dụng ngân hàng/ví điện tử để hoàn thành giao dịch thử nghiệm
              </p>
            </div>

            <div className="flex gap-2 justify-center">
              <button
                onClick={handleCopyQR}
                className="flex items-center gap-2 px-4 py-2 text-sm text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 rounded-md hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Đã sao chép' : 'Sao chép mã'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            setSelectedMethod('');
            setShowQR(false);
          }}
          className="flex-1 px-4 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 rounded-md hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
        >
          Quay lại
        </button>
        <button
          onClick={handleConfirmPayment}
          disabled={!selectedMethod || processing}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[#059669] rounded-md hover:bg-[#059669]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {processing ? 'Đang xử lý...' : 'Xác nhận giao dịch thử nghiệm'}
        </button>
      </div>

      {/* Footer Note */}
      <div className="text-center">
        <p className="text-xs text-stone-500 dark:text-stone-400">
          ⚠️ Giao dịch này sẽ không tính tiền thật. Mã QR tự động tạo cho mục đích kiểm thử UI.
        </p>
      </div>
    </div>
  );
}