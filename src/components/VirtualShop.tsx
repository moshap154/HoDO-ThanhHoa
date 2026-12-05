import React, { useState, useMemo } from 'react';
import { ShoppingBag, CreditCard, Coins, AlertCircle, Info } from 'lucide-react';
import type { OfferingItem, ClanUnit, RoleId } from '../types/genealogy';
import { createAccessControlMatrix, filterOfferingsByAccess } from '../utils/accessControl';

interface VirtualShopProps {
  offerings: OfferingItem[];
  userVirtualPoints: number;
  userVndBalance: number;
  userRole: RoleId;
  userName: string;
  userUnitUid?: string;
  allUnits: ClanUnit[];
  onSelectItem?: (item: OfferingItem) => void;
  onBuyWithVirtualPoints?: (itemId: string) => void;
  onBuyWithVnd?: (itemId: string) => void;
}

export function VirtualShop({
  offerings,
  userVirtualPoints,
  userVndBalance,
  userRole,
  userName,
  userUnitUid,
  allUnits,
  onSelectItem,
  onBuyWithVirtualPoints,
  onBuyWithVnd
}: VirtualShopProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [accessControl] = useState(() =>
    createAccessControlMatrix(userRole, userName, userUnitUid, allUnits)
  );

  // Filter offerings based on access control
  const accessibleOfferings = useMemo(() => {
    return filterOfferingsByAccess(offerings, accessControl, userVirtualPoints);
  }, [offerings, accessControl, userVirtualPoints]);

  // Filter by category
  const categorizedOfferings = useMemo(() => {
    if (selectedCategory === 'all') {
      return accessibleOfferings;
    }
    return accessibleOfferings.filter(item => item.category === selectedCategory);
  }, [accessibleOfferings, selectedCategory]);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = [...new Set(offerings.map(item => item.category))];
    return cats.map(cat => ({
      id: cat,
      label: getCategoryLabel(cat)
    }));
  }, [offerings]);

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      nhang: 'Nhang hương',
      hoa: 'Hoa tươi',
      den: 'Đèn nến',
      le_vat: 'Lễ vật cúng',
      cong_duc: 'Vật phẩm công đức'
    };
    return labels[category] || category;
  };

  const handleBuyVirtual = (itemId: string) => {
    if (accessControl.canBuyWithVirtualPoints) {
      onBuyWithVirtualPoints?.(itemId);
    }
  };

  const handleBuyVnd = (itemId: string) => {
    if (accessControl.canBuyWithVnd) {
      onBuyWithVnd?.(itemId);
    }
  };

  if (!accessControl.canAccessShop) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center gap-2 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
          <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-200">
              Cửa hàng chỉ dành cho thành viên gia phả
            </p>
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Vui lòng đăng nhập để truy cập cửa hàng vật phẩm thờ cúng
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Shop Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-stone-950 dark:text-stone-50 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            Cửa hàng Điểm Thành Tâm
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Mua vật phẩm thờ cúng bằng Điểm Thành Tâm ảo. Không quy đổi tiền thật.
          </p>
        </div>

        {/* User Balance */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1 bg-amber-100 dark:bg-amber-900/30 px-3 py-1.5 rounded-full">
            <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="font-medium text-amber-800 dark:text-amber-200">
              {userVirtualPoints.toLocaleString('vi-VN')} điểm
            </span>
          </div>
          {accessControl.canBuyWithVnd && (
            <div className="flex items-center gap-1 bg-emerald-100 dark:bg-emerald-900/30 px-3 py-1.5 rounded-full">
              <CreditCard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-medium text-emerald-800 dark:text-emerald-200">
                {userVndBalance.toLocaleString('vi-VN')} đ
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Access Control Notice */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm">
            <p className="font-medium text-blue-800 dark:text-blue-200">
              Quyền truy cập hiện tại: {getRoleLabel(userRole)}
            </p>
            <p className="text-blue-700 dark:text-blue-300">
              {accessControl.canBuyWithVirtualPoints
                ? 'Bạn có thể sử dụng Điểm Thành Tấm ảo để mua vật phẩm.'
                : 'Bạn không thể mua vật phẩm với Điểm Thành Tâm ảo.'
              }
            </p>
            {accessControl.canBuyWithVnd && (
              <p className="text-blue-700 dark:text-blue-300">
                Bạn có thể sử dụng VNĐ để mua vật phẩm (chức năng quản trị).
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
            selectedCategory === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          Tất cả ({accessibleOfferings.length})
        </button>
        {categories.map((cat) => {
          const count = accessibleOfferings.filter(item => item.category === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categorizedOfferings.map((item) => (
          <ShopItemCard
            key={item.id}
            item={item}
            userVirtualPoints={userVirtualPoints}
            userVndBalance={userVndBalance}
            canBuyVirtual={accessControl.canBuyWithVirtualPoints}
            canBuyVnd={accessControl.canBuyWithVnd}
            onSelect={() => onSelectItem?.(item)}
            onBuyVirtual={() => handleBuyVirtual(item.id)}
            onBuyVnd={() => handleBuyVnd(item.id)}
          />
        ))}
      </div>

      {categorizedOfferings.length === 0 && (
        <div className="text-center py-8">
          <p className="text-stone-500 dark:text-stone-400">
            Không có vật phẩm nào phù hợp với quyền truy cập và số dư hiện tại.
          </p>
        </div>
      )}
    </div>
  );
}

interface ShopItemCardProps {
  item: OfferingItem;
  userVirtualPoints: number;
  userVndBalance: number;
  canBuyVirtual: boolean;
  canBuyVnd: boolean;
  onSelect?: () => void;
  onBuyVirtual?: () => void;
  onBuyVnd?: () => void;
}

function ShopItemCard({
  item,
  userVirtualPoints,
  userVndBalance,
  canBuyVirtual,
  canBuyVnd,
  onSelect,
  onBuyVirtual,
  onBuyVnd
}: ShopItemCardProps) {
  const canAffordVirtual = canBuyVirtual && item.virtualMeritCost <= userVirtualPoints;
  const canAffordVnd = canBuyVnd && item.realValueVnd <= userVndBalance;

  return (
    <div className="bg-white dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <div className="shrink-0">
          <div className="w-12 h-12 rounded bg-[#FBF9F5] dark:bg-[#141210] flex items-center justify-center border border-stone-200 dark:border-stone-800">
            <div className="w-6 h-6 bg-[#059669] rounded"></div>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-stone-950 dark:text-stone-50 text-sm">
            {item.name}
          </h4>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
            {item.shortDesc}
          </p>

          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
              {getCategoryLabel(item.category)}
            </span>
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              {item.durationHours}h
            </span>
          </div>

          {/* Pricing */}
          <div className="mt-3 space-y-1">
            {item.virtualMeritCost > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  Điểm Thành Tâm:
                </span>
                <span className={`text-xs font-medium ${
                  canAffordVirtual ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'
                }`}>
                  {item.virtualMeritCost} điểm
                </span>
              </div>
            )}

            {item.realValueVnd > 0 && canBuyVnd && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  VNĐ (Quản trị):
                </span>
                <span className={`text-xs font-medium ${
                  canAffordVnd ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                }`}>
                  {item.realValueVnd.toLocaleString('vi-VN')} đ
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-3 flex gap-1">
            <button
              onClick={onSelect}
              className="flex-1 px-2 py-1 text-xs bg-stone-100 dark:bg-stone-700 hover:bg-stone-200 dark:hover:bg-stone-600 rounded transition-colors"
            >
              Chi tiết
            </button>

            {item.virtualMeritCost > 0 && canAffordVirtual && (
              <button
                onClick={onBuyVirtual}
                className="flex-1 px-2 py-1 text-xs bg-amber-600 hover:bg-amber-700 text-white rounded transition-colors"
              >
                Mua
              </button>
            )}

            {item.realValueVnd > 0 && canBuyVnd && canAffordVnd && (
              <button
                onClick={onBuyVnd}
                className="flex-1 px-2 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors"
              >
                Mua
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function getCategoryLabel(category: string) {
  const labels: Record<string, string> = {
    nhang: 'Nhang',
    hoa: 'Hoa',
    den: 'Đèn',
    le_vat: 'Lễ',
    cong_duc: 'Công Đức'
  };
  return labels[category] || category;
}

function getRoleLabel(role: RoleId) {
  const labels: Record<string, string> = {
    guest: 'Khách',
    member: 'Thành viên',
    editor: 'Biên tập viên',
    clan_admin: 'Quản lý họ tộc',
    super_admin: 'Quản trị viên'
  };
  return labels[role] || role;
}