import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { act } from 'react-dom/test-utils';
import App from '../App';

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

      // Render component
      render(<App />);

      // Check if responsive classes are applied
      const container = screen.getByRole('main');
      expect(container).toBeInTheDocument();

      // Check specific responsive behavior
      if (name === 'sm') {
        // Mobile-specific checks
        expect(container).toHaveClass('px-4');
      } else if (name === 'lg') {
        // Desktop-specific checks
        expect(container).toHaveClass('max-w-[1400px]');
      }
    });
  });
};

export const testMobileMenuToggle = () => {
  it('should show mobile menu toggle on small screens', () => {
    // Set mobile viewport
    window.innerWidth = 390;
    window.dispatchEvent(new Event('resize'));

    render(<App />);

    // Check if mobile menu button exists
    const mobileMenuButton = screen.getByRole('button', { name: /menu/i });
    expect(mobileMenuButton).toBeInTheDocument();
  });
};

export const testDesktopNavigation = () => {
  it('should show horizontal navigation on desktop', () => {
    // Set desktop viewport
    window.innerWidth = 1024;
    window.dispatchEvent(new Event('resize'));

    render(<App />);

    // Check if nav items are visible horizontally
    const navItems = screen.getAllByRole('navigation')[0].querySelectorAll('a');
    expect(navItems.length).toBeGreaterThan(0);
  });
};

export const testTouchGestures = () => {
  it('should support touch gestures on mobile', () => {
    // Set mobile viewport
    window.innerWidth = 390;
    window.dispatchEvent(new Event('resize'));

    render(<App />);

    // Test swipe gesture (example)
    const element = screen.getByTestId('swipe-area');
    if (element) {
      fireEvent.touchStart(element, { touches: [{ clientX: 0 }] });
      fireEvent.touchMove(element, { touches: [{ clientX: 100 }] });
      fireEvent.touchEnd(element);
    }
  });
};

export const testAccessibility = () => {
  it('should have proper ARIA labels for responsive elements', () => {
    render(<App />);

    // Check if responsive elements have proper labels
    const mobileMenu = screen.getByRole('button', { name: /menu/i });
    expect(mobileMenu).toHaveAttribute('aria-expanded', 'false');

    const responsiveImages = screen.getAllByAltText(/responsive/i);
    responsiveImages.forEach(img => {
      expect(img).toHaveAttribute('loading', 'lazy');
    });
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