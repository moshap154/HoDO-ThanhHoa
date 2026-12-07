import React from 'react';

// Performance optimization utilities for the application

export interface PerformanceMetrics {
  renderTime: number;
  memoryUsage: number;
  bundleSize: number;
  loadTime: number;
}

// Debounce utility for event handlers
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(null, args), delay);
  };
}

// Throttle utility for limiting function calls
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func.apply(null, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// Memoization for expensive calculations
export function memoize<T extends (...args: any[]) => any>(
  func: T,
  keyGenerator?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key)!;
    }

    const result = func.apply(null, args);
    cache.set(key, result);
    return result;
  }) as T;
}

// Lazy loading utility for components
export function lazyLoad<T extends () => Promise<any>>(
  importFn: T,
  preloadCondition?: () => boolean
): {
  Component: React.LazyExoticComponent<React.ComponentType<any>>;
  preload: () => void;
} {
  let loaded = false;
  const preload = () => {
    if (!loaded && (!preloadCondition || preloadCondition())) {
      importFn();
      loaded = true;
    }
  };

  return {
    Component: React.lazy(importFn),
    preload
  };
}

// Virtual list utility for large datasets
export interface VirtualListOptions<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}

export function useVirtualList<T>({
  items,
  itemHeight,
  containerHeight,
  overscan = 5
}: VirtualListOptions<T>) {
  const startIndex = Math.max(0, Math.floor(containerHeight / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    startIndex + Math.ceil(containerHeight / itemHeight) + overscan
  );

  const visibleItems = items.slice(startIndex, endIndex + 1);
  const offsetY = startIndex * itemHeight;

  return {
    visibleItems,
    totalHeight: items.length * itemHeight,
    offsetY,
    startIndex,
    endIndex
  };
}

// Intersection observer hook for lazy loading
export function useIntersectionObserver(
  elementRef: React.RefObject<Element>,
  options: IntersectionObserverInit = {}
) {
  const [entry, setEntry] = React.useState<IntersectionObserverEntry>();

  React.useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      setEntry(entry);
    }, options);

    observer.observe(element);

    return () => observer.disconnect();
  }, [elementRef, options]);

  return entry;
}

// Performance monitor
export class PerformanceMonitor {
  private metrics: Map<string, number[]> = new Map();
  private callbacks: Map<string, (value: number) => void> = new Map();

  start(label: string): () => void {
    const start = performance.now();
    this.metrics.set(label, []);

    return () => {
      const end = performance.now();
      const duration = end - start;
      const values = this.metrics.get(label) || [];
      values.push(duration);
      this.metrics.set(label, values);

      // Keep only last 100 measurements
      if (values.length > 100) {
        values.shift();
      }

      // Notify callbacks
      if (this.callbacks.has(label)) {
        this.callbacks.get(label)?.(duration);
      }
    };
  }

  getAverage(label: string): number {
    const values = this.metrics.get(label) || [];
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  getMax(label: string): number {
    const values = this.metrics.get(label) || [];
    return values.length > 0 ? Math.max(...values) : 0;
  }

  getMin(label: string): number {
    const values = this.metrics.get(label) || [];
    return values.length > 0 ? Math.min(...values) : 0;
  }

  onMetricUpdate(label: string, callback: (value: number) => void) {
    this.callbacks.set(label, callback);
  }

  clearMetrics() {
    this.metrics.clear();
    this.callbacks.clear();
  }

  getReport(): { [key: string]: { avg: number; max: number; min: number; count: number } } {
    const report: { [key: string]: { avg: number; max: number; min: number; count: number } } = {};

    for (const [label, values] of this.metrics) {
      report[label] = {
        avg: this.getAverage(label),
        max: this.getMax(label),
        min: this.getMin(label),
        count: values.length
      };
    }

    return report;
  }
}

// Bundle analyzer utilities
export function analyzeBundleSize(components: string[]): {
  totalSize: number;
  averageSize: number;
  largestComponent: string;
  smallestComponent: string;
} {
  // Simulated bundle size analysis
  const componentSizes = components.map(name => ({
    name,
    size: Math.floor(Math.random() * 100) + 10 // Simulated size in KB
  }));

  const totalSize = componentSizes.reduce((sum, comp) => sum + comp.size, 0);
  const averageSize = totalSize / componentSizes.length;

  const largest = componentSizes.reduce((max, comp) =>
    comp.size > max.size ? comp : max
  );

  const smallest = componentSizes.reduce((min, comp) =>
    comp.size < min.size ? comp : min
  );

  return {
    totalSize,
    averageSize,
    largestComponent: largest.name,
    smallestComponent: smallest.name
  };
}

// Memory optimization utilities
export function cleanupUnusedData<T>(
  data: T[],
  accessTracker: Map<string, number>,
  maxAge: number = 86400000 // 24 hours in milliseconds
): T[] {
  const now = Date.now();

  return data.filter(item => {
    const lastAccess = accessTracker.get(item as any) || 0;
    return now - lastAccess < maxAge;
  });
}

// Optimized search utility
export function optimizedSearch<T>(
  items: T[],
  searchTerm: string,
  searchFields: Array<keyof T>,
  maxResults: number = 100
): T[] {
  if (!searchTerm) return items.slice(0, maxResults);

  const term = searchTerm.toLowerCase();
  const results: T[] = [];

  for (const item of items) {
    for (const field of searchFields) {
      const value = (item as any)[field];
      if (typeof value === 'string' && value.toLowerCase().includes(term)) {
        results.push(item);
        break;
      }
    }

    if (results.length >= maxResults) break;
  }

  return results;
}

// Cache utility with expiration
export class Cache<K, V> {
  private cache = new Map<K, { value: V; timestamp: number }>();
  private maxAge: number;

  constructor(maxAge: number = 300000) { // 5 minutes default
    this.maxAge = maxAge;
  }

  set(key: K, value: V) {
    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }

  get(key: K): V | undefined {
    const item = this.cache.get(key);
    if (!item) return undefined;

    if (Date.now() - item.timestamp > this.maxAge) {
      this.cache.delete(key);
      return undefined;
    }

    return item.value;
  }

  has(key: K): boolean {
    return this.get(key) !== undefined;
  }

  delete(key: K) {
    this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

// Preloader for critical assets
export class AssetPreloader {
  private loadedAssets = new Set<string>();
  private loadingPromises = new Map<string, Promise<void>>();

  async preloadImage(url: string): Promise<void> {
    if (this.loadedAssets.has(url)) return;

    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url);
    }

    const promise = new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.loadedAssets.add(url);
        this.loadingPromises.delete(url);
        resolve();
      };
      img.onerror = reject;
      img.src = url;
    });

    this.loadingPromises.set(url, promise);
    return promise;
  }

  async preloadScript(url: string): Promise<void> {
    if (this.loadedAssets.has(url)) return;

    if (this.loadingPromises.has(url)) {
      return this.loadingPromises.get(url);
    }

    const promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = () => {
        this.loadedAssets.add(url);
        this.loadingPromises.delete(url);
        resolve();
      };
      script.onerror = reject;
      script.src = url;
      document.head.appendChild(script);
    });

    this.loadingPromises.set(url, promise);
    return promise;
  }

  isLoaded(url: string): boolean {
    return this.loadedAssets.has(url);
  }

  getLoadedCount(): number {
    return this.loadedAssets.size;
  }
}

// Export default performance monitor instance
export const performanceMonitor = new PerformanceMonitor();