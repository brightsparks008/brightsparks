import { ConvexError } from "convex/values";

export type LessonAttemptStatus = "read_only" | "some_correct" | "all_correct";

export function computeLessonAttemptStatus({
  correctAnswers,
  totalQuestionsAtAttempt
}: {
  correctAnswers: number;
  totalQuestionsAtAttempt: number;
}): LessonAttemptStatus {
  if (correctAnswers <= 0 || totalQuestionsAtAttempt <= 0) {
    return "read_only";
  }

  if (correctAnswers >= totalQuestionsAtAttempt) {
    return "all_correct";
  }

  return "some_correct";
}

export function getLessonStatusRank(status: LessonAttemptStatus) {
  if (status === "all_correct") {
    return 3;
  }
  if (status === "some_correct") {
    return 2;
  }
  return 1;
}

export function assertValidAttemptWindow(startedAt: number, completedAt: number) {
  if (!Number.isFinite(startedAt) || !Number.isFinite(completedAt)) {
    throw new ConvexError("Attempt timestamps must be valid numbers.");
  }
  if (completedAt < startedAt) {
    throw new ConvexError("Completed time cannot be before start time.");
  }
}

export function assertNonNegativeWhole(value: number, label: string) {
  if (!Number.isInteger(value) || value < 0) {
    throw new ConvexError(`${label} must be a non-negative whole number.`);
  }
}
