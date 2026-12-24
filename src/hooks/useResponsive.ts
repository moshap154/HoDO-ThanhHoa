import { useState, useEffect } from 'react';
import { getCurrentBreakpoint, breakpoints, type Breakpoint } from '../utils/responsive';

/**
 * Custom hook for responsive design
 * Provides current breakpoint and viewport width
 */
export function useResponsive() {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>('sm');
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    // Set initial size
    const updateSize = () => {
      const newWidth = window.innerWidth;
      const newHeight = window.innerHeight;
      const newBreakpoint = getCurrentBreakpoint(newWidth);

      setWidth(newWidth);
      setHeight(newHeight);
      setBreakpoint(newBreakpoint);

      // Update device type flags
      setIsMobile(newWidth < breakpoints.md);
      setIsTablet(newWidth >= breakpoints.md && newWidth < breakpoints.lg);
      setIsDesktop(newWidth >= breakpoints.lg);
    };

    // Initial update
    updateSize();

    // Add event listener
    window.addEventListener('resize', updateSize);

    // Cleanup
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  return {
    breakpoint,
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    breakpointName: breakpoint.charAt(0).toUpperCase() + breakpoint.slice(1),
    isSm: breakpoint === 'sm',
    isMd: breakpoint === 'md',
    isLg: breakpoint === 'lg',
    isXl: breakpoint === 'xl',
    is2xl: breakpoint === '2xl',
  };
}