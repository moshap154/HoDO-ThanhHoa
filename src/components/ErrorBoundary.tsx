import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra lỗi không mong muốn trong ứng dụng.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error && parsed.operationType) {
          friendly = `Lỗi truy cập dữ liệu (${parsed.operationType} tại ${parsed.path || 'Firestore'}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON runtime message
      }

      return (
        <div className="min-h-screen bg-[#FBF9F5] dark:bg-[#141210] text-stone-900 dark:text-stone-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C1917] rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#991B1B] dark:text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h1 className="font-serif-display text-xl font-semibold">
                Cảnh báo An toàn Hệ thống
              </h1>
            </div>
            <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white inline-flex items-center gap-2 min-h-[40px]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Tải lại ứng dụng</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
