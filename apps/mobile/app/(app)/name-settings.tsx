import {
  studentsGetCurrentStudentProfile,
  studentsUpsertCurrentStudentProfile
} from "@repo/convex/functions";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions
} from "react-native";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { GameButton } from "../../src/features/shared/GameButton";
import { KIDS_COLORS } from "../../src/theme/colors";

export default function NameSettingsScreen() {
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(studentsGetCurrentStudentProfile, isAuthenticated ? {} : "skip");
  const upsertProfile = useMutation(studentsUpsertCurrentStudentProfile);
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const savedDisplayName = profile?.displayName?.trim() ?? "";
  const trimmedDisplayName = displayName.trim();

  useEffect(() => {
    setDisplayName(profile?.displayName ?? "");
  }, [profile?.displayName]);

  async function save() {
    if (!profile || saving) {
      return;
    }

    setSaving(true);
    setStatus(null);

    try {
      await upsertProfile({
        gradeLevel: profile.gradeLevel,
        ...(trimmedDisplayName
          ? { displayName: trimmedDisplayName }
          : {
              clearDisplayName: true
            })
      });
      setStatus(trimmedDisplayName ? "Name updated." : "Name cleared.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not update name.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <GameBackground theme="cream">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <CurvedHeader color={KIDS_COLORS.primary} bottomPadding={32}>
            <View style={[styles.headerRow, isLandscape && styles.maxWidthContainer]}>
              <Pressable onPress={() => router.back()} style={styles.backButton}>
                <Text style={styles.backButtonText}>{"<"}</Text>
              </Pressable>
              <View style={styles.headerCopy}>
                <Text style={styles.eyebrow}>Profile Setup</Text>
                <Text style={styles.headerTitle}>Edit Learner Name</Text>
                <Text style={styles.headerSubtitle}>
                  Update the learner name for older accounts that skipped onboarding.
                </Text>
              </View>
            </View>
          </CurvedHeader>

          <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Learner name</Text>
              <Text style={styles.cardBody}>
                This name appears across the app and on the profile screen. Leave it blank if you want to use the default learner label.
              </Text>

              <TextInput
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={32}
                onChangeText={setDisplayName}
                placeholder="Enter a learner name"
                placeholderTextColor={KIDS_COLORS.textMuted}
                style={styles.nameInput}
                value={displayName}
              />

              {status ? (
                <Text
                  style={[
                    styles.statusText,
                    status.includes("updated") || status.includes("cleared")
                      ? styles.statusSuccess
                      : styles.statusError
                  ]}
                >
                  {status}
                </Text>
              ) : null}

              <View style={styles.buttonStack}>
                <GameButton
                  disabled={!profile || saving || trimmedDisplayName === savedDisplayName}
                  fullWidth
                  label={saving ? "Saving..." : "Save Name"}
                  onPress={save}
                  size="lg"
                  variant="primary"
                />
                <GameButton
                  disabled={!profile || saving || (!displayName && !savedDisplayName)}
                  fullWidth
                  label="Clear Name"
                  onPress={() => {
                    setDisplayName("");
                    setStatus(null);
                  }}
                  size="lg"
                  variant="outline"
                />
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
    paddingBottom: 40
  },
  maxWidthContainer: {
    maxWidth: 900,
    width: "100%",
    alignSelf: "center"
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  backButtonText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "800"
  },
  headerCopy: {
    flex: 1,
    gap: 6
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "800",
    color: "rgba(255,255,255,0.85)",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: "900",
    color: "#fff"
  },
  headerSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "600",
    maxWidth: 420
  },
  mainContent: {
    padding: 20,
    marginTop: -18
  },
  card: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 28,
    padding: 22,
    gap: 18,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 5
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: KIDS_COLORS.text
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
    color: KIDS_COLORS.textMuted,
    fontWeight: "600"
  },
  nameInput: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: KIDS_COLORS.border,
    color: KIDS_COLORS.text,
    fontSize: 16,
    fontWeight: "600",
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  statusText: {
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center"
  },
  statusSuccess: {
    color: KIDS_COLORS.green
  },
  statusError: {
    color: KIDS_COLORS.red
  },
  buttonStack: {
    gap: 10
  }
});
