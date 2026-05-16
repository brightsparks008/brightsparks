import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  attemptsSubmitPuzzleSetAttempt,
  mobileContentGetPublishedPuzzleSetForPlay,
  progressMarkPuzzleSetStartedForStudent
} from "@repo/convex/functions";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import {
  ActivityIndicator,
  Alert,
  Animated,
  BackHandler,
  Pressable,
  Text,
  useWindowDimensions,
  View
} from "react-native";
import { KIDS_COLORS } from "../../../src/theme/colors";
import { formatDuration } from "../../../src/lib/time";
import {
  playSoundEffect,
  preloadSoundEffects,
  type SoundEffectName
} from "../../../src/lib/soundEffects";
import { makePlayScreenStyles } from "../../../src/features/play/_components/playScreen.styles";
import { GameBackground } from "../../../src/features/shared/GameBackground";
import {
  ImageArithmeticRenderer,
  ImageCounterRenderer,
  ImageMultiChoiceRenderer,
  MemoryMatchRenderer,
  PatternPuzzleRenderer,
  PictureToPictureMatchingRenderer,
  UnsupportedRenderer,
  WordPairMatchingRenderer,
  WordScrambleRenderer,
  WordToPictureMatchingRenderer
} from "../../../src/features/play/_components/renderers";
import {
  asTypedPuzzle,
  parseImageArithmeticData,
  parseImageCounterData,
  parseImageMultiChoiceData,
  parseMemoryMatchData,
  parsePatternPuzzleData,
  parsePictureToPictureMatchingData,
  parseWordPairMatchingData,
  parseWordScrambleData,
  parseWordToPictureMatchingData
} from "../../../src/features/play/_lib/puzzleData";
import { usePlaySession } from "../../../src/features/play/_lib/usePlaySession";
import type { PlayPuzzle, SessionEndReason } from "../../../src/features/play/_lib/types";

const MASCOT_CURIOUS = require("../../../assets/curious.png");
const MASCOT_GOOD_JOB = require("../../../assets/good job.png");
const MASCOT_SAD = require("../../../assets/sad.png");

const FEEDBACK_DURATION_MS = 720;
const VOICE_CUE_COOLDOWN_MS = 3000;
const OUT_OF_LIVES_AUTO_SUBMIT_DELAY_MS = 700;
const PLAY_POSITIVE_CUES: SoundEffectName[] = [
  "voice-good-job",
  "voice-bright-thinking"
];

function makeRunId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function pickPlayPositiveCue(): SoundEffectName {
  const index = Math.floor(Math.random() * PLAY_POSITIVE_CUES.length);
  return PLAY_POSITIVE_CUES[index] ?? "voice-good-job";
}

function getLatestParamValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[value.length - 1];
  }
  return value;
}

export default function PlayPuzzleSetScreen() {
  const { height } = useWindowDimensions();
  const styles = makePlayScreenStyles(height);
  const params = useLocalSearchParams<{ id?: string; runId?: string }>();
  const puzzleSetId = getLatestParamValue(params.id);
  const fallbackRunIdRef = useRef(makeRunId());
  const normalizedRunId = getLatestParamValue(params.runId);
  const runId =
    typeof normalizedRunId === "string" && normalizedRunId.length > 0
      ? normalizedRunId
      : fallbackRunIdRef.current;

  const { isAuthenticated } = useConvexAuth();
  const puzzleSet = useQuery(
    mobileContentGetPublishedPuzzleSetForPlay,
    isAuthenticated && puzzleSetId ? { puzzleSetId } : "skip"
  );
  const submitAttempt = useMutation(attemptsSubmitPuzzleSetAttempt);
  const markPuzzleSetStarted = useMutation(progressMarkPuzzleSetStartedForStudent);

  const [pendingSubmit, setPendingSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  const hasPlayedStartRef = useRef(false);
  const hasMarkedStartedRef = useRef(false);
  const allowRemoveRef = useRef(false);
  const lastAnimatedEventIdRef = useRef(0);
  const correctStreakRef = useRef(0);
  const lastVoiceCueAtRef = useRef(0);
  const hasAutoSubmittedOutOfLivesRef = useRef(false);
  const hasSubmittedRunRef = useRef(false);

  const feedbackScale = useRef(new Animated.Value(1)).current;
  const feedbackTranslateX = useRef(new Animated.Value(0)).current;
  const feedbackFlashOpacity = useRef(new Animated.Value(0)).current;
  const feedbackBadgeScale = useRef(new Animated.Value(1)).current;
  const feedbackBadgeGlowOpacity = useRef(new Animated.Value(0)).current;
  const mascotBounce = useRef(new Animated.Value(0)).current;

  const session = usePlaySession({
    sessionKey: runId,
    puzzleSet: puzzleSet
      ? {
          _id: `${puzzleSet._id}:${runId}`,
          totalTimeLimit: puzzleSet.totalTimeLimit,
          puzzles: puzzleSet.puzzles as PlayPuzzle[]
        }
      : puzzleSet
  });

  const {
    currentIndex,
    setCurrentIndex,
    elapsedMs,
    startedAt,
    puzzles,
    currentPuzzle,
    maxLives,
    livesRemaining,
    questionResults,
    accuracy,
    correctAnswers,
    wrongAnswers,
    currentFeedbackState,
    currentResponseKey,
    isCurrentLocked,
    canGoNext,
    sessionEndReason,
    performanceTier,
    visibleTimer,
    lastEvaluation,
    onQuestionCorrect,
    onQuestionWrong
  } = session;

  useEffect(() => {
    lastAnimatedEventIdRef.current = 0;
    allowRemoveRef.current = false;
    hasPlayedStartRef.current = false;
    hasMarkedStartedRef.current = false;
    correctStreakRef.current = 0;
    lastVoiceCueAtRef.current = 0;
    hasAutoSubmittedOutOfLivesRef.current = false;
    hasSubmittedRunRef.current = false;
  }, [runId]);

  useEffect(() => {
    if (!puzzleSet || !puzzleSetId || hasMarkedStartedRef.current) {
      return;
    }
    hasMarkedStartedRef.current = true;
    void markPuzzleSetStarted({ puzzleSetId }).catch(() => {
      hasMarkedStartedRef.current = false;
    });
  }, [markPuzzleSetStarted, puzzleSet, puzzleSetId]);

  useFocusEffect(
    useCallback(() => {
      if (hasPlayedStartRef.current) {
        return undefined;
      }
      hasPlayedStartRef.current = true;
      void preloadSoundEffects([
        "start-good-luck",
        "answer-correct",
        "answer-wrong",
        "voice-good-job",
        "voice-bright-thinking",
        "voice-keep-trying"
      ]);
      void playSoundEffect("start-good-luck");
      return undefined;
    }, [])
  );

  const playThrottledVoiceCue = useCallback((name: SoundEffectName) => {
    const now = Date.now();
    if (now - lastVoiceCueAtRef.current < VOICE_CUE_COOLDOWN_MS) {
      return;
    }

    lastVoiceCueAtRef.current = now;
    void playSoundEffect(name);
  }, []);

  const shouldConfirmLeave = Boolean(puzzleSet && !pendingSubmit && !isLeaving);

  const confirmLeave = useCallback((onLeave: () => void) => {
    Alert.alert("Leave puzzle?", "This will end your current run.", [
      { text: "Keep Playing", style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: () => {
          setIsLeaving(true);
          allowRemoveRef.current = true;
          onLeave();
        }
      }
    ]);
  }, []);

  const saveAbandonedRun = useCallback(() => {
    if (!puzzleSetId || !startedAt || questionResults.length === 0) {
      return;
    }

    const completedAt = Date.now();
    const durationMs = Math.max(0, completedAt - startedAt);
    void submitAttempt({
      puzzleSetId,
      startedAt,
      completedAt,
      durationMs,
      maxLives,
      remainingLives: livesRemaining,
      completedReason: "abandoned",
      performanceTier: "practice",
      questionResults
    }).catch(() => {
      // Best-effort persistence for ended runs when leaving manually.
    });
  }, [livesRemaining, maxLives, puzzleSetId, questionResults, startedAt, submitAttempt]);

  const exitPlayScreen = useCallback(() => {
    setIsLeaving(true);
    allowRemoveRef.current = true;
    saveAbandonedRun();
    setTimeout(() => {
      if (puzzleSetId) {
        router.navigate({
          pathname: "/(app)/puzzle-set/[id]",
          params: { id: puzzleSetId }
        });
        return;
      }
      if (router.canGoBack()) {
        router.back();
        return;
      }
      router.replace("/(app)/home");
    }, 0);
  }, [puzzleSetId, saveAbandonedRun]);

  usePreventRemove(shouldConfirmLeave, () => {
    if (allowRemoveRef.current) {
      return;
    }
    confirmLeave(() => {
      exitPlayScreen();
    });
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!shouldConfirmLeave || allowRemoveRef.current) {
        return false;
      }
      confirmLeave(() => {
        exitPlayScreen();
      });
      return true;
    });

    return () => subscription.remove();
  }, [confirmLeave, exitPlayScreen, shouldConfirmLeave]);

  const runFeedbackAnimation = useCallback(
    (feedbackState: "correct" | "wrong") => {
      feedbackScale.setValue(1);
      feedbackTranslateX.setValue(0);
      feedbackBadgeScale.setValue(1);
      feedbackFlashOpacity.setValue(0);
      feedbackBadgeGlowOpacity.setValue(0);

      if (feedbackState === "correct") {
        feedbackFlashOpacity.setValue(0.65);
        feedbackBadgeGlowOpacity.setValue(0.6);
        Animated.parallel([
          Animated.sequence([
            Animated.timing(feedbackScale, {
              toValue: 1.15,
              duration: 150,
              useNativeDriver: true
            }),
            Animated.spring(feedbackScale, {
              toValue: 1,
              friction: 4,
              useNativeDriver: true
            })
          ]),
          Animated.sequence([
            Animated.timing(feedbackBadgeScale, {
              toValue: 1.3,
              duration: 120,
              useNativeDriver: true
            }),
            Animated.spring(feedbackBadgeScale, {
              toValue: 1,
              friction: 3,
              useNativeDriver: true
            })
          ]),
          Animated.timing(feedbackFlashOpacity, {
            toValue: 0,
            duration: FEEDBACK_DURATION_MS,
            useNativeDriver: true
          }),
          Animated.timing(feedbackBadgeGlowOpacity, {
            toValue: 0,
            duration: FEEDBACK_DURATION_MS,
            useNativeDriver: true
          })
        ]).start();
        return;
      }

      feedbackFlashOpacity.setValue(0.5);
      feedbackBadgeGlowOpacity.setValue(0.4);
      Animated.parallel([
        Animated.sequence([
          Animated.timing(feedbackTranslateX, {
            toValue: -15,
            duration: 60,
            useNativeDriver: true
          }),
          Animated.timing(feedbackTranslateX, { toValue: 15, duration: 60, useNativeDriver: true }),
          Animated.timing(feedbackTranslateX, {
            toValue: -10,
            duration: 60,
            useNativeDriver: true
          }),
          Animated.timing(feedbackTranslateX, { toValue: 10, duration: 60, useNativeDriver: true }),
          Animated.timing(feedbackTranslateX, { toValue: 0, duration: 60, useNativeDriver: true })
        ]),
        Animated.sequence([
          Animated.timing(feedbackBadgeScale, {
            toValue: 1.15,
            duration: 100,
            useNativeDriver: true
          }),
          Animated.timing(feedbackBadgeScale, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true
          })
        ]),
        Animated.timing(feedbackFlashOpacity, {
          toValue: 0,
          duration: FEEDBACK_DURATION_MS,
          useNativeDriver: true
        }),
        Animated.timing(feedbackBadgeGlowOpacity, {
          toValue: 0,
          duration: FEEDBACK_DURATION_MS,
          useNativeDriver: true
        })
      ]).start();
    },
    [
      feedbackBadgeGlowOpacity,
      feedbackBadgeScale,
      feedbackFlashOpacity,
      feedbackScale,
      feedbackTranslateX
    ]
  );

  const submitSession = useCallback(
    async (completedReasonOverride?: SessionEndReason) => {
      const completedReason = completedReasonOverride ?? sessionEndReason;
      if (!startedAt || !puzzleSetId || !completedReason || !performanceTier) {
        return;
      }
      if (hasSubmittedRunRef.current) {
        return;
      }

      hasSubmittedRunRef.current = true;
      setError(null);
      setPendingSubmit(true);

      try {
        const completedAt = Date.now();
        const durationMs = completedAt - startedAt;
        const result = await submitAttempt({
          puzzleSetId,
          startedAt,
          completedAt,
          durationMs,
          maxLives,
          remainingLives: livesRemaining,
          completedReason,
          performanceTier,
          questionResults: questionResults
        });

        allowRemoveRef.current = true;
        router.push(`/(app)/result/${String(result.attemptId)}`);
      } catch (err) {
        hasSubmittedRunRef.current = false;
        setError(err instanceof Error ? err.message : "Submission failed.");
      } finally {
        setPendingSubmit(false);
      }
    },
    [
      livesRemaining,
      maxLives,
      performanceTier,
      puzzleSetId,
      questionResults,
      sessionEndReason,
      startedAt,
      submitAttempt
    ]
  );

  useEffect(() => {
    if (sessionEndReason !== "out_of_lives" || pendingSubmit || isLeaving) {
      return;
    }
    if (hasAutoSubmittedOutOfLivesRef.current) {
      return;
    }

    hasAutoSubmittedOutOfLivesRef.current = true;
    const timeout = setTimeout(() => {
      void submitSession("out_of_lives");
    }, OUT_OF_LIVES_AUTO_SUBMIT_DELAY_MS);

    return () => {
      clearTimeout(timeout);
    };
  }, [isLeaving, pendingSubmit, sessionEndReason, submitSession]);

  useEffect(() => {
    if (!lastEvaluation || lastEvaluation.id === lastAnimatedEventIdRef.current) {
      return;
    }

    lastAnimatedEventIdRef.current = lastEvaluation.id;
    runFeedbackAnimation(lastEvaluation.feedbackState);
    void playSoundEffect(
      lastEvaluation.feedbackState === "correct" ? "answer-correct" : "answer-wrong"
    );

    if (lastEvaluation.feedbackState === "correct") {
      correctStreakRef.current += 1;
      if (correctStreakRef.current % 2 === 0) {
        playThrottledVoiceCue(pickPlayPositiveCue());
      }
      return;
    }

    const hadStreak = correctStreakRef.current > 0;
    correctStreakRef.current = 0;
    if (hadStreak) {
      playThrottledVoiceCue("voice-keep-trying");
    }
  }, [lastEvaluation, playThrottledVoiceCue, runFeedbackAnimation, submitSession]);

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotBounce, { toValue: -10, duration: 900, useNativeDriver: true }),
        Animated.timing(mascotBounce, { toValue: 0, duration: 900, useNativeDriver: true })
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [mascotBounce]);

  const questionCount = puzzles.length;
  const isLastQuestion = currentIndex === questionCount - 1;
  const canFinishNow = sessionEndReason === "out_of_lives" || (isLastQuestion && canGoNext);

  function goNext() {
    if (canFinishNow) {
      void submitSession(sessionEndReason === "out_of_lives" ? "out_of_lives" : "completed");
      return;
    }
    if (!canGoNext) {
      return;
    }
    setCurrentIndex((value) => Math.min(value + 1, questionCount - 1));
  }

  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  useEffect(() => {
    if (currentFeedbackState && !isLeaving && !pendingSubmit) {
      const timeoutId = setTimeout(() => {
        goNextRef.current();
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [currentFeedbackState, isLeaving, pendingSubmit]);

  const timerLabel = useMemo(() => {
    if (!visibleTimer) {
      return null;
    }
    const durationLabel = formatDuration(visibleTimer.seconds * 1000);
    return visibleTimer.kind === "question"
      ? `Question time left: ${durationLabel}`
      : `Set time left: ${durationLabel}`;
  }, [visibleTimer]);

  const feedbackToneStyle =
    currentFeedbackState === "correct"
      ? styles.feedbackShellCorrect
      : currentFeedbackState === "wrong"
        ? styles.feedbackShellWrong
        : null;

  if (!puzzleSetId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Missing puzzle set id.</Text>
      </View>
    );
  }

  if (puzzleSet === undefined) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={KIDS_COLORS.primary} />
      </View>
    );
  }

  if (!puzzleSet || puzzleSet.puzzles.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>This puzzle set is not available to play.</Text>
      </View>
    );
  }

  if (!currentPuzzle) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Question data is unavailable.</Text>
      </View>
    );
  }


  function renderPuzzle(puzzle: PlayPuzzle) {
    switch (puzzle.type) {
      case "image-multichoice":
        return (
          <ImageMultiChoiceRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(
              puzzle,
              "image-multichoice",
              parseImageMultiChoiceData(puzzle.data)
            )}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "memory-match":
        return (
          <MemoryMatchRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(puzzle, "memory-match", parseMemoryMatchData(puzzle.data))}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "pattern-puzzle":
        return (
          <PatternPuzzleRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(puzzle, "pattern-puzzle", parsePatternPuzzleData(puzzle.data))}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "word-pair-matching":
        return (
          <WordPairMatchingRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(
              puzzle,
              "word-pair-matching",
              parseWordPairMatchingData(puzzle.data)
            )}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "word-scramble":
        return (
          <WordScrambleRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(puzzle, "word-scramble", parseWordScrambleData(puzzle.data))}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "word-search":
        return <UnsupportedRenderer puzzle={puzzle} />;
      case "word-to-picture-matching":
        return (
          <WordToPictureMatchingRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(
              puzzle,
              "word-to-picture-matching",
              parseWordToPictureMatchingData(puzzle.data)
            )}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "image-counter":
        return (
          <ImageCounterRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(puzzle, "image-counter", parseImageCounterData(puzzle.data))}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "image-arithmetic":
        return (
          <ImageArithmeticRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(
              puzzle,
              "image-arithmetic",
              parseImageArithmeticData(puzzle.data)
            )}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      case "picture-to-picture-matching":
        return (
          <PictureToPictureMatchingRenderer
            key={`${runId}:${puzzle._id}`}
            puzzle={asTypedPuzzle(
              puzzle,
              "picture-to-picture-matching",
              parsePictureToPictureMatchingData(puzzle.data)
            )}
            isLocked={isCurrentLocked}
            feedbackState={currentFeedbackState}
            responseKey={currentResponseKey}
            onQuestionCorrect={onQuestionCorrect}
            onQuestionWrong={onQuestionWrong}
          />
        );
      default:
        return <UnsupportedRenderer puzzle={puzzle} />;
    }
  }

  const progressPercent =
    questionCount > 0 ? Math.round((currentIndex / questionCount) * 100) : 0;

  const mascotImage =
    currentFeedbackState === "correct"
      ? MASCOT_GOOD_JOB
      : currentFeedbackState === "wrong"
        ? MASCOT_SAD
        : MASCOT_CURIOUS;

  return (
    <GameBackground theme="cream">
      <View style={[styles.container, { backgroundColor: "transparent" }]}>
        {/* Header: Progress + Nav */}
        <View style={styles.playHeader}>
          {/* Progress Row */}
          <View style={styles.progressRow}>
            <View style={styles.progressTrackWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              </View>
              {[25, 50, 75, 100].map((pct) => {
                const reached = progressPercent >= pct;
                return (
                  <View key={pct} style={[styles.checkpoint, { left: `${pct}%` }]}>
                    <Text style={styles.checkpointIcon}>{reached ? "⭐" : "☆"}</Text>
                    <Text style={styles.checkpointPct}>{pct}%</Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.scoreTag}>
              <Text style={styles.scoreTagText}>
                {correctAnswers}/{questionCount}
              </Text>
            </View>
          </View>

          {/* Nav Row */}
          <View style={styles.playNavRow}>
            <Pressable
              style={styles.playBackBtn}
              onPress={() => confirmLeave(exitPlayScreen)}
              hitSlop={8}
            >
              <Text style={styles.playBackText}>‹</Text>
            </Pressable>
            <Text style={styles.playNavTitle} numberOfLines={1}>
              {puzzleSet.title}
            </Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <Animated.View
          style={[
            styles.puzzleShell,
            feedbackToneStyle,
            {
              marginTop: 8,
              backgroundColor: "#FFF",
              borderRadius: 32,
              borderColor: KIDS_COLORS.border,
              borderWidth: 2,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.12,
              shadowRadius: 16,
              elevation: 6,
              maxWidth: 900,
              width: "100%",
              alignSelf: "center",
              transform: [{ translateX: feedbackTranslateX }, { scale: feedbackScale }]
            }
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.feedbackFlash,
              currentFeedbackState === "correct"
                ? styles.feedbackFlashCorrect
                : styles.feedbackFlashWrong,
              {
                opacity: feedbackFlashOpacity
              }
            ]}
          />

          {currentFeedbackState ? (
            <Animated.View
              style={[
                styles.feedbackBadge,
                currentFeedbackState === "correct"
                  ? styles.feedbackBadgeCorrect
                  : styles.feedbackBadgeWrong,
                {
                  transform: [{ scale: feedbackBadgeScale }]
                }
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.feedbackBadgeGlow,
                  currentFeedbackState === "correct"
                    ? styles.feedbackBadgeGlowCorrect
                    : styles.feedbackBadgeGlowWrong,
                  {
                    opacity: feedbackBadgeGlowOpacity
                  }
                ]}
              />
              <Text style={styles.feedbackBadgeText}>
                {currentFeedbackState === "correct" ? "Nice!" : "Oops!"}
              </Text>
            </Animated.View>
          ) : null}

          {renderPuzzle(currentPuzzle)}
        </Animated.View>

        {error ? (
          <View style={styles.errorBar}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : null}

        {/* Mascot */}
        <Animated.Image
          source={mascotImage}
          style={[styles.mascot, { transform: [{ translateY: mascotBounce }] }]}
          resizeMode="contain"
        />
      </View>
    </GameBackground>
  );
}
