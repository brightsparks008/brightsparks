import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { KIDS_COLORS } from "../../theme/colors";
import { GameBackground } from "../shared/GameBackground";

type OnboardingFrameProps = {
  step: number;
  totalSteps: number;
  title: string;
  subtitle: string;
  children: ReactNode;
};

export function OnboardingFrame({
  step,
  totalSteps,
  title,
  subtitle,
  children
}: OnboardingFrameProps) {
  return (
    <GameBackground theme="cream">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.heroSection}>
          <Text style={styles.stepLabel}>
            Step {step} of {totalSteps}
          </Text>
          <View style={styles.progressRow}>
            {Array.from({ length: totalSteps }, (_, index) => {
              const active = index < step;
              return (
                <View
                  key={index}
                  style={[styles.progressDot, active && styles.progressDotActive]}
                />
              );
            })}
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        <View style={styles.card}>{children}</View>
      </ScrollView>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24
  },
  heroSection: {
    alignItems: "center",
    marginBottom: 24
  },
  stepLabel: {
    color: KIDS_COLORS.primaryDark,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: "uppercase"
  },
  progressRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18
  },
  progressDot: {
    backgroundColor: "#FCD8B6",
    borderRadius: 999,
    height: 8,
    width: 40
  },
  progressDotActive: {
    backgroundColor: KIDS_COLORS.primary
  },
  title: {
    color: KIDS_COLORS.text,
    fontSize: 30,
    fontWeight: "900",
    marginBottom: 8,
    textAlign: "center"
  },
  subtitle: {
    color: KIDS_COLORS.textMuted,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
    maxWidth: 360,
    textAlign: "center"
  },
  card: {
    alignSelf: "center",
    backgroundColor: KIDS_COLORS.surface,
    borderColor: "#FDE7D0",
    borderRadius: 24,
    borderWidth: 1,
    maxWidth: 420,
    padding: 24,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    width: "100%",
    elevation: 4
  }
});
