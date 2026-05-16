import React from "react";
import { View, Text, StyleSheet, Pressable, PressableProps } from "react-native";
import { KIDS_COLORS } from "../../theme/colors";
import { SIZES } from "../../theme/spacing";

type BadgeState = "mastered" | "new" | "locked" | "available";
type TierTone = "practice" | "good" | "great";

interface SkillBadgeProps extends PressableProps {
  icon: string;
  label: string;
  state?: BadgeState;
  tierTone?: TierTone | undefined;
  sublabel?: string | undefined;
  detailText?: string | undefined;
}

const RING_COLORS: Record<BadgeState, { border: string; bg: string; sublabelBg: string }> = {
  mastered: {
    border: KIDS_COLORS.badgeMastered,
    bg: "#166534",
    sublabelBg: "#16A34A"
  },
  new: {
    border: KIDS_COLORS.badgeNew,
    bg: "#1e3a6e",
    sublabelBg: KIDS_COLORS.badgeNew
  },
  locked: {
    border: KIDS_COLORS.badgeLocked,
    bg: KIDS_COLORS.surface,
    sublabelBg: KIDS_COLORS.badgeLocked
  },
  available: {
    border: KIDS_COLORS.primary,
    bg: KIDS_COLORS.primaryDark,
    sublabelBg: KIDS_COLORS.primary
  }
};

const TIER_COLORS: Record<TierTone, { border: string; bg: string; sublabelBg: string }> = {
  practice: {
    border: "#06B6D4",
    bg: "#A5F3FC",
    sublabelBg: "#0891B2"
  },
  good: {
    border: "#3B82F6",
    bg: "#BFDBFE",
    sublabelBg: "#2563EB"
  },
  great: {
    border: "#22C55E",
    bg: "#BBF7D0",
    sublabelBg: "#16A34A"
  }
};

export function SkillBadge({
  icon,
  label,
  state = "available",
  tierTone,
  sublabel,
  detailText,
  ...pressableProps
}: SkillBadgeProps) {
  const isLocked = state === "locked";
  const colors =
    state === "mastered" && tierTone && !isLocked ? TIER_COLORS[tierTone] : RING_COLORS[state];

  return (
    <Pressable
      disabled={isLocked}
      style={({ pressed }) => [
        styles.container,
        {
          opacity: pressed && !isLocked ? 0.8 : 1,
          transform: [{ scale: pressed && !isLocked ? 0.96 : 1 }]
        }
      ]}
      {...pressableProps}
    >
      {/* Outer ring */}
      <View
        style={[
          styles.ring,
          {
            borderColor: colors.border,
            borderWidth: isLocked ? 1.5 : 2.5
          }
        ]}
      >
        {/* Inner fill */}
        <View style={[styles.inner, { backgroundColor: colors.bg }]}>
          <Text style={styles.icon}>{isLocked ? "🔒" : icon}</Text>
        </View>
      </View>

      {/* Sublabel */}
      {sublabel ? (
        <View style={[styles.sublabelBadge, { backgroundColor: colors.sublabelBg }]}>
          <Text style={styles.sublabelText}>
            {state === "mastered" ? "✓ " : ""}
            {sublabel}
          </Text>
        </View>
      ) : null}

      <View style={styles.labelBlock}>
        <Text style={[styles.label, isLocked && styles.labelLocked]} numberOfLines={2}>
          {label}
        </Text>
        {/* {detailText ? <Text style={styles.detailText}>{detailText}</Text> : null} */}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    width: SIZES.skillBadgeSizeLg,
    gap: 4
  },
  labelBlock: {
    alignItems: "center",
    minHeight: 34
  },
  ring: {
    width: SIZES.skillBadgeSize - 4,
    height: SIZES.skillBadgeSize - 4,
    borderRadius: (SIZES.skillBadgeSize - 4) / 2,
    alignItems: "center",
    justifyContent: "center"
  },
  inner: {
    width: SIZES.skillBadgeSize - 20,
    height: SIZES.skillBadgeSize - 20,
    borderRadius: (SIZES.skillBadgeSize - 20) / 2,
    alignItems: "center",
    justifyContent: "center"
  },
  icon: {
    fontSize: 26
  },
  sublabelBadge: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: -6
  },
  sublabelText: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  label: {
    color: KIDS_COLORS.text,
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 15,
    maxWidth: 80
  },
  detailText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 9,
    fontWeight: "700",
    marginTop: 2,
    textAlign: "center",
    maxWidth: 88
  },
  labelLocked: {
    color: KIDS_COLORS.badgeLocked
  }
});
