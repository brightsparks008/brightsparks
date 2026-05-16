import { useEffect, useState } from "react";
import {
  studentsGetCurrentStudentProfile,
  studentsUpsertCurrentStudentProfile
} from "@repo/convex/functions";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { router } from "expo-router";
import { View, Text, Pressable, StyleSheet, ScrollView, useWindowDimensions } from "react-native";
import { KIDS_COLORS, GRADE_COLORS } from "../../src/theme/colors";
import { GRADE_LEVELS, type BaseGradeLevel } from "../../src/constants/grades";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { GameButton } from "../../src/features/shared/GameButton";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";

export default function GradeSettingsScreen() {
  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(studentsGetCurrentStudentProfile, isAuthenticated ? {} : "skip");
  const upsertProfile = useMutation(studentsUpsertCurrentStudentProfile);
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const [selectedGrade, setSelectedGrade] = useState<BaseGradeLevel>("1");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const savedGrade = GRADE_LEVELS.includes(profile?.gradeLevel as BaseGradeLevel)
    ? (profile?.gradeLevel as BaseGradeLevel)
    : null;
  const savedDisplayName = profile?.displayName?.trim() ?? "";

  useEffect(() => {
    if (savedGrade) {
      setSelectedGrade(savedGrade);
    }
  }, [savedGrade]);

  async function save() {
    if (saving) {
      return;
    }

    setSaving(true);
    setStatus(null);

    try {
      await upsertProfile({
        gradeLevel: selectedGrade,
        ...(savedDisplayName
          ? { displayName: savedDisplayName }
          : {
              clearDisplayName: true
            })
      });
      setStatus("Grade updated.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not update grade.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <GameBackground theme="cream">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <CurvedHeader color={KIDS_COLORS.secondary} bottomPadding={32}>
          <View style={[styles.headerRow, isLandscape && styles.maxWidthContainer]}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backButtonText}>{"<"}</Text>
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>Learning Setup</Text>
              <Text style={styles.headerTitle}>Adjust Grade Level</Text>
              <Text style={styles.headerSubtitle}>
                This changes which lessons and puzzles are shown to the student.
              </Text>
            </View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Choose the right grade</Text>
            <Text style={styles.cardBody}>
              Keep this separate from the profile so the profile screen stays focused on growth.
            </Text>

            <View style={styles.gradeGrid}>
              {GRADE_LEVELS.map((grade, index) => {
                const isActive = grade === selectedGrade;
                const color = GRADE_COLORS[index] ?? KIDS_COLORS.primary;

                return (
                  <Pressable
                    key={grade}
                    onPress={() => {
                      setSelectedGrade(grade);
                      setStatus(null);
                    }}
                    style={({ pressed }) => [
                      styles.gradeTile,
                      {
                        backgroundColor: isActive ? `${color}18` : KIDS_COLORS.surfaceAlt,
                        borderColor: isActive ? color : KIDS_COLORS.border,
                        opacity: pressed ? 0.84 : 1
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

            {status ? <Text style={styles.statusText}>{status}</Text> : null}

            <GameButton
              label={saving ? "Saving..." : "Save Grade Level"}
              variant="primary"
              size="lg"
              fullWidth
              onPress={save}
              disabled={saving || selectedGrade === savedGrade}
            />
          </View>
        </View>
      </ScrollView>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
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
  gradeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between"
  },
  gradeTile: {
    width: "30%",
    minWidth: 90,
    borderRadius: 18,
    borderWidth: 2,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: "center"
  },
  gradeNumber: {
    fontSize: 24,
    fontWeight: "900"
  },
  gradeWord: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "700"
  },
  statusText: {
    fontSize: 14,
    color: KIDS_COLORS.green,
    fontWeight: "800",
    textAlign: "center"
  }
});
