import {
  mobileContentListPublishedPuzzleSetsForStudent,
  studentsGetCurrentStudentProfile,
  studentsUpsertCurrentStudentProfile
} from "@repo/convex/functions";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions
} from "react-native";
import { GRADE_FILTER_LEVELS, type GradeLevel } from "../../src/constants/grades";
import { SUBJECT_LABELS, type Subject } from "../../src/constants/subjects";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../src/theme/colors";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { BackButton } from "../../src/features/shared/BackButton";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { SkillBadge } from "../../src/features/shared/SkillBadge";

const DISABLED_MOBILE_PUZZLE_TYPES = new Set<string>(["word-search"]);
type SkillTierTone = "practice" | "good" | "great";

function resolveTierTone(tier: string | null | undefined): SkillTierTone {
  if (tier === "great" || tier === "good" || tier === "practice") {
    return tier;
  }
  return "practice";
}

export default function PuzzleSetsScreen() {
  const params = useLocalSearchParams<{
    subject?: string;
    topicId?: string;
    topicName?: string;
  }>();

  const subject = params.subject as Subject | undefined;
  const topicId = params.topicId;
  const topicName = params.topicName ?? "Topic";

  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(studentsGetCurrentStudentProfile, isAuthenticated ? {} : "skip");
  const upsertProfile = useMutation(studentsUpsertCurrentStudentProfile);
  const puzzleSets = useQuery(
    mobileContentListPublishedPuzzleSetsForStudent,
    isAuthenticated && subject && topicId ? { subject: subject as any, topicId } : "skip"
  );

  const [pendingGrade, setPendingGrade] = useState<GradeLevel | null>(null);
  const activeGrade = profile?.gradeLevel as GradeLevel | undefined;
  const savedDisplayName = profile?.displayName?.trim() ?? "";
  const visiblePuzzleSets = (puzzleSets ?? []).filter(
    (set) => !DISABLED_MOBILE_PUZZLE_TYPES.has(set.puzzleType)
  );

  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  async function handleGradeSwitch(gradeLevel: GradeLevel) {
    if (!activeGrade || activeGrade === gradeLevel || pendingGrade) {
      return;
    }
    setPendingGrade(gradeLevel);
    try {
      await upsertProfile({
        gradeLevel,
        ...(savedDisplayName
          ? { displayName: savedDisplayName }
          : {
              clearDisplayName: true
            })
      });
    } finally {
      setPendingGrade(null);
    }
  }

  const completedCount = visiblePuzzleSets.filter((s) => s.isCompleted).length;
  const totalCount = visiblePuzzleSets.length;
  const totalStars = visiblePuzzleSets.reduce((acc, s) => acc + (s.bestScore ?? 0), 0);
  const subjectColor = subject
    ? (SUBJECT_COLORS[subject] ?? KIDS_COLORS.primary)
    : KIDS_COLORS.primary;

  if (!subject || !topicId) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <BackButton />
          <Text style={[styles.emptyText, { marginTop: 16 }]}>Missing topic context.</Text>
        </View>
      </GameBackground>
    );
  }

  return (
    <GameBackground theme="cream">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Curved Header Section */}
        <CurvedHeader color={subjectColor} bottomPadding={40}>
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <BackButton light />
          </View>

          <View style={[styles.headerContent, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headerTitle}>{topicName}</Text>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Completed</Text>
                <Text style={styles.statValue}>
                  {completedCount}/{totalCount}
                </Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Stars</Text>
                <Text style={styles.statValue}>⭐ {totalStars}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Puzzles</Text>
                <Text style={styles.statValue}>{totalCount}</Text>
              </View>
            </View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.gradeSection}>
            <Text style={styles.sectionTitle}>Grade Filter</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.gradeScroll}
            >
              {GRADE_FILTER_LEVELS.map((grade) => {
                const isActive = grade === activeGrade;
                return (
                  <Pressable
                    key={grade}
                    onPress={() => void handleGradeSwitch(grade)}
                    disabled={!activeGrade || pendingGrade !== null}
                    style={[
                      styles.gradeChip,
                      isActive && { backgroundColor: subjectColor, borderColor: subjectColor }
                    ]}
                  >
                    <Text style={[styles.gradeChipText, isActive && styles.gradeChipTextActive]}>
                      {grade === "K" ? "Kinder" : `Grade ${grade}`}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {puzzleSets === undefined ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={KIDS_COLORS.primary} />
            </View>
          ) : visiblePuzzleSets.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No puzzle sets published yet.</Text>
            </View>
          ) : (
            <View style={styles.badgeGrid}>
              {visiblePuzzleSets.map((set) => {
                const state = set.isCompleted ? ("mastered" as const) : ("available" as const);
                const tierTone = set.isCompleted ? resolveTierTone(set.bestPerformanceTier) : undefined;
                const sublabel = set.isCompleted
                  ? `${(set.bestPerformanceTier ?? "practice").toUpperCase()} • ${set.bestScore ?? 0}`
                  : set.isInProgress
                    ? "CONTINUE"
                    : "NEW";

                return (
                  <SkillBadge
                    key={set._id}
                    icon={set.isCompleted ? "★" : "◆"}
                    label={set.title}
                    state={state}
                    tierTone={tierTone}
                    sublabel={sublabel}
                    onPress={() =>
                      router.push({
                        pathname: "/(app)/puzzle-set/[id]",
                        params: { id: set._id }
                      })
                    }
                  />
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24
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
  headerTop: {
    marginBottom: 8,
    alignItems: "flex-start"
  },
  headerContent: {
    alignItems: "center",
    paddingBottom: 10
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 16,
    textAlign: "center"
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 20
  },
  statBox: {
    alignItems: "center",
    paddingHorizontal: 12
  },
  statLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 2
  },
  statValue: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "900"
  },
  statDivider: {
    width: 2,
    height: 24,
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  mainContent: {
    padding: 20,
    marginTop: -20
  },
  gradeSection: {
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: KIDS_COLORS.text,
    marginBottom: 12
  },
  gradeScroll: {
    gap: 8,
    paddingRight: 20
  },
  gradeChip: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: KIDS_COLORS.surface,
    borderWidth: 1.5,
    borderColor: KIDS_COLORS.border
  },
  gradeChipText: {
    fontSize: 14,
    fontWeight: "700",
    color: KIDS_COLORS.textMuted
  },
  gradeChipTextActive: {
    color: "#fff"
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: "center"
  },
  emptyCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 10,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: KIDS_COLORS.border
  },
  emptyText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 14,
    textAlign: "center",
    fontWeight: "500"
  },
  badgeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16
  }
});

