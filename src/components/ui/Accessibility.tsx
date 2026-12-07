import React, { useEffect } from 'react';

// Skip to main content link for screen readers
export function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-50 bg-[#991B1B] text-white px-4 py-2 rounded-md"
    >
      Skip to main content
    </a>
  );
}

// Focus trap for modals
export function useFocusTrap(isActive: boolean) {
  React.useEffect(() => {
    if (!isActive) return;

    const focusableElements = document.querySelectorAll(
      'a[href], button, textarea, input[type="text"], input[type="radio"], input[type="checkbox"], select'
    );
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement?.focus();
          e.preventDefault();
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement?.focus();
          e.preventDefault();
        }
      }
    };

    document.addEventListener('keydown', handleTab);
    firstElement?.focus();

    return () => {
      document.removeEventListener('keydown', handleTab);
    };
  }, [isActive]);
}

// High contrast mode toggle
export function useHighContrast() {
  const [isHighContrast, setIsHighContrast] = React.useState(false);

  const toggleHighContrast = () => {
    const newValue = !isHighContrast;
    setIsHighContrast(newValue);

    if (newValue) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
  };

  return { isHighContrast, toggleHighContrast };
}

// Reduced motion toggle
export function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = React.useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);

    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return reducedMotion;
}

// Announce screen reader only updates
export function useAnnouncement() {
  const [announcement, setAnnouncement] = React.useState('');

  const announce = (message: string) => {
    setAnnouncement(message);
    setTimeout(() => setAnnouncement(''), 1000);
  };

  return (
    <>
      <div
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>
    </>
  );
}

// Accessible button wrapper
interface AccessibleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
}

export function AccessibleButton({
  children,
  variant = 'primary',
  loading = false,
  icon,
  iconPosition = 'left',
  disabled,
  className,
  ...props
}: AccessibleButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center px-4 py-2 rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';

  const variantClasses = {
    primary: 'bg-[#991B1B] text-white hover:bg-[#7F1D1D] focus:ring-[#991B1B]',
    secondary: 'bg-stone-200 text-stone-900 hover:bg-stone-300 focus:ring-stone-400 dark:bg-stone-700 dark:text-stone-100 dark:hover:bg-stone-600',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
  };

  const classes = `${baseClasses} ${variantClasses[variant]} ${className || ''}`;
  const isDisabled = disabled || loading;

  return (
    <button
      className={classes}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {icon && iconPosition === 'left' && !loading && (
        <span className="mr-2" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
      {icon && iconPosition === 'right' && !loading && (
        <span className="ml-2" aria-hidden="true">
          {icon}
        </span>
      )}
    </button>
  );
}

// Improved link component
interface AccessibleLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  external?: boolean;
}

export function AccessibleLink({
  children,
  external = false,
  className,
  ...props
}: AccessibleLinkProps) {
  return (
    <a
      className={`text-[#991B1B] hover:text-[#7F1D1D] underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-[#991B1B] focus:ring-offset-2 ${className || ''}`}
      {...props}
    >
      {children}
      {external && (
        <span className="sr-only" aria-hidden="false">
          (opens in new tab)
        </span>
      )}
    </a>
  );
}

// Error message component
export function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-md dark:bg-red-900/20 dark:border-red-800 dark:text-red-200"
    >
      <span className="font-bold">Error:</span> {children}
    </div>
  );
}

// Loading skeleton with accessibility
export function LoadingSkeleton({
  lines = 3,
  className = ''
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-4 bg-stone-200 dark:bg-stone-700 rounded animate-pulse"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

// Progress indicator
interface ProgressIndicatorProps {
  value: number;
  max?: number;
  label?: string;
}

export function ProgressIndicator({
  value,
  max = 100,
  label,
}: ProgressIndicatorProps) {
  const percentage = Math.round((value / max) * 100);

  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
      className="w-full"
    >
      <div className="w-full bg-stone-200 rounded-full h-2 dark:bg-stone-700">
        <div
          className="bg-[#991B1B] h-2 rounded-full transition-all duration-300"
          style={{ width: `${percentage}%` }}
          role="presentation"
        />
      </div>
      <span className="text-sm text-stone-600 dark:text-stone-400 mt-1">
        {percentage}% {label && `– ${label}`}
      </span>
    </div>
  );
}