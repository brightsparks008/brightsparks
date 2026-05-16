import { useEffect, useRef } from "react";
import { attemptsGetAttemptDetail } from "@repo/convex/functions";
import { useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Animated,
  useWindowDimensions
} from "react-native";
import { KIDS_COLORS } from "../../../src/theme/colors";
import { formatDuration } from "../../../src/lib/time";
import {
  playSoundEffect,
  playSoundEffectWithOptions,
  preloadSoundEffects,
  type SoundEffectName
} from "../../../src/lib/soundEffects";
import {
  getPerformanceEncouragement,
  getPerformanceHeadline
} from "../../../src/features/play/_lib/sessionScoring";
import { GameBackground } from "../../../src/features/shared/GameBackground";
import { GameButton } from "../../../src/features/shared/GameButton";
import { CurvedHeader } from "../../../src/features/shared/CurvedHeader";

const CONFETTI_COLORS = [
  KIDS_COLORS.gold,
  KIDS_COLORS.coral,
  KIDS_COLORS.mint,
  KIDS_COLORS.primary,
  KIDS_COLORS.pink,
  KIDS_COLORS.blue
];
function makeRunId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getResultPerformanceVoiceCue(
  completedReason: string,
  performanceTier: "great" | "good" | "practice"
): SoundEffectName {
  if (completedReason !== "completed") {
    return "voice-keep-trying";
  }

  if (performanceTier === "great") {
    return "voice-you-did-it";
  }

  if (performanceTier === "good") {
    return "voice-good-job";
  }

  return "voice-lets-play-again";
}

export default function ResultScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const attemptId = params.id;
  const hasPlayedFinishRef = useRef(false);
  const hasTriggeredReplayRef = useRef(false);

  const attempt = useQuery(attemptsGetAttemptDetail, attemptId ? { attemptId } : "skip");
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const star1Scale = useRef(new Animated.Value(0)).current;
  const star2Scale = useRef(new Animated.Value(0)).current;
  const star3Scale = useRef(new Animated.Value(0)).current;
  const contentFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!attempt || hasPlayedFinishRef.current) {
      return;
    }
    hasPlayedFinishRef.current = true;
    const isCompletedRun = attempt.completedReason === "completed";
    const followUpVoiceCue = getResultPerformanceVoiceCue(
      attempt.completedReason,
      attempt.performanceTier
    );
    void preloadSoundEffects([
      "finish-great",
      "finish-good",
      "finish-practice",
      "voice-you-did-it",
      "voice-good-job",
      "voice-keep-trying",
      "voice-lets-play-again"
    ]);

    let followUpTimeout: ReturnType<typeof setTimeout> | undefined;
    if (isCompletedRun) {
      const soundName =
        attempt.performanceTier === "great"
          ? "finish-great"
          : attempt.performanceTier === "good"
            ? "finish-good"
            : "finish-practice";
      void playSoundEffect(soundName);

      followUpTimeout = setTimeout(() => {
        void playSoundEffectWithOptions(followUpVoiceCue, {
          ignoreVoiceConcurrency: true
        });
      }, 320);
    } else {
      followUpTimeout = setTimeout(() => {
        void playSoundEffectWithOptions(followUpVoiceCue, {
          ignoreVoiceConcurrency: true
        });
      }, 220);
    }

    // Star animation sequence
    const starsToEarn = isCompletedRun
      ? attempt.performanceTier === "great"
        ? 3
        : attempt.performanceTier === "good"
          ? 2
          : 1
      : 0;

    const anims: Animated.CompositeAnimation[] = [];
    if (starsToEarn >= 1) {
      anims.push(Animated.spring(star1Scale, { toValue: 1, friction: 3, useNativeDriver: true }));
    }
    if (starsToEarn >= 2) {
      anims.push(
        Animated.sequence([
          Animated.delay(200),
          Animated.spring(star2Scale, { toValue: 1, friction: 3, useNativeDriver: true })
        ])
      );
    }
    if (starsToEarn >= 3) {
      anims.push(
        Animated.sequence([
          Animated.delay(400),
          Animated.spring(star3Scale, { toValue: 1, friction: 3, useNativeDriver: true })
        ])
      );
    }
    anims.push(Animated.timing(contentFade, { toValue: 1, duration: 600, useNativeDriver: true }));

    Animated.parallel(anims).start();

    return () => {
      if (followUpTimeout) {
        clearTimeout(followUpTimeout);
      }
    };
  }, [attempt, star1Scale, star2Scale, star3Scale, contentFade]);

  if (!attemptId) {
    return (
      <GameBackground theme="skyLight">
        <View style={styles.centered}>
          <Text style={styles.message}>Missing attempt id.</Text>
        </View>
      </GameBackground>
    );
  }

  if (attempt === undefined) {
    return (
      <GameBackground theme="skyLight">
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={KIDS_COLORS.gold} />
        </View>
      </GameBackground>
    );
  }

  if (!attempt) {
    return (
      <GameBackground theme="skyLight">
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>:(</Text>
          <Text style={styles.message}>We could not load this attempt.</Text>
        </View>
      </GameBackground>
    );
  }

  const accuracy =
    attempt.totalQuestions > 0
      ? Math.round((attempt.correctAnswers / attempt.totalQuestions) * 100)
      : 0;
  const wrongByQuestions = Math.max(0, attempt.questionResults.length - attempt.correctAnswers);
  const maxLives = Math.max(0, attempt.maxLives);
  const remainingLives = Math.max(0, Math.min(maxLives, attempt.remainingLives));
  const livesLost = Math.max(0, maxLives - remainingLives);
  const mistakes = Math.max(wrongByQuestions, livesLost);
  const summaryText =
    attempt.completedReason === "completed"
      ? `You finished all ${attempt.totalQuestions} questions.`
      : `You ran out of lives on question ${attempt.questionResults.length}.`;

  const starsEarned =
    attempt.performanceTier === "great" ? 3 : attempt.performanceTier === "good" ? 2 : 1;
  const replayPuzzleSetId = attempt.puzzleSetId;
  const nextPuzzleSetId = (attempt as any).nextPuzzleSetId;
  const returnTopicId = (attempt as any).topicId;
  const returnTopicName = (attempt as any).topicName;
  const returnTopicSubject = (attempt as any).subject;

  async function handlePlayAgain() {
    if (hasTriggeredReplayRef.current) {
      return;
    }
    hasTriggeredReplayRef.current = true;

    await playSoundEffectWithOptions("voice-lets-play-again", {
      ignoreVoiceConcurrency: true
    });
    await new Promise((resolve) => setTimeout(resolve, 180));

    router.push({
      pathname: "/(app)/play/[id]",
      params: { id: replayPuzzleSetId, runId: makeRunId() }
    });
  }

  async function handleNextPuzzleSet() {
    if (hasTriggeredReplayRef.current) {
      return;
    }
    hasTriggeredReplayRef.current = true;

    router.push({
      pathname: "/(app)/play/[id]",
      params: { id: nextPuzzleSetId, runId: makeRunId() }
    });
  }

  function handleReturn() {
    if (hasTriggeredReplayRef.current) {
      return;
    }
    hasTriggeredReplayRef.current = true;

    if (returnTopicId && returnTopicSubject) {
      router.replace({
        pathname: "/(app)/topic/[id]",
        params: {
          id: returnTopicId,
          topicName: returnTopicName ?? "Topic",
          subject: returnTopicSubject,
          initialTab: "puzzles"
        }
      });
      return;
    }

    if (replayPuzzleSetId) {
      router.replace({
        pathname: "/(app)/puzzle-set/[id]",
        params: { id: replayPuzzleSetId }
      });
      return;
    }

    router.replace("/(app)/home");
  }

  return (
    <GameBackground theme="skyLight">
      {Array.from({ length: 16 }).map((_, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: `${5 + i * 5.8}%`,
            top: `${3 + (i % 5) * 8}%`,
            width: 8,
            height: 8,
            borderRadius: i % 2 === 0 ? 2 : 4,
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            opacity: 0.6,
            zIndex: 0
          }}
        />
      ))}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <CurvedHeader color={KIDS_COLORS.secondaryLight} bottomPadding={40}>
          <View style={[styles.heroSide, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headline}>{getPerformanceHeadline(attempt.performanceTier)}</Text>

            {/* Stars display */}
            <View style={styles.starsRow}>
              <Animated.Text style={[styles.starIcon, { transform: [{ scale: star1Scale }] }]}>
                ⭐
              </Animated.Text>
              <Animated.Text
                style={[
                  styles.starIcon,
                  {
                    transform: [{ scale: star2Scale }],
                    marginTop: -10,
                    fontSize: 48
                  }
                ]}
              >
                ⭐
              </Animated.Text>
              <Animated.Text style={[styles.starIcon, { transform: [{ scale: star3Scale }] }]}>
                ⭐
              </Animated.Text>
            </View>

            <Animated.View style={{ opacity: contentFade, alignItems: "center" }}>
              <Text style={styles.summary}>{summaryText}</Text>
              <Text style={styles.encouragement}>
                {getPerformanceEncouragement(attempt.performanceTier)}
              </Text>
            </Animated.View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.card}>
            <Text style={styles.scoreLabel}>TOTAL SCORE</Text>
            <Text style={styles.scoreValue}>{attempt.score}</Text>

            <View style={styles.statsGrid}>
              <StatPill label="Accuracy" value={`${accuracy}%`} accent="#2563EB" />
              <StatPill label="Time" value={formatDuration(attempt.durationMs)} accent="#7C3AED" />
              <StatPill label="Correct" value={String(attempt.correctAnswers)} accent="#16A34A" />
              <StatPill label="Mistakes" value={String(mistakes)} accent="#DC2626" />
            </View>
          </View>

          <View style={[styles.buttonRow, isLandscape && styles.buttonRowLandscape]}>
            {nextPuzzleSetId ? (
              <View style={isLandscape ? { flex: 1 } : { width: "100%" }}>
                <GameButton
                  label="Next Puzzle"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onPress={() => void handleNextPuzzleSet()}
                />
              </View>
            ) : null}
            <View style={isLandscape ? { flex: 1 } : { width: "100%" }}>
              <GameButton
                label="Play Again"
                variant={nextPuzzleSetId ? "white" : "primary"}
                size="lg"
                fullWidth
                onPress={() => void handlePlayAgain()}
              />
            </View>
            <View style={isLandscape ? { flex: 1 } : { width: "100%" }}>
              <GameButton
                label="Return"
                variant="white"
                size="lg"
                fullWidth
                onPress={handleReturn}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </GameBackground>
  );
}

function StatPill({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={styles.statPill}>
      <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
    color: KIDS_COLORS.text
  },
  message: {
    color: KIDS_COLORS.textMuted,
    fontSize: 15,
    textAlign: "center",
    fontWeight: "500"
  },
  heroSide: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20
  },
  headline: {
    fontSize: 36,
    fontWeight: "900",
    color: "#fff",
    textAlign: "center",
    marginBottom: 12,
    textShadowColor: "rgba(0,0,0,0.1)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },
  starsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16
  },
  starIcon: {
    fontSize: 36
  },
  summary: {
    fontSize: 15,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8
  },
  encouragement: {
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 20
  },
  mainContent: {
    padding: 24,
    marginTop: -20,
    gap: 24
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    shadowColor: "rgba(0,0,0,0.1)",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border
  },
  scoreLabel: {
    textAlign: "center",
    fontSize: 12,
    fontWeight: "900",
    color: KIDS_COLORS.textMuted,
    letterSpacing: 1.5
  },
  scoreValue: {
    textAlign: "center",
    fontSize: 64,
    fontWeight: "900",
    color: KIDS_COLORS.primary,
    marginTop: 4,
    marginBottom: 20
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center"
  },
  statPill: {
    width: "47%",
    borderRadius: 16,
    backgroundColor: KIDS_COLORS.surface,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: KIDS_COLORS.border
  },
  statValue: {
    fontSize: 22,
    fontWeight: "900"
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: KIDS_COLORS.textMuted,
    marginTop: 4
  },
  buttonRow: {
    gap: 12
  },
  buttonRowLandscape: {
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
