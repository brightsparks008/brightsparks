/**
 * BrightSparks Typography System
 * Bold, playful type scale for a gamified kids app
 */

import { TextStyle } from "react-native";

export const FONT_WEIGHTS = {
  regular: "400" as TextStyle["fontWeight"],
  medium: "500" as TextStyle["fontWeight"],
  semibold: "600" as TextStyle["fontWeight"],
  bold: "700" as TextStyle["fontWeight"],
  extrabold: "800" as TextStyle["fontWeight"],
  black: "900" as TextStyle["fontWeight"]
};

export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 28,
  "4xl": 32,
  "5xl": 40,
  "6xl": 48
};

/**
 * Pre-composed text style presets
 */
export const TEXT_PRESETS = {
  // Headings
  heroTitle: {
    fontSize: FONT_SIZES["5xl"],
    fontWeight: FONT_WEIGHTS.black,
    letterSpacing: -1
  } as TextStyle,

  pageTitle: {
    fontSize: FONT_SIZES["3xl"],
    fontWeight: FONT_WEIGHTS.black
  } as TextStyle,

  sectionTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: FONT_WEIGHTS.extrabold
  } as TextStyle,

  cardTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.extrabold
  } as TextStyle,

  // Body
  body: {
    fontSize: FONT_SIZES.base,
    fontWeight: FONT_WEIGHTS.medium
  } as TextStyle,

  bodySmall: {
    fontSize: FONT_SIZES.sm,
    fontWeight: FONT_WEIGHTS.medium
  } as TextStyle,

  caption: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.bold
  } as TextStyle,

  // Buttons
  buttonLarge: {
    fontSize: FONT_SIZES.lg,
    fontWeight: FONT_WEIGHTS.black
  } as TextStyle,

  buttonMedium: {
    fontSize: FONT_SIZES.md,
    fontWeight: FONT_WEIGHTS.extrabold
  } as TextStyle,

  buttonSmall: {
    fontSize: FONT_SIZES.base,
    fontWeight: FONT_WEIGHTS.bold
  } as TextStyle,

  // Badges & labels
  badgeLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.extrabold,
    textTransform: "uppercase",
    letterSpacing: 0.5
  } as TextStyle,

  scoreDisplay: {
    fontSize: FONT_SIZES["6xl"],
    fontWeight: FONT_WEIGHTS.black
  } as TextStyle,

  // Navigation
  tabLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: FONT_WEIGHTS.bold
  } as TextStyle,

  emoji: {
    fontSize: FONT_SIZES["4xl"]
  } as TextStyle,

  emojiLarge: {
    fontSize: 64
  } as TextStyle
};
