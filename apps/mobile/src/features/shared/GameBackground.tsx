import React from "react";
import { StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { KIDS_COLORS } from "../../theme/colors";

type BackgroundTheme = "cream" | "white" | "skyLight" | "blue" | "orange";

const THEME_GRADIENTS: Record<BackgroundTheme, readonly [string, string, ...string[]]> = {
  cream: [KIDS_COLORS.bgCream, "#FFF5E6"] as const,
  white: [KIDS_COLORS.bgWhite, KIDS_COLORS.surfaceAlt] as const,
  skyLight: [KIDS_COLORS.bgSkyLight, "#BAE6FD"] as const,
  blue: [KIDS_COLORS.bgBlue, "#0284C7"] as const,
  orange: [KIDS_COLORS.bgOrange, "#F97316"] as const
};

interface GameBackgroundProps {
  theme?: BackgroundTheme;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function GameBackground({ theme = "cream", children, style }: GameBackgroundProps) {
  const colors = THEME_GRADIENTS[theme];

  return (
    <LinearGradient colors={colors} style={[styles.container, style]}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  }
});
