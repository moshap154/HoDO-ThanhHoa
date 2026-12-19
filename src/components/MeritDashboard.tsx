import React, { useState, useEffect } from 'react';
import { Award, Gift, History, PlusCircle, Download, Smartphone, CreditCard, Wallet, TrendingUp, Calendar, Users } from 'lucide-react';
import type { Transaction, UserVirtualBalance } from '../data/shopData';

interface MeritDashboardProps {
  userId: string;
  userName: string;
  userBalance: UserVirtualBalance;
  transactions: Transaction[];
}

export const MeritDashboard: React.FC<MeritDashboardProps> = ({
  userId,
  userName,
  userBalance,
  transactions
}) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year' | 'all'>('month');
  const [showQRModal, setShowQRModal] = useState(false);

  // Filter transactions by period
  const filteredTransactions = transactions.filter(transaction => {
    const date = new Date(transaction.timestamp);
    const now = new Date();

    switch (selectedPeriod) {
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return date >= weekAgo;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return date >= monthAgo;
      case 'year':
        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        return date >= yearAgo;
      default:
        return true;
    }
  });

  // Calculate statistics
  const totalEarned = transactions
    .filter(t => t.totalAmount > 0)
    .reduce((sum, t) => sum + t.totalAmount, 0);

  const totalSpent = transactions
    .filter(t => t.totalAmount < 0)
    .reduce((sum, t) => sum + Math.abs(t.totalAmount), 0);

  const topContributions = transactions
    .filter(t => t.totalAmount > 0)
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 5);

  return (
    <div className="merit-dashboard space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Award className="w-8 h-8" />
              Bảng Công Đức
            </h2>
            <p className="text-purple-100">Theo dõi điểm thành tâm và đóng góp cho dòng họ</p>
          </div>
          <div className="text-right">
            <p className="text-sm opacity-90">Số dư hiện tại</p>
            <p className="text-3xl font-bold">{userBalance.balance.toLocaleString()}</p>
            <p className="text-xs opacity-75">điểm ảo</p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
              <PlusCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-sm text-stone-600 dark:text-stone-400">Tổng điểm nhận</p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400">
                +{totalEarned.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
              <Gift className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="text-sm text-stone-600 dark:text-stone-400">Tổng điểm dùng</p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">
                -{totalSpent.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-stone-600 dark:text-stone-400">Hoạt động</p>
              <p className="text-xl font-bold text-purple-600 dark:text-purple-400">
                {transactions.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Section */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
            Mã QR Công Đức
          </h3>
          <button
            onClick={() => setShowQRModal(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Xem QR Mã
          </button>
        </div>

        <div className="bg-gray-50 dark:bg-stone-800 rounded-lg p-4 text-center">
          <div className="w-32 h-32 mx-auto bg-white border-2 border-dashed border-stone-300 rounded-lg flex items-center justify-center">
            <QRCode value={`user:${userId}:${Date.now()}`} size={120} />
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-2">
            Quét mã QR để quyên góp công đức
          </p>
        </div>
      </div>

      {/* Top Contributions */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-yellow-500" />
          Ghi nhận đóng góp nổi bật
        </h3>

        {topContributions.length > 0 ? (
          <div className="space-y-3">
            {topContributions.map((transaction, index) => (
              <div key={transaction.id} className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-yellow-600 dark:text-yellow-400">
                      {index + 1}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-stone-900 dark:text-stone-100">
                      {transaction.itemName}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">
                      {new Date(transaction.timestamp).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-green-600 dark:text-green-400">
                  +{transaction.totalAmount.toLocaleString()}đ
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-600 dark:text-stone-400 text-center py-4">
            Chưa có đóng góp nào được ghi nhận
          </p>
        )}
      </div>

      {/* Transaction History */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <History className="w-5 h-5" />
            Lịch sử giao dịch
          </h3>

          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as any)}
            className="px-3 py-1 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-stone-800 text-sm"
          >
            <option value="week">Tuần này</option>
            <option value="month">Tháng này</option>
            <option value="year">Năm nay</option>
            <option value="all">Tất cả</option>
          </select>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredTransactions.map(transaction => (
            <div key={transaction.id} className="flex items-center justify-between p-3 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  transaction.totalAmount > 0
                    ? 'bg-green-100 dark:bg-green-900'
                    : 'bg-red-100 dark:bg-red-900'
                }`}>
                  {transaction.totalAmount > 0 ? (
                    <PlusCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                  ) : (
                    <Gift className="w-4 h-4 text-red-600 dark:text-red-400" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-stone-900 dark:text-stone-100">
                    {transaction.itemName}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {new Date(transaction.timestamp).toLocaleDateString('vi-VN')} · {transaction.orderNumber}
                  </p>
                </div>
              </div>
              <span className={`font-semibold ${
                transaction.totalAmount > 0
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {transaction.totalAmount > 0 ? '+' : '-'}
                {Math.abs(transaction.totalAmount).toLocaleString()}đ
              </span>
            </div>
          ))}

          {filteredTransactions.length === 0 && (
            <p className="text-sm text-stone-600 dark:text-stone-400 text-center py-4">
              Không có giao dịch trong khoảng thời gian đã chọn
            </p>
          )}
        </div>
      </div>

      {/* QR Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-stone-900 rounded-lg p-6 max-w-sm w-full">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-4">Mã QR Quyên Góp</h3>
              <div className="bg-white border-2 border-stone-300 rounded-lg p-4 mb-4">
                <QRCode
                  value={`MERIT:${userId}:${userName}:${Date.now()}`}
                  size={200}
                  level="H"
                />
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-400 mb-4">
                Quét mã QR để quyên góp công đức vào dòng họ
              </p>
              <button
                onClick={() => setShowQRModal(false)}
                className="w-full py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
              Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Simple QRCode component for demonstration
const QRCode: React.FC<{ value: string; size: number; level?: 'L' | 'M' | 'Q' | 'H' }> = ({
  value,
  size,
  level = 'M'
}) => {
  // This is a placeholder for QR code generation
  // In a real implementation, you would use a proper QR code library
  return (
    <div
      className="bg-stone-100 dark:bg-stone-800 flex items-center justify-center font-mono text-xs text-stone-600 dark:text-stone-400"
      style={{ width: size, height: size }}
    >
      QR: {value.slice(0, 20)}...
    </div>
  );
};