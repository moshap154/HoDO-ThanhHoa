import React, { useState, useCallback } from 'react';
import { QrCode, Wallet, AlertCircle, CheckCircle, X } from 'lucide-react';
import type { OfferingItem } from '../types/genealogy';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletBalance: number;
  onTopUp?: (amount: number) => void;
}

interface VirtualBalanceProps {
  balance: number;
  onTopUp?: (amount: number) => void;
}

export function VirtualBalance({ balance, onTopUp }: VirtualBalanceProps) {
  const [showTopUpOptions, setShowTopUpOptions] = useState(false);

  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">ĐP</span>
          </div>
          <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
            Điểm Thành Tâm Ảo
          </span>
        </div>
        <span className="text-lg font-bold text-blue-800 dark:text-blue-300">
          {balance.toLocaleString('vi-VN')} điểm
        </span>
      </div>

      {onTopUp && (
        <button
          onClick={() => setShowTopUpOptions(!showTopUpOptions)}
          className="w-full mt-2 px-3 py-1.5 bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-md text-sm hover:bg-blue-200 dark:hover:bg-blue-700 transition-colors"
        >
          + Nạp điểm
        </button>
      )}

      {showTopUpOptions && onTopUp && (
        <div className="mt-2 space-y-1">
          {[1000, 5000, 10000].map((amount) => (
            <button
              key={amount}
              onClick={() => {
                onTopUp(amount);
                setShowTopUpOptions(false);
              }}
              className="w-full px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
            >
              +{amount.toLocaleString('vi-VN')} điểm
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function QRCodeModal({ isOpen, onClose, walletBalance, onTopUp }: QRCodeModalProps) {
  const [activeTab, setActiveTab] = useState<'qr' | 'balance'>('qr');
  const [mockTopUpAmount, setMockTopUpAmount] = useState(5000);

  const handleMockTopUp = useCallback(() => {
    onTopUp?.(mockTopUpAmount);
    onClose();
  }, [mockTopUpAmount, onTopUp, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-900 rounded-lg max-w-md w-full p-6 relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-stone-950 dark:text-stone-50">
            Công đức ảo - Nạp điểm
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
                GIAO DIỆCH GIẢ LẬP
              </h4>
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Đây là hệ thống điểm ảo để kiểm thử giao diện. Không có giá trị thực.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex mb-4 bg-stone-100 dark:bg-stone-800 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'qr'
                ? 'bg-white dark:bg-stone-700 text-stone-950 dark:text-stone-50 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <QRCode className="w-4 h-4 inline mr-1" />
            QR mã nạp
          </button>
          <button
            onClick={() => setActiveTab('balance')}
            className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'balance'
                ? 'bg-white dark:bg-stone-700 text-stone-950 dark:text-stone-50 shadow-sm'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <Wallet className="w-4 h-4 inline mr-1" />
            Số dư
          </button>
        </div>

        {/* QR Tab */}
        {activeTab === 'qr' && (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">
                Quét mã QR để nạp điểm Thành Tâm ảo
              </p>
              <div className="bg-white dark:bg-stone-800 p-4 rounded-lg border border-stone-200 dark:border-stone-700">
                {/* QR Code Placeholder */}
                <div className="w-48 h-48 mx-auto bg-gray-100 dark:bg-stone-700 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <QrCode className="w-24 h-24 text-gray-400 dark:text-stone-500 mx-auto mb-2" />
                    <p className="text-xs text-gray-500 dark:text-stone-400">
                      Mã QR nạp điểm
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-3">
                Mã QR có hiệu lực trong 5 phút
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-stone-700 dark:text-stone-300">
                Hoặc nạp thủ công:
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={mockTopUpAmount}
                  onChange={(e) => setMockTopUpAmount(Number(e.target.value))}
                  className="flex-1 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-stone-800 text-sm"
                  placeholder="Số điểm cần nạp"
                />
                <button
                  onClick={handleMockTopUp}
                  className="px-4 py-2 bg-[#059669] text-white rounded-md hover:bg-[#047857] text-sm font-medium transition-colors"
                >
                  Nạp điểm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Balance Tab */}
        {activeTab === 'balance' && (
          <VirtualBalance balance={walletBalance} onTopUp={onTopUp} />
        )}

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>
              Điểm ảo dùng để mua vật phẩm trong game, không quy đổi tiền mặt
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}