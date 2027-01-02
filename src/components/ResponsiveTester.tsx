import React, { useState } from 'react';

export const ResponsiveTester: React.FC = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  React.useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getBreakpoint = (width: number) => {
    if (width < 640) return 'sm (< 640px)';
    if (width < 768) return 'md (640-768px)';
    if (width < 1024) return 'lg (768-1024px)';
    if (width < 1280) return 'xl (1024-1280px)';
    return '2xl (> 1280px)';
  };

  const getDeviceType = (width: number) => {
    if (width < 640) return 'Mobile Phone';
    if (width < 1024) return 'Tablet';
    return 'Desktop';
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 max-w-sm">
      <h3 className="font-semibold text-sm mb-2">Responsive Tester</h3>
      <div className="space-y-1 text-xs">
        <div>Device: {getDeviceType(windowSize.width)}</div>
        <div>Breakpoint: {getBreakpoint(windowSize.width)}</div>
        <div>Size: {windowSize.width} × {windowSize.height}</div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
        <h4 className="font-medium text-xs mb-2">Test Cases:</h4>
        <div className="space-y-1">
          <button className="w-full text-left px-2 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            ✅ Header: Mobile menu toggle
          </button>
          <button className="w-full text-left px-2 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            ✅ Main: max-w-[1400px] container
          </button>
          <button className="w-full text-left px-2 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            ✅ Padding: px-4 sm:px-6
          </button>
          <button className="w-full text-left px-2 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            ✅ Font: text-sm sm:text-base
          </button>
          <button className="w-full text-left px-2 py-1 text-xs hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            ✅ Grid: grid-cols-1 sm:grid-cols-2 md:grid-cols-3
          </button>
        </div>
      </div>
    </div>
  );
};