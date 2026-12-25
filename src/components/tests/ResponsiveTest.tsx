import React, { useState, useEffect } from 'react';
import { Smartphone, Tablet, Monitor, RotateCcw } from 'lucide-react';

interface ResponsiveTestProps {
  children: React.ReactNode;
}

export const ResponsiveTest: React.FC<ResponsiveTestProps> = ({ children }) => {
  const [viewportSize, setViewportSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  });
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getDeviceType = () => {
    const { width } = viewportSize;
    if (width < 375) return 'Small Mobile';
    if (width < 425) return 'Mobile';
    if (width < 768) return 'Large Mobile';
    if (width < 1024) return 'Tablet';
    return 'Desktop';
  };

  const getBreakpointClass = () => {
    const { width } = viewportSize;
    if (width < 375) return 'sm';
    if (width < 425) return 'sm';
    if (width < 768) return 'md';
    if (width < 1024) return 'lg';
    return 'xl';
  };

  const simulateDevice = (width: number) => {
    setViewportSize({ width, height: 768 });
  };

  const resetViewport = () => {
    setViewportSize({
      width: 1024,
      height: 768,
    });
  };

  return (
    <div className="relative">
      {/* Device Info Bar */}
      <div className="fixed top-0 left-0 right-0 bg-gray-900 text-white p-2 z-50 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <span className="text-xs">
            {getDeviceType()} - {viewportSize.width}×{viewportSize.height}
          </span>
          <span className="text-xs text-gray-400">
            Breakpoint: {getBreakpointClass()}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsTesting(!isTesting)}
            className={`px-3 py-1 rounded text-xs ${
              isTesting
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-green-600 hover:bg-green-700'
            } transition-colors`}
          >
            {isTesting ? 'Stop Test' : 'Start Test'}
          </button>

          <button
            onClick={resetViewport}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-xs transition-colors flex items-center space-x-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Device Simulators */}
      {isTesting && (
        <div className="fixed top-16 left-4 bg-white rounded-lg shadow-lg p-4 z-40 max-w-xs">
          <h3 className="text-sm font-semibold mb-3 flex items-center space-x-2">
            <Smartphone className="w-4 h-4" />
            <span>Simulate Devices</span>
          </h3>

          <div className="space-y-2">
            <button
              onClick={() => simulateDevice(320)}
              className="w-full flex items-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Small Mobile (320px)</span>
            </button>

            <button
              onClick={() => simulateDevice(375)}
              className="w-full flex items-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Mobile (375px)</span>
            </button>

            <button
              onClick={() => simulateDevice(425)}
              className="w-full flex items-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Large Mobile (425px)</span>
            </button>

            <button
              onClick={() => simulateDevice(768)}
              className="w-full flex items-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm transition-colors"
            >
              <Tablet className="w-4 h-4" />
              <span>Tablet (768px)</span>
            </button>

            <button
              onClick={() => simulateDevice(1024)}
              className="w-full flex items-center space-x-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm transition-colors"
            >
              <Monitor className="w-4 h-4" />
              <span>Desktop (1024px)</span>
            </button>
          </div>
        </div>
      )}

      {/* Overlay with breakpoint indicators */}
      {isTesting && (
        <>
          {/* Mobile breakpoint */}
          <div className="fixed top-0 left-0 w-3 h-full bg-blue-500 z-30"></div>
          <div className="fixed top-0 left-[375px] w-px h-full bg-blue-400 z-30"></div>

          {/* Tablet breakpoint */}
          <div className="fixed top-0 left-[768px] w-px h-full bg-green-400 z-30"></div>

          {/* Desktop breakpoint */}
          <div className="fixed top-0 left-[1024px] w-px h-full bg-purple-400 z-30"></div>
        </>
      )}

      {/* Main content with responsive wrapper */}
      <div className={`pt-16 ${isTesting ? 'overscroll-contain' : ''}`}>
        {/* Add responsive utilities and visual feedback */}
        <div className="absolute top-4 right-4 bg-white/80 backdrop-blur rounded-lg p-2 text-xs z-30">
          <div>Viewport: {viewportSize.width}×{viewportSize.height}</div>
          <div>Device: {getDeviceType()}</div>
          <div>Breakpoint: {getBreakpointClass()}</div>
        </div>

        {/* Children content */}
        {children}
      </div>
    </div>
  );
};