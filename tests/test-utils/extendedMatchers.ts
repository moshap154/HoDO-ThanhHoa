import { vi } from 'vitest';

// Extended matchers for testing
export const isInTheDocument = (element: Element | null): boolean => {
  return element !== null && document.body.contains(element);
};

// Mock window object for tests
export const mockWindow = (width: number = 1024, height: number = 768) => {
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

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: query.includes(`(min-width: ${width}px)`),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }),
  });
};

// Mock ResizeObserver
export const mockResizeObserver = () => {
  global.ResizeObserver = vi.fn().mockImplementation(() => ({
    observe: vi.fn(),
    unobserve: vi.fn(),
    disconnect: vi.fn(),
  }));
};