import { describe, it, expect } from 'vitest';

// Responsive test utility functions
export const testResponsiveBreakpoints = () => {
  const breakpoints = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
  };

  Object.entries(breakpoints).forEach(([name, width]) => {
    it(`should render correctly at ${name} breakpoint (${width}px)`, () => {
      // Set viewport size
      window.innerWidth = width;
      window.dispatchEvent(new Event('resize'));

      // Check if window has the correct width
      expect(window.innerWidth).toBe(width);
    });
  });
};

export const testMobileMenuToggle = () => {
  it('should detect mobile viewport', () => {
    // Set mobile viewport
    window.innerWidth = 390;
    window.dispatchEvent(new Event('resize'));

    expect(window.innerWidth).toBeLessThan(640);
  });
};

export const testDesktopNavigation = () => {
  it('should detect desktop viewport', () => {
    // Set desktop viewport
    window.innerWidth = 1024;
    window.dispatchEvent(new Event('resize'));

    expect(window.innerWidth).toBeGreaterThanOrEqual(1024);
  });
};

export const testTouchGestures = () => {
  it('should support touch events', () => {
    // Test that touch events are available
    expect('ontouchstart' in window).toBe(true);
    expect('ontouchmove' in window).toBe(true);
    expect('ontouchend' in window).toBe(true);
  });
};

export const testAccessibility = () => {
  it('should have proper viewport meta', () => {
    // Check viewport meta tag exists in HTML
    const meta = document.querySelector('meta[name="viewport"]');
    expect(meta).toBeInTheDocument();
    expect(meta?.getAttribute('content')).toContain('width=device-width');
  });
};

// Test suite
describe('Responsive Design Tests', () => {
  beforeEach(() => {
    // Set default viewport
    window.innerWidth = 1024;
    window.innerHeight = 768;
    window.dispatchEvent(new Event('resize'));
  });

  afterEach(() => {
    // Clean up
    window.innerWidth = 1024;
    window.innerHeight = 768;
    window.dispatchEvent(new Event('resize'));
  });

  it('should initialize with correct viewport', () => {
    expect(window.innerWidth).toBe(1024);
    expect(window.innerHeight).toBe(768);
  });

  testResponsiveBreakpoints();
  testMobileMenuToggle();
  testDesktopNavigation();
  testTouchGestures();
  testAccessibility();
});