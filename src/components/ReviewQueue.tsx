import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  ArrowRight,
  Search,
  Filter,
  SortAsc,
  SortDesc
} from 'lucide-react';
import type { ReviewSubmission, ReviewStatus, ReviewPriority } from '../types/review';

interface ReviewQueueProps {
  onReviewUpdate: () => void;
}

export const ReviewQueue: React.FC<ReviewQueueProps> = ({ onReviewUpdate }) => {
  const [reviews, setReviews] = useState<ReviewSubmission[]>([]);
  const [filteredReviews, setFilteredReviews] = useState<ReviewSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<ReviewPriority | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch review submissions from API
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/review/submissions');
        if (!response.ok) {
          throw new Error('Failed to fetch reviews');
        }
        const data = await response.json();
        if (data.ok && data.submissions) {
          setReviews(data.submissions);
        }
      } catch (error) {
        console.error('Error fetching reviews:', error);
        setError('Không thể tải danh sách đề xuất chỉnh sửa.');
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [onReviewUpdate]);

  // Filter and sort reviews
  useEffect(() => {
    let filtered = [...reviews];

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(review => review.status === statusFilter);
    }

    // Apply priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(review => review.priority === priorityFilter);
    }

    // Apply search term
    if (searchTerm) {
      filtered = filtered.filter(review =>
        review.note.toLowerCase().includes(searchTerm.toLowerCase()) ||
        review.submittedBy.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
        case 'oldest':
          return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
        case 'priority':
          const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        default:
          return 0;
      }
    });

    setFilteredReviews(filtered);
  }, [reviews, statusFilter, priorityFilter, sortBy, searchTerm]);

  const updateReviewStatus = async (reviewId: string, status: ReviewStatus, resolution?: string) => {
    try {
      // Make API call to update review status
      const response = await fetch(`/api/review/${reviewId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status,
          resolution,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update review status');
      }

      // Update local state
      setReviews(prev => prev.map(review =>
        review.id === reviewId
          ? {
              ...review,
              status,
              ...(resolution && {
                resolution,
                resolvedAt: new Date(),
                resolvedBy: 'current-admin' // Get from auth context
              })
            }
          : review
      ));

      onReviewUpdate();
    } catch (err) {
      console.error('Failed to update review:', err);
    }
  };

  const getStatusIcon = (status: ReviewStatus) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'under_review':
        return <ArrowRight className="w-5 h-5 text-blue-500" />;
      case 'resolved':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'blocked':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
    }
  };

  const getStatusText = (status: ReviewStatus) => {
    switch (status) {
      case 'pending': return 'Chờ xử lý';
      case 'under_review': return 'Đang xem xét';
      case 'resolved': return 'Hoàn thành';
      case 'rejected': return 'Từ chối';
      case 'blocked': return 'Bị chặn';
    }
  };

  const getPriorityColor = (priority: ReviewPriority) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'high': return 'text-orange-600 bg-orange-50 dark:bg-orange-900/20';
      case 'medium': return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
      case 'low': return 'text-green-600 bg-green-50 dark:bg-green-900/20';
    }
  };

  const getPriorityText = (priority: ReviewPriority) => {
    switch (priority) {
      case 'urgent': return 'Khẩn';
      case 'high': return 'Cao';
      case 'medium': return 'Trung bình';
      case 'low': return 'Thấp';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-700 dark:text-red-300">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white dark:bg-stone-800 rounded-lg shadow-sm border border-stone-200 dark:border-stone-700 p-4">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Search */}
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                placeholder="Tìm kiếm ghi chú hoặc người gửi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-stone-300 dark:border-stone-600 rounded-lg bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ReviewStatus | 'all')}
            className="px-4 py-2 border border-stone-300 dark:border-stone-600 rounded-lg bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ xử lý</option>
            <option value="under_review">Đang xem xét</option>
            <option value="resolved">Hoàn thành</option>
            <option value="rejected">Từ chối</option>
            <option value="blocked">Bị chặn</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as ReviewPriority | 'all')}
            className="px-4 py-2 border border-stone-300 dark:border-stone-600 rounded-lg bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tất cả mức độ</option>
            <option value="urgent">Khẩn</option>
            <option value="high">Cao</option>
            <option value="medium">Trung bình</option>
            <option value="low">Thấp</option>
          </select>

          {/* Sort */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSortBy(sortBy === 'newest' ? 'oldest' : 'newest')}
              className="p-2 border border-stone-300 dark:border-stone-600 rounded-lg hover:bg-stone-50 dark:hover:bg-stone-700"
              title={sortBy === 'newest' ? 'Sắp xếp cũ nhất' : 'Sắp xếp mới nhất'}
            >
              {sortBy === 'newest' ? <SortDesc className="w-4 h-4" /> : <SortAsc className="w-4 h-4" />}
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
              className="px-4 py-2 border border-stone-300 dark:border-stone-600 rounded-lg bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-blue-500"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="priority">Mức độ ưu tiên</option>
            </select>
          </div>
        </div>
      </div>

      {/* Review List */}
      <div className="space-y-4">
        {filteredReviews.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-stone-500 dark:text-stone-400">Không tìm thấy đề xuất nào</p>
          </div>
        ) : (
          filteredReviews.map((review) => (
            <div
              key={review.id}
              className="bg-white dark:bg-stone-800 rounded-lg shadow-sm border border-stone-200 dark:border-stone-700 p-6"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  {getStatusIcon(review.status)}
                  <div>
                    <h3 className="font-semibold text-stone-900 dark:text-stone-100">
                      {getStatusText(review.status)}
                    </h3>
                    <p className="text-sm text-stone-500 dark:text-stone-400">
                      {review.submittedAt.toLocaleString('vi-VN')}
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(review.priority)}`}>
                  {getPriorityText(review.priority)}
                </span>
              </div>

              {/* Content */}
              <div className="space-y-4">
                {/* Note */}
                <div>
                  <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                    Ghi chú:
                  </h4>
                  <p className="text-stone-900 dark:text-stone-100 bg-stone-50 dark:bg-stone-900 rounded p-3">
                    {review.note}
                  </p>
                </div>

                {/* Position and URL */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-stone-500 dark:text-stone-400">Vị trí:</span>
                    <span className="ml-2 text-stone-700 dark:text-stone-300">
                      {review.position.x}, {review.position.y}
                    </span>
                  </div>
                  <div>
                    <span className="text-stone-500 dark:text-stone-400">Người gửi:</span>
                    <span className="ml-2 text-stone-700 dark:text-stone-300">
                      {review.submittedBy} ({review.submittedByRole})
                    </span>
                  </div>
                </div>

                {/* Screenshot */}
                {review.screenshotUrl && (
                  <div>
                    <h4 className="text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                      Ảnh chụp màn hình:
                    </h4>
                    <img
                      src={review.screenshotUrl}
                      alt="Screenshot"
                      className="max-w-full h-32 object-cover rounded border border-stone-200 dark:border-stone-700"
                    />
                  </div>
                )}

                {/* Resolution */}
                {review.resolution && (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded p-3">
                    <h4 className="text-sm font-medium text-green-800 dark:text-green-300 mb-1">
                      Đã xử lý:
                    </h4>
                    <p className="text-sm text-green-700 dark:text-green-400">
                      {review.resolution}
                    </p>
                    <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                      {review.resolvedAt?.toLocaleString('vi-VN')}
                    </p>
                  </div>
                )}

                {/* Actions */}
                {review.status === 'pending' && (
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => updateReviewStatus(review.id, 'under_review')}
                      className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium"
                    >
                      Bắt đầu xem xét
                    </button>
                    <button
                      onClick={() => {
                        const resolution = prompt('Lý do từ chối:');
                        if (resolution) {
                          updateReviewStatus(review.id, 'rejected', resolution);
                        }
                      }}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium"
                    >
                      Từ chối
                    </button>
                  </div>
                )}

                {review.status === 'under_review' && (
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => {
                        const resolution = prompt('Cách thức xử lý:');
                        if (resolution) {
                          updateReviewStatus(review.id, 'resolved', resolution);
                        }
                      }}
                      className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium"
                    >
                      Hoàn thành
                    </button>
                    <button
                      onClick={() => {
                        const resolution = prompt('Lý do từ chối:');
                        if (resolution) {
                          updateReviewStatus(review.id, 'rejected', resolution);
                        }
                      }}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium"
                    >
                      Từ chối
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};