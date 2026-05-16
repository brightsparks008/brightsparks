import React from "react";
import { Pressable, Text, StyleSheet, ViewStyle, PressableProps } from "react-native";
import { KIDS_COLORS } from "../../theme/colors";
import { RADIUS, SIZES } from "../../theme/spacing";

type ButtonVariant = "primary" | "success" | "warning" | "danger" | "outline" | "ghost" | "white";

interface GameButtonProps extends PressableProps {
  label: string;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, { bg: string; text: string; border?: string }> = {
  primary: {
    bg: KIDS_COLORS.primary,
    text: KIDS_COLORS.textOnPrimary
  },
  success: {
    bg: KIDS_COLORS.green,
    text: KIDS_COLORS.textOnPrimary
  },
  warning: {
    bg: KIDS_COLORS.gold,
    text: KIDS_COLORS.textOnPrimary
  },
  danger: {
    bg: KIDS_COLORS.red,
    text: KIDS_COLORS.textOnPrimary
  },
  outline: {
    bg: "transparent",
    text: KIDS_COLORS.text,
    border: KIDS_COLORS.border
  },
  ghost: {
    bg: "transparent",
    text: KIDS_COLORS.text
  },
  white: {
    bg: KIDS_COLORS.surface,
    text: KIDS_COLORS.primary
  }
};

const SIZE_STYLES: Record<
  "sm" | "md" | "lg",
  { height: number; fontSize: number; px: number; radius: number }
> = {
  sm: { height: SIZES.buttonHeightSm, fontSize: 14, px: 16, radius: RADIUS.lg },
  md: { height: SIZES.buttonHeightMd, fontSize: 16, px: 24, radius: RADIUS.lg },
  lg: { height: SIZES.buttonHeightLg, fontSize: 18, px: 32, radius: RADIUS.xl }
};

export function GameButton({
  label,
  variant = "primary",
  size = "md",
  fullWidth = false,
  disabled,
  style,
  ...rest
}: GameButtonProps) {
  const v = VARIANT_STYLES[variant];
  const s = SIZE_STYLES[size];

  return (
    <Pressable
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: v.bg,
          minHeight: s.height,
          paddingHorizontal: s.px,
          paddingVertical: size === "lg" ? 12 : size === "md" ? 10 : 8,
          borderRadius: s.radius,
          opacity: disabled ? 0.5 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }]
        },
        v.border ? { borderWidth: 1.5, borderColor: v.border } : null,
        fullWidth ? { width: "100%" } : null,
        style as ViewStyle
      ]}
      {...rest}
    >
      <Text style={[styles.label, { fontSize: s.fontSize, color: v.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#F97316",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3
  },
  label: {
    fontWeight: "800"
  }
});
