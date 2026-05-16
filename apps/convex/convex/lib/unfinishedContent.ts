import { getLessonStatusRank, type LessonAttemptStatus } from "./lessonAttempts";

export type LessonStatusOrNotStarted = LessonAttemptStatus | "not_started";
type ProgressState = "in_progress" | "completed";
type Subject = "MATH" | "VALUES";

type TopicInfo = {
  _id: string;
  name: string;
  subject: Subject;
};

type LessonInfo = {
  _id: string;
  topicId: string;
  title: string;
  gradeLevel: string;
  updatedAt: number;
};

type PuzzleSetInfo = {
  _id: string;
  levelId: string;
  subject: Subject;
  levelName: string;
  title: string;
  gradeLevel: string;
  updatedAt: number;
};

type LessonAttemptInfo = {
  lessonId: string;
  status: LessonAttemptStatus;
  correctAnswers: number;
  totalQuestionsAtAttempt: number;
  completedAt: number;
};

type LessonProgressInfo = {
  lessonId: string;
  state: ProgressState;
  lastStartedAt: number;
  lastCompletedAt: number | undefined;
};

type PuzzleSetProgressInfo = {
  puzzleSetId: string;
  state: ProgressState;
  lastStartedAt: number;
  lastCompletedAt: number | undefined;
};

type LessonStatusSummary = {
  bestStatus: LessonAttemptStatus;
  attemptCount: number;
  lastCompletedAt: number;
  bestCorrectAnswers: number;
  bestTotalQuestions: number;
};

export type WaitingLessonItem = {
  kind: "lesson";
  id: string;
  title: string;
  topicId: string;
  topicName: string;
  subject: Subject;
  gradeLevel: string;
  lastActivityAt: number;
  status: Exclude<LessonStatusOrNotStarted, "not_started" | "all_correct">;
};

export type WaitingPuzzleSetItem = {
  kind: "puzzle_set";
  id: string;
  title: string;
  levelId: string;
  topicName: string;
  subject: Subject;
  gradeLevel: string;
  lastActivityAt: number;
};

export type WaitingContentItem = WaitingLessonItem | WaitingPuzzleSetItem;

export function buildBestLessonStatusMap(attempts: LessonAttemptInfo[]) {
  const map = new Map<string, LessonStatusSummary>();

  for (const attempt of attempts) {
    const existing = map.get(attempt.lessonId);
    if (!existing) {
      map.set(attempt.lessonId, {
        bestStatus: attempt.status,
        attemptCount: 1,
        lastCompletedAt: attempt.completedAt,
        bestCorrectAnswers: attempt.correctAnswers,
        bestTotalQuestions: attempt.totalQuestionsAtAttempt
      });
      continue;
    }

    existing.attemptCount += 1;
    existing.lastCompletedAt = Math.max(existing.lastCompletedAt, attempt.completedAt);

    const existingRank = getLessonStatusRank(existing.bestStatus);
    const attemptRank = getLessonStatusRank(attempt.status);
    if (attemptRank > existingRank) {
      existing.bestStatus = attempt.status;
      existing.bestCorrectAnswers = attempt.correctAnswers;
      existing.bestTotalQuestions = attempt.totalQuestionsAtAttempt;
      continue;
    }

    if (attemptRank === existingRank && attempt.correctAnswers > existing.bestCorrectAnswers) {
      existing.bestCorrectAnswers = attempt.correctAnswers;
      existing.bestTotalQuestions = attempt.totalQuestionsAtAttempt;
    }
  }

  return map;
}

export function mapProgressToReminderStatus(
  persistedState: ProgressState | undefined,
  fallbackStatus: LessonStatusOrNotStarted
): LessonStatusOrNotStarted {
  if (persistedState === "in_progress") {
    return fallbackStatus === "not_started" ? "some_correct" : fallbackStatus;
  }
  if (persistedState === "completed" && fallbackStatus === "not_started") {
    return "read_only";
  }
  return fallbackStatus;
}

export function buildWaitingContent({
  topics,
  lessons,
  puzzleSets,
  lessonAttempts,
  lessonProgress,
  puzzleSetProgress
}: {
  topics: TopicInfo[];
  lessons: LessonInfo[];
  puzzleSets: PuzzleSetInfo[];
  lessonAttempts: LessonAttemptInfo[];
  lessonProgress: LessonProgressInfo[];
  puzzleSetProgress: PuzzleSetProgressInfo[];
}) {
  const topicById = new Map(topics.map((topic) => [topic._id, topic] as const));
  const lessonStatusById = buildBestLessonStatusMap(lessonAttempts);
  const lessonProgressById = new Map(lessonProgress.map((item) => [item.lessonId, item] as const));
  const puzzleProgressById = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));

  const waitingLessons = lessons
    .map((lesson) => {
      const topic = topicById.get(lesson.topicId);
      if (!topic) {
        return null;
      }

      const statusSummary = lessonStatusById.get(lesson._id) ?? null;
      const persistedProgress = lessonProgressById.get(lesson._id) ?? null;
      const fallbackStatus: LessonStatusOrNotStarted = statusSummary?.bestStatus ?? "not_started";
      const effectiveStatus = mapProgressToReminderStatus(persistedProgress?.state, fallbackStatus);

      if (effectiveStatus === "not_started" || effectiveStatus === "all_correct") {
        return null;
      }

      return {
        kind: "lesson" as const,
        id: lesson._id,
        title: lesson.title,
        topicId: topic._id,
        topicName: topic.name,
        subject: topic.subject,
        gradeLevel: lesson.gradeLevel,
        lastActivityAt: Math.max(
          lesson.updatedAt,
          statusSummary?.lastCompletedAt ?? 0,
          persistedProgress?.lastStartedAt ?? 0,
          persistedProgress?.lastCompletedAt ?? 0
        ),
        status: effectiveStatus
      };
    })
    .filter((item): item is WaitingLessonItem => item !== null)
    .sort((left, right) => right.lastActivityAt - left.lastActivityAt);

  const waitingPuzzleSets = puzzleSets
    .map((set) => {
      const progress = puzzleProgressById.get(set._id);
      if (progress?.state !== "in_progress") {
        return null;
      }

      return {
        kind: "puzzle_set" as const,
        id: set._id,
        title: set.title,
        levelId: set.levelId,
        topicName: set.levelName,
        subject: set.subject,
        gradeLevel: set.gradeLevel,
        lastActivityAt: Math.max(set.updatedAt, progress.lastStartedAt, progress.lastCompletedAt ?? 0)
      };
    })
    .filter((item): item is WaitingPuzzleSetItem => item !== null)
    .sort((left, right) => right.lastActivityAt - left.lastActivityAt);

  const waitingItems = [...waitingLessons, ...waitingPuzzleSets].sort(
    (left, right) => right.lastActivityAt - left.lastActivityAt
  );
  const nextLesson =
    [...waitingLessons]
      .sort((left, right) => {
        const priorityDelta = getReminderPriority(left.status) - getReminderPriority(right.status);
        if (priorityDelta !== 0) {
          return priorityDelta;
        }
        return right.lastActivityAt - left.lastActivityAt;
      })
      .at(0) ?? null;

  return {
    waitingLessons,
    waitingPuzzleSets,
    waitingItems,
    nextLesson,
    unfinishedLessonCount: waitingLessons.length,
    unfinishedPuzzleSetCount: waitingPuzzleSets.length,
    totalWaiting: waitingItems.length
  };
}

function getReminderPriority(status: Exclude<LessonStatusOrNotStarted, "not_started" | "all_correct">) {
  if (status === "some_correct") {
    return 1;
  }
  return 2;
}
