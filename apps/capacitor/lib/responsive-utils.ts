import type { ScreenSize } from '@/hooks/use-screen-size'

/**
 * Responsive design tokens for consistent sizing across the app
 */
export const RESPONSIVE_SIZES = {
  // Mascot sizes
  mascot: {
    small: {
      xs: 'w-12 h-12',
      sm: 'w-16 h-16',
      md: 'w-20 h-20',
      lg: 'w-24 h-24',
      xl: 'w-28 h-28',
    },
    medium: {
      xs: 'w-16 h-16',
      sm: 'w-20 h-20',
      md: 'w-24 h-24',
      lg: 'w-28 h-28',
      xl: 'w-32 h-32',
    },
    large: {
      xs: 'w-20 h-20',
      sm: 'w-24 h-24',
      md: 'w-28 h-28',
      lg: 'w-32 h-32',
      xl: 'w-36 h-36',
    },
  },
  // Button sizes
  button: {
    small: 'px-4 py-2 text-sm',
    medium: 'px-6 py-3 text-base',
    large: 'px-8 py-4 text-lg',
    xlarge: 'px-10 py-5 text-xl',
  },
  // Card sizes
  card: {
    xs: 'w-full max-w-xs',
    sm: 'w-full max-w-sm',
    md: 'w-full max-w-md',
    lg: 'w-full max-w-lg',
    xl: 'w-full max-w-xl',
  },
  // Spacing
  gap: {
    xs: 'gap-1 sm:gap-2',
    sm: 'gap-2 sm:gap-3',
    md: 'gap-3 sm:gap-4 md:gap-5',
    lg: 'gap-4 sm:gap-5 md:gap-6',
    xl: 'gap-5 sm:gap-6 md:gap-8',
  },
  // Padding
  padding: {
    xs: 'p-2 sm:p-3',
    sm: 'p-3 sm:p-4',
    md: 'p-4 sm:p-5 md:p-6',
    lg: 'p-5 sm:p-6 md:p-8',
    xl: 'p-6 sm:p-8 md:p-10',
  },
  // Text sizes
  text: {
    xs: 'text-xs sm:text-sm',
    sm: 'text-sm sm:text-base',
    base: 'text-base sm:text-lg',
    lg: 'text-lg sm:text-xl',
    xl: 'text-xl sm:text-2xl',
    '2xl': 'text-2xl sm:text-3xl md:text-4xl',
    '3xl': 'text-3xl sm:text-4xl md:text-5xl',
    '4xl': 'text-4xl sm:text-5xl md:text-6xl',
  },
} as const

/**
 * Get responsive class based on screen size
 */
export function getResponsiveClass(
  sizeMap: Record<ScreenSize, string>,
  currentSize: ScreenSize
): string {
  return sizeMap[currentSize] || sizeMap.md
}

/**
 * Layout configurations for different screen sizes
 */
export const LAYOUT_CONFIG = {
  // Container padding
  container: 'px-4 sm:px-6 md:px-8 lg:px-10',
  // Max widths
  maxWidth: {
    narrow: 'max-w-md mx-auto',
    medium: 'max-w-2xl mx-auto',
    wide: 'max-w-4xl mx-auto',
    full: 'max-w-7xl mx-auto',
  },
  // Grid layouts
  grid: {
    personas: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    grades: 'flex flex-wrap justify-center',
    topics: 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3',
  },
} as const

/**
 * Animation variants for different screen sizes
 */
export function getAnimationDuration(screenSize: ScreenSize): number {
  const durations: Record<ScreenSize, number> = {
    xs: 0.2,
    sm: 0.25,
    md: 0.3,
    lg: 0.35,
    xl: 0.4,
    '2xl': 0.4,
  }
  return durations[screenSize]
}

/**
 * Get optimal emoji/visual object size based on screen
 */
export function getVisualObjectSize(screenSize: ScreenSize, variant: 'default' | 'compact' = 'default'): string {
  const sizeMap = {
    default: {
      xs: 'text-3xl',
      sm: 'text-4xl',
      md: 'text-5xl',
      lg: 'text-6xl',
      xl: 'text-7xl',
      '2xl': 'text-8xl',
    },
    compact: {
      xs: 'text-2xl',
      sm: 'text-3xl',
      md: 'text-4xl',
      lg: 'text-5xl',
      xl: 'text-6xl',
      '2xl': 'text-7xl',
    },
  } as const

  return sizeMap[variant][screenSize]
}

/**
 * Get number of visual objects to display based on screen size
 */
export function getMaxVisualObjects(screenSize: ScreenSize, count: number): number {
  const maxObjects: Record<ScreenSize, number> = {
    xs: 8,
    sm: 10,
    md: 12,
    lg: 15,
    xl: 20,
    '2xl': 20,
  }
  return Math.min(count, maxObjects[screenSize])
}
