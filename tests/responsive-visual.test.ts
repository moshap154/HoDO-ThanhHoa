import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import {
  getCurrentBreakpoint,
  isBreakpoint,
  getViewportRange,
  testViewports,
  commonResponsiveClasses,
  componentResponsiveConfigs,
  getResponsiveClass,
  mobileFirstMediaQuery
} from '../src/utils/responsive';

// Mock DOM before tests
let originalWindow: Window & typeof globalThis;

beforeEach(() => {
  // Store original window
  originalWindow = global.window;

  // Mock DOM environment
  global.document = {
    createElement: () => ({
      setAttribute: () => {},
      getElementsByTagName: () => [],
    }),
    querySelector: () => null,
    querySelectorAll: () => [],
    head: {
      querySelectorAll: () => []
    }
  } as any;

  // Mock window with default size
  global.window = {
    ...originalWindow,
    innerWidth: 1024,
    innerHeight: 768,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  } as any;
});

afterEach(() => {
  // Restore original window
  global.window = originalWindow;
});

describe('Responsive Utilities - Basic Functions', () => {
  test('should get correct breakpoint for different widths', () => {
    expect(getCurrentBreakpoint(320)).toBe('sm');
    expect(getCurrentBreakpoint(640)).toBe('sm');
    expect(getCurrentBreakpoint(768)).toBe('md');
    expect(getCurrentBreakpoint(1024)).toBe('lg');
    expect(getCurrentBreakpoint(1280)).toBe('xl');
    expect(getCurrentBreakpoint(1536)).toBe('2xl');
  });

  test('should check breakpoint correctly', () => {
    expect(isBreakpoint(1024, 'lg')).toBe(true);
    expect(isBreakpoint(1024, 'xl')).toBe(false);
    expect(isBreakpoint(500, 'sm')).toBe(false);
    expect(isBreakpoint(640, 'sm')).toBe(true);
    expect(isBreakpoint(2000, '2xl')).toBe(true);
  });

  test('should get viewport ranges correctly', () => {
    const smRange = getViewportRange('sm');
    expect(smRange.min).toBe(640);
    expect(smRange.max).toBe(767);

    const lgRange = getViewportRange('lg');
    expect(lgRange.min).toBe(1024);
    expect(lgRange.max).toBe(1279);

    const xl2xlRange = getViewportRange('2xl');
    expect(xl2xlRange.min).toBe(1536);
    expect(xl2xlRange.max).toBeUndefined();
  });
});

describe('Test Viewports', () => {
  test('should have all test viewports defined', () => {
    expect(testViewports).toHaveLength(8);

    // Check each viewport has required properties
    testViewports.forEach(viewport => {
      expect(viewport).toHaveProperty('width');
      expect(viewport).toHaveProperty('height');
      expect(viewport).toHaveProperty('name');
      expect(viewport).toHaveProperty('deviceType');
      expect(typeof viewport.width).toBe('number');
      expect(typeof viewport.height).toBe('number');
      expect(typeof viewport.name).toBe('string');
      expect(typeof viewport.deviceType).toBe('string');
    });
  });

  test('should categorize viewports correctly', () => {
    const mobileViewports = testViewports.filter(v => v.deviceType === 'mobile');
    const tabletViewports = testViewports.filter(v => v.deviceType === 'tablet');
    const desktopViewports = testViewports.filter(v => v.deviceType === 'desktop');

    expect(mobileViewports).toHaveLength(4);
    expect(tabletViewports).toHaveLength(2);
    expect(desktopViewports).toHaveLength(2);
  });
});

describe('Responsive Classes', () => {
  test('should have all common responsive classes defined', () => {
    expect(commonResponsiveClasses).toHaveProperty('container');
    expect(commonResponsiveClasses).toHaveProperty('gridCols1');
    expect(commonResponsiveClasses).toHaveProperty('flexCol');
    expect(commonResponsiveClasses).toHaveProperty('textSm');
    expect(commonResponsiveClasses).toHaveProperty('smBlock');
  });

  test('should provide responsive variants', () => {
    const gridClasses = Object.keys(commonResponsiveClasses)
      .filter(key => key.includes('grid'))
      .map(key => commonResponsiveClasses[key as keyof typeof commonResponsiveClasses]);

    expect(gridClasses).toContain('grid');
    expect(gridClasses).toContain('grid-cols-1');
    expect(gridClasses).toContain('grid-cols-2');
    expect(gridClasses).toContain('grid-cols-3');
    expect(gridClasses).toContain('grid-cols-4');

    // Check specific responsive variants
    expect(commonResponsiveClasses.smGridCols2).toBe('sm:grid-cols-2');
    expect(commonResponsiveClasses.mdGridCols3).toBe('md:grid-cols-3');
    expect(commonResponsiveClasses.lgGridCols4).toBe('lg:grid-cols-4');
  });
});

describe('Component Responsive Configs', () => {
  test('should have component configurations', () => {
    expect(componentResponsiveConfigs).toHaveProperty('header');
    expect(componentResponsiveConfigs).toHaveProperty('card');
    expect(componentResponsiveConfigs).toHaveProperty('nav');
    expect(componentResponsiveConfigs).toHaveProperty('grid');
  });

  test('should get responsive class for component', () => {
    // Header responsive classes
    expect(getResponsiveClass('header')).toBe('flex-col space-y-4');
    expect(getResponsiveClass('header', 'sm')).toBe('flex-row sm:space-y-0 sm:space-x-4');
    expect(getResponsiveClass('header', 'lg')).toBe('flex-row lg:space-x-6');

    // Card responsive classes
    expect(getResponsiveClass('card')).toBe('p-4');
    expect(getResponsiveClass('card', 'sm')).toBe('p-6');
    expect(getResponsiveClass('card', 'lg')).toBe('p-8');

    // Grid responsive classes
    expect(getResponsiveClass('grid')).toBe('grid grid-cols-1 gap-4');
    expect(getResponsiveClass('grid', 'sm')).toBe('grid-cols-2 sm:gap-6');
    expect(getResponsiveClass('grid', 'md')).toBe('grid-cols-3 md:gap-6');
    expect(getResponsiveClass('grid', 'lg')).toBe('grid-cols-4 lg:gap-6');
  });
});

describe('Media Query Generation', () => {
  test('should generate mobile-first media queries', () => {
    expect(mobileFirstMediaQuery(640)).toBe('@media (min-width: 640px)');
    expect(mobileFirstMediaQuery(768)).toBe('@media (min-width: 768px)');
    expect(mobileFirstMediaQuery(1024)).toBe('@media (min-width: 1024px)');

    expect(mobileFirstMediaQuery(undefined, 768)).toBe('@media (max-width: 767px)');
    expect(mobileFirstMediaQuery(640, 1024)).toBe('@media (min-width: 640px) and @media (max-width: 1023px)');
  });

  test('should handle breakpoint-specific media queries', () => {
    expect(mobileFirstMediaQuery(640)).toBe('@media (min-width: 640px)');
    expect(mobileFirstMediaQuery(768)).toBe('@media (min-width: 768px)');
    expect(mobileFirstMediaQuery(1024)).toBe('@media (min-width: 1024px)');
  });
});

describe('Responsive Testing Utilities', () => {
  test('should detect responsive classes correctly', () => {
    const responsiveClasses = ['sm:hidden', 'md:block', 'lg:flex-row', 'xl:grid-cols-3'];
    const nonResponsiveClasses = ['hidden', 'block', 'flex', 'grid'];

    responsiveClasses.forEach(cls => {
      expect(cls).toMatch(/^(sm|md|lg|xl|2xl):/);
    });

    nonResponsiveClasses.forEach(cls => {
      expect(cls).not.toMatch(/^(sm|md|lg|xl|2xl):/);
    });
  });

  test('should test viewport range detection', () => {
    const mdRange = getViewportRange('md');
    expect(mdRange.min).toBe(768);
    expect(mdRange.max).toBe(1023);

    const xlRange = getViewportRange('xl');
    expect(xlRange.min).toBe(1280);
    expect(xlRange.max).toBe(1535);
  });
});

describe('Responsive Test Simulation', () => {
  test('should simulate viewport changes', () => {
    // Simulate mobile viewport
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 375,
    });

    const mobileBreakpoint = getCurrentBreakpoint(375);
    expect(mobileBreakpoint).toBe('sm');
    expect(isBreakpoint(375, 'sm')).toBe(false); // sm starts at 640
    expect(isBreakpoint(375, 'md')).toBe(false);

    // Simulate tablet viewport
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 768,
    });

    const tabletBreakpoint = getCurrentBreakpoint(768);
    expect(tabletBreakpoint).toBe('md');
    expect(isBreakpoint(768, 'md')).toBe(true);

    // Simulate desktop viewport
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1280,
    });

    const desktopBreakpoint = getCurrentBreakpoint(1280);
    expect(desktopBreakpoint).toBe('xl');
    expect(isBreakpoint(1280, 'xl')).toBe(true);
  });

  test('should handle orientation changes', () => {
    // Portrait orientation
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 375,
    });

    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 812,
    });

    expect(window.innerWidth < window.innerHeight).toBe(true);

    // Landscape orientation
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 812,
    });

    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: 375,
    });

    expect(window.innerWidth > window.innerHeight).toBe(true);
  });
});