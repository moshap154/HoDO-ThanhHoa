import React, { useState, useCallback, useMemo } from 'react';
import {
  ShoppingCart,
  Package,
  Gift,
  BookOpen,
  Palette,
  PlusCircle,
  MinusCircle,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Wallet,
  History,
  Filter,
  Search
} from 'lucide-react';
import type { ShopItem, Transaction, UserVirtualBalance } from '../data/shopData';
import { SHOP_ITEMS, MOCK_USER_BALANCE, CONTRIBUTION_ACTIVITIES } from '../data/shopData';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';

interface VirtualShopProps {
  userId: string;
  userName: string;
  userRole: string;
}

// Helper components for better performance
const ShopItemCard: React.FC<{
  item: ShopItem;
  quantityInCart: number;
  onAddToCart: (item: ShopItem, quantity: number) => void;
  onQuantityChange: (itemId: string, quantity: number) => void;
  onRemoveFromCart: (itemId: string) => void;
}> = ({ item, quantityInCart, onAddToCart, onQuantityChange, onRemoveFromCart }) => {
  const handleAdd = useCallback(() => onAddToCart(item, 1), [item, onAddToCart]);
  const handleIncrement = useCallback(() => onQuantityChange(item.id, quantityInCart + 1), [item.id, quantityInCart, onQuantityChange]);
  const handleDecrement = useCallback(() => onQuantityChange(item.id, quantityInCart - 1), [item.id, quantityInCart, onQuantityChange]);
  const handleRemove = useCallback(() => onRemoveFromCart(item.id), [item.id, onRemoveFromCart]);

  return (
    <div key={item.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div>
            <h3 className="font-semibold text-lg text-gray-900">{item.nameVi}</h3>
            <p className="text-sm text-gray-600">{item.name}</p>
          </div>
          <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded text-sm font-medium">
            {item.price.toLocaleString()}₫
          </span>
        </div>

        <p className="text-gray-700 text-sm mb-3">{item.descriptionVi}</p>

        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500">
            Tồn kho: {item.quantity}
          </span>
          <span className="text-sm text-gray-500">
            Mua tối đa: {item.maxPerPurchase}
          </span>
        </div>

        {quantityInCart > 0 && (
          <div className="bg-purple-50 rounded-lg p-2 mb-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-purple-700">
                Đã chọn: {quantityInCart} x {item.price.toLocaleString()}₫
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDecrement}
                  className="w-6 h-6 bg-gray-200 hover:bg-gray-300 rounded flex items-center justify-center"
                >
                  <MinusCircle className="w-4 h-4" />
                </button>
                <button
                  onClick={handleRemove}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  Xóa
                </button>
                <button
                  onClick={handleIncrement}
                  className="w-6 h-6 bg-gray-200 hover:bg-gray-300 rounded flex items-center justify-center"
                >
                  <PlusCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handleAdd}
          disabled={item.quantity === 0}
          className={`w-full py-2 rounded-lg font-medium transition-colors ${
            item.quantity === 0
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : quantityInCart
              ? 'bg-orange-500 hover:bg-orange-600 text-white'
              : 'bg-purple-600 hover:bg-purple-700 text-white'
          }`}
        >
          {quantityInCart ? 'Đã chọn +' : 'Thêm vào giỏ'}
        </button>
      </div>
    </div>
  );
};

const ShopCategoryFilter: React.FC<{
  categories: Array<{ id: string; name: string; icon: any }>;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
}> = ({ categories, selectedCategory, onCategoryChange }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map(category => {
        const Icon = category.icon;
        return (
          <button
            key={category.id}
            onClick={() => onCategoryChange(category.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              selectedCategory === category.id
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="text-sm">{category.name}</span>
          </button>
        );
      })}
    </div>
  );
};

export const VirtualShop: React.FC<VirtualShopProps> = ({
  userId,
  userName,
  userRole
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<{item: ShopItem, quantity: number}[]>([]);
  const [userBalance, setUserBalance] = useState<UserVirtualBalance>(MOCK_USER_BALANCE);
  const [purchaseHistory, setPurchaseHistory] = useState<Transaction[]>([]);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseStatus, setPurchaseStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [showContributionModal, setShowContributionModal] = useState(false);
  const [selectedContribution, setSelectedContribution] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Memoize expensive calculations
  const filteredItems = useMemo(() => {
    return SHOP_ITEMS.filter(item => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch = searchTerm === '' ||
        item.nameVi.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.descriptionVi.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch && item.isActive;
    });
  }, [selectedCategory, searchTerm]);

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.item.price * item.quantity), 0);
  }, [cart]);

  const canPurchase = useMemo(() => {
    return cart.length > 0 && cartTotal <= userBalance.balance;
  }, [cart, cartTotal, userBalance.balance]);

  // Memoize categories
  const categories = useMemo(() => [
    { id: 'all', name: 'Tất cả', icon: Package },
    { id: 'incense', name: 'Hương thơm', icon: Gift },
    { id: 'offerings', name: 'Mâm cúng', icon: Gift },
    { id: 'memorial', name: 'Lưu niệm', icon: CheckCircle },
    { id: 'education', name: 'Giáo dục', icon: BookOpen },
    { id: 'cultural', name: 'Văn hóa', icon: Palette }
  ], []);

  // Memoized handlers
  const handleAddToCart = useCallback((item: ShopItem, quantity: number = 1) => {
    const existingItem = cart.find(cartItem => cartItem.item.id === item.id);

    if (existingItem) {
      const newQuantity = existingItem.quantity + quantity;
      if (newQuantity <= item.maxPerPurchase) {
        setCart(cart.map(cartItem =>
          cartItem.item.id === item.id
            ? { ...cartItem, quantity: newQuantity }
            : cartItem
        ));
      }
    } else {
      if (quantity <= item.maxPerPurchase) {
        setCart([...cart, { item, quantity }]);
      }
    }
  }, [cart]);

  const handleRemoveFromCart = useCallback((itemId: string) => {
    setCart(cart.filter(item => item.item.id !== itemId));
  }, [cart]);

  const handleQuantityChange = useCallback((itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      handleRemoveFromCart(itemId);
      return;
    }

    const item = cart.find(cartItem => cartItem.item.id === itemId)?.item;
    if (item && newQuantity <= item.maxPerPurchase) {
      setCart(cart.map(cartItem =>
        cartItem.item.id === itemId
          ? { ...cartItem, quantity: newQuantity }
          : cartItem
      ));
    }
  }, [cart, handleRemoveFromCart]);

  const handlePurchase = useCallback(async () => {
    if (!canPurchase) return;

    setPurchaseStatus('processing');
    setStatusMessage('Đang xử lý đơn hàng...');

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      // Create transactions
      const transactions: Transaction[] = cart.map(cartItem => ({
        id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        itemId: cartItem.item.id,
        itemName: cartItem.item.nameVi,
        quantity: cartItem.quantity,
        pricePerUnit: cartItem.item.price,
        totalAmount: cartItem.item.price * cartItem.quantity,
        timestamp: new Date().toISOString(),
        status: 'completed',
        paymentMethod: 'virtual_currency',
        orderNumber: `ORD${Date.now()}`
      }));

      // Update user balance
      const newBalance = {
        ...userBalance,
        balance: userBalance.balance - cartTotal,
        spent: userBalance.spent + cartTotal,
        transactions: [...userBalance.transactions, ...transactions],
        lastUpdated: new Date().toISOString()
      };

      setUserBalance(newBalance);
      setPurchaseHistory(transactions);
      setCart([]);
      setPurchaseStatus('success');
      setStatusMessage(`Mua thành công! Tổng cộng: ${cartTotal} điểm ảo`);

      // Close modal after delay
      setTimeout(() => {
        setShowPurchaseModal(false);
        setPurchaseStatus('idle');
      }, 3000);

    } catch (error) {
      setPurchaseStatus('error');
      setStatusMessage('Đặt hàng thất bại, vui lòng thử lại');
    }
  }, [canPurchase, cart, cartTotal, userId, userBalance]);

  const handleEarnCurrency = useCallback((activityId: string) => {
    const activity = CONTRIBUTION_ACTIVITIES.find(a => a.id === activityId);
    if (!activity) return;

    // Update balance
    const newBalance = {
      ...userBalance,
      balance: userBalance.balance + activity.reward,
      earned: userBalance.earned + activity.reward,
      lastUpdated: new Date().toISOString()
    };

    setUserBalance(newBalance);
    setSelectedContribution('');
    setShowContributionModal(false);

    // Create transaction record
    const transaction: Transaction = {
      id: `txn_${Date.now()}`,
      userId,
      itemId: activityId,
      itemName: activity.nameVi,
      quantity: 1,
      pricePerUnit: activity.reward,
      totalAmount: activity.reward,
      timestamp: new Date().toISOString(),
      status: 'completed',
      paymentMethod: 'virtual_currency',
      orderNumber: `EARN${Date.now()}`
    };

    setPurchaseHistory([transaction, ...purchaseHistory]);
  }, [userBalance, userId, purchaseHistory]);

  // Render optimized components
  return (
    <div className="virtual-shop min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <ShoppingCart className="w-8 h-8 text-purple-600" />
              Cửa Hàng Ảo Họ Đỗ
            </h1>
            <p className="text-gray-600 mt-1">Mua sắm với tiền ảo, đóng góp công đức</p>
          </div>

          {/* User Balance */}
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg p-4 min-w-[200px]">
            <div className="flex items-center gap-2">
              <Wallet className="w-6 h-6" />
              <div>
                <p className="text-sm opacity-90">Số dư hiện tại</p>
                <p className="text-2xl font-bold">{userBalance.balance.toLocaleString()}</p>
                <p className="text-xs opacity-75">điểm ảo</p>
              </div>
            </div>
            <button
              onClick={() => setShowContributionModal(true)}
              className="mt-3 w-full bg-white/20 hover:bg-white/30 rounded px-3 py-1 text-sm transition-colors"
            >
              + Nhận điểm
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Shop Products */}
        <div className="lg:col-span-2">
          {/* Filters */}
          <div className="bg-white rounded-lg shadow-md p-4 mb-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm sản phẩm..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <ShopCategoryFilter
                categories={categories}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
              />
            </div>
          </div>

          {/* Products Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map(item => {
              const cartItem = cart.find(c => c.item.id === item.id);
              return (
                <ShopItemCard
                  key={item.id}
                  item={item}
                  quantityInCart={cartItem?.quantity || 0}
                  onAddToCart={handleAddToCart}
                  onQuantityChange={handleQuantityChange}
                  onRemoveFromCart={handleRemoveFromCart}
                />
              );
            })}
          </div>
        </div>

        {/* Shopping Cart & History */}
        <div className="space-y-6">
          {/* Shopping Cart */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Giỏ hàng
            </h2>

            {cart.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Giỏ hàng trống</p>
              </div>
            ) : (
              <>
                <div className="space-y-3 mb-4">
                  {cart.map(cartItem => (
                    <div key={cartItem.item.id} className="flex justify-between items-center py-2 border-b">
                      <div className="flex-1">
                        <p className="font-medium text-sm">{cartItem.item.nameVi}</p>
                        <p className="text-xs text-gray-500">
                          {cartItem.quantity} x {cartItem.item.price.toLocaleString()}₫
                        </p>
                      </div>
                      <span className="font-medium">
                        {(cartItem.item.price * cartItem.quantity).toLocaleString()}₫
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-3">
                  <div className="flex justify-between items-center mb-4">
                    <span className="font-semibold">Tổng cộng:</span>
                    <span className="text-xl font-bold text-purple-600">
                      {cartTotal.toLocaleString()}₫
                    </span>
                  </div>

                  <button
                    onClick={() => setShowPurchaseModal(true)}
                    disabled={!canPurchase}
                    className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                      canPurchase
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {canPurchase ? 'Thanh toán' : 'Số dư không đủ'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="bg-white rounded-lg shadow-md p-4">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <History className="w-5 h-5" />
              Giao dịch gần đây
            </h2>

            {purchaseHistory.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <CreditCard className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Chưa có giao dịch</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {purchaseHistory.slice(0, 5).map(transaction => (
                  <div key={transaction.id} className="flex justify-between items-center py-2 border-b">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{transaction.itemName}</p>
                      <p className="text-xs text-gray-500">
                        {transaction.orderNumber} • {new Date(transaction.timestamp).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`font-medium ${
                        transaction.totalAmount > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {transaction.totalAmount > 0 ? '-' : '+'}
                        {Math.abs(transaction.totalAmount).toLocaleString()}₫
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Purchase Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-semibold mb-4">Xác nhận thanh toán</h3>

            <div className="mb-4">
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <div className="space-y-2">
                  {cart.map(cartItem => (
                    <div key={cartItem.item.id} className="flex justify-between">
                      <span>{cartItem.item.nameVi} x{cartItem.quantity}</span>
                      <span>{(cartItem.item.price * cartItem.quantity).toLocaleString()}₫</span>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between font-semibold">
                  <span>Tổng cộng:</span>
                  <span>{cartTotal.toLocaleString()}₫</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-700">Số dư hiện tại:</span>
                <span className="font-medium">{userBalance.balance.toLocaleString()}₫</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowPurchaseModal(false)}
                className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                onClick={handlePurchase}
                disabled={purchaseStatus === 'processing'}
                className="flex-1 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {purchaseStatus === 'processing' ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>

            {statusMessage && (
              <div className={`mt-4 p-3 rounded-lg text-center ${
                purchaseStatus === 'success' ? 'bg-green-100 text-green-700' :
                purchaseStatus === 'error' ? 'bg-red-100 text-red-700' :
                'bg-blue-100 text-blue-700'
              }`}>
                {statusMessage}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contribution Modal */}
      {showContributionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-semibold mb-4">Nhận điểm ảo</h3>
            <p className="text-gray-600 mb-4">
              Hoàn thành các hoạt động để nhận điểm ảo và đóng góp công độc
            </p>

            <div className="space-y-3">
              {CONTRIBUTION_ACTIVITIES.map(activity => (
                <div key={activity.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">{activity.nameVi}</h4>
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">
                      +{activity.reward}₫
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">{activity.description}</p>
                  <button
                    onClick={() => handleEarnCurrency(activity.id)}
                    className="w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Lưu điểm
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowContributionModal(false)}
              className="mt-4 w-full py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};