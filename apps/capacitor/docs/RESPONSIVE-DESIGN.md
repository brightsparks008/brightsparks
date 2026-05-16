# Responsive Design System

This document describes the responsive design system implemented for the BrightSparks Math Game.

## Overview

The app now features a comprehensive responsive design system that adapts to different screen sizes and orientations, providing an optimal experience across mobile phones, tablets, and desktop devices.

## Screen Detection

### useScreenSize Hook

Located in `hooks/use-screen-size.ts`, this hook provides real-time screen information:

```typescript
const screen = useScreenSize()

// Available properties:
screen.width          // Current viewport width
screen.height         // Current viewport height
screen.size           // 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
screen.orientation    // 'portrait' | 'landscape'
screen.isMobile       // true for xs/sm sizes
screen.isTablet       // true for md/lg sizes
screen.isDesktop      // true for xl/2xl sizes
screen.isLandscape    // true when width > height
screen.isPortrait     // true when height >= width
```

### Breakpoints

The system uses Tailwind's standard breakpoints:

- `xs`: < 640px (mobile portrait)
- `sm`: 640px - 767px (mobile landscape)
- `md`: 768px - 1023px (tablet)
- `lg`: 1024px - 1279px (tablet landscape / small desktop)
- `xl`: 1280px - 1535px (desktop)
- `2xl`: ≥ 1536px (large desktop)

## Responsive Utilities

### RESPONSIVE_SIZES

Located in `lib/responsive-utils.ts`, provides consistent sizing tokens:

```typescript
import { RESPONSIVE_SIZES } from '@/lib/responsive-utils'

// Mascot sizes
RESPONSIVE_SIZES.mascot.small    // Responsive classes for small mascot
RESPONSIVE_SIZES.mascot.medium   // Responsive classes for medium mascot
RESPONSIVE_SIZES.mascot.large    // Responsive classes for large mascot

// Button sizes
RESPONSIVE_SIZES.button.small    // 'px-4 py-2 text-sm'
RESPONSIVE_SIZES.button.medium   // 'px-6 py-3 text-base'
RESPONSIVE_SIZES.button.large    // 'px-8 py-4 text-lg'
RESPONSIVE_SIZES.button.xlarge   // 'px-10 py-5 text-xl'

// Spacing
RESPONSIVE_SIZES.gap.xs          // 'gap-1 sm:gap-2'
RESPONSIVE_SIZES.gap.sm          // 'gap-2 sm:gap-3'
RESPONSIVE_SIZES.gap.md          // 'gap-3 sm:gap-4 md:gap-5'

// Text sizes
RESPONSIVE_SIZES.text.xs         // 'text-xs sm:text-sm'
RESPONSIVE_SIZES.text.sm         // 'text-sm sm:text-base'
RESPONSIVE_SIZES.text.base       // 'text-base sm:text-lg'
RESPONSIVE_SIZES.text.xl         // 'text-xl sm:text-2xl'
```

### Helper Functions

```typescript
// Get optimal emoji/visual object size
const emojiSize = getVisualObjectSize(screen.size)
// Returns: 'text-3xl' for xs, 'text-4xl' for sm, etc.

// Get maximum number of visual objects to display
const maxObjects = getMaxVisualObjects(screen.size, totalCount)
// Returns: 8 for xs, 10 for sm, 12 for md, 15 for lg, 20 for xl/2xl

// Get animation duration based on screen size
const duration = getAnimationDuration(screen.size)
// Returns: 0.2 for xs, 0.25 for sm, 0.3 for md, etc.
```

## Component Responsive Patterns

### Mascot Component

```typescript
function Mascot({ message, emotion, size }) {
  const screen = useScreenSize()
  
  const sizeClasses = {
    small: screen.isMobile ? 'w-14 h-14' : screen.isTablet ? 'w-18 h-18' : 'w-20 h-20',
    medium: screen.isMobile ? 'w-20 h-20' : screen.isTablet ? 'w-26 h-26' : 'w-28 h-28',
    large: screen.isMobile ? 'w-24 h-24' : screen.isTablet ? 'w-30 h-30' : 'w-32 h-32'
  }
  
  const speechBubbleSize = screen.isMobile ? 'max-w-[160px]' : screen.isTablet ? 'max-w-[200px]' : 'max-w-[240px]'
  const textSize = screen.isMobile ? 'text-sm' : 'text-base'
  
  // ... component implementation
}
```

### VisualObjects Component

Automatically adjusts the number of displayed objects and their size based on screen size:

```typescript
function VisualObjects({ count, emoji, isAnimating }) {
  const screen = useScreenSize()
  const displayCount = getMaxVisualObjects(screen.size, count)
  const emojiSize = getVisualObjectSize(screen.size)
  const showEllipsis = count > displayCount
  
  // Shows "+X" indicator when count exceeds display limit
}
```

### Button Components

All interactive buttons (AnswerButton, GradeCard, PersonaCard, TopicCard) now use responsive sizing:

```typescript
const screen = useScreenSize()
const buttonSize = screen.isMobile 
  ? 'w-32 h-24' 
  : screen.isTablet 
  ? 'w-40 h-32' 
  : 'w-44 h-36'
```

## Screen-Specific Layouts

### Mobile (xs/sm)
- Single column layouts
- Compact spacing (gap-2)
- Smaller text sizes
- Reduced visual object counts (8-10)
- Touch-optimized button sizes (minimum 44x44px)

### Tablet (md/lg)
- Two-column grids for persona/topic selection
- Medium spacing (gap-3 to gap-4)
- Balanced text sizes
- Moderate visual object counts (12-15)
- Landscape-optimized layouts

### Desktop (xl/2xl)
- Three-column grids
- Generous spacing (gap-5 to gap-8)
- Larger text and icons
- Maximum visual object counts (20)
- Wide-screen optimized layouts

## Layout Configurations

```typescript
import { LAYOUT_CONFIG } from '@/lib/responsive-utils'

// Container padding
LAYOUT_CONFIG.container  // 'px-4 sm:px-6 md:px-8 lg:px-10'

// Max widths
LAYOUT_CONFIG.maxWidth.narrow   // 'max-w-md mx-auto'
LAYOUT_CONFIG.maxWidth.medium   // 'max-w-2xl mx-auto'
LAYOUT_CONFIG.maxWidth.wide     // 'max-w-4xl mx-auto'
LAYOUT_CONFIG.maxWidth.full     // 'max-w-7xl mx-auto'

// Grid layouts
LAYOUT_CONFIG.grid.personas  // 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
LAYOUT_CONFIG.grid.grades    // 'flex flex-wrap justify-center'
LAYOUT_CONFIG.grid.topics    // 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
```

## Best Practices

### 1. Always Use the Hook

```typescript
// ✅ Good
const screen = useScreenSize()
const size = screen.isMobile ? 'small' : 'large'

// ❌ Avoid
const isMobile = window.innerWidth < 768
```

### 2. Use Responsive Tokens

```typescript
// ✅ Good
className={RESPONSIVE_SIZES.gap.md}

// ❌ Avoid
className="gap-3 sm:gap-4 md:gap-5"
```

### 3. Conditional Rendering for Complex Differences

```typescript
// ✅ Good for significantly different layouts
{screen.isMobile ? (
  <MobileLayout />
) : (
  <DesktopLayout />
)}

// ✅ Good for minor adjustments
<div className={screen.isMobile ? 'flex-col' : 'flex-row'}>
```

### 4. Test Across Breakpoints

Always test your changes at:
- Mobile portrait (375px)
- Mobile landscape (667px)
- Tablet portrait (768px)
- Tablet landscape (1024px)
- Desktop (1280px+)

## Migration Guide

### Updating Existing Components

1. Import the hook:
```typescript
import { useScreenSize } from '@/hooks/use-screen-size'
```

2. Use the hook in your component:
```typescript
const screen = useScreenSize()
```

3. Replace hardcoded responsive classes with conditional logic:
```typescript
// Before
className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28"

// After
const size = screen.isMobile ? 'w-20 h-20' : screen.isTablet ? 'w-24 h-24' : 'w-28 h-28'
className={size}
```

4. Use helper functions for common patterns:
```typescript
const emojiSize = getVisualObjectSize(screen.size)
const maxObjects = getMaxVisualObjects(screen.size, count)
```

## Performance Considerations

- The `useScreenSize` hook uses `window.matchMedia()` for efficient resize detection
- Listeners are properly cleaned up on unmount
- Screen info is memoized to prevent unnecessary re-renders
- Orientation changes are detected via both `resize` and `orientationchange` events

## Future Enhancements

Potential improvements to consider:

1. **Container Queries**: Use CSS container queries for component-level responsiveness
2. **Reduced Motion**: Respect `prefers-reduced-motion` for accessibility
3. **High DPI**: Detect and optimize for high-DPI displays
4. **Touch Detection**: Detect touch vs mouse input for interaction optimization
5. **Network-Aware**: Adjust asset loading based on connection speed

## Troubleshooting

### Hook Returns Undefined
- Ensure you're using the hook in a client component (`"use client"`)
- Check that the component is mounted before accessing screen info

### Responsive Classes Not Working
- Verify Tailwind configuration includes all breakpoints
- Check that `cn()` utility is properly merging classes
- Ensure no conflicting CSS is overriding responsive styles

### Performance Issues
- Avoid using the hook in deeply nested components
- Consider lifting screen state to a parent component
- Use `React.memo()` for components that don't need frequent updates
