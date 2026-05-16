import {
  lessonAttemptsSubmitLessonAttempt,
  mobileContentGetPublishedLessonForStudent,
  progressMarkLessonStartedForStudent
} from "@repo/convex/functions";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  Alert,
  useWindowDimensions
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";
import { VideoView, useVideoPlayer } from "expo-video";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../../src/theme/colors";
import { GameBackground } from "../../../src/features/shared/GameBackground";
import { BackButton } from "../../../src/features/shared/BackButton";
import { CurvedHeader } from "../../../src/features/shared/CurvedHeader";
import { GameButton } from "../../../src/features/shared/GameButton";
import { toSafeLessonContent } from "../../../src/features/lessons/_lib/lessonData";
import {
  preloadSoundEffects,
  playSoundEffect,
  type SoundEffectName
} from "../../../src/lib/soundEffects";

const READ_THRESHOLD_MS = 8000;
const ANSWER_CUE_COOLDOWN_MS = 1500;
const MILESTONE_NAV_DELAY_MS = 280;
const LESSON_POSITIVE_CUES: SoundEffectName[] = [
  "voice-good-job",
  "voice-bright-thinking"
];
const LESSON_PRELOAD_SOUNDS: SoundEffectName[] = [
  "start-good-luck",
  "answer-correct",
  "answer-wrong",
  "finish-great",
  "finish-good",
  "finish-practice",
  "voice-good-job",
  "voice-bright-thinking",
  "voice-keep-trying",
  "voice-lets-play-again",
  "voice-you-did-it"
];

type AnswerState = Record<string, string>;

function pickPositiveLessonCue(): SoundEffectName {
  const index = Math.floor(Math.random() * LESSON_POSITIVE_CUES.length);
  return LESSON_POSITIVE_CUES[index] ?? "voice-good-job";
}

function LessonVideoCard({ videoUrl }: { videoUrl: string }) {
  const player = useVideoPlayer(videoUrl, (videoPlayer) => {
    videoPlayer.loop = false;
  });
  const [hasPlaybackError, setHasPlaybackError] = useState(false);

  useEffect(() => {
    setHasPlaybackError(false);
    const subscription = player.addListener("statusChange", (event) => {
      setHasPlaybackError(event.status === "error");
    });
    return () => {
      subscription.remove();
    };
  }, [player, videoUrl]);

  async function handleOpenExternal() {
    try {
      await Linking.openURL(videoUrl);
    } catch {
      Alert.alert("Unable to open", "Could not open this video link.");
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Video</Text>
      <View style={styles.videoPlayerContainer}>
        <VideoView player={player} style={styles.videoPlayer} nativeControls contentFit="contain" />
      </View>
      {hasPlaybackError ? (
        <Pressable style={styles.videoOpenButton} onPress={() => void handleOpenExternal()}>
          <Text style={styles.videoOpenButtonText}>Open in browser</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function LessonDetailScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    topicId?: string;
    topicName?: string;
    subject?: string;
  }>();

  const lessonId = params.id;
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const { isAuthenticated } = useConvexAuth();

  const lesson = useQuery(
    mobileContentGetPublishedLessonForStudent,
    isAuthenticated && lessonId ? { lessonId } : "skip"
  );
  const submitLessonAttempt = useMutation(lessonAttemptsSubmitLessonAttempt);
  const markLessonStarted = useMutation(progressMarkLessonStartedForStudent);

  const [answers, setAnswers] = useState<AnswerState>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedStatus, setSubmittedStatus] = useState<string | null>(null);

  const safeContent = useMemo(() => toSafeLessonContent(lesson?.content), [lesson?.content]);

  const startedAtRef = useRef<number>(Date.now());
  const answersRef = useRef<AnswerState>({});
  const submittedRef = useRef(false);
  const startedProgressLessonIdRef = useRef<string | null>(null);
  const markStartedPromiseRef = useRef<Promise<void> | null>(null);
  const lastCueAtRef = useRef(0);
  const hasPlayedMilestoneCueRef = useRef(false);

  const triggerLessonStarted = useCallback(
    (currentLessonId: string) => {
      if (submittedRef.current) {
        return Promise.resolve();
      }

      if (startedProgressLessonIdRef.current === currentLessonId) {
        return markStartedPromiseRef.current ?? Promise.resolve();
      }

      startedProgressLessonIdRef.current = currentLessonId;
      const request = markLessonStarted({ lessonId: currentLessonId })
        .then(() => undefined)
        .catch((error) => {
          startedProgressLessonIdRef.current = null;
          throw error;
        })
        .finally(() => {
          if (markStartedPromiseRef.current === request) {
            markStartedPromiseRef.current = null;
          }
        });

      markStartedPromiseRef.current = request;
      return request;
    },
    [markLessonStarted]
  );

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    startedAtRef.current = Date.now();
    setAnswers({});
    answersRef.current = {};
    setSubmittedStatus(null);
    submittedRef.current = false;
    startedProgressLessonIdRef.current = null;
    markStartedPromiseRef.current = null;
    lastCueAtRef.current = 0;
    hasPlayedMilestoneCueRef.current = false;
  }, [lessonId]);

  useEffect(() => {
    if (!lessonId) {
      return;
    }
    void preloadSoundEffects(LESSON_PRELOAD_SOUNDS);
  }, [lessonId]);

  useEffect(() => {
    if (!lessonId || !lesson) {
      return;
    }
    const timeoutId = setTimeout(() => {
      void triggerLessonStarted(lessonId).catch(() => {});
    }, READ_THRESHOLD_MS);

    return () => {
      clearTimeout(timeoutId);

      if (Date.now() - startedAtRef.current < READ_THRESHOLD_MS) {
        return;
      }

      void triggerLessonStarted(lessonId).catch(() => {});
    };
  }, [lesson, lessonId, triggerLessonStarted]);

  async function ensureLessonStarted(currentLessonId: string) {
    if (!lesson || submittedRef.current) {
      return;
    }

    await triggerLessonStarted(currentLessonId);
  }

  function leaveLesson() {
    if (params.topicId && params.subject) {
      router.replace({
        pathname: "/(app)/topic/[id]",
        params: {
          id: params.topicId,
          subject: params.subject,
          topicName: params.topicName ?? "Topic"
        }
      });
      return;
    }

    router.back();
  }

  async function submitAttempt(showErrors = true) {
    if (!lessonId || submittedRef.current || isSubmitting) {
      return null;
    }
    if (!lesson) {
      return null;
    }

    const now = Date.now();
    const conceptViewMs = Math.max(0, now - startedAtRef.current);
    const questionResults = safeContent.practiceQuestions
      .map((question) => {
        const selectedChoiceId = answers[question.id];
        if (!selectedChoiceId) {
          return null;
        }

        const matchedChoice = question.choices.find((choice) => choice.id === selectedChoiceId);
        if (!matchedChoice) {
          return null;
        }

        return {
          questionId: question.id,
          isCorrect: matchedChoice.isCorrect
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const hasReadThreshold = conceptViewMs >= READ_THRESHOLD_MS;
    if (!hasReadThreshold) {
      if (showErrors) {
        Alert.alert("Keep reading", "Spend a few more seconds in the lesson before finishing.", [
          { text: "Stay", style: "cancel" },
          {
            text: "Leave",
            style: "destructive",
            onPress: () => {
              leaveLesson();
            }
          }
        ]);
      }
      return null;
    }

    const totalQuestionsAtAttempt = safeContent.practiceQuestions.length;
    const correctAnswers = questionResults.filter((result) => result.isCorrect).length;
    const hasAnsweredAllCorrectly =
      totalQuestionsAtAttempt === 0 ||
      (questionResults.length === totalQuestionsAtAttempt &&
        correctAnswers === totalQuestionsAtAttempt);

    if (!hasAnsweredAllCorrectly) {
      Alert.alert(
        "Finish locked",
        "Answer every practice question correctly before finishing this lesson."
      );
      return null;
    }

    try {
      setIsSubmitting(true);
      await ensureLessonStarted(lessonId);
      const result = await submitLessonAttempt({
        lessonId,
        startedAt: startedAtRef.current,
        completedAt: now,
        conceptViewMs,
        questionResults
      });

      submittedRef.current = true;
      setSubmittedStatus(result.status);

      if (safeContent.practiceQuestions.length > 0 && !hasPlayedMilestoneCueRef.current) {
        hasPlayedMilestoneCueRef.current = true;
        await playSoundEffect("voice-you-did-it");
        await new Promise((resolve) => setTimeout(resolve, MILESTONE_NAV_DELAY_MS));
      }

      router.replace({
        pathname: "/(app)/lesson-result/[id]",
        params: {
          id: lessonId,
          topicId: params.topicId ?? lesson.topicId,
          topicName: params.topicName ?? lesson.topic.name,
          subject: params.subject ?? lesson.topic.subject,
          lessonTitle: lesson.title,
          status: result.status,
          correctAnswers: String(result.correctAnswers),
          totalQuestions: String(result.totalQuestionsAtAttempt)
        }
      });
      return result;
    } catch (error) {
      if (showErrors) {
        const message = error instanceof Error ? error.message : "Please try again.";
        Alert.alert("Could not save", message);
      }
      return null;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleBackToTopic() {
    if (!lessonId || isSubmitting) {
      return;
    }

    const conceptViewMs = Math.max(0, Date.now() - startedAtRef.current);
    if (conceptViewMs < READ_THRESHOLD_MS) {
      Alert.alert("Keep reading", "Spend a few more seconds in the lesson before leaving.", [
        { text: "Stay", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: () => {
            leaveLesson();
          }
        }
      ]);
      return;
    }

    try {
      setIsSubmitting(true);
      await ensureLessonStarted(lessonId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      Alert.alert("Could not save", message);
      return;
    } finally {
      setIsSubmitting(false);
    }

    leaveLesson();
  }

  function areAllPracticeQuestionsCorrect(nextAnswers: AnswerState) {
    const questions = safeContent.practiceQuestions;
    if (questions.length === 0) {
      return true;
    }

    return questions.every((question) => {
      const selectedChoiceId = nextAnswers[question.id];
      if (!selectedChoiceId) {
        return false;
      }
      const matched = question.choices.find((choice) => choice.id === selectedChoiceId);
      return Boolean(matched?.isCorrect);
    });
  }

  function handlePracticeChoicePress(questionId: string, choiceId: string, isCorrect: boolean) {
    const now = Date.now();
    const nextAnswers = { ...answersRef.current, [questionId]: choiceId };
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    const shouldPlayMilestoneCue =
      !hasPlayedMilestoneCueRef.current &&
      safeContent.practiceQuestions.length > 0 &&
      areAllPracticeQuestionsCorrect(nextAnswers);

    if (shouldPlayMilestoneCue) {
      hasPlayedMilestoneCueRef.current = true;
    }

    if (shouldPlayMilestoneCue) {
      lastCueAtRef.current = now;
      void playSoundEffect("voice-you-did-it");
      return;
    }

    if (now - lastCueAtRef.current < ANSWER_CUE_COOLDOWN_MS) {
      return;
    }

    lastCueAtRef.current = now;
    void playSoundEffect(isCorrect ? pickPositiveLessonCue() : "voice-keep-trying");
  }

  if (!lessonId) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Missing lesson id.</Text>
        </View>
      </GameBackground>
    );
  }

  if (lesson === undefined) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={KIDS_COLORS.primary} />
        </View>
      </GameBackground>
    );
  }

  if (!lesson) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Lesson is not available for your current grade.</Text>
        </View>
      </GameBackground>
    );
  }

  const subjectColor = SUBJECT_COLORS[lesson.topic.subject] ?? KIDS_COLORS.primary;
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = safeContent.practiceQuestions.length;
  const correctCount = safeContent.practiceQuestions.reduce((count, question) => {
    const selectedChoiceId = answers[question.id];
    if (!selectedChoiceId) {
      return count;
    }
    const matched = question.choices.find((choice) => choice.id === selectedChoiceId);
    return matched?.isCorrect ? count + 1 : count;
  }, 0);
  const hasPracticeQuestions = totalQuestions > 0;
  const allPracticeQuestionsCorrect = !hasPracticeQuestions || correctCount === totalQuestions;
  const isFinishDisabled = isSubmitting || !allPracticeQuestionsCorrect;

  return (
    <GameBackground theme="cream">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <CurvedHeader color={subjectColor} bottomPadding={36}>
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <BackButton light onPress={() => void handleBackToTopic()} />
          </View>
          <View style={[styles.headerContent, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headerTitle}>{lesson.title}</Text>
            <Text style={styles.headerMeta}>Grade {lesson.gradeLevel} - {lesson.difficulty}</Text>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          {safeContent.videoUrl ? (
            <LessonVideoCard videoUrl={safeContent.videoUrl} />
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{safeContent.conceptTitle || "Concept"}</Text>
            <Text style={styles.cardBody}>{safeContent.conceptBody || "No concept text available yet."}</Text>
            <Text style={styles.readHint}>Read at least 8 seconds to save lesson progress.</Text>
          </View>

          {safeContent.examples.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Examples</Text>
              {safeContent.examples.map((example, index) => (
                <View key={example.id} style={styles.exampleBox}>
                  <Text style={styles.exampleTitle}>Example {index + 1}</Text>
                  {example.prompt ? <Text style={styles.exampleText}>{example.prompt}</Text> : null}
                  {example.steps.length > 0
                    ? example.steps.map((step, stepIndex) => (
                        <Text key={`${example.id}-step-${stepIndex}`} style={styles.stepText}>
                          {stepIndex + 1}. {step}
                        </Text>
                      ))
                    : null}
                  {example.answer ? <Text style={styles.answerText}>Answer: {example.answer}</Text> : null}
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Practice</Text>
            {safeContent.practiceQuestions.length === 0 ? (
              <Text style={styles.emptyText}>No practice questions yet. You can still finish as read-only.</Text>
            ) : (
              safeContent.practiceQuestions.map((question, questionIndex) => {
                const selectedChoiceId = answers[question.id];
                const selectedChoice = question.choices.find((choice) => choice.id === selectedChoiceId);
                const showFeedback = Boolean(selectedChoice);

                return (
                  <View key={question.id} style={styles.questionBox}>
                    <Text style={styles.questionTitle}>
                      {questionIndex + 1}. {question.prompt || "Untitled question"}
                    </Text>

                    {question.choices.length === 0 ? (
                      <Text style={styles.choiceWarning}>Choices are unavailable for this question.</Text>
                    ) : (
                      question.choices.map((choice) => {
                        const isSelected = selectedChoiceId === choice.id;
                        const isCorrect = choice.isCorrect;

                        return (
                          <Pressable
                            key={choice.id}
                            onPress={() =>
                              handlePracticeChoicePress(question.id, choice.id, choice.isCorrect)
                            }
                            style={[
                              styles.choiceButton,
                              isSelected && styles.choiceSelected,
                              isSelected && isCorrect && styles.choiceCorrect,
                              isSelected && !isCorrect && styles.choiceWrong
                            ]}
                          >
                            <Text style={styles.choiceText}>{choice.text}</Text>
                          </Pressable>
                        );
                      })
                    )}

                    {showFeedback ? (
                      <Text
                        style={[
                          styles.feedbackText,
                          selectedChoice?.isCorrect ? styles.feedbackCorrect : styles.feedbackWrong
                        ]}
                      >
                        {selectedChoice?.isCorrect ? "Correct" : "Try again on your next attempt"}
                      </Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.summaryBox}>
            <Text style={styles.summaryText}>
              Answered: {answeredCount}/{totalQuestions} | Correct: {correctCount}
            </Text>
            {hasPracticeQuestions && !allPracticeQuestionsCorrect ? (
              <Text style={styles.summaryWarning}>
                Answer every practice question correctly to finish this lesson.
              </Text>
            ) : null}
            {submittedStatus ? <Text style={styles.summaryText}>Saved status: {submittedStatus}</Text> : null}
          </View>

          <GameButton
            label={isSubmitting ? "Saving..." : "Finish Lesson"}
            fullWidth
            variant="success"
            disabled={isFinishDisabled}
            onPress={() => void submitAttempt(true)}
          />

          <GameButton
            label="Back to Topic"
            fullWidth
            variant="white"
            style={styles.backToTopicButton}
            disabled={isSubmitting}
            onPress={() => void handleBackToTopic()}
          />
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
  emptyText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 14,
    textAlign: "center"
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
    marginBottom: 8,
    textAlign: "center"
  },
  headerMeta: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "700"
  },
  mainContent: {
    padding: 20,
    marginTop: -20,
    gap: 12
  },
  card: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    padding: 16,
    gap: 10
  },
  cardTitle: {
    fontSize: 18,
    color: KIDS_COLORS.text,
    fontWeight: "800"
  },
  cardBody: {
    fontSize: 15,
    lineHeight: 22,
    color: KIDS_COLORS.text
  },
  readHint: {
    fontSize: 12,
    color: KIDS_COLORS.textMuted,
    fontWeight: "600"
  },
  videoPlayerContainer: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#000"
  },
  videoPlayer: {
    width: "100%",
    height: "100%"
  },
  videoOpenButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: KIDS_COLORS.bgSkyLight
  },
  videoOpenButtonText: {
    color: KIDS_COLORS.blue,
    fontSize: 12,
    fontWeight: "700"
  },
  exampleBox: {
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    borderRadius: 10,
    padding: 10,
    gap: 4
  },
  exampleTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: KIDS_COLORS.text
  },
  exampleText: {
    fontSize: 14,
    color: KIDS_COLORS.text
  },
  stepText: {
    fontSize: 13,
    color: KIDS_COLORS.textMuted
  },
  answerText: {
    fontSize: 13,
    color: KIDS_COLORS.secondary,
    fontWeight: "700"
  },
  questionBox: {
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    borderRadius: 12,
    padding: 12,
    gap: 8
  },
  questionTitle: {
    fontSize: 14,
    color: KIDS_COLORS.text,
    fontWeight: "700"
  },
  choiceButton: {
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: "#fff"
  },
  choiceSelected: {
    borderColor: KIDS_COLORS.primary
  },
  choiceCorrect: {
    backgroundColor: "#DCFCE7",
    borderColor: "#22C55E"
  },
  choiceWrong: {
    backgroundColor: "#FEE2E2",
    borderColor: "#EF4444"
  },
  choiceText: {
    fontSize: 14,
    color: KIDS_COLORS.text,
    fontWeight: "600"
  },
  choiceWarning: {
    fontSize: 12,
    color: KIDS_COLORS.textMuted
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: "700"
  },
  feedbackCorrect: {
    color: "#15803D"
  },
  feedbackWrong: {
    color: "#B91C1C"
  },
  summaryBox: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    padding: 12,
    gap: 6
  },
  summaryText: {
    fontSize: 13,
    color: KIDS_COLORS.textMuted,
    fontWeight: "700"
  },
  summaryWarning: {
    fontSize: 13,
    color: KIDS_COLORS.primaryDark,
    fontWeight: "800"
  },
  backToTopicButton: {
    borderWidth: 1.5,
    borderColor: KIDS_COLORS.primaryLight
  }
});
