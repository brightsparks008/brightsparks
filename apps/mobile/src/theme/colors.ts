/**
 * BrightSparks Kids Game Color Theme
 * Light, bright, and vibrant palette for portrait redesign
 */

export const KIDS_COLORS = {
  // Base palette
  bg: "#FFF9F0", // Soft cream/beige background
  surface: "#FFFFFF",
  surfaceAlt: "#F8FAFC", // slightly cooler white for contrast
  primary: "#F97316", // Vibrant orange
  primaryLight: "#FDBA74",
  primaryDark: "#EA580C",
  secondary: "#38BDF8", // Bright Sky Blue
  secondaryLight: "#7DD3FC",
  blue: "#3B82F6",
  accent: "#FBBF24", // Yellow/Gold
  accentLight: "#FDE047",

  // Text colors for light backgrounds
  text: "#1E293B", // Dark slate for primary text
  textMuted: "#64748B", // Medium gray for secondary text
  textOnPrimary: "#FFFFFF",
  textOnDark: "#FFFFFF",
  textPrimary: "#1E293B",
  textSecondary: "#64748B",

  // Subject-specific
  subjectMath: "#F97316", // Orange
  subjectValues: "#EC4899", // Pink
  subjectScience: "#10B981", // Green
  subjectReading: "#3B82F6", // Blue
  subjectPuzzles: "#A855F7", // Purple

  // Accent palette
  gold: "#F59E0B",
  goldLight: "#FCD34D",
  green: "#10B981",
  greenVibrant: "#22C55E",
  coral: "#F87171",
  coralDark: "#DC2626",
  red: "#EF4444",
  redLight: "#FECACA",
  teal: "#14B8A6",
  mint: "#34D399",
  mintDark: "#059669",
  pink: "#F472B6",
  yellow: "#FBBF24",
  purple: "#A855F7",

  // Border & UI
  border: "#E2E8F0",
  borderStrong: "#CBD5E1",
  bgCard: "#FFFFFF",
  bgPrimary: "#FFF9F0",

  // Tab bar
  tabBarBg: "#FFFFFF",
  tabBarActive: "#F97316", // Orange Active
  tabBarInactive: "#94A3B8", // Gray inactive
  progressDot: "rgba(0,0,0,0.1)",
  progressDotFilled: "#F97316",

  // Difficulty
  difficultyEasy: "#10B981",
  difficultyMedium: "#F59E0B",
  difficultyHard: "#EF4444",

  // Badge states
  badgeMastered: "#22C55E", // Green
  badgeLocked: "#E2E8F0", // Gray
  badgeNew: "#38BDF8", // Blue
  badgeDefault: "#F97316", // Orange

  // Backgrounds for background themes
  bgCream: "#FFF9F0",
  bgWhite: "#FFFFFF",
  bgSkyLight: "#E0F2FE",
  bgBlue: "#0EA5E9",
  bgOrange: "#F97316"
} as const;

/** Map subject ID to color */
export const SUBJECT_COLORS: Record<string, string> = {
  MATH: KIDS_COLORS.subjectMath,
  VALUES: KIDS_COLORS.subjectValues,
  SCIENCE: KIDS_COLORS.subjectScience,
  READING: KIDS_COLORS.subjectReading
};

/** Map subject ID to emoji */
export const SUBJECT_ICONS: Record<string, string> = {
  MATH: "🔢",
  VALUES: "💖",
  SCIENCE: "🔬",
  READING: "📖"
};

/** Map subject ID to shadow color */
export const SUBJECT_SHADOWS: Record<string, string> = {
  MATH: "#EA580C",
  VALUES: "#BE185D",
  SCIENCE: "#059669",
  READING: "#1D4ED8"
};

/** Map subject ID to description */
export const SUBJECT_DESCS: Record<string, string> = {
  MATH: "Numbers & Shapes",
  VALUES: "Kindness & More!",
  SCIENCE: "Explore the World!",
  READING: "Words & Stories"
};

/** Map difficulty to color */
export function getDifficultyColor(difficulty: string): string {
  const lower = difficulty.toLowerCase();
  if (lower.includes("easy")) return KIDS_COLORS.difficultyEasy;
  if (lower.includes("hard")) return KIDS_COLORS.difficultyHard;
  return KIDS_COLORS.difficultyMedium;
}

/** Grade colors for grade selection tiles */
export const GRADE_COLORS = [
  "#EF4444", // K
  "#F97316", // 1
  "#F59E0B", // 2
  "#10B981", // 3
  "#3B82F6", // 4
  "#8B5CF6", // 5
  "#EC4899" // 6
] as const;
