import { mobileContentGetPublishedPuzzleSetForPlay } from "@repo/convex/functions";
import { useQuery, useConvexAuth } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions
} from "react-native";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../../src/theme/colors";
import { formatDuration } from "../../../src/lib/time";
import { GameBackground } from "../../../src/features/shared/GameBackground";
import { BackButton } from "../../../src/features/shared/BackButton";
import { CurvedHeader } from "../../../src/features/shared/CurvedHeader";
import { GameButton } from "../../../src/features/shared/GameButton";

function makeRunId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getLatestParamValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[value.length - 1];
  }
  return value;
}

export default function PuzzleSetDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string;
  }>();
  const puzzleSetId = getLatestParamValue(params.id);
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const { isAuthenticated } = useConvexAuth();
  const puzzleSet = useQuery(
    mobileContentGetPublishedPuzzleSetForPlay,
    isAuthenticated && puzzleSetId ? { puzzleSetId } : "skip"
  );

  if (!puzzleSetId) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Missing puzzle set id.</Text>
        </View>
      </GameBackground>
    );
  }

  if (puzzleSet === undefined) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={KIDS_COLORS.gold} />
        </View>
      </GameBackground>
    );
  }

  if (!puzzleSet) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>😕</Text>
          <Text style={styles.emptyText}>
            This puzzle set is not available for your grade or is no longer published.
          </Text>
        </View>
      </GameBackground>
    );
  }

  const subjectColor = SUBJECT_COLORS[puzzleSet.topic.subject] ?? KIDS_COLORS.primary;
  const timedPuzzleLimits = puzzleSet.puzzles
    .map((puzzle) => puzzle.timeLimit)
    .filter((limit): limit is number => typeof limit === "number" && limit > 0);
  const timerLabel = (() => {
    if (timedPuzzleLimits.length === puzzleSet.puzzles.length && timedPuzzleLimits.length > 0) {
      const uniqueLimits = [...new Set(timedPuzzleLimits)];
      if (uniqueLimits.length === 1) {
        return `${uniqueLimits[0]}s each`;
      }
      return `${Math.min(...timedPuzzleLimits)}-${Math.max(...timedPuzzleLimits)}s each`;
    }
    if (timedPuzzleLimits.length > 0) {
      return `Up to ${Math.max(...timedPuzzleLimits)}s each`;
    }
    if (typeof puzzleSet.totalTimeLimit === "number" && puzzleSet.totalTimeLimit > 0) {
      return `${puzzleSet.totalTimeLimit}s set`;
    }
    return "No timer";
  })();
  const bestRun = puzzleSet.bestRun ?? null;

  return (
    <GameBackground theme="cream">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <CurvedHeader color={subjectColor} bottomPadding={40}>
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <BackButton
              light
              onPress={() =>
                router.replace({
                  pathname: "/(app)/topic/[id]",
                  params: {
                    id: puzzleSet.topic._id,
                    subject: puzzleSet.topic.subject,
                    topicName: puzzleSet.topic.name
                  }
                })
              }
            />
          </View>

          <View style={[styles.headerContent, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headerTitle}>{puzzleSet.title}</Text>

            <View style={styles.metaRow}>
              <View style={[styles.diffBadge, { backgroundColor: KIDS_COLORS.mint }]}>
                <Text style={styles.diffText}>{puzzleSet.difficulty}</Text>
              </View>
              <View style={styles.infoPill}>
                <Text style={styles.infoPillText}>🌟 {puzzleSet.puzzles.length} questions</Text>
              </View>
              <View style={styles.infoPill}>
                <Text style={styles.infoPillText}>🎓 Grade {puzzleSet.gradeLevel}</Text>
              </View>
            </View>
          </View>
        </CurvedHeader>

        <View
          style={[
            styles.mainContent,
            isLandscape && styles.maxWidthContainer,
            isLandscape ? styles.rowLayout : styles.columnLayout
          ]}
        >
          {/* Left – info */}
          <View style={[styles.infoSide, isLandscape ? { flex: 1 } : { width: "100%" }]}>
            {/* How to play card */}
            <View style={styles.howToPlayCard}>
              <Text style={styles.howToPlayLabel}>HOW TO PLAY</Text>
              <Text style={styles.howToPlayText}>
                {puzzleSet.description || "Complete all the questions to earn your stars! 💡"}
              </Text>
            </View>

            {bestRun ? (
              <View style={styles.runStatusCard}>
                <Text style={styles.runStatusLabel}>BEST RUN STATUS</Text>
                <Text style={styles.runStatusTitle}>Here is your best run so far</Text>
                <View style={styles.runStatsRow}>
                  <View style={styles.runStatPill}>
                    <Text style={styles.runStatValue}>
                      {Math.max(0, bestRun.correctAnswers)}/{Math.max(0, bestRun.totalQuestions)}
                    </Text>
                    <Text style={styles.runStatText}>Correct</Text>
                  </View>
                  <View style={styles.runStatPill}>
                    <Text style={styles.runStatValue}>{Math.max(0, Math.round(bestRun.accuracy))}%</Text>
                    <Text style={styles.runStatText}>Accuracy</Text>
                  </View>
                  <View style={styles.runStatPill}>
                    <Text style={styles.runStatValue}>
                      {Math.max(0, bestRun.remainingLives)}/{Math.max(0, bestRun.maxLives)}
                    </Text>
                    <Text style={styles.runStatText}>Lives left</Text>
                  </View>
                </View>
                <Text style={styles.runStatusMeta}>
                  Answered {Math.max(0, bestRun.answeredQuestions)} questions in{" "}
                  {formatDuration(Math.max(0, bestRun.durationMs))}
                </Text>
              </View>
            ) : null}

            {/* Stats row */}
            <View style={styles.statsRow}>
              {[
                { icon: "⏱", label: timerLabel },
                { icon: "🎯", label: `${puzzleSet.puzzles.length} rounds` },
                { icon: "⭐", label: "Win stars" }
              ].map(({ icon, label }) => (
                <View key={label} style={styles.statBox}>
                  <Text style={styles.statIcon}>{icon}</Text>
                  <Text style={styles.statLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Right – CTA */}
          <View style={styles.ctaSide}>
            <View style={styles.ctaCard}>
              <Text style={styles.ctaEmoji}>🚀</Text>
              <Text style={styles.ctaTitle}>Ready to Play?</Text>
              <Text style={styles.ctaSubtitle}>
                Answer all {puzzleSet.puzzles.length} questions and earn your stars!
              </Text>
              <GameButton
                label="Start Puzzle Set! 🎮"
                variant="success"
                size="lg"
                fullWidth
                onPress={() =>
                  router.push({
                    pathname: "/(app)/play/[id]",
                    params: { id: puzzleSet._id, runId: makeRunId() }
                  })
                }
              />
              <Text style={styles.ctaFooter}>
                {puzzleSet.topic.icon} {puzzleSet.topic.name} · {puzzleSet.difficulty}
              </Text>
            </View>
          </View>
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
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12
  },
  emptyText: {
    color: KIDS_COLORS.textOnDark,
    fontSize: 15,
    textAlign: "center",
    fontWeight: "500"
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40
  },
  maxWidthContainer: {
    width: "100%",
    maxWidth: 900,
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
  mainContent: {
    padding: 24,
    marginTop: -20,
    gap: 32
  },
  rowLayout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  columnLayout: {
    flexDirection: "column",
    alignItems: "stretch"
  },
  // Left info
  infoSide: {
    gap: 16
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flexWrap: "wrap",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 16
  },
  diffBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  diffText: {
    color: KIDS_COLORS.textOnPrimary,
    fontSize: 9,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.5
  },
  infoPill: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.25)"
  },
  infoPillText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700"
  },
  howToPlayCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: KIDS_COLORS.border
  },
  howToPlayLabel: {
    color: KIDS_COLORS.textMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 6
  },
  howToPlayText: {
    color: KIDS_COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 22
  },
  runStatusCard: {
    backgroundColor: "#ECFDF5",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#86EFAC",
    gap: 8
  },
  runStatusLabel: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1
  },
  runStatusTitle: {
    color: "#14532D",
    fontSize: 16,
    fontWeight: "800"
  },
  runStatsRow: {
    flexDirection: "row",
    gap: 8
  },
  runStatPill: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(22,101,52,0.15)"
  },
  runStatValue: {
    color: "#166534",
    fontSize: 16,
    fontWeight: "900"
  },
  runStatText: {
    color: "#166534",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2
  },
  runStatusMeta: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "700"
  },
  statsRow: {
    flexDirection: "row",
    gap: 8
  },
  statBox: {
    flex: 1,
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: KIDS_COLORS.border
  },
  statIcon: {
    fontSize: 22
  },
  statLabel: {
    color: KIDS_COLORS.textPrimary,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 6
  },
  // Right CTA
  ctaSide: {
    width: "100%",
    maxWidth: 360,
    alignSelf: "center"
  },
  ctaCard: {
    backgroundColor: KIDS_COLORS.bgCard,
    borderRadius: 28,
    padding: 26,
    alignItems: "center",
    shadowColor: "rgba(0,0,0,0.22)",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 1,
    shadowRadius: 48,
    elevation: 16,
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.4)"
  },
  ctaEmoji: {
    fontSize: 58,
    marginBottom: 10
  },
  ctaTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: KIDS_COLORS.textPrimary,
    textAlign: "center"
  },
  ctaSubtitle: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 18,
    fontWeight: "600"
  },
  ctaFooter: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
    marginTop: 10
  }
});
