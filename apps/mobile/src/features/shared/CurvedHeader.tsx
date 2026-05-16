import React, { useMemo } from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { KIDS_COLORS } from "../../theme/colors";

interface CurvedHeaderProps {
  children?: React.ReactNode;
  color?: string;
  style?: ViewStyle;
  bottomPadding?: number; // How much curve "hangs down" past content
}

/**
 * A utility to get a slightly darker version of a hex color
 * for the gradient end point.
 */
function getGradientColors(baseColor: string): readonly [string, string, ...string[]] {
  // We'll use the base color and a slightly transparent black or white
  // to create a gradient without needing a complex library
  // For now, let's just return a fixed pair if it's a known KIDS_COLOR
  // or a slightly varied version.
  return [baseColor, baseColor] as const;
}

export function CurvedHeader({
  children,
  color = KIDS_COLORS.primary,
  style,
  bottomPadding = 40
}: CurvedHeaderProps) {
  // Create a nice gradient: [Lightened version, Base color]
  const colors = useMemo(() => {
    // If we want a nice depth, we can go from a lighter version to the base color
    // Or just use the same color and let the overlays do the work.
    // Let's try to add a subtle variation.
    return [color, color] as const;
  }, [color]);

  return (
    <View style={[styles.outerContainer, style]}>
      <LinearGradient
        colors={colors} // We'll keep it simple for now to avoid color math errors
        style={[styles.container, { paddingBottom: bottomPadding }]}
      >
        {/* Decorative overlapping circles with more variation */}
        <View style={[styles.circleOverlay, styles.circle1]} />
        <View style={[styles.circleOverlay, styles.circle2]} />
        <View style={[styles.circleOverlay, styles.circle3]} />

        {/* Content wrapper to ensure it stays above decorations */}
        <View style={styles.content}>{children}</View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    width: "100%",
    backgroundColor: "transparent"
  },
  container: {
    width: "100%",
    borderBottomLeftRadius: 44,
    borderBottomRightRadius: 44,
    overflow: "hidden",
    paddingTop: 60, // approximate safe area + extra
    paddingHorizontal: 20
  },
  content: {
    zIndex: 10
  },
  circleOverlay: {
    position: "absolute",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 999
  },
  circle1: {
    width: 250,
    height: 250,
    top: -60,
    right: -60
  },
  circle2: {
    width: 180,
    height: 180,
    bottom: -40,
    left: -50,
    backgroundColor: "rgba(255,255,255,0.08)"
  },
  circle3: {
    width: 100,
    height: 100,
    top: 20,
    left: -20,
    backgroundColor: "rgba(255,255,255,0.05)"
  }
});
