# Responsive Design Quick Reference

Quick reference guide for using the responsive design system in BrightSparks Math Game.

## Import Statements

```typescript
// Screen detection hook
import { useScreenSize } from '@/hooks/use-screen-size'

// Responsive utilities
import { 
  RESPONSIVE_SIZES, 
  LAYOUT_CONFIG,
  getVisualObjectSize,
  getMaxVisualObjects,
  getAnimationDuration 
} from '@/lib/responsive-utils'

// Backward compatible mobile hook
import { useIsMobile } from '@/hooks/use-mobile'
```

## Hook Usage

```typescript
function MyComponent() {
  const screen = useScreenSize()
  
  // Screen dimensions
  screen.width          // number (e.g., 375, 768, 1280)
  screen.height         // number (e.g., 667, 1024, 800)
  
  // Screen size classification
  screen.size           // 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  
  // Device type (boolean)
  screen.isMobile       // true for xs/sm (< 768px)
  screen.isTablet       // true for md/lg (768px - 1279px)
  screen.isDesktop      // true for xl/2xl (≥ 1280px)
  
  // Orientation (boolean)
  screen.isLandscape    // true when width > height
  screen.isPortrait     // true when height >= width
  screen.orientation    // 'portrait' | 'landscape'
}
```

## Common Patterns

### Conditional Sizing

```typescript
const screen = useScreenSize()

// Simple ternary
const size = screen.isMobile ? 'w-20 h-20' : 'w-28 h-28'

// Multi-level
const size = screen.isMobile 
  ? 'w-20 h-20' 
  : screen.isTablet 
  ? 'w-24 h-24' 
  : 'w-32 h-32'

// Using cn() utility
className={cn(
  'rounded-lg',
  screen.isMobile ? 'p-4' : 'p-6'
)}
```

### Conditional Rendering

```typescript
// Different components
{screen.isMobile ? <MobileView /> : <DesktopView />}

// Different layouts
<div className={screen.isMobile ? 'flex-col' : 'flex-row'}>
  {/* Content */}
</div>

// Conditional content
{screen.isDesktop && <ExtraFeature />}
{!screen.isMobile && <DesktopOnlyButton />}
```

### Using Responsive Tokens

```typescript
// Gap/spacing
className={RESPONSIVE_SIZES.gap.md}
// → 'gap-3 sm:gap-4 md:gap-5'

// Text sizes
className={RESPONSIVE_SIZES.text.xl}
// → 'text-xl sm:text-2xl'

// Button sizes
className={RESPONSIVE_SIZES.button.large}
// → 'px-8 py-4 text-lg'

// Padding
className={RESPONSIVE_SIZES.padding.md}
// → 'p-4 sm:p-5 md:p-6'
```

### Helper Functions

```typescript
const screen = useScreenSize()

// Visual object sizing
const emojiSize = getVisualObjectSize(screen.size)
// xs → 'text-3xl', sm → 'text-4xl', md → 'text-5xl', etc.

// Maximum objects to display
const maxObjects = getMaxVisualObjects(screen.size, totalCount)
// xs → 8, sm → 10, md → 12, lg → 15, xl/2xl → 20

// Animation duration
const duration = getAnimationDuration(screen.size)
// xs → 0.2, sm → 0.25, md → 0.3, lg → 0.35, xl/2xl → 0.4
```

## Breakpoint Reference

| Size | Min Width | Max Width | Device Type | Common Devices |
|------|-----------|-----------|-------------|----------------|
| xs   | 0px       | 639px     | Mobile      | iPhone SE, small phones |
| sm   | 640px     | 767px     | Mobile      | iPhone 12/13/14, most phones |
| md   | 768px     | 1023px    | Tablet      | iPad, Android tablets |
| lg   | 1024px    | 1279px    | Tablet/Desktop | iPad Pro, small laptops |
| xl   | 1280px    | 1535px    | Desktop     | Most laptops/desktops |
| 2xl  | 1536px    | ∞         | Desktop     | Large monitors |

## Component Examples

### Button Component

```typescript
function MyButton() {
  const screen = useScreenSize()
  
  const buttonSize = screen.isMobile 
    ? 'w-32 h-24 text-sm' 
    : screen.isTablet 
    ? 'w-40 h-32 text-base' 
    : 'w-44 h-36 text-lg'
  
  return (
    <button className={cn('rounded-xl', buttonSize)}>
      Click Me
    </button>
  )
}
```

### Card Component

```typescript
function MyCard() {
  const screen = useScreenSize()
  
  const padding = screen.isMobile ? 'p-4' : screen.isTablet ? 'p-5' : 'p-6'
  const titleSize = screen.isMobile ? 'text-xl' : 'text-2xl'
  
  return (
    <div className={cn('rounded-2xl bg-white', padding)}>
      <h3 className={cn('font-bold', titleSize)}>Title</h3>
      <p className={RESPONSIVE_SIZES.text.sm}>Description</p>
    </div>
  )
}
```

### Visual Objects Component

```typescript
function MyVisuals({ count, emoji }) {
  const screen = useScreenSize()
  
  const displayCount = getMaxVisualObjects(screen.size, count)
  const emojiSize = getVisualObjectSize(screen.size)
  const showMore = count > displayCount
  
  return (
    <div className={RESPONSIVE_SIZES.gap.sm}>
      {Array.from({ length: displayCount }).map((_, i) => (
        <span key={i} className={emojiSize}>{emoji}</span>
      ))}
      {showMore && <span>+{count - displayCount}</span>}
    </div>
  )
}
```

### Grid Layout

```typescript
function MyGrid() {
  const screen = useScreenSize()
  
  const gridCols = screen.isMobile 
    ? 'grid-cols-1' 
    : screen.isTablet 
    ? 'grid-cols-2' 
    : 'grid-cols-3'
  
  return (
    <div className={cn('grid gap-4', gridCols)}>
      {items.map(item => <Card key={item.id} {...item} />)}
    </div>
  )
}
```

## Layout Configurations

```typescript
// Container with responsive padding
<div className={LAYOUT_CONFIG.container}>
  {/* Content */}
</div>
// → 'px-4 sm:px-6 md:px-8 lg:px-10'

// Max width containers
<div className={LAYOUT_CONFIG.maxWidth.narrow}>   {/* max-w-md mx-auto */}
<div className={LAYOUT_CONFIG.maxWidth.medium}>   {/* max-w-2xl mx-auto */}
<div className={LAYOUT_CONFIG.maxWidth.wide}>     {/* max-w-4xl mx-auto */}
<div className={LAYOUT_CONFIG.maxWidth.full}>     {/* max-w-7xl mx-auto */}

// Pre-configured grids
<div className={LAYOUT_CONFIG.grid.personas}>     {/* 1/2/3 columns */}
<div className={LAYOUT_CONFIG.grid.topics}>       {/* 1/2/3 columns */}
<div className={LAYOUT_CONFIG.grid.grades}>       {/* flex wrap */}
```

## Cheat Sheet

### Screen Detection
```typescript
const screen = useScreenSize()

screen.isMobile    // < 768px
screen.isTablet    // 768px - 1279px
screen.isDesktop   // ≥ 1280px
screen.isLandscape // width > height
```

### Common Sizes
```typescript
// Mobile → Tablet → Desktop
'w-20 h-20' → 'w-24 h-24' → 'w-28 h-28'  // Small
'w-24 h-24' → 'w-28 h-28' → 'w-32 h-32'  // Medium
'w-32 h-32' → 'w-36 h-36' → 'w-40 h-40'  // Large

// Text
'text-sm' → 'text-base' → 'text-lg'      // Body
'text-xl' → 'text-2xl' → 'text-3xl'      // Heading
'text-3xl' → 'text-4xl' → 'text-5xl'     // Title

// Spacing
'gap-2' → 'gap-3' → 'gap-4'              // Small
'gap-3' → 'gap-4' → 'gap-5'              // Medium
'gap-4' → 'gap-6' → 'gap-8'              // Large
```

### Quick Decisions

**Use `screen.isMobile` when:**
- Switching between single/multi-column layouts
- Showing/hiding features
- Adjusting touch target sizes
- Simplifying complex UIs

**Use `screen.isTablet` when:**
- Fine-tuning medium-sized layouts
- Optimizing for landscape tablets
- Balancing between mobile and desktop

**Use `screen.isDesktop` when:**
- Adding desktop-only features
- Expanding layouts
- Showing additional information
- Optimizing for mouse interaction

**Use `screen.isLandscape` when:**
- Adjusting video player layouts
- Optimizing game boards
- Handling mobile landscape mode
- Reorienting content flow

## Testing Tips

```typescript
// Test all breakpoints in browser dev tools:
// 375px  - iPhone SE (mobile portrait)
// 667px  - iPhone landscape
// 768px  - iPad portrait (tablet)
// 1024px - iPad landscape
// 1280px - Desktop
// 1920px - Large desktop

// Quick test component:
function ScreenDebug() {
  const screen = useScreenSize()
  return (
    <div className="fixed top-0 right-0 bg-black text-white p-2 text-xs">
      {screen.width}x{screen.height} | {screen.size} | 
      {screen.isMobile && 'Mobile'} 
      {screen.isTablet && 'Tablet'} 
      {screen.isDesktop && 'Desktop'}
    </div>
  )
}
```

## Common Mistakes to Avoid

```typescript
// ❌ Don't use window directly
const isMobile = window.innerWidth < 768

// ✅ Use the hook
const screen = useScreenSize()
const isMobile = screen.isMobile

// ❌ Don't hardcode breakpoints
className="hidden md:block"

// ✅ Use conditional rendering
{!screen.isMobile && <DesktopFeature />}

// ❌ Don't repeat responsive classes
className="text-sm sm:text-base md:text-lg"

// ✅ Use tokens
className={RESPONSIVE_SIZES.text.base}

// ❌ Don't forget SSR safety
const width = window.innerWidth // Error on server

// ✅ Hook handles SSR
const screen = useScreenSize() // Safe
```

## Performance Tips

1. **Use the hook at the top level** - Don't call it in deeply nested components
2. **Memoize expensive calculations** - Use `useMemo` for complex responsive logic
3. **Avoid excessive re-renders** - The hook only updates on actual size changes
4. **Use CSS when possible** - Tailwind responsive classes are more performant than JS
5. **Test on real devices** - Emulators don't always match real performance

## Need More Help?

- Full documentation: `docs/RESPONSIVE-DESIGN.md`
- Implementation details: `docs/RESPONSIVE-IMPLEMENTATION-SUMMARY.md`
- Source code: `hooks/use-screen-size.ts` and `lib/responsive-utils.ts`
