import { useEffect, useMemo, useRef } from "react";
import { mobileContentListPublishedLessonsForStudent } from "@repo/convex/functions";
import { useQuery, useConvexAuth } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  useWindowDimensions
} from "react-native";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../../src/theme/colors";
import { preloadSoundEffects, playSoundEffect } from "../../../src/lib/soundEffects";
import { GameBackground } from "../../../src/features/shared/GameBackground";
import { CurvedHeader } from "../../../src/features/shared/CurvedHeader";
import { GameButton } from "../../../src/features/shared/GameButton";

const CONFETTI_COLORS = [
  KIDS_COLORS.gold,
  KIDS_COLORS.coral,
  KIDS_COLORS.mint,
  KIDS_COLORS.primary,
  KIDS_COLORS.pink,
  KIDS_COLORS.blue
];

function readParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parseCount(value: string | string[] | undefined) {
  const normalized = Number(readParam(value) ?? "0");
  return Number.isFinite(normalized) ? normalized : 0;
}

export default function LessonResultScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    topicId?: string;
    topicName?: string;
    subject?: string;
    lessonTitle?: string;
    status?: "read_only" | "some_correct" | "all_correct";
    correctAnswers?: string;
    totalQuestions?: string;
  }>();
  const { isAuthenticated } = useConvexAuth();
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const lessonId = readParam(params.id);
  const topicId = readParam(params.topicId);
  const topicName = readParam(params.topicName) ?? "Topic";
  const subject = readParam(params.subject);
  const lessonTitle = readParam(params.lessonTitle) ?? "Lesson";
  const status = readParam(params.status) ?? "all_correct";
  const correctAnswers = parseCount(params.correctAnswers);
  const totalQuestions = parseCount(params.totalQuestions);

  const lessons = useQuery(
    mobileContentListPublishedLessonsForStudent,
    isAuthenticated && topicId && subject ? { topicId, subject: subject as any } : "skip"
  );

  const headlineScale = useRef(new Animated.Value(0.92)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const hasPlayedFinishRef = useRef(false);

  useEffect(() => {
    if (hasPlayedFinishRef.current) {
      return;
    }
    hasPlayedFinishRef.current = true;
    void preloadSoundEffects(["finish-great", "finish-good"]);
    void playSoundEffect(status === "all_correct" ? "finish-great" : "finish-good");
    const followUpTimeout = setTimeout(() => {
      void playSoundEffect(status === "all_correct" ? "voice-happy" : "voice-curious");
    }, 320);

    Animated.parallel([
      Animated.spring(headlineScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true
      }),
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true
      })
    ]).start();

    return () => {
      clearTimeout(followUpTimeout);
    };
  }, [contentFade, headlineScale, status]);

  const recommendedLesson = useMemo(() => {
    if (!lessons || !lessonId) {
      return null;
    }

    const otherLessons = lessons.filter((entry) => entry._id !== lessonId);
    const nextIncomplete = otherLessons.find(
      (entry) => entry.bestStatusOrNotStarted !== "all_correct"
    );

    return nextIncomplete ?? otherLessons[0] ?? null;
  }, [lessonId, lessons]);

  const completionSummary =
    totalQuestions > 0
      ? `You answered ${correctAnswers} out of ${totalQuestions} practice questions correctly.`
      : "You finished reading this lesson and saved your progress.";
  const nextGuidance = recommendedLesson
    ? `Next, try "${recommendedLesson.title}" to keep building this topic.`
    : `Next, go back to ${topicName} and try another lesson or a puzzle set.`;
  const subjectColor =
    (subject ? SUBJECT_COLORS[subject] : null) ?? KIDS_COLORS.secondary;

  if (!lessonId) {
    return (
      <GameBackground theme="skyLight">
        <View style={styles.centered}>
          <Text style={styles.message}>Missing lesson result context.</Text>
        </View>
      </GameBackground>
    );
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
        <CurvedHeader color={subjectColor} bottomPadding={42}>
          <View style={[styles.heroSide, isLandscape && styles.maxWidthContainer]}>
            <Animated.Text
              style={[styles.headline, { transform: [{ scale: headlineScale }] }]}
            >
              Lesson Complete!
            </Animated.Text>
            <Text style={styles.celebrationIcon}>*</Text>
            <Animated.View style={{ opacity: contentFade, alignItems: "center" }}>
              <Text style={styles.summary}>{lessonTitle}</Text>
              <Text style={styles.encouragement}>{completionSummary}</Text>
            </Animated.View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.card}>
            <Text style={styles.cardEyebrow}>What to do next</Text>
            <Text style={styles.cardTitle}>{nextGuidance}</Text>
            <Text style={styles.cardBody}>
              {recommendedLesson
                ? "Keep your learning streak going by moving straight into the next lesson."
                : "You can review this topic, replay a lesson, or switch to a puzzle for extra practice."}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <StatCard label="Status" value={status === "all_correct" ? "Mastered" : "Saved"} />
            <StatCard
              label="Practice"
              value={totalQuestions > 0 ? `${correctAnswers}/${totalQuestions}` : "Read"}
            />
          </View>

          <View style={[styles.buttonColumn, isLandscape && styles.buttonColumnLandscape]}>
            {recommendedLesson ? (
              <View style={isLandscape ? styles.landscapeButton : undefined}>
                <GameButton
                  label="Next Lesson"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onPress={() =>
                    router.replace({
                      pathname: "/(app)/lesson/[id]",
                      params: {
                        id: recommendedLesson._id,
                        topicId,
                        topicName,
                        subject
                      }
                    })
                  }
                />
              </View>
            ) : null}

            <View style={isLandscape ? styles.landscapeButton : undefined}>
              <GameButton
                label="Back to Topic"
                variant="white"
                size="lg"
                fullWidth
                onPress={() => {
                  if (topicId && subject) {
                    router.replace({
                      pathname: "/(app)/topic/[id]",
                      params: {
                        id: topicId,
                        subject,
                        topicName
                      }
                    });
                    return;
                  }
                  router.replace("/(app)/home");
                }}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </GameBackground>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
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
    alignItems: "center",
    padding: 24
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
    fontSize: 34,
    fontWeight: "900",
    color: "#fff",
    textAlign: "center"
  },
  celebrationIcon: {
    fontSize: 52,
    color: "#fff",
    marginTop: 8,
    marginBottom: 12
  },
  summary: {
    fontSize: 18,
    color: "rgba(255,255,255,0.95)",
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8
  },
  encouragement: {
    fontSize: 14,
    color: "rgba(255,255,255,0.82)",
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 20
  },
  mainContent: {
    padding: 24,
    marginTop: -20,
    gap: 16
  },
  card: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    gap: 8
  },
  cardEyebrow: {
    fontSize: 12,
    fontWeight: "800",
    color: KIDS_COLORS.primary,
    textTransform: "uppercase"
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: KIDS_COLORS.text
  },
  cardBody: {
    fontSize: 14,
    lineHeight: 20,
    color: KIDS_COLORS.textMuted
  },
  statsRow: {
    flexDirection: "row",
    gap: 12
  },
  statCard: {
    flex: 1,
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    alignItems: "center",
    gap: 4
  },
  statValue: {
    fontSize: 22,
    fontWeight: "900",
    color: KIDS_COLORS.primaryDark
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: KIDS_COLORS.textMuted,
    textTransform: "uppercase"
  },
  buttonColumn: {
    gap: 12
  },
  buttonColumnLandscape: {
    flexDirection: "row"
  },
  landscapeButton: {
    flex: 1
  }
});
