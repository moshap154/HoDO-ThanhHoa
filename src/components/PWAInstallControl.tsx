import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallControl: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    setIsIosSafari(isIos && isSafari && !standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;
  if (!deferredPrompt && !isIosSafari) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIosSafari) {
      setIosGuideOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => void handleInstallClick()}
        className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#991B1B]/40 dark:border-red-500/40 bg-[#991B1B]/10 dark:bg-red-950/40 text-[#991B1B] dark:text-red-300 hover:bg-[#991B1B]/15 whitespace-nowrap shrink-0 min-h-[34px] flex items-center gap-1.5"
      >
        {isIosSafari ? (
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>Cài đặt App</span>
      </button>

      {iosGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hướng dẫn cài đặt ứng dụng trên iOS"
          className="fixed inset-0 z-50 bg-stone-950/60 flex items-center justify-center p-4"
        >
          <div className="max-w-sm w-full bg-white dark:bg-[#1C1917] border border-stone-200 dark:border-stone-700 rounded-xl p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-base font-semibold text-stone-900 dark:text-stone-100">
                Cài đặt Gia Phả lên Màn hình chính
              </h3>
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Đóng"
                className="p-1 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              Trên trình duyệt Safari của iPhone/iPad:
            </p>
            <ol className="text-xs text-stone-700 dark:text-stone-200 space-y-1.5 list-decimal list-inside">
              <li>Nhấn vào biểu tượng <strong>Chia sẻ (Share)</strong> ở thanh dưới.</li>
              <li>Chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.</li>
              <li>Nhấn <strong>Thêm (Add)</strong> để sử dụng ngoại tuyến như ứng dụng.</li>
            </ol>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="w-full py-2 rounded-md bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950 text-xs font-medium min-h-[38px]"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
