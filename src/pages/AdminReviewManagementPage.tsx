import React, { useState, useEffect } from 'react';
import { ReviewQueue, ReviewStatus, ReviewPriority } from '../components/ReviewQueue';
import { useAuth } from '../hooks/useAuth';

export const AdminReviewManagementPage: React.FC = () => {
  const auth = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  // Handle review updates (in a real app, this would refresh data from Firestore)
  const handleReviewUpdate = () => {
    setRefreshKey(prev => prev + 1);
    // In a real app, you would refetch data from Firestore here
    // For now, we'll just increment the key to trigger a re-render
  };

  // Check if user has admin permissions
  const isAdmin = auth.user && auth.user.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900">
        <div className="bg-white dark:bg-stone-800 p-8 rounded-lg shadow-lg max-w-md text-center">
          <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100 mb-2">
            Không có quyền truy cập
          </h2>
          <p className="text-stone-600 dark:text-stone-400">
            Chỉ admin có thể xem và quản lý hàng đợi review.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900 p-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-stone-900 dark:text-stone-100 mb-2">
            Quản lý Đề xuất Chỉnh sửa
          </h1>
          <p className="text-stone-600 dark:text-stone-400">
            Xem và xử lý các đề xuất chỉnh sửa từ người cộng tác
          </p>
        </header>

        <ReviewQueue key={refreshKey} onReviewUpdate={() => setRefreshKey(prev => prev + 1)} />
      </div>
    </div>
  );
};