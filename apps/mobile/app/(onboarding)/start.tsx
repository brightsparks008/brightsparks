import { useAuthActions } from "@convex-dev/auth/react";
import { studentsUpsertCurrentStudentProfile } from "@repo/convex/functions";
import { useMutation } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { OnboardingFrame } from "../../src/features/onboarding/OnboardingFrame";
import {
  getValidOnboardingGrade,
  normalizeOnboardingName
} from "../../src/features/onboarding/flow";
import { GameButton } from "../../src/features/shared/GameButton";
import { KIDS_COLORS } from "../../src/theme/colors";

export default function StartOnboardingScreen() {
  const params = useLocalSearchParams<{ name?: string | string[]; grade?: string | string[] }>();
  const { signOut } = useAuthActions();
  const upsertProfile = useMutation(studentsUpsertCurrentStudentProfile);
  const learnerName = normalizeOnboardingName(params.name);
  const grade = getValidOnboardingGrade(params.grade);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!grade) {
      router.replace({
        pathname: "/(onboarding)/grade",
        params: learnerName ? { name: learnerName } : {}
      });
    }
  }, [grade, learnerName]);

  async function handleFinish() {
    if (!grade || pending) {
      return;
    }

    setError(null);
    setPending(true);

    try {
      await upsertProfile({
        gradeLevel: grade,
        ...(learnerName
          ? { displayName: learnerName }
          : {
              clearDisplayName: true
            })
      });
      router.replace("/(app)/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not finish onboarding.");
      setPending(false);
    }
  }

  function handleBack() {
    if (!grade) {
      return;
    }

    router.replace({
      pathname: "/(onboarding)/grade",
      params: {
        grade,
        ...(learnerName ? { name: learnerName } : {})
      }
    });
  }

  if (!grade) {
    return null;
  }

  return (
    <OnboardingFrame
      step={3}
      totalSteps={3}
      title="You are ready to start"
      subtitle="Review the setup, create the learner profile, and jump into the first lessons."
    >
      <View style={styles.content}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Learner</Text>
            <Text style={styles.summaryValue}>{learnerName || "Learner"}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Grade</Text>
            <Text style={styles.summaryValue}>{grade === "K" ? "Kinder" : `Grade ${grade}`}</Text>
          </View>
        </View>

        <View style={styles.callout}>
          <Text style={styles.calloutTitle}>What happens next</Text>
          <Text style={styles.calloutBody}>
            BrightSparks will unlock matching lessons, puzzle sets, and progress tracking for this learner profile.
          </Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.buttonStack}>
          <GameButton
            disabled={pending}
            fullWidth
            label={pending ? "Starting..." : "Start learning"}
            onPress={handleFinish}
            size="lg"
            variant="primary"
          />
          <GameButton
            disabled={pending}
            fullWidth
            label="Back"
            onPress={handleBack}
            size="lg"
            variant="outline"
          />
        </View>

        <Pressable
          disabled={pending}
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
  summaryCard: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FED7AA",
    borderRadius: 18,
    borderWidth: 1,
    padding: 18
  },
  summaryRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between"
  },
  summaryLabel: {
    color: KIDS_COLORS.textMuted,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  summaryValue: {
    color: KIDS_COLORS.text,
    fontSize: 18,
    fontWeight: "900"
  },
  divider: {
    backgroundColor: "#FED7AA",
    height: 1,
    marginVertical: 14
  },
  callout: {
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
    borderRadius: 18,
    borderWidth: 1,
    padding: 18
  },
  calloutTitle: {
    color: "#1D4ED8",
    fontSize: 15,
    fontWeight: "900",
    marginBottom: 6
  },
  calloutBody: {
    color: "#1E40AF",
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20
  },
  error: {
    color: KIDS_COLORS.red,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center"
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
