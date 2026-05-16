import { useState, useEffect } from 'react'

// Tailwind breakpoints
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const

export type Breakpoint = keyof typeof BREAKPOINTS
export type ScreenSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
export type Orientation = 'portrait' | 'landscape'

export interface ScreenInfo {
  width: number
  height: number
  size: ScreenSize
  orientation: Orientation
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  isLandscape: boolean
  isPortrait: boolean
}

function getScreenSize(width: number): ScreenSize {
  if (width >= BREAKPOINTS['2xl']) return '2xl'
  if (width >= BREAKPOINTS.xl) return 'xl'
  if (width >= BREAKPOINTS.lg) return 'lg'
  if (width >= BREAKPOINTS.md) return 'md'
  if (width >= BREAKPOINTS.sm) return 'sm'
  return 'xs'
}

function getOrientation(width: number, height: number): Orientation {
  return width > height ? 'landscape' : 'portrait'
}

function getScreenInfo(): ScreenInfo {
  const width = window.innerWidth
  const height = window.innerHeight
  const size = getScreenSize(width)
  const orientation = getOrientation(width, height)

  return {
    width,
    height,
    size,
    orientation,
    isMobile: size === 'xs' || size === 'sm',
    isTablet: size === 'md' || size === 'lg',
    isDesktop: size === 'xl' || size === '2xl',
    isLandscape: orientation === 'landscape',
    isPortrait: orientation === 'portrait',
  }
}

export function useScreenSize(): ScreenInfo {
  const [screenInfo, setScreenInfo] = useState<ScreenInfo>(() => {
    if (typeof window === 'undefined') {
      return {
        width: 0,
        height: 0,
        size: 'md',
        orientation: 'portrait',
        isMobile: false,
        isTablet: false,
        isDesktop: false,
        isLandscape: false,
        isPortrait: true,
      }
    }
    return getScreenInfo()
  })

  useEffect(() => {
    const handleResize = () => {
      setScreenInfo(getScreenInfo())
    }

    // Initial call
    handleResize()

    // Listen for resize and orientation changes
    window.addEventListener('resize', handleResize)
    window.addEventListener('orientationchange', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', handleResize)
    }
  }, [])

  return screenInfo
}

// Utility hook for simple mobile detection (backward compatible)
export function useIsMobile(): boolean {
  const { isMobile } = useScreenSize()
  return isMobile
}
