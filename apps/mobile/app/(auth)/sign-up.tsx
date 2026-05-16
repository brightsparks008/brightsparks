import { Feather } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { Link } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { GameButton } from "../../src/features/shared/GameButton";
import { KIDS_COLORS } from "../../src/theme/colors";

const MIN_PASSWORD_LENGTH = 8;

export default function SignUpScreen() {
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const passwordLength = password.length;
  const isPasswordValid = passwordLength >= MIN_PASSWORD_LENGTH;
  const passwordStatus: "empty" | "tooShort" | "valid" =
    passwordLength === 0 ? "empty" : isPasswordValid ? "valid" : "tooShort";

  function handleEmailChange(nextEmail: string) {
    setEmail(nextEmail);
    if (error) {
      setError(null);
    }
  }

  function handlePasswordChange(nextPassword: string) {
    setPassword(nextPassword);
    if (error) {
      setError(null);
    }
  }

  async function handleSignUp() {
    setError(null);
    setPending(true);

    try {
      await signIn("password", {
        flow: "signUp",
        email: email.trim().toLowerCase(),
        password
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <GameBackground theme="cream">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandSection}>
            <View style={styles.logoBox}>
              <Text style={styles.logoEmoji}>🌟</Text>
            </View>
            <Text style={styles.brandName}>BrightSparks</Text>
            <Text style={styles.subtext}>
              Join the fun! Start solving puzzles today.
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.card}>
              <Text style={styles.cardHeading}>Create account 🚀</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  onChangeText={handleEmailChange}
                  placeholder="your@email.com"
                  placeholderTextColor={KIDS_COLORS.textMuted}
                  style={styles.input}
                  value={email}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.passwordField}>
                  <TextInput
                    autoCapitalize="none"
                    autoCorrect={false}
                    onChangeText={handlePasswordChange}
                    placeholder="Choose a strong password"
                    placeholderTextColor={KIDS_COLORS.textMuted}
                    secureTextEntry={!showPassword}
                    style={styles.passwordInput}
                    value={password}
                  />
                  <Pressable
                    accessibilityLabel={
                      showPassword ? "Hide password" : "Show password"
                    }
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => setShowPassword((current) => !current)}
                    style={styles.passwordToggle}
                  >
                    <Feather
                      color={KIDS_COLORS.textMuted}
                      name={showPassword ? "eye-off" : "eye"}
                      size={20}
                    />
                  </Pressable>
                </View>
                <View style={styles.passwordHintRow}>
                  <Text style={styles.passwordRequirement}>
                    Use at least {MIN_PASSWORD_LENGTH} characters.
                  </Text>
                  <Text
                    style={[
                      styles.passwordStatus,
                      passwordStatus === "tooShort"
                        ? styles.passwordStatusTooShort
                        : passwordStatus === "valid"
                          ? styles.passwordStatusGood
                          : styles.passwordStatusNeutral
                    ]}
                  >
                    {passwordStatus === "tooShort"
                      ? "Too short"
                      : passwordStatus === "valid"
                        ? "Good"
                        : "Start typing"}
                  </Text>
                </View>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <GameButton
                disabled={pending || !email.trim() || !isPasswordValid}
                fullWidth
                label={pending ? "Creating..." : "Create account"}
                onPress={handleSignUp}
                size="lg"
                style={{ marginTop: 12 }}
                variant="primary"
              />

              <Text style={styles.onboardingHint}>
                Next, we will set up the learner name and grade.
              </Text>

              <View style={styles.linkRow}>
                <Text style={styles.linkHint}>Already have an account?</Text>
                <Link href="/(auth)/sign-in" asChild>
                  <Pressable>
                    <Text style={styles.linkText}>Sign in</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: "center",
    alignItems: "center"
  },
  brandSection: {
    alignItems: "center",
    marginBottom: 40,
    marginTop: 20
  },
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: KIDS_COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#F97316",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    marginBottom: 16
  },
  logoEmoji: {
    fontSize: 44
  },
  brandName: {
    fontSize: 34,
    fontWeight: "900",
    color: KIDS_COLORS.primary,
    marginBottom: 8
  },
  subtext: {
    fontSize: 14,
    color: KIDS_COLORS.textMuted,
    fontWeight: "500",
    textAlign: "center"
  },
  formContainer: {
    width: "100%",
    maxWidth: 400
  },
  card: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 24,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 4,
    gap: 16
  },
  cardHeading: {
    fontSize: 22,
    fontWeight: "800",
    color: KIDS_COLORS.text,
    textAlign: "center",
    marginBottom: 4
  },
  inputGroup: {
    gap: 6
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: KIDS_COLORS.textMuted
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: KIDS_COLORS.text,
    fontWeight: "600",
    borderWidth: 1.5,
    borderColor: "#E2E8F0"
  },
  passwordField: {
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    flexDirection: "row",
    paddingLeft: 16,
    paddingRight: 12
  },
  passwordInput: {
    color: KIDS_COLORS.text,
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    paddingVertical: 14
  },
  passwordToggle: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44
  },
  passwordHintRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8
  },
  passwordRequirement: {
    color: KIDS_COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600"
  },
  passwordStatus: {
    fontSize: 12,
    fontWeight: "700"
  },
  passwordStatusNeutral: {
    color: KIDS_COLORS.textMuted
  },
  passwordStatusTooShort: {
    color: KIDS_COLORS.red
  },
  passwordStatusGood: {
    color: KIDS_COLORS.green
  },
  error: {
    color: KIDS_COLORS.red,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center"
  },
  onboardingHint: {
    color: KIDS_COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
    textAlign: "center"
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    paddingTop: 8
  },
  linkHint: {
    fontSize: 14,
    color: KIDS_COLORS.textMuted,
    fontWeight: "500"
  },
  linkText: {
    fontSize: 14,
    color: KIDS_COLORS.primary,
    fontWeight: "800"
  }
});
