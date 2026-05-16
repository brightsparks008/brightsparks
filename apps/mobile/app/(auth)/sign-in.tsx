import { Feather } from "@expo/vector-icons";
import { useAuthActions } from "@convex-dev/auth/react";
import { Link } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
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

export default function SignInScreen() {
  const { signIn } = useAuthActions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true
      })
    ]).start();
  }, [fadeAnim, slideAnim]);

  async function handleSignIn() {
    setError(null);
    setPending(true);

    try {
      await signIn("password", {
        flow: "signIn",
        email: email.trim().toLowerCase(),
        password
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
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
          <Animated.View
            style={[
              styles.brandSection,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
            ]}
          >
            <View style={styles.logoBox}>
              <Text style={styles.logoEmoji}>💡</Text>
            </View>
            <Text style={styles.brandName}>BrightSparks</Text>
            <Text style={styles.brandTagline}>Learn, Play & Grow! 🚀</Text>
            <Text style={styles.subtext}>
              Fun learning puzzles for kids ages 2-10.
            </Text>
          </Animated.View>

          <View style={styles.formContainer}>
            <View style={styles.card}>
              <Text style={styles.cardHeading}>Welcome back 👋</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  onChangeText={setEmail}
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
                    onChangeText={setPassword}
                    placeholder="Enter your password"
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
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <GameButton
                disabled={pending || !email.trim() || !password}
                fullWidth
                label={pending ? "Signing in..." : "Let's Start! 🎉"}
                onPress={handleSignIn}
                size="lg"
                style={{ marginTop: 12 }}
                variant="primary"
              />

              <View style={styles.linkRow}>
                <Text style={styles.linkHint}>No account yet?</Text>
                <Link href="/(auth)/sign-up" asChild>
                  <Pressable>
                    <Text style={styles.linkText}>Create one</Text>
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
    marginBottom: 4
  },
  brandTagline: {
    fontSize: 18,
    fontWeight: "700",
    color: KIDS_COLORS.text,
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
  error: {
    color: KIDS_COLORS.red,
    fontSize: 14,
    fontWeight: "600",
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
