import { useAuthActions } from "@convex-dev/auth/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { OnboardingFrame } from "../../src/features/onboarding/OnboardingFrame";
import { normalizeOnboardingName } from "../../src/features/onboarding/flow";
import { GameButton } from "../../src/features/shared/GameButton";
import { KIDS_COLORS } from "../../src/theme/colors";

export default function WelcomeOnboardingScreen() {
  const params = useLocalSearchParams<{ name?: string | string[] }>();
  const { signOut } = useAuthActions();
  const [name, setName] = useState(() => normalizeOnboardingName(params.name));

  function handleContinue() {
    router.push({
      pathname: "/(onboarding)/grade",
      params: name.trim() ? { name: name.trim() } : {}
    });
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.keyboardView}
    >
      <OnboardingFrame
        step={1}
        totalSteps={3}
        title="Set up your learner"
        subtitle="Start with a name or nickname so the app feels personal from the first lesson."
      >
        <View style={styles.content}>
          <View style={styles.copyBlock}>
            <Text style={styles.sectionTitle}>What should we call you?</Text>
            <Text style={styles.sectionBody}>
              This is optional. You can use a first name, nickname, or leave it blank and keep the default learner label.
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Learner name</Text>
            <TextInput
              autoCapitalize="words"
              autoCorrect={false}
              maxLength={32}
              onChangeText={setName}
              placeholder="For example: Mia"
              placeholderTextColor={KIDS_COLORS.textMuted}
              style={styles.input}
              value={name}
            />
          </View>

          <GameButton
            fullWidth
            label="Continue"
            onPress={handleContinue}
            size="lg"
            variant="primary"
          />

          <Pressable
            onPress={signOut}
            style={({ pressed }) => [styles.secondaryAction, pressed && styles.secondaryActionPressed]}
          >
            <Text style={styles.secondaryActionText}>Sign out instead</Text>
          </Pressable>
        </View>
      </OnboardingFrame>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1
  },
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
  inputGroup: {
    gap: 8
  },
  inputLabel: {
    color: KIDS_COLORS.textMuted,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderColor: KIDS_COLORS.border,
    borderRadius: 14,
    borderWidth: 1.5,
    color: KIDS_COLORS.text,
    fontSize: 16,
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  secondaryAction: {
    alignItems: "center",
    paddingTop: 4
  },
  secondaryActionPressed: {
    opacity: 0.7
  },
  secondaryActionText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 14,
    fontWeight: "700",
    textDecorationLine: "underline"
  }
});
