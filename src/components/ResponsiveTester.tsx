import React, { useState, useEffect } from 'react';
import { useResponsive } from '../hooks/useResponsive';
import {
  testViewports,
  getBreakpointName,
  type Breakpoint
} from '../utils/responsive';

interface ResponsiveTesterProps {
  children: (viewport: { width: number; height: number; name: string }) => React.ReactNode;
  autoTest?: boolean;
  testInterval?: number;
}

interface ViewportSize {
  width: number;
  height: number;
  name: string;
}

/**
 * Responsive Tester Component
 *
 * A component for testing responsive behavior by simulating different viewport sizes.
 * Useful for development and testing how components behave across different devices.
 */
export function ResponsiveTester({
  children,
  autoTest = false,
  testInterval = 2000
}: ResponsiveTesterProps) {
  const { breakpoint, width, height } = useResponsive();
  const [currentViewport, setCurrentViewport] = useState<ViewportSize>({
    width,
    height,
    name: 'Current'
  });
  const [isTesting, setIsTesting] = useState(false);
  const [currentTestIndex, setCurrentTestIndex] = useState(0);

  // Test through different viewports
  useEffect(() => {
    if (!autoTest || isTesting) return;

    const interval = setInterval(() => {
      setCurrentTestIndex(prev => {
        const nextIndex = (prev + 1) % testViewports.length;
        const viewport = testViewports[nextIndex];

        // Simulate viewport change
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: viewport.width,
        });

        Object.defineProperty(window, 'innerHeight', {
          writable: true,
          configurable: true,
          value: viewport.height,
        });

        // Dispatch resize event to trigger React update
        window.dispatchEvent(new Event('resize'));

        setCurrentViewport({
          width: viewport.width,
          height: viewport.height,
          name: viewport.name
        });

        return nextIndex;
      });
    }, testInterval);

    return () => clearInterval(interval);
  }, [autoTest, isTesting, testInterval]);

  const handleManualViewportChange = (viewport: typeof testViewports[0]) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: viewport.width,
    });

    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: viewport.height,
    });

    window.dispatchEvent(new Event('resize'));

    setCurrentViewport({
      width: viewport.width,
      height: viewport.height,
      name: viewport.name
    });
  };

  const toggleAutoTest = () => {
    setIsTesting(!isTesting);
    if (!isTesting && currentTestIndex >= testViewports.length - 1) {
      setCurrentTestIndex(0);
    }
  };

  return (
    <div className="space-y-4">
      {/* Responsive Controls */}
      <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Responsive Tester</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleAutoTest}
              className={`px-3 py-1 rounded text-sm font-medium ${
                isTesting
                  ? 'bg-red-500 text-white'
                  : 'bg-green-500 text-white'
              }`}
            >
              {isTesting ? 'Stop Test' : 'Auto Test'}
            </button>
            <span className="text-sm text-gray-600">
              Current: {width}×{height} ({getBreakpointName(breakpoint)})
            </span>
          </div>
        </div>

        {/* Viewport Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {testViewports.map((viewport) => (
            <button
              key={viewport.name}
              onClick={() => handleManualViewportChange(viewport)}
              className={`p-2 text-xs border rounded transition-colors ${
                currentViewport.width === viewport.width && currentViewport.height === viewport.height
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white dark:bg-gray-700 border-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600'
              }`}
            >
              {viewport.name}
              <br />
              <span className="opacity-75">{viewport.width}×{viewport.height}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Current Viewport Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
        <p className="text-sm">
          <strong>Current Viewport:</strong> {currentViewport.name} ({currentViewport.width}×{currentViewport.height})
          {autoTest && isTesting && (
            <span className="ml-2 text-blue-600 dark:text-blue-400">
              [Auto-testing: {currentTestIndex + 1}/{testViewports.length}]
            </span>
          )}
        </p>
      </div>

      {/* Children with responsive context */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
        {children(currentViewport)}
      </div>
    </div>
  );
}

/**
 * Hook for testing responsive behavior in components
 */
export function useResponsiveTest() {
  const { breakpoint, width, height, isMobile, isTablet, isDesktop } = useResponsive();

  const simulateViewport = (newWidth: number, newHeight?: number) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: newWidth,
    });

    if (newHeight) {
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: newHeight,
      });
    }

    window.dispatchEvent(new Event('resize'));
  };

  const getCommonDeviceClasses = () => {
    const classes = ['transition-all', 'duration-200'];

    if (isMobile) {
      classes.push('mobile-layout');
    }

    if (isTablet) {
      classes.push('tablet-layout');
    }

    if (isDesktop) {
      classes.push('desktop-layout');
    }

    // Responsive text adjustments
    if (width < 768) {
      classes.push('text-sm');
    } else if (width < 1024) {
      classes.push('text-base');
    } else {
      classes.push('text-lg');
    }

    return classes.join(' ');
  };

  return {
    breakpoint,
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    simulateViewport,
    getCommonDeviceClasses,
    breakpointName: getBreakpointName(breakpoint),
  };
}