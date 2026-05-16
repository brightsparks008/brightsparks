import type { PerformanceTier } from "@repo/convex/functions";
import type { PerformanceSummary, SessionEndReason } from "./types";

export const MAX_LIVES = 3;

export function getAccuracy(correctAnswers: number, totalQuestions: number) {
  if (totalQuestions <= 0) {
    return 0;
  }
  return Math.round((correctAnswers / totalQuestions) * 100);
}

export function getPerformanceTier({
  completedReason,
  totalQuestions,
  correctAnswers
}: {
  completedReason: SessionEndReason;
  totalQuestions: number;
  correctAnswers: number;
}): PerformanceTier {
  if (completedReason === "out_of_lives") {
    return "practice";
  }

  const accuracy = getAccuracy(correctAnswers, totalQuestions);
  if (accuracy >= 90) {
    return "great";
  }
  if (accuracy >= 60) {
    return "good";
  }
  return "practice";
}

export function getPerformanceSummary({
  totalQuestions,
  correctAnswers,
  completedReason
}: {
  totalQuestions: number;
  correctAnswers: number;
  completedReason: SessionEndReason;
}): PerformanceSummary {
  const accuracy = getAccuracy(correctAnswers, totalQuestions);
  const performanceTier = getPerformanceTier({
    completedReason,
    totalQuestions,
    correctAnswers
  });

  return {
    performanceTier,
    accuracy,
    correctAnswers,
    wrongAnswers: Math.max(0, totalQuestions - correctAnswers)
  };
}

export function getPerformanceHeadline(performanceTier: PerformanceTier) {
  if (performanceTier === "great") {
    return "Great Job!";
  }
  if (performanceTier === "good") {
    return "Good Job!";
  }
  return "Keep Practicing!";
}

export function getPerformanceEncouragement(performanceTier: PerformanceTier) {
  if (performanceTier === "great") {
    return "You were amazing from start to finish.";
  }
  if (performanceTier === "good") {
    return "Nice work. You finished strong and learned a lot.";
  }
  return "You are getting better. Try again and see how far you can go.";
}
