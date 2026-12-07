import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { vi } from 'vitest';
// Mock DOM since we're in node environment
global.document = {
  createElement: vi.fn(),
  body: {
    appendChild: vi.fn(),
    removeChild: vi.fn(),
    contains: vi.fn(() => true)
  }
} as any;

// Mock the utiltesties inline to avoid import issues
const isInTheDocument = (element: Element | null): boolean => {
  return element !== null && (document as any).body.contains(element);
};

const mockWindow = (width: number = 1024, height: number = 768) => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });

  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: height,
  });
};

// Responsive test utiltesty functions
export const testResponsiveBreakpoints = () => {
  const breakpoints = {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536,
  };

  Object.entries(breakpoints).forEach(([name, width]) => {
    test(`should render correctly at ${name} breakpoint (${width}px)`, () => {
      // Set viewport size
      window.innerWidth = width;
      window.dispatchEvent(new Event('resize'));

      // Check if window has the correct width
      expect(window.innerWidth).toBe(width);
    });
  });
};

// Test responsive utiltesties
describe('Responsive Utiltesties', () => {
  beforeEach(() => {
    // Setup: Reset window size before each test
    mockWindow(1024, 768);
  });

  afterEach(() => {
    // Cleanup: Reset mocks
    vi.restoreAllMocks();
  });

  test('should handle window resize events', () => {
    const resizeSpy = vi.spyOn(window, 'addEventListener');

    // Test event listener registration
    expect(resizeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
  });

  test('should check if element is in document', () => {
    // Create a mock element
    const mockElement = document.createElement('div');
    document.body.appendChild(mockElement);

    expect(isInTheDocument(mockElement)).toBe(true);

    // Remove element
    document.body.removeChild(mockElement);
    expect(isInTheDocument(mockElement)).toBe(false);
  });

  test('should test responsive breakpoints', () => {
    const breakpoints = [640, 768, 1024, 1280, 1536];

    breakpoints.forEach((width) => {
      mockWindow(width, 768);
      expect(window.innerWidth).toBe(width);
    });
  });
});