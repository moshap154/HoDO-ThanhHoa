/**
 * Responsive Design Utilities and Breakpoints
 *
 * Collection of utilities for responsive design testing and implementation
 * Supports the genealogy family tree application's responsive needs
 */

// Breakpoint definitions matching Tailwind CSS defaults
export const breakpoints = {
  sm: 640,   // Small phones
  md: 768,   // Large phones / Small tablets
  lg: 1024,  // Tablets / Small desktops
  xl: 1280,  // Desktops
  '2xl': 1536, // Large desktops
} as const;

export type Breakpoint = keyof typeof breakpoints;

// Breakpoint names in Vietnamese for display
export const breakpointNames = {
  sm: 'Thiết bị nhỏ',
  md: 'Tablet nhỏ',
  lg: 'Tablet',
  xl: 'Máy tính',
  '2xl': 'Máy tính lớn',
} as const;

// Get breakpoint name in Vietnamese
export const getBreakpointName = (bp: Breakpoint): string => {
  return breakpointNames[bp];
};

// Check if width is within a specific breakpoint
export const isBreakpoint = (width: number, bp: Breakpoint): boolean => {
  if (bp === 'sm') {
    return width >= breakpoints.sm;
  }
  return width >= breakpoints[bp];
};

// Get current breakpoint for a given width
export const getCurrentBreakpoint = (width: number): Breakpoint => {
  if (width >= breakpoints['2xl']) return '2xl';
  if (width >= breakpoints.xl) return 'xl';
  if (width >= breakpoints.lg) return 'lg';
  if (width >= breakpoints.md) return 'md';
  return 'sm';
};

// Get the next breakpoint up
export const getNextBreakpoint = (current: Breakpoint): Breakpoint | null => {
  const order: Breakpoint[] = ['sm', 'md', 'lg', 'xl', '2xl'];
  const currentIndex = order.indexOf(current);
  return currentIndex < order.length - 1 ? order[currentIndex + 1] : null;
};

// Get the previous breakpoint down
export const getPrevBreakpoint = (current: Breakpoint): Breakpoint | null => {
  const order: Breakpoint[] = ['sm', 'md', 'lg', 'xl', '2xl'];
  const currentIndex = order.indexOf(current);
  return currentIndex > 0 ? order[currentIndex - 1] : null;
};

// Common responsive utility classes used in the app
export const commonResponsiveClasses = {
  // Container classes
  container: 'container',
  containerMxAuto: 'container mx-auto',
  maxWScreenSm: 'max-w-screen-sm',
  maxWScreenMd: 'max-w-screen-md',
  maxWScreenLg: 'max-w-screen-lg',
  maxWScreenXl: 'max-w-screen-xl',

  // Grid responsive classes
  grid: 'grid',
  gridCols1: 'grid-cols-1',
  gridCols2: 'grid-cols-2',
  gridCols3: 'grid-cols-3',
  gridCols4: 'grid-cols-4',
  smGridCols2: 'sm:grid-cols-2',
  mdGridCols3: 'md:grid-cols-3',
  lgGridCols4: 'lg:grid-cols-4',

  // Flex responsive classes
  flex: 'flex',
  flexCol: 'flex-col',
  smFlexRow: 'sm:flex-row',
  lgFlexRow: 'lg:flex-row',
  flexWrap: 'flex-wrap',
  itemsCenter: 'items-center',
  justifyCenter: 'justify-center',
  justifyBetween: 'justify-between',

  // Spacing responsive classes
  p2: 'p-2',
  p3: 'p-3',
  p4: 'p-4',
  smP5: 'sm:p-5',
  px2: 'px-2',
  py2: 'py-2',
  mxAuto: 'mx-auto',
  myAuto: 'my-auto',

  // Text responsive classes
  textXs: 'text-xs',
  textSm: 'text-sm',
  textBase: 'text-base',
  textLg: 'text-lg',
  textXl: 'text-xl',
  text2xl: 'text-2xl',
  text3xl: 'text-3xl',
  smTextSm: 'sm:text-sm',
  mdTextBase: 'md:text-base',
  lgTextLg: 'lg:text-lg',

  // Display responsive classes
  hidden: 'hidden',
  smBlock: 'sm:block',
  mdBlock: 'md:block',
  lgBlock: 'lg:block',
  xlBlock: 'xl:block',
} as const;

// Viewport sizes for testing (common device sizes)
export const testViewports = [
  { width: 320, height: 568, name: 'iPhone SE', deviceType: 'mobile' },
  { width: 375, height: 667, name: 'iPhone 8', deviceType: 'mobile' },
  { width: 414, height: 896, name: 'iPhone 11', deviceType: 'mobile' },
  { width: 360, height: 780, name: 'Galaxy S10', deviceType: 'mobile' },
  { width: 768, height: 1024, name: 'iPad', deviceType: 'tablet' },
  { width: 1024, height: 768, name: 'iPad Landscape', deviceType: 'tablet' },
  { width: 1280, height: 720, name: 'Desktop HD', deviceType: 'desktop' },
  { width: 1536, height: 864, name: 'Desktop FHD', deviceType: 'desktop' },
] as const;

// Get viewport range for breakpoint
export const getViewportRange = (bp: Breakpoint): { min: number; max?: number } => {
  const order: Breakpoint[] = ['sm', 'md', 'lg', 'xl', '2xl'];
  const currentIndex = order.indexOf(bp);

  if (currentIndex === 0) {
    return { min: breakpoints.sm, max: breakpoints.md - 1 };
  }

  if (currentIndex === order.length - 1) {
    return { min: breakpoints[bp] };
  }

  return {
    min: breakpoints[bp],
    max: breakpoints[order[currentIndex + 1]] - 1
  };
};

// Check if a class is responsive (has breakpoint prefixes)
export const isResponsiveClass = (className: string): boolean => {
  const responsivePrefixes = ['sm:', 'md:', 'lg:', 'xl:', '2xl:'];
  return responsivePrefixes.some(prefix => className.startsWith(prefix));
};

// Extract responsive variants of a base class
export const getResponsiveVariants = (baseClass: string): string[] => {
  const breakpoints = ['sm', 'md', 'lg', 'xl', '2xl'] as const;
  return breakpoints.map(bp => `${bp}:${baseClass}`);
};

// Mobile-first media query generator
export const mobileFirstMediaQuery = (minWidth?: number, maxWidth?: number): string => {
  const queries = [];

  if (minWidth) {
    if (minWidth === breakpoints.sm) {
      queries.push('@media (min-width: 640px)');
    } else if (minWidth === breakpoints.md) {
      queries.push('@media (min-width: 768px)');
    } else if (minWidth === breakpoints.lg) {
      queries.push('@media (min-width: 1024px)');
    } else if (minWidth === breakpoints.xl) {
      queries.push('@media (min-width: 1280px)');
    } else {
      queries.push(`@media (min-width: ${minWidth}px)`);
    }
  }

  if (maxWidth) {
    queries.push(`@media (max-width: ${maxWidth - 1}px)`);
  }

  return queries.join(' and ');
};

// Component responsive configuration templates
export const componentResponsiveConfigs = {
  // Typical header layout
  header: {
    default: 'flex-col space-y-4',
    sm: 'flex-row sm:space-y-0 sm:space-x-4',
    lg: 'flex-row lg:space-x-6',
  },

  // Typical card layout
  card: {
    default: 'p-4',
    sm: 'p-6',
    lg: 'p-8',
  },

  // Navigation layout
  nav: {
    default: 'flex flex-wrap gap-2',
    md: 'flex-row md:gap-4',
    lg: 'flex-row lg:gap-6',
  },

  // Grid layouts
  grid: {
    default: 'grid grid-cols-1 gap-4',
    sm: 'grid-cols-2 sm:gap-6',
    md: 'grid-cols-3 md:gap-6',
    lg: 'grid-cols-4 lg:gap-6',
  },
} as const;

// Helper to get responsive class for component
export const getResponsiveClass = (
  component: keyof typeof componentResponsiveConfigs,
  breakpoint: Breakpoint = 'default'
): string => {
  return componentResponsiveConfigs[component][breakpoint];
};