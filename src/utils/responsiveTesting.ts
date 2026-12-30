/**
 * Responsive testing utilities for the genealogy application
 * Tests different screen sizes and device types
 */

export type ScreenSize = 'mobile' | 'tablet' | 'desktop';
export type DeviceType = 'phone' | 'tablet' | 'desktop';

// Common screen dimensions (in pixels)
export const BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
  desktop: 1440,
} as const;

// Test scenarios for different devices
export const DEVICE_SCENARIOS = {
  mobile: {
    name: 'Mobile Phone',
    width: 375,
    height: 667,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
  },
  tablet: {
    name: 'Tablet',
    width: 768,
    height: 1024,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X)',
  },
  desktop: {
    name: 'Desktop',
    width: 1920,
    height: 1080,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  },
} as const;

/**
 * Get screen size based on width
 */
export function getScreenSize(width: number): ScreenSize {
  if (width <= BREAKPOINTS.mobile) return 'mobile';
  if (width <= BREAKPOINTS.tablet) return 'tablet';
  return 'desktop';
}

/**
 * Check if element is visible in viewport
 */
export function isElementVisible(element: Element, viewport: { width: number; height: number }): {
  isVisible: boolean;
  intersectionRatio: number;
} {
  const rect = element.getBoundingClientRect();

  // Check if element is within viewport bounds
  const isVisible =
    rect.left < viewport.width &&
    rect.right > 0 &&
    rect.top < viewport.height &&
    rect.bottom > 0;

  // Calculate intersection ratio
  const intersectionWidth = Math.min(rect.right, viewport.width) - Math.max(rect.left, 0);
  const intersectionHeight = Math.min(rect.bottom, viewport.height) - Math.max(rect.top, 0);
  const intersectionArea = intersectionWidth * intersectionHeight;
  const elementArea = rect.width * rect.height;

  const intersectionRatio = elementArea > 0 ? intersectionArea / elementArea : 0;

  return {
    isVisible,
    intersectionRatio,
  };
}

/**
 * Generate CSS media query for testing
 */
export function generateMediaQuery(minWidth?: number, maxWidth?: number): string {
  const queries: string[] = [];

  if (minWidth) {
    queries.push(`(min-width: ${minWidth}px)`);
  }

  if (maxWidth) {
    queries.push(`(max-width: ${maxWidth}px)`);
  }

  return queries.join(' and ');
}

/**
 * Common responsive issues to check
 */
export const RESPONSIVE_ISSUES = {
  // Mobile-specific issues
  mobile: [
    'Text too small to read',
    'Buttons too close together',
    'Horizontal scrolling required',
    'Important content hidden',
    'Form elements too cramped',
  ],

  // Tablet-specific issues
  tablet: [
    'Layout too stretched',
    'Touch targets too small',
    'Navigation hard to use',
  ],

  // Desktop-specific issues
  desktop: [
    'Too much white space',
    'Text too wide (hard to read)',
    'Elements too far apart',
  ],
} as const;