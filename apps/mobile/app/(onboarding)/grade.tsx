import { useAuthActions } from "@convex-dev/auth/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { OnboardingFrame } from "../../src/features/onboarding/OnboardingFrame";
import {
  getValidOnboardingGrade,
  normalizeOnboardingName
} from "../../src/features/onboarding/flow";
import { GRADE_LEVELS, type BaseGradeLevel } from "../../src/constants/grades";
import { GameButton } from "../../src/features/shared/GameButton";
import { GRADE_COLORS, KIDS_COLORS } from "../../src/theme/colors";

export default function GradeOnboardingScreen() {
  const params = useLocalSearchParams<{ name?: string | string[]; grade?: string | string[] }>();
  const { signOut } = useAuthActions();
  const learnerName = normalizeOnboardingName(params.name);
  const [selectedGrade, setSelectedGrade] = useState<BaseGradeLevel>(() =>
    getValidOnboardingGrade(params.grade, "1") ?? "1"
  );

  function handleContinue() {
    router.push({
      pathname: "/(onboarding)/start",
      params: {
        grade: selectedGrade,
        ...(learnerName ? { name: learnerName } : {})
      }
    });
  }

  function handleBack() {
    router.replace({
      pathname: "/(onboarding)/welcome",
      params: learnerName ? { name: learnerName } : {}
    });
  }

  return (
    <OnboardingFrame
      step={2}
      totalSteps={3}
      title="Choose a grade"
      subtitle="We will show lessons and puzzle sets that match this learning level."
    >
      <View style={styles.content}>
        <View style={styles.copyBlock}>
          <Text style={styles.sectionTitle}>Learning level</Text>
          <Text style={styles.sectionBody}>
            {learnerName
              ? `${learnerName} will start with content matched to this grade.`
              : "The app will use this grade to decide which lessons and puzzle sets appear first."}
          </Text>
        </View>

        <View style={styles.gradeGrid}>
          {GRADE_LEVELS.map((grade, index) => {
            const isActive = grade === selectedGrade;
            const color = GRADE_COLORS[index] ?? KIDS_COLORS.primary;

            return (
              <Pressable
                key={grade}
                onPress={() => setSelectedGrade(grade)}
                style={({ pressed }) => [
                  styles.gradeTile,
                  {
                    backgroundColor: isActive ? `${color}1A` : KIDS_COLORS.surface,
                    borderColor: isActive ? color : KIDS_COLORS.border,
                    borderWidth: isActive ? 2 : 1,
                    opacity: pressed ? 0.82 : 1
                  }
                ]}
              >
                <Text style={[styles.gradeNumber, { color: isActive ? color : KIDS_COLORS.text }]}>
                  {grade}
                </Text>
                <Text
                  style={[styles.gradeWord, { color: isActive ? color : KIDS_COLORS.textMuted }]}
                >
                  {grade === "K" ? "Kinder" : `Grade ${grade}`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.buttonStack}>
          <GameButton
            fullWidth
            label="Continue"
            onPress={handleContinue}
            size="lg"
            variant="primary"
          />
          <GameButton fullWidth label="Back" onPress={handleBack} size="lg" variant="outline" />
        </View>

        <Pressable
          onPress={signOut}
          style={({ pressed }) => [styles.signOutBtn, pressed && styles.signOutBtnPressed]}
        >
          <Text style={styles.signOutText}>Sign out instead</Text>
        </Pressable>
      </View>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18
  },
  copyBlock: {
    gap: 8
  },
  sectionTitle: {
    color: KIDS_COLORS.text,
    fontSize: 20,
    fontWeight: "800"
  },
  sectionBody: {
    color: KIDS_COLORS.textMuted,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20
  },
  gradeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center"
  },
  gradeTile: {
    alignItems: "center",
    borderRadius: 16,
    justifyContent: "center",
    minHeight: 88,
    paddingHorizontal: 8,
    paddingVertical: 16,
    width: "30%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2
  },
  gradeNumber: {
    fontSize: 28,
    fontWeight: "900"
  },
  gradeWord: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4
  },
  buttonStack: {
    gap: 10
  },
  signOutBtn: {
    alignItems: "center",
    paddingTop: 4
  },
  signOutBtnPressed: {
    opacity: 0.7
  },
  signOutText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 14,
    fontWeight: "700",
    textDecorationLine: "underline"
  }
});
