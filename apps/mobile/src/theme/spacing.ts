/**
 * BrightSparks Spacing & Sizing System
 * Consistent spacing, radii, and sizing constants
 * Uncodixify-compliant: max card radius 12px, no 32px everywhere
 */

/** Spacing scale (4px base) */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  "4xl": 48,
  "5xl": 64
} as const;

/** Border radius presets — capped at 16px for cards, 12px default */
export const RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999
} as const;

/** Fixed element sizing */
export const SIZES = {
  // Tab bar
  tabBarHeight: 64,

  // Buttons
  buttonHeightLg: 48,
  buttonHeightMd: 42,
  buttonHeightSm: 34,

  // Badges
  skillBadgeSize: 80,
  skillBadgeSizeLg: 96,
  avatarSize: 44,
  avatarSizeLg: 60,

  // Back button
  backButtonSize: 40,

  // Progress dots
  progressDotSize: 12,
  progressDotSizeSm: 8,

  // Cards
  cardMaxWidth: 460,
  sidebarWidth: 188,

  // Icons
  iconSizeSm: 18,
  iconSizeMd: 24,
  iconSizeLg: 36,
  iconSizeXl: 52
} as const;
