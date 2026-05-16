import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { LessonAttemptStatus } from "./lessonAttempts";
import { getLessonStatusRank } from "./lessonAttempts";
import { buildWaitingContent } from "./unfinishedContent";

type PerformanceTier = "great" | "good" | "practice";
type StudentGradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6" | "ALL";

export async function markLessonStarted(
  ctx: MutationCtx,
  {
    userId,
    lessonId,
    topicId,
    startedAt
  }: {
    userId: Id<"users">;
    lessonId: Id<"lessons">;
    topicId: Id<"topics">;
    startedAt: number;
  }
) {
  const existing = await ctx.db
    .query("lessonProgress")
    .withIndex("by_userId_lessonId", (q) => q.eq("userId", userId).eq("lessonId", lessonId))
    .unique();
  const now = Date.now();

  if (!existing) {
    await ctx.db.insert("lessonProgress", {
      userId,
      lessonId,
      topicId,
      state: "in_progress",
      bestCorrectAnswers: 0,
      bestTotalQuestions: 0,
      starCount: 0,
      attemptCount: 0,
      lastStartedAt: startedAt,
      updatedAt: now
    });
    return;
  }

  await ctx.db.patch(existing._id, {
    state: existing.state === "completed" ? "completed" : "in_progress",
    lastStartedAt: Math.max(existing.lastStartedAt, startedAt),
    updatedAt: now
  });
}

export async function markLessonCompleted(
  ctx: MutationCtx,
  {
    userId,
    lessonId,
    topicId,
    status,
    correctAnswers,
    totalQuestionsAtAttempt,
    completedAt
  }: {
    userId: Id<"users">;
    lessonId: Id<"lessons">;
    topicId: Id<"topics">;
    status: LessonAttemptStatus;
    correctAnswers: number;
    totalQuestionsAtAttempt: number;
    completedAt: number;
  }
) {
  const existing = await ctx.db
    .query("lessonProgress")
    .withIndex("by_userId_lessonId", (q) => q.eq("userId", userId).eq("lessonId", lessonId))
    .unique();
  const now = Date.now();
  const attemptStars = getLessonStarCount({
    status,
    bestCorrectAnswers: correctAnswers,
    bestTotalQuestions: totalQuestionsAtAttempt
  });

  if (!existing) {
    await ctx.db.insert("lessonProgress", {
      userId,
      lessonId,
      topicId,
      state: "completed",
      bestStatus: status,
      bestCorrectAnswers: correctAnswers,
      bestTotalQuestions: totalQuestionsAtAttempt,
      starCount: attemptStars,
      attemptCount: 1,
      lastStartedAt: completedAt,
      lastCompletedAt: completedAt,
      updatedAt: now
    });
    return;
  }

  const existingRank = existing.bestStatus ? getLessonStatusRank(existing.bestStatus) : 0;
  const attemptRank = getLessonStatusRank(status);
  const shouldUseAttemptBest =
    attemptRank > existingRank ||
    (attemptRank === existingRank && correctAnswers > existing.bestCorrectAnswers);

  const nextBestStatus = shouldUseAttemptBest ? status : existing.bestStatus;
  const nextBestCorrectAnswers = shouldUseAttemptBest ? correctAnswers : existing.bestCorrectAnswers;
  const nextBestTotalQuestions = shouldUseAttemptBest
    ? totalQuestionsAtAttempt
    : existing.bestTotalQuestions;

  const nextStarCount = Math.max(
    existing.starCount,
    getLessonStarCount({
      status: nextBestStatus ?? "read_only",
      bestCorrectAnswers: nextBestCorrectAnswers,
      bestTotalQuestions: nextBestTotalQuestions
    })
  );

  await ctx.db.patch(existing._id, {
    state: "completed",
    bestStatus: nextBestStatus,
    bestCorrectAnswers: nextBestCorrectAnswers,
    bestTotalQuestions: nextBestTotalQuestions,
    starCount: nextStarCount,
    attemptCount: existing.attemptCount + 1,
    lastCompletedAt: Math.max(existing.lastCompletedAt ?? 0, completedAt),
    lastStartedAt: Math.max(existing.lastStartedAt, completedAt),
    updatedAt: now
  });
}

export async function markPuzzleSetStarted(
  ctx: MutationCtx,
  {
    userId,
    puzzleSetId,
    startedAt
  }: {
    userId: Id<"users">;
    puzzleSetId: Id<"puzzleSets">;
    startedAt: number;
  }
) {
  const existing = await ctx.db
    .query("puzzleSetProgress")
    .withIndex("by_userId_puzzleSetId", (q) => q.eq("userId", userId).eq("puzzleSetId", puzzleSetId))
    .unique();
  const now = Date.now();

  if (!existing) {
    await ctx.db.insert("puzzleSetProgress", {
      userId,
      puzzleSetId,
      state: "in_progress",
      bestScore: 0,
      starCount: 0,
      attemptCount: 0,
      lastStartedAt: startedAt,
      updatedAt: now
    });
    return;
  }

  await ctx.db.patch(existing._id, {
    state: existing.state === "completed" ? "completed" : "in_progress",
    lastStartedAt: Math.max(existing.lastStartedAt, startedAt),
    updatedAt: now
  });
}

export async function markPuzzleSetCompleted(
  ctx: MutationCtx,
  {
    userId,
    puzzleSetId,
    score,
    performanceTier,
    starsEarned,
    completedAt
  }: {
    userId: Id<"users">;
    puzzleSetId: Id<"puzzleSets">;
    score: number;
    performanceTier?: PerformanceTier;
    starsEarned?: number;
    completedAt: number;
  }
) {
  const existing = await ctx.db
    .query("puzzleSetProgress")
    .withIndex("by_userId_puzzleSetId", (q) => q.eq("userId", userId).eq("puzzleSetId", puzzleSetId))
    .unique();
  const now = Date.now();
  const normalizedStars =
    typeof starsEarned === "number"
      ? clampStars(starsEarned, 5)
      : getPerformanceTierStars(performanceTier ?? "practice");
  const normalizedTier = performanceTier ?? derivePerformanceTierFromStars(normalizedStars);

  if (!existing) {
    await ctx.db.insert("puzzleSetProgress", {
      userId,
      puzzleSetId,
      state: "completed",
      bestScore: score,
      bestPerformanceTier: normalizedTier,
      starCount: normalizedStars,
      attemptCount: 1,
      lastStartedAt: completedAt,
      lastCompletedAt: completedAt,
      updatedAt: now
    });
    return;
  }

  const nextBestPerformanceTier =
    comparePerformanceTier(normalizedTier, existing.bestPerformanceTier) > 0
      ? normalizedTier
      : existing.bestPerformanceTier;

  await ctx.db.patch(existing._id, {
    state: "completed",
    bestScore: Math.max(existing.bestScore, score),
    bestPerformanceTier: nextBestPerformanceTier,
    starCount: Math.max(existing.starCount, clampStars(normalizedStars, 5)),
    attemptCount: existing.attemptCount + 1,
    lastCompletedAt: Math.max(existing.lastCompletedAt ?? 0, completedAt),
    lastStartedAt: Math.max(existing.lastStartedAt, completedAt),
    updatedAt: now
  });
}

export async function markLevelCompleted(
  ctx: MutationCtx,
  {
    userId,
    levelId,
    starsEarned,
    completedAt,
  }: {
    userId: Id<"users">;
    levelId: Id<"levels">;
    starsEarned: number;
    completedAt: number;
  }
) {
  const existing = await ctx.db
    .query("levelProgress")
    .withIndex("by_userId_levelId", (q) => q.eq("userId", userId).eq("levelId", levelId))
    .unique();

  const now = Date.now();
  const normalizedStars = clampStars(starsEarned, 5);

  if (!existing) {
    await ctx.db.insert("levelProgress", {
      userId,
      levelId,
      bestStarsEarned: normalizedStars,
      lastStarsEarned: normalizedStars,
      lastCompletedAt: completedAt,
      updatedAt: now,
    });
    return;
  }

  await ctx.db.patch(existing._id, {
    bestStarsEarned: Math.max(existing.bestStarsEarned, normalizedStars),
    lastStarsEarned: normalizedStars,
    lastCompletedAt: Math.max(existing.lastCompletedAt, completedAt),
    updatedAt: now,
  });
}

export async function markPuzzlePointsEarned(
  ctx: MutationCtx,
  {
    userId,
    puzzleId,
    points,
  }: {
    userId: Id<"users">;
    puzzleId: Id<"puzzles">;
    points: number;
  }
) {
  const existing = await ctx.db
    .query("puzzlePointEarnings")
    .withIndex("by_userId_puzzleId", (q) => q.eq("userId", userId).eq("puzzleId", puzzleId))
    .unique();

  if (existing) {
    const total = await getUserPointsBankTotal(ctx, userId);
    return { awardedPoints: 0, totalPoints: total };
  }

  const now = Date.now();
  await ctx.db.insert("puzzlePointEarnings", {
    userId,
    puzzleId,
    points: Math.max(0, Math.floor(points)),
    createdAt: now,
  });

  const total = await getUserPointsBankTotal(ctx, userId);
  return { awardedPoints: Math.max(0, Math.floor(points)), totalPoints: total };
}

export async function getUserPointsBankTotal(ctx: MutationCtx, userId: Id<"users">) {
  const rows = await ctx.db.query("puzzlePointEarnings").withIndex("by_userId", (q) => q.eq("userId", userId)).collect();
  return rows.reduce((sum, row) => sum + row.points, 0);
}

function clampStars(value: number, max: number) {
  return Math.max(0, Math.min(max, Math.round(value)));
}

function derivePerformanceTierFromStars(stars: number): PerformanceTier {
  if (stars >= 3) return "great";
  if (stars >= 2) return "good";
  return "practice";
}

export async function recomputeAndSaveStudentSnapshot(
  ctx: MutationCtx,
  {
    userId,
    gradeLevel
  }: {
    userId: Id<"users">;
    gradeLevel: StudentGradeLevel;
  }
) {
  const [topics, levels, puzzleSets, lessons, attempts, lessonAttempts, lessonProgress, puzzleSetProgress, existing] =
    await Promise.all([
      ctx.db.query("topics").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("puzzleSets").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("lessons").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("studentProgressSnapshots").withIndex("by_userId", (q) => q.eq("userId", userId)).unique()
    ]);

  const levelById = new Map(levels.map((level) => [level._id, level] as const));
  const topicById = new Map(topics.map((topic) => [topic._id, topic] as const));
  const availablePuzzleSets = puzzleSets.filter(
    (set) => gradeLevel === "ALL" || set.gradeLevel === gradeLevel
  );
  const availableLessons = lessons.filter(
    (lesson) => topicById.has(lesson.topicId) && (gradeLevel === "ALL" || lesson.gradeLevel === gradeLevel)
  );

  const availablePuzzleSetIds = new Set(availablePuzzleSets.map((set) => set._id));
  const availableLessonIds = new Set(availableLessons.map((lesson) => lesson._id));

  const filteredAttempts = attempts.filter((attempt) => availablePuzzleSetIds.has(attempt.puzzleSetId));
  const filteredLessonAttempts = lessonAttempts.filter((attempt) => availableLessonIds.has(attempt.lessonId));
  const filteredLessonProgress = lessonProgress.filter((item) => availableLessonIds.has(item.lessonId));
  const filteredPuzzleProgress = puzzleSetProgress.filter((item) =>
    availablePuzzleSetIds.has(item.puzzleSetId)
  );
  const waitingContent = buildWaitingContent({
    topics: topics.map((topic) => ({
      _id: topic._id,
      name: topic.name,
      subject: topic.subject
    })),
    lessons: availableLessons.map((lesson) => ({
      _id: lesson._id,
      topicId: lesson.topicId,
      title: lesson.title,
      gradeLevel: lesson.gradeLevel,
      updatedAt: lesson.updatedAt
    })),
    puzzleSets: availablePuzzleSets.map((set) => ({
      _id: set._id,
      levelId: set.levelId,
      subject: set.subject,
      levelName: levelById.get(set.levelId)?.name ?? "Level",
      title: set.title,
      gradeLevel: set.gradeLevel,
      updatedAt: set.updatedAt
    })),
    lessonAttempts: filteredLessonAttempts.map((attempt) => ({
      lessonId: attempt.lessonId,
      status: attempt.status,
      correctAnswers: attempt.correctAnswers,
      totalQuestionsAtAttempt: attempt.totalQuestionsAtAttempt,
      completedAt: attempt.completedAt
    })),
    lessonProgress: filteredLessonProgress.map((item) => ({
      lessonId: item.lessonId,
      state: item.state,
      lastStartedAt: item.lastStartedAt,
      lastCompletedAt: item.lastCompletedAt
    })),
    puzzleSetProgress: filteredPuzzleProgress.map((item) => ({
      puzzleSetId: item.puzzleSetId,
      state: item.state,
      lastStartedAt: item.lastStartedAt,
      lastCompletedAt: item.lastCompletedAt
    }))
  });

  const completedLessonCount = filteredLessonProgress.filter((item) => item.state === "completed").length;
  const completedPuzzleSetCount = filteredPuzzleProgress.filter((item) => item.state === "completed").length;
  const inProgressLessonCount = waitingContent.unfinishedLessonCount;
  const inProgressPuzzleSetCount = waitingContent.unfinishedPuzzleSetCount;
  const starsTotal =
    filteredLessonProgress.reduce((sum, item) => sum + item.starCount, 0) +
    filteredPuzzleProgress.reduce((sum, item) => sum + item.starCount, 0);

  const weeklyStreakCount = getCurrentWeekActivityCount([
    ...filteredAttempts.map((attempt) => attempt.completedAt),
    ...filteredLessonAttempts.map((attempt) => attempt.completedAt)
  ]);
  // Fire tracks active days in the current week, independent of how many items were completed that day.
  const fireTotal = weeklyStreakCount;

  const totalContentCount = availableLessons.length + availablePuzzleSets.length;
  const completedContentCount = completedLessonCount + completedPuzzleSetCount;
  const overallProgressPercent =
    totalContentCount > 0 ? Math.round((completedContentCount / totalContentCount) * 100) : 0;

  const payload = {
    userId,
    starsTotal,
    fireTotal,
    weeklyStreakCount,
    completedLessonCount,
    completedPuzzleSetCount,
    inProgressLessonCount,
    inProgressPuzzleSetCount,
    completedContentCount,
    totalContentCount,
    overallProgressPercent,
    updatedAt: Date.now()
  };

  if (existing) {
    await ctx.db.patch(existing._id, payload);
    return;
  }

  await ctx.db.insert("studentProgressSnapshots", payload);
}

function getLessonStarCount({
  status,
  bestCorrectAnswers,
  bestTotalQuestions
}: {
  status: LessonAttemptStatus;
  bestCorrectAnswers: number;
  bestTotalQuestions: number;
}) {
  if (status === "all_correct") {
    return 5;
  }
  if (status === "read_only") {
    return 1;
  }

  const safeTotal = Math.max(1, bestTotalQuestions);
  const ratio = bestCorrectAnswers / safeTotal;
  const scaled = Math.round(ratio * 5);
  return Math.max(2, Math.min(4, scaled));
}

function comparePerformanceTier(left: PerformanceTier, right?: PerformanceTier) {
  return getPerformanceRank(left) - getPerformanceRank(right ?? "practice");
}

function getPerformanceRank(value: PerformanceTier) {
  if (value === "great") {
    return 3;
  }
  if (value === "good") {
    return 2;
  }
  return 1;
}

function getPerformanceTierStars(value: PerformanceTier) {
  if (value === "great") {
    return 3;
  }
  if (value === "good") {
    return 2;
  }
  return 1;
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function getCurrentWeekActivityCount(activityTimestamps: number[]) {
  const today = getManilaDateParts(Date.now());
  const mondayIndex = (today.weekday + 6) % 7;
  const startOfWeek = shiftManilaDate(today, -mondayIndex);
  const startKey = createDateKey(startOfWeek.year, startOfWeek.month, startOfWeek.day);
  const activityKeys = new Set(activityTimestamps.map((timestamp) => getManilaDateKey(timestamp)));
  const keysInWeek = new Set<string>();

  for (let index = 0; index < 7; index += 1) {
    const day = shiftManilaDate(startOfWeek, index);
    keysInWeek.add(createDateKey(day.year, day.month, day.day));
  }

  let count = 0;
  for (const key of activityKeys) {
    if (key >= startKey && keysInWeek.has(key)) {
      count += 1;
    }
  }
  return count;
}

function getManilaDateParts(timestamp: number) {
  const shifted = new Date(timestamp + MANILA_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay()
  };
}

function getManilaDateKey(timestamp: number) {
  const parts = getManilaDateParts(timestamp);
  return createDateKey(parts.year, parts.month, parts.day);
}

function shiftManilaDate(
  parts: {
    year: number;
    month: number;
    day: number;
  },
  deltaDays: number
) {
  const base = Date.UTC(parts.year, parts.month - 1, parts.day);
  const shifted = new Date(base + deltaDays * DAY_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate()
  };
}

function createDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
