/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_LIVES,
  getAccuracy,
  getPerformanceTier
} from "./sessionScoring";
import type {
  EvaluationEvent,
  PlayFeedbackState,
  PlayPuzzle,
  PlayQuestionResult,
  PlayQuestionState,
  QuestionEvaluationPayload,
  SessionEndReason
} from "./types";

type PlaySessionInput = {
  puzzleSet:
    | {
        _id: string;
        totalTimeLimit: number | null;
        puzzles: PlayPuzzle[];
      }
    | null
    | undefined;
  sessionKey?: string;
};

type TimerVisibilityState =
  | {
      kind: "question" | "set";
      seconds: number;
    }
  | null;

export function usePlaySession({ puzzleSet, sessionKey }: PlaySessionInput) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [questionStates, setQuestionStates] = useState<Record<string, PlayQuestionState>>({});
  const [questionResultsByPuzzleId, setQuestionResultsByPuzzleId] = useState<
    Record<string, PlayQuestionResult>
  >({});
  const [sessionEndReason, setSessionEndReason] = useState<SessionEndReason | null>(null);
  const [lastEvaluation, setLastEvaluation] = useState<EvaluationEvent | null>(null);
  const [now, setNow] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [questionClock, setQuestionClock] = useState<{
    puzzleId: string;
    startedAt: number;
  } | null>(null);
  const [lifePenaltyCount, setLifePenaltyCount] = useState(0);

  const initializedSessionRef = useRef<string | null>(null);
  const evaluationEventIdRef = useRef(0);

  const resetSession = useCallback(() => {
    const timestamp = Date.now();
    setStartedAt(timestamp);
    setQuestionClock(null);
    setCurrentIndex(0);
    setQuestionStates({});
    setQuestionResultsByPuzzleId({});
    setSessionEndReason(null);
    setLastEvaluation(null);
    setLifePenaltyCount(0);
    evaluationEventIdRef.current = 0;
  }, []);

  useEffect(() => {
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!puzzleSet) {
      return;
    }
    const nextSessionId = `${puzzleSet._id}:${sessionKey ?? ""}`;
    if (initializedSessionRef.current === nextSessionId) {
      return;
    }

    initializedSessionRef.current = nextSessionId;
    resetSession();
  }, [puzzleSet, resetSession, sessionKey]);

  const elapsedMs = useMemo(() => {
    if (!startedAt) {
      return 0;
    }
    return Math.max(0, now - startedAt);
  }, [now, startedAt]);

  const puzzles = useMemo(() => puzzleSet?.puzzles ?? [], [puzzleSet]);
  const currentPuzzle = puzzles[currentIndex];

  useEffect(() => {
    if (!currentPuzzle) {
      return;
    }
    setQuestionClock({
      puzzleId: currentPuzzle._id,
      startedAt: Date.now()
    });
  }, [currentPuzzle?._id]);

  const questionResults = useMemo(
    () =>
      puzzles
        .map((puzzle) => questionResultsByPuzzleId[puzzle._id])
        .filter((result): result is PlayQuestionResult => result !== undefined),
    [puzzles, questionResultsByPuzzleId]
  );
  const correctAnswers = questionResults.filter((result) => result.isCorrect).length;
  const wrongAnswers = questionResults.length - correctAnswers;
  const livesRemaining = Math.max(0, MAX_LIVES - wrongAnswers - lifePenaltyCount);
  const accuracy = getAccuracy(correctAnswers, puzzles.length);
  const performanceTier =
    sessionEndReason !== null
      ? getPerformanceTier({
          completedReason: sessionEndReason,
          totalQuestions: puzzles.length,
          correctAnswers
        })
      : null;

  const currentQuestionState = currentPuzzle ? (questionStates[currentPuzzle._id] ?? "idle") : "idle";
  const currentFeedbackState =
    currentQuestionState === "idle" ? null : (currentQuestionState as PlayFeedbackState);
  const currentResponseKey = currentPuzzle ? questionResultsByPuzzleId[currentPuzzle._id]?.responseKey : undefined;
  const isCurrentLocked = currentQuestionState !== "idle";

  const visibleTimer: TimerVisibilityState = useMemo(() => {
    if (isCurrentLocked) {
      return null;
    }

    if (currentPuzzle?.timeLimit) {
      const questionStartedAt = questionClock?.puzzleId === currentPuzzle._id ? questionClock.startedAt : now;
      const elapsedQuestionSeconds = Math.floor(
        Math.max(0, now - questionStartedAt) / 1000
      );
      return {
        kind: "question",
        seconds: Math.max(0, currentPuzzle.timeLimit - elapsedQuestionSeconds)
      };
    }

    if (puzzleSet?.totalTimeLimit) {
      const elapsedSessionMs = startedAt ? Math.max(0, now - startedAt) : 0;
      const elapsedSessionSeconds = Math.floor(elapsedSessionMs / 1000);
      return {
        kind: "set",
        seconds: Math.max(0, puzzleSet.totalTimeLimit - elapsedSessionSeconds)
      };
    }

    return null;
  }, [
    currentPuzzle?._id,
    currentPuzzle?.timeLimit,
    isCurrentLocked,
    now,
    puzzleSet?.totalTimeLimit,
    questionClock,
    startedAt
  ]);

  const evaluateQuestion = useCallback(
    (isCorrect: boolean, payload: QuestionEvaluationPayload) => {
      if (!currentPuzzle || isCurrentLocked) {
        return;
      }

      if (!isCorrect && payload.consumeLifeOnly) {
        const nextPenaltyCount = lifePenaltyCount + 1;
        const nextLivesRemaining = Math.max(0, MAX_LIVES - wrongAnswers - nextPenaltyCount);
        const isOutOfLives = nextLivesRemaining === 0;

        setLifePenaltyCount(nextPenaltyCount);
        if (isOutOfLives) {
          setQuestionStates((prev) => ({
            ...prev,
            [currentPuzzle._id]: "wrong"
          }));
          // Ensure the terminal puzzle is recorded as wrong when lives reach zero.
          // This keeps attempt stats accurate even when earlier puzzles were already answered.
          setQuestionResultsByPuzzleId((prev) => {
            if (prev[currentPuzzle._id]) {
              return prev;
            }
            return {
              ...prev,
              [currentPuzzle._id]: {
                puzzleId: currentPuzzle._id,
                puzzleType: currentPuzzle.type as PlayQuestionResult["puzzleType"],
                isCorrect: false,
                ...(payload.responseKey ? { responseKey: payload.responseKey } : {})
              }
            };
          });
          setSessionEndReason("out_of_lives");
        }
        evaluationEventIdRef.current += 1;
        setLastEvaluation({
          id: evaluationEventIdRef.current,
          puzzleId: currentPuzzle._id,
          feedbackState: "wrong",
          shouldAutoFinish: false
        });
        return;
      }

      const result: PlayQuestionResult = {
        puzzleId: currentPuzzle._id,
        puzzleType: currentPuzzle.type as PlayQuestionResult["puzzleType"],
        isCorrect,
        ...(payload.responseKey ? { responseKey: payload.responseKey } : {})
      };

      const nextQuestionResults = {
        ...questionResultsByPuzzleId,
        [currentPuzzle._id]: result
      };
      const nextStates = {
        ...questionStates,
        [currentPuzzle._id]: (isCorrect ? "correct" : "wrong") as PlayQuestionState
      };
      const nextAnswered = Object.keys(nextQuestionResults).length;
      const nextWrongAnswers = Object.values(nextQuestionResults).filter((entry) => !entry.isCorrect).length;
      const nextLivesRemaining = Math.max(0, MAX_LIVES - nextWrongAnswers);
      const nextEndReason =
        nextLivesRemaining === 0
          ? ("out_of_lives" as const)
          : nextAnswered === puzzles.length
            ? ("completed" as const)
            : null;

      setQuestionResultsByPuzzleId(nextQuestionResults);
      setQuestionStates(nextStates);
      setSessionEndReason(nextEndReason);
      evaluationEventIdRef.current += 1;
      setLastEvaluation({
        id: evaluationEventIdRef.current,
        puzzleId: currentPuzzle._id,
        feedbackState: isCorrect ? "correct" : "wrong",
        shouldAutoFinish: false
      });
    },
    [
      currentPuzzle,
      isCurrentLocked,
      lifePenaltyCount,
      puzzles.length,
      questionResultsByPuzzleId,
      questionStates,
      wrongAnswers
    ]
  );

  const onQuestionCorrect = useCallback(
    (payload: QuestionEvaluationPayload) => evaluateQuestion(true, payload),
    [evaluateQuestion]
  );

  const onQuestionWrong = useCallback(
    (payload: QuestionEvaluationPayload) => evaluateQuestion(false, payload),
    [evaluateQuestion]
  );

  useEffect(() => {
    if (!visibleTimer || visibleTimer.seconds > 0 || !currentPuzzle || sessionEndReason || isCurrentLocked) {
      return;
    }

    if (visibleTimer.kind === "question") {
      evaluateQuestion(false, {});
      return;
    }

    const penaltyToZeroLives = Math.max(0, MAX_LIVES - wrongAnswers);
    if (penaltyToZeroLives > 0) {
      setLifePenaltyCount((prev) => Math.max(prev, penaltyToZeroLives));
    }
    setQuestionStates((prev) => ({
      ...prev,
      [currentPuzzle._id]: "wrong"
    }));
    setQuestionResultsByPuzzleId((prev) => {
      if (prev[currentPuzzle._id]) {
        return prev;
      }
      return {
        ...prev,
        [currentPuzzle._id]: {
          puzzleId: currentPuzzle._id,
          puzzleType: currentPuzzle.type as PlayQuestionResult["puzzleType"],
          isCorrect: false
        }
      };
    });
    setSessionEndReason("out_of_lives");
    evaluationEventIdRef.current += 1;
    setLastEvaluation({
      id: evaluationEventIdRef.current,
      puzzleId: currentPuzzle._id,
      feedbackState: "wrong",
      shouldAutoFinish: false
    });
  }, [
    currentPuzzle,
    evaluateQuestion,
    isCurrentLocked,
    sessionEndReason,
    visibleTimer,
    wrongAnswers
  ]);

  return {
    currentIndex,
    setCurrentIndex,
    elapsedMs,
    startedAt,
    puzzles,
    currentPuzzle,
    maxLives: MAX_LIVES,
    livesRemaining,
    questionStates,
    questionResults,
    questionResultsByPuzzleId,
    currentQuestionState,
    currentFeedbackState,
    currentResponseKey,
    isCurrentLocked,
    canGoNext: isCurrentLocked,
    canGoPrev: currentIndex > 0,
    sessionEndReason,
    performanceTier,
    accuracy,
    correctAnswers,
    wrongAnswers,
    visibleTimer,
    lastEvaluation,
    resetSession,
    onQuestionCorrect,
    onQuestionWrong
  };
}
