import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Camera } from 'lucide-react';
import html2canvas from 'html2canvas';
import { ROLE_PERMISSIONS } from '../utils/rbacAndState';
import { ReviewSubmission, ReviewPriority, ReviewStatus } from '../types/review';

interface ReviewOverlayProps {
  enabled: boolean;
  onSubmitReview: (submission: Omit<ReviewSubmission, 'id' | 'submittedAt' | 'metadata'>) => void;
  authSession: any;
  effectiveRole: string;
}

export const ReviewOverlay: React.FC<ReviewOverlayProps> = ({
  enabled,
  onSubmitReview,
  authSession,
  effectiveRole,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState<ReviewPriority>(() => 'MEDIUM' as ReviewPriority);
  const [isTakingScreenshot, setIsTakingScreenshot] = useState(false);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submissionCount, setSubmissionCount] = useState(0);

  const targetRef = useRef(document.body);
  const screenshotRef = useRef<HTMLDivElement>(null);

  // Check if user has permission to submit reviews
  const canSubmitReview = enabled &&
    authSession.status === 'authenticated' &&
    (ROLE_PERMISSIONS[effectiveRole]?.canSubmitReview ?? false);

  useEffect(() => {
    if (!enabled || !canSubmitReview) return;

    const handleClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      // Only show overlay if clicking on main content area, not controls
      const target = event.target as HTMLElement;
      if (target.closest('button, input, select, textarea, [role="button"], .modal, .dialog')) {
        return;
      }

      setPosition({ x: event.clientX, y: event.clientY });
      setIsVisible(true);
      setNote('');
      setPriority(ReviewPriority.MEDIUM);
      setScreenshotUrl(null);
      setError(null);
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [enabled, canSubmitReview]);

  const handleTakeScreenshot = async () => {
    if (!targetRef.current) return;

    setIsTakingScreenshot(true);
    setError(null);

    try {
      // Create a temporary div to capture the area around click
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'fixed';
      tempDiv.style.left = `${Math.max(0, position.x - 200)}px`;
      tempDiv.style.top = `${Math.max(0, position.y - 150)}px`;
      tempDiv.style.width = '400px';
      tempDiv.style.height = '300px';
      tempDiv.style.pointerEvents = 'none';
      tempDiv.style.zIndex = '9999';
      tempDiv.style.border = '2px solid #3B82F6';
      tempDiv.style.background = 'rgba(59, 130, 246, 0.1)';

      document.body.appendChild(tempDiv);

      const canvas = await html2canvas(tempDiv, {
        backgroundColor: null,
        scale: 1,
        useCORS: true,
        logging: false,
      });

      // Remove temp div
      document.body.removeChild(tempDiv);

      // Convert to data URL
      const dataUrl = canvas.toDataURL('image/png');
      setScreenshotUrl(dataUrl);
    } catch (err) {
      console.error('Screenshot failed:', err);
      setError('Không thể chụp màn hình. Vui lòng thử lại.');
    } finally {
      setIsTakingScreenshot(false);
    }
  };

  const handleSubmit = async () => {
    if (!note.trim()) {
      setError('Vui lòng ghi chú nội dung cần chỉnh sửa');
      return;
    }

    if (note.length > 500) {
      setError('Ghi chú không được vượt quá 500 ký tự');
      return;
    }

    try {
      const submission: Omit<ReviewSubmission, 'id' | 'submittedAt' | 'metadata'> = {
        submittedBy: authSession.user?.uid || '',
        submittedByRole: authSession.user?.role || 'guest',
        pageUrl: window.location.href,
        position: {
          x: position.x,
          y: position.y,
        },
        screenshotUrl: screenshotUrl || undefined,
        note: note.trim(),
        status: ReviewStatus.PENDING,
        priority,
      };

      onSubmitReview(submission);
      setIsVisible(false);
      setSubmissionCount(prev => prev + 1);

      // Show success feedback
      const successMsg = document.createElement('div');
      successMsg.className = 'fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
      successMsg.textContent = 'Đề xuất đã gửi cho admin!';
      document.body.appendChild(successMsg);
      setTimeout(() => document.body.removeChild(successMsg), 3000);

    } catch (err) {
      console.error('Review submission failed:', err);
      setError('Gửi đề xuất thất bại. Vui lòng thử lại.');
    }
  };

  if (!enabled || !canSubmitReview) {
    return null;
  }

  return (
    <>
      {/* Invisible overlay to catch clicks */}
      {isVisible && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-10 cursor-crosshair"
          onClick={() => setIsVisible(false)}
        />
      )}

      {/* Review Modal */}
      {isVisible && (
        <div
          className="fixed z-50 bg-white dark:bg-stone-900 rounded-lg shadow-xl border border-stone-200 dark:border-stone-700"
          style={{
            left: Math.min(position.x + 20, window.innerWidth - 400),
            top: Math.min(position.y + 20, window.innerHeight - 500),
            width: '380px',
            maxHeight: '480px',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-stone-200 dark:border-stone-700">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">
              Ghi chú chỉnh sửa
            </h3>
            <button
              onClick={() => setIsVisible(false)}
              className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded"
            >
              <X className="w-5 h-5 text-stone-500" />
            </button>
          </div>

          {/* Position Indicator */}
          <div className="p-4 border-b border-stone-200 dark:border-stone-700">
            <div className="text-xs text-stone-500 dark:text-stone-400 mb-2">
              Vị trí click: {position.x}, {position.y}
            </div>
            <div
              className="w-full h-20 bg-stone-100 dark:bg-stone-800 rounded border-2 border-dashed border-stone-300 dark:border-stone-600 flex items-center justify-center"
            >
              <div
                className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"
                style={{
                  position: 'absolute',
                  left: `${Math.min(position.x - 6, 374)}px`,
                  top: `${Math.min(position.y - 6, 80)}px`,
                }}
              />
            </div>
          </div>

          {/* Screenshot Section */}
          {!screenshotUrl && (
            <div className="p-4 border-b border-stone-200 dark:border-stone-700">
              <button
                onClick={handleTakeScreenshot}
                disabled={isTakingScreenshot}
                className="w-full px-3 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-md text-sm font-medium flex items-center justify-center gap-2"
              >
                {isTakingScreenshot ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Đang chụp...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>Chụp màn hình vị trí này</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Screenshot Preview */}
          {screenshotUrl && (
            <div className="p-4 border-b border-stone-200 dark:border-stone-700">
              <div className="text-xs text-stone-500 dark:text-stone-400 mb-2">
                Ảnh chụp màn hình:
              </div>
              <div className="relative">
                <img
                  src={screenshotUrl}
                  alt="Screenshot"
                  className="w-full h-32 object-cover rounded border border-stone-200 dark:border-stone-700"
                />
                <button
                  onClick={() => setScreenshotUrl(null)}
                  className="absolute top-1 right-1 p-1 bg-red-500 hover:bg-red-600 text-white rounded text-xs"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Note Input */}
          <div className="p-4">
            <label htmlFor="review-note" className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
              Ghi chú nội dung chỉnh sửa:
            </label>
            <textarea
              id="review-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mô tả chi tiết nội dung cần chỉnh sửa..."
              className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md bg-white dark:bg-stone-800 text-sm text-stone-900 dark:text-stone-100 resize-none"
              rows={3}
              maxLength={500}
            />
            <div className="text-xs text-stone-500 dark:text-stone-400 mt-1 text-right">
              {note.length}/500
            </div>
          </div>

          {/* Priority Selection */}
          <div className="p-4 border-t border-stone-200 dark:border-stone-700">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
              Mức độ ưu tiên:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['low', 'medium', 'high', 'urgent'] as ReviewPriority[]).map((level) => (
                <button
                  key={level}
                  onClick={() => setPriority(level)}
                  className={`px-3 py-2 text-sm rounded-md border transition-colors ${
                    priority === level
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-600 hover:bg-stone-50 dark:hover:bg-stone-700'
                  }`}
                >
                  {level === 'LOW' && 'Thấp'}
                  {level === 'MEDIUM' && 'Trung bình'}
                  {level === 'HIGH' && 'Cao'}
                  {level === 'URGENT' && 'Khẩn'}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="px-4 pb-2">
              <div className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded">
                {error}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 p-4 bg-stone-50 dark:bg-stone-800 rounded-b-lg">
            <button
              onClick={() => setIsVisible(false)}
              className="flex-1 px-3 py-2 text-sm font-medium text-stone-700 dark:text-stone-300 bg-white dark:bg-stone-700 border border-stone-300 dark:border-stone-600 rounded-md hover:bg-stone-50 dark:hover:bg-stone-600"
            >
              Hủy
            </button>
            <button
              onClick={handleSubmit}
              className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-md"
            >
              <Send className="w-4 h-4 mx-auto" />
            </button>
          </div>
        </div>
      )}

      {/* Daily submission count badge */}
      {submissionCount > 0 && (
        <div className="fixed top-4 left-4 bg-blue-500 text-white px-3 py-1 rounded-full text-xs shadow-lg">
          Đã gửi {submissionCount} đề xuất hôm nay
        </div>
      )}
    </>
  );
};