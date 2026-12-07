import { vi } from 'vitest';

// Mock DOM for testing
const mockDocument = {
  createElement: vi.fn((tagName) => ({
    tagName: tagName.toUpperCase(),
    style: {},
    classList: {
      add: vi.fn(),
      remove: vi.fn(),
      contains: vi.fn(() => false),
    },
    dataset: {},
    appendChild: vi.fn(),
    removeChild: vi.fn(),
    contains: vi.fn(() => true),
    querySelector: vi.fn(() => null),
    querySelectorAll: vi.fn(() => []),
    getElementById: vi.fn(() => null),
    getElementsByClassName: vi.fn(() => []),
    getElementsByTagName: vi.fn(() => []),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
  body: {
    appendChild: vi.fn(),
    removeChild: vi.fn(),
    contains: vi.fn(() => true),
  },
  head: {
    querySelectorAll: vi.fn(() => []),
  },
  querySelector: vi.fn(() => null),
  querySelectorAll: vi.fn(() => []),
  getElementById: vi.fn(() => null),
  getElementsByClassName: vi.fn(() => []),
  getElementsByTagName: vi.fn(() => []),
  createEvent: vi.fn(() => new Event('resize')),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

// Mock document property on window
Object.defineProperty(global, 'document', {
  value: mockDocument,
  writable: true,
  configurable: true,
});

Object.defineProperty(global, 'window', {
  value: {
    innerWidth: 1024,
    innerHeight: 768,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(global, 'localStorage', {
  value: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  },
  writable: true,
  configurable: true,
});

Object.defineProperty(global, 'location', {
  value: {
    href: 'http://localhost:3000',
    pathname: '/',
  },
  writable: true,
  configurable: true,
});

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Mock URL and URLSearchParams
class MockURL {
  href: string;
  pathname: string;
  search: string;
  hash: string;

  constructor(url?: string) {
    // Use window.URL if available to avoid recursion
    if (typeof window !== 'undefined' && window.URL) {
      const nativeUrl = new URL(url || 'http://example.com');
      this.href = nativeUrl.href;
      this.pathname = nativeUrl.pathname;
      this.search = nativeUrl.search;
      this.hash = nativeUrl.hash;
    } else {
      // Fallback for environments without window.URL
      this.href = url || 'http://example.com';
      this.pathname = url ? url.split('?')[0].split('#')[0] : '/';
      this.search = url ? (url.includes('?') ? url.substring(url.indexOf('?')) : '') : '';
      this.hash = url ? (url.includes('#') ? url.substring(url.indexOf('#')) : '') : '';
    }
  }
  toJSON() { return this.href; }
  toString() { return this.href; }
}

Object.defineProperty(global, 'URL', {
  value: MockURL,
  writable: true,
  configurable: true,
});

Object.defineProperty(global.URL, 'createObjectURL', {
  value: vi.fn(() => 'blob:mock-url'),
  writable: true,
});

Object.defineProperty(global.URL, 'revokeObjectURL', {
  value: vi.fn(),
  writable: true,
});

// Mock URLSearchParams
class MockURLSearchParams {
  constructor(init?: string | Record<string, string>) {
    this.params = new Map();
    if (typeof init === 'string') {
      const pairs = init.split('&');
      pairs.forEach(pair => {
        const [key, value] = pair.split('=');
        if (key) this.params.set(key, value || '');
      });
    } else if (init) {
      Object.entries(init).forEach(([key, value]) => {
        this.params.set(key, value);
      });
    }
  }
  private params = new Map<string, string>();
  append(name: string, value: string) {
    this.params.set(name, value);
  }
  get(name: string) {
    return this.params.get(name);
  }
  getAll(name: string) {
    return this.params.has(name) ? [this.params.get(name)!] : [];
  }
  has(name: string) {
    return this.params.has(name);
  }
  set(name: string, value: string) {
    this.params.set(name, value);
  }
  delete(name: string) {
    this.params.delete(name);
  }
  toString() {
    return Array.from(this.params.entries())
      .map(([key, value]) => `${key}=${value}`)
      .join('&');
  }
}

Object.defineProperty(global, 'URLSearchParams', {
  value: MockURLSearchParams,
  writable: true,
  configurable: true,
});

// Mock FileReader
global.FileReader = vi.fn().mockImplementation(() => ({
  readAsDataURL: vi.fn(),
  readAsText: vi.fn(),
  readAsArrayBuffer: vi.fn(),
  onload: null,
  onerror: null,
}));

// Mock Image
global.Image = vi.fn().mockImplementation(() => ({
  src: '',
  onload: null,
  onerror: null,
}));

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});

// Mock CSS.supports
Object.defineProperty(global, 'CSS', {
  value: {
    supports: vi.fn(() => true),
  },
  writable: true,
});

// Mock Element interfaces
Object.defineProperty(global, 'HTMLElement', {
  value: class HTMLElement {
    style: any = {};
    classList: any = {
      add: vi.fn(),
      remove: vi.fn(),
      contains: vi.fn(() => false),
    };
    dataset: any = {};
    appendChild = vi.fn();
    removeChild = vi.fn();
    contains = vi.fn(() => true);
    querySelector = vi.fn(() => null);
    querySelectorAll = vi.fn(() => []);
    getElementById = vi.fn(() => null);
    getElementsByClassName = vi.fn(() => []);
    getElementsByTagName = vi.fn(() => []);
    addEventListener = vi.fn();
    removeEventListener = vi.fn();
    dispatchEvent = vi.fn();
    getAttribute = vi.fn(() => null);
    setAttribute = vi.fn();
    removeAttribute = vi.fn();
  },
  writable: true,
});

// Mock HTMLButtonElement, etc.
Object.defineProperty(global, 'HTMLButtonElement', {
  value: class HTMLElement {},
  writable: true,
});

Object.defineProperty(global, 'HTMLDivElement', {
  value: class HTMLElement {},
  writable: true,
});

Object.defineProperty(global, 'HTMLInputElement', {
  value: class HTMLElement {
    value = '';
  },
  writable: true,
});

// Mock console for clean test output
global.console = {
  ...console,
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
} as any;