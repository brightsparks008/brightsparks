import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireStudentProfile } from "./lib/student";
import {
  buildBestLessonStatusMap,
  buildWaitingContent,
  mapProgressToReminderStatus,
  type LessonStatusOrNotStarted
} from "./lib/unfinishedContent";

const subject = v.union(v.literal("MATH"), v.literal("VALUES"));

type SupportedType =
  | "image-multichoice"
  | "memory-match"
  | "pattern-puzzle"
  | "word-pair-matching"
  | "word-scramble"
  | "word-search"
  | "word-to-picture-matching"
  | "image-counter"
  | "picture-to-picture-matching"
  | "image-arithmetic";
type PerformanceTier = "great" | "good" | "practice";
type CompletedReason = "completed" | "out_of_lives" | "abandoned";

type ContentGradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6";
type StudentGradeLevel = ContentGradeLevel | "ALL";
type ContentStatusKey = "new" | "in_progress" | "completed";
type ContentStatusCounts = {
  totalCount: number;
  newCount: number;
  inProgressCount: number;
  completedCount: number;
};
type ContentStatusSummary = ContentStatusCounts & {
  progressPercent: number;
};
type GradeStatusCounts = {
  lessons: ContentStatusCounts;
  puzzleSets: ContentStatusCounts;
};
type GradeStatusSummary = {
  lessons: ContentStatusSummary;
  puzzleSets: ContentStatusSummary;
  content: ContentStatusSummary;
};

const CONTENT_GRADE_LEVELS: ContentGradeLevel[] = ["K", "1", "2", "3", "4", "5", "6"];
const DISABLED_MOBILE_PUZZLE_TYPES = new Set<SupportedType>([
  "word-search",
  "picture-to-picture-matching"
]);

export const listSubjects = query({
  args: {},
  handler: async (ctx) => {
    await requireStudentProfile(ctx);

    return [
      { id: "MATH" as const, label: "Math" },
      { id: "VALUES" as const, label: "Values" }
    ];
  }
});

type LearnerContext =
  | {
      mode: "signed_in";
      userId: Id<"users">;
      activeGrade: StudentGradeLevel;
      selectedPathId: string | null;
      pathProgressByPathId: Map<string, { currentLevelId: string; isActive: boolean; startedAt: number }>;
      topicProgressByTopicId: Map<
        string,
        {
          starsEarned: number;
          isCompleted: boolean;
          isUnlocked: boolean;
          lastPlayedAt: number | null;
        }
      >;
    }
  | {
      mode: "guest";
      deviceId: string;
      activeGrade: StudentGradeLevel;
      selectedPathId: string | null;
      pathProgressByPathId: Map<string, { currentLevelId: string; isActive: boolean; startedAt: number }>;
      topicProgressByTopicId: Map<
        string,
        {
          starsEarned: number;
          isCompleted: boolean;
          isUnlocked: boolean;
          lastPlayedAt: number | null;
        }
      >;
    };

async function resolveLearnerContext(ctx: any, deviceIdInput?: string): Promise<LearnerContext | null> {
  const userId = await getAuthUserId(ctx);
  if (userId) {
    const [profile, pathProgressRows, topicProgressRows] = await Promise.all([
      ctx.db.query("studentProfiles").withIndex("by_userId", (q: any) => q.eq("userId", userId)).unique(),
      ctx.db.query("userPathProgress").withIndex("by_userId", (q: any) => q.eq("userId", userId)).collect(),
      ctx.db.query("userTopicProgress").withIndex("by_userId", (q: any) => q.eq("userId", userId)).collect(),
    ]);

    if (profile) {
      return {
        mode: "signed_in" as const,
        userId,
        activeGrade: profile.gradeLevel as StudentGradeLevel,
        selectedPathId: profile.selectedLearningPathId ?? null,
        pathProgressByPathId: new Map(pathProgressRows.map((row: any) => [row.pathId, row] as const)),
        topicProgressByTopicId: new Map(
          topicProgressRows.map((row: any) => [
            row.topicId,
            {
              starsEarned: row.starsEarned,
              isCompleted: row.isCompleted,
              isUnlocked: row.isUnlocked,
              lastPlayedAt: row.lastPlayedAt ?? null,
            },
          ] as const)
        ),
      } satisfies LearnerContext;
    }
  }

  const deviceId = deviceIdInput?.trim() ?? "";
  if (!deviceId) {
    return null;
  }

  const [profile, pathProgressRows, topicProgressRows] = await Promise.all([
    ctx.db.query("guestDeviceProfiles").withIndex("by_deviceId", (q: any) => q.eq("deviceId", deviceId)).unique(),
    ctx.db.query("guestPathProgress").withIndex("by_deviceId", (q: any) => q.eq("deviceId", deviceId)).collect(),
    ctx.db.query("guestTopicProgress").withIndex("by_deviceId", (q: any) => q.eq("deviceId", deviceId)).collect(),
  ]);

  return {
    mode: "guest" as const,
    deviceId,
    activeGrade: (profile?.gradeLevel as StudentGradeLevel | undefined) ?? "ALL",
    selectedPathId: profile?.selectedLearningPathId ?? null,
    pathProgressByPathId: new Map(pathProgressRows.map((row: any) => [row.pathId, row] as const)),
    topicProgressByTopicId: new Map(
      topicProgressRows.map((row: any) => [
        row.topicId,
        {
          starsEarned: row.starsEarned,
          isCompleted: row.isCompleted,
          isUnlocked: row.isUnlocked,
          lastPlayedAt: row.lastPlayedAt ?? null,
        },
      ] as const)
    ),
  } satisfies LearnerContext;
}

export const listLearnerLearningPaths = query({
  args: {
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);
    const [paths, levels, topics, puzzleSets, puzzleSetProgress, levelProgressRows] = await Promise.all([
      ctx.db.query("learningPaths").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("topics").collect(),
      ctx.db.query("puzzleSets").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      learner?.mode === "signed_in"
        ? ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestPuzzleSetProgress")
              .withIndex("by_deviceId", (q) => q.eq("deviceId", learner.deviceId))
              .collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db.query("levelProgress").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : learner?.mode === "guest"
          ? ctx.db.query("guestLevelProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", learner.deviceId)).collect()
          : Promise.resolve([])
    ]);

    const levelByPath = new Map<string, Array<(typeof levels)[number]>>();
    for (const level of levels) {
      const list = levelByPath.get(level.pathId) ?? [];
      list.push(level);
      levelByPath.set(level.pathId, list);
    }
    for (const levelList of levelByPath.values()) {
      levelList.sort((a, b) => a.levelOrder - b.levelOrder);
    }

    const topicsByLevel = new Map<string, Array<(typeof topics)[number]>>();
    for (const topic of topics) {
      if (!topic.levelId) continue;
      const list = topicsByLevel.get(topic.levelId) ?? [];
      list.push(topic);
      topicsByLevel.set(topic.levelId, list);
    }
    for (const topicList of topicsByLevel.values()) {
      topicList.sort(
        (a, b) => (a.topicOrder ?? Number.MAX_SAFE_INTEGER) - (b.topicOrder ?? Number.MAX_SAFE_INTEGER)
      );
    }

    const puzzleSetsByLevel = new Map<string, Array<(typeof puzzleSets)[number]>>();
    for (const puzzleSet of puzzleSets) {
      const list = puzzleSetsByLevel.get(puzzleSet.levelId) ?? [];
      list.push(puzzleSet);
      puzzleSetsByLevel.set(puzzleSet.levelId, list);
    }
    for (const levelSets of puzzleSetsByLevel.values()) {
      levelSets.sort((a, b) => a.setOrder - b.setOrder || a.updatedAt - b.updatedAt);
    }

    const pathProgressByPathId = learner?.pathProgressByPathId ?? new Map();
    const levelProgressById = new Map(levelProgressRows.map((row) => [row.levelId, row] as const));
    const completedSetIds = new Set(
      puzzleSetProgress.filter((row) => row.state === "completed").map((row) => row.puzzleSetId)
    );

    return paths
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((path) => {
        let priorLevelUnlockedByStars = true;
        const pathLevels = (levelByPath.get(path._id) ?? []).map((level) => {
          const levelTopics = (topicsByLevel.get(level._id) ?? []).map((topic) => ({
            _id: topic._id,
            name: topic.name,
            subject: topic.subject,
            color: topic.color,
            icon: topic.icon,
            topicOrder: topic.topicOrder ?? null,
            isLocked: false,
            progress: null,
            puzzleSets: []
          }));
          const levelSets = puzzleSetsByLevel.get(level._id) ?? [];
          const levelCompleted =
            levelSets.length > 0 && levelSets.every((set) => completedSetIds.has(set._id));
          const levelProgress = levelProgressById.get(level._id) ?? null;
          const isLocked = !priorLevelUnlockedByStars;
          priorLevelUnlockedByStars = (levelProgress?.bestStarsEarned ?? 0) >= 3;

          return {
            _id: level._id,
            name: level.name,
            levelOrder: level.levelOrder,
            legacyGradeLevel: level.legacyGradeLevel,
            mapIcon: level.mapIcon ?? null,
            isLocked,
            isCompleted: levelCompleted,
            progress: levelProgress
              ? {
                  bestStarsEarned: levelProgress.bestStarsEarned,
                  lastStarsEarned: levelProgress.lastStarsEarned,
                }
              : null,
            topics: levelTopics
          };
        });

        return {
          _id: path._id,
          name: path.name,
          description: path.description ?? null,
          icon: path.icon,
          sceneImageUrl: path.sceneImageUrl ?? null,
          displayOrder: path.displayOrder,
          progress: pathProgressByPathId.get(path._id)
            ? {
                currentLevelId: pathProgressByPathId.get(path._id)!.currentLevelId,
                isActive: pathProgressByPathId.get(path._id)!.isActive,
                startedAt: pathProgressByPathId.get(path._id)!.startedAt
              }
            : null,
          isSelected: learner?.selectedPathId === path._id,
          levels: pathLevels
        };
      });
  }
});

export const listLearningPathsForStudent = listLearnerLearningPaths;

export const listLearnerTopicsForLevel = query({
  args: {
    levelId: v.id("levels"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const topics = await ctx.db
      .query("topics")
      .withIndex("by_levelId", (q) => q.eq("levelId", args.levelId))
      .collect();

    return topics
      .sort((a, b) => (a.topicOrder ?? Number.MAX_SAFE_INTEGER) - (b.topicOrder ?? Number.MAX_SAFE_INTEGER))
      .map((topic) => ({
        _id: topic._id,
        name: topic.name,
        subject: topic.subject,
        color: topic.color,
        icon: topic.icon,
        topicOrder: topic.topicOrder ?? null,
        isLocked: false,
        progress: null,
        puzzleSets: []
      }));
  }
});

export const listLearnerPuzzleSetsForLevel = query({
  args: {
    levelId: v.id("levels"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);
    const [puzzleSets, puzzles, attempts, puzzleSetProgress, levelProgress] = await Promise.all([
      ctx.db.query("puzzleSets").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).collect(),
      ctx.db.query("puzzles").collect(),
      learner?.mode === "signed_in"
        ? ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db
            .query("puzzleSetProgress")
            .withIndex("by_userId", (q) => q.eq("userId", learner.userId))
            .collect()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestPuzzleSetProgress")
              .withIndex("by_deviceId", (q) => q.eq("deviceId", learner.deviceId))
              .collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db
            .query("levelProgress")
            .withIndex("by_userId_levelId", (q) => q.eq("userId", learner.userId).eq("levelId", args.levelId))
            .unique()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestLevelProgress")
              .withIndex("by_deviceId_levelId", (q) => q.eq("deviceId", learner.deviceId).eq("levelId", args.levelId))
              .unique()
          : Promise.resolve(null),
    ]);

    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const progressBySet = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));
    const puzzleCountBySet = getPuzzleCountBySet(puzzles);

    const orderedSets = puzzleSets
      .filter((set) => set.isPublished)
      .sort((left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt)
      .map((set) => {
        const attemptSummary = attemptSummaryBySet.get(set._id) ?? null;
        const progress = progressBySet.get(set._id) ?? null;
        return {
          _id: set._id,
          title: set.title,
          description: set.description ?? null,
          difficulty: set.difficulty,
          gradeLevel: set.gradeLevel,
          puzzleType: set.puzzleType ?? "mixed",
          puzzleCount: puzzleCountBySet.get(set._id) ?? 0,
          isCompleted: progress?.state === "completed" || attemptSummary !== null,
          isInProgress: progress?.state === "in_progress",
          starCount: progress?.starCount ?? 0,
          setOrder: set.setOrder,
          subject: set.subject,
          updatedAt: set.updatedAt
        };
      });

    const isReplayUnlocked =
      (levelProgress?.bestStarsEarned ?? 0) > 0 || (levelProgress?.lastStarsEarned ?? 0) > 0;
    if (isReplayUnlocked) {
      return orderedSets.map((set) => ({
        ...set,
        isUnlocked: true,
      }));
    }

    const firstIncompleteIndex = orderedSets.findIndex((set) => !set.isCompleted);
    return orderedSets.map((set, index) => ({
      ...set,
      isUnlocked: firstIncompleteIndex === -1 ? true : index <= firstIncompleteIndex,
    }));
  }
});

function compareLearnerLessonsForLevel(
  left: { _id: string; updatedAt: number; topic: { subject: "MATH" | "VALUES"; topicOrder: number | null } },
  right: { _id: string; updatedAt: number; topic: { subject: "MATH" | "VALUES"; topicOrder: number | null } }
) {
  const leftSubjectRank = left.topic.subject === "MATH" ? 0 : 1;
  const rightSubjectRank = right.topic.subject === "MATH" ? 0 : 1;
  if (leftSubjectRank !== rightSubjectRank) {
    return leftSubjectRank - rightSubjectRank;
  }

  const leftOrder = left.topic.topicOrder ?? Number.MAX_SAFE_INTEGER;
  const rightOrder = right.topic.topicOrder ?? Number.MAX_SAFE_INTEGER;
  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  if (left.updatedAt !== right.updatedAt) {
    return right.updatedAt - left.updatedAt;
  }

  return String(left._id).localeCompare(String(right._id));
}

export const listLearnerLessonsForLevel = query({
  args: {
    levelId: v.id("levels"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);
    const [lessons, allTopics, lessonAttempts, lessonProgress] = await Promise.all([
      ctx.db.query("lessons").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).collect(),
      ctx.db.query("topics").collect(),
      learner?.mode === "signed_in"
        ? ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestLessonProgress")
              .withIndex("by_deviceId", (q) => q.eq("deviceId", learner.deviceId))
              .collect()
          : Promise.resolve([]),
    ]);

    const lessonTopicIds = new Set(lessons.map((lesson) => lesson.topicId));
    const topicById = new Map(
      allTopics
        .filter((topic) => lessonTopicIds.has(topic._id))
        .map((topic) => [topic._id, topic] as const)
    );
    const lessonStatusById = buildBestLessonStatusMap(lessonAttempts);
    const lessonProgressById = new Map(lessonProgress.map((item) => [item.lessonId, item] as const));

    const orderedLessons = lessons
      .filter((lesson) => lesson.isPublished)
      .map((lesson) => {
        const topic = topicById.get(lesson.topicId);
        if (!topic) {
          return null;
        }
        return { lesson, topic };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((left, right) =>
        compareLearnerLessonsForLevel(
          {
            _id: String(left.lesson._id),
            updatedAt: left.lesson.updatedAt,
            topic: {
              subject: left.topic.subject,
              topicOrder: left.topic.topicOrder ?? null
            }
          },
          {
            _id: String(right.lesson._id),
            updatedAt: right.lesson.updatedAt,
            topic: {
              subject: right.topic.subject,
              topicOrder: right.topic.topicOrder ?? null
            }
          }
        )
      );

    return orderedLessons.map(({ lesson, topic }, index) => {
      const safeContent = normalizeLessonContent(lesson.content);
      const statusSummary = lessonStatusById.get(lesson._id) ?? null;
      const persistedProgress = lessonProgressById.get(lesson._id) ?? null;
      const bestStatusOrNotStarted: LessonStatusOrNotStarted =
        persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? "not_started";
      const isInProgress = persistedProgress?.state === "in_progress";
      const isCompleted =
        persistedProgress?.state === "completed" || bestStatusOrNotStarted === "all_correct";
      const starCount = getLessonStarCount({
        status: bestStatusOrNotStarted,
        bestCorrectAnswers:
          persistedProgress?.bestCorrectAnswers ?? statusSummary?.bestCorrectAnswers ?? 0,
        bestTotalQuestions:
          persistedProgress?.bestTotalQuestions ?? statusSummary?.bestTotalQuestions ?? 0
      });

      return {
        _id: lesson._id,
        title: lesson.title,
        subject: topic.subject,
        difficulty: lesson.difficulty,
        gradeLevel: lesson.gradeLevel,
        lessonOrder: index + 1,
        hasVideo: isNonEmptyString(safeContent.videoUrl),
        conceptTitle: safeContent.conceptTitle,
        conceptBodyPreview: safeContent.conceptBody.slice(0, 160),
        exampleCount: safeContent.examples.length,
        questionCount: safeContent.practiceQuestions.length,
        bestStatus: persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? null,
        bestStatusOrNotStarted,
        starCount: persistedProgress?.starCount ?? starCount,
        attemptCount: persistedProgress?.attemptCount ?? statusSummary?.attemptCount ?? 0,
        lastCompletedAt:
          persistedProgress?.lastCompletedAt ?? statusSummary?.lastCompletedAt ?? null,
        isCompleted,
        isInProgress: Boolean(isInProgress),
        nudge: isInProgress
          ? "Continue this lesson"
          : bestStatusOrNotStarted === "not_started"
            ? "Start this lesson"
            : bestStatusOrNotStarted === "all_correct"
              ? "Great job! Review anytime"
              : "Continue this lesson",
        updatedAt: lesson.updatedAt
      };
    });
  }
});

export const listLearnerPuzzleSetsForTopicLevel = query({
  args: {
    topicId: v.id("topics"),
    levelId: v.id("levels"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);
    const [topic, puzzleSets, puzzles, attempts, puzzleSetProgress, levelProgress] = await Promise.all([
      ctx.db.get(args.topicId),
      ctx.db.query("puzzleSets").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).collect(),
      ctx.db.query("puzzles").collect(),
      learner?.mode === "signed_in"
        ? ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestPuzzleSetProgress")
              .withIndex("by_deviceId", (q) => q.eq("deviceId", learner.deviceId))
              .collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db
            .query("levelProgress")
            .withIndex("by_userId_levelId", (q) => q.eq("userId", learner.userId).eq("levelId", args.levelId))
            .unique()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestLevelProgress")
              .withIndex("by_deviceId_levelId", (q) => q.eq("deviceId", learner.deviceId).eq("levelId", args.levelId))
              .unique()
          : Promise.resolve(null)
    ]);

    if (!topic || topic.levelId !== args.levelId) {
      return [];
    }

    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const progressBySet = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));
    const puzzleCountBySet = getPuzzleCountBySet(puzzles);
    const allowedSetIds = new Set(
      puzzleSets
        .filter((set) => (set as any).topicId === args.topicId)
        .map((set) => set._id)
    );

    const orderedSets = puzzleSets
      .filter((set) => set.isPublished && allowedSetIds.has(set._id))
      .sort((left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt)
      .map((set) => {
        const attemptSummary = attemptSummaryBySet.get(set._id) ?? null;
        const progress = progressBySet.get(set._id) ?? null;
        return {
          _id: set._id,
          title: set.title,
          description: set.description ?? null,
          difficulty: set.difficulty,
          gradeLevel: set.gradeLevel,
          puzzleType: set.puzzleType ?? "mixed",
          puzzleCount: puzzleCountBySet.get(set._id) ?? 0,
          isCompleted: progress?.state === "completed" || attemptSummary !== null,
          isInProgress: progress?.state === "in_progress",
          setOrder: set.setOrder,
          subject: set.subject,
          updatedAt: set.updatedAt
        };
      });

    const isReplayUnlocked =
      (levelProgress?.bestStarsEarned ?? 0) > 0 || (levelProgress?.lastStarsEarned ?? 0) > 0;
    if (isReplayUnlocked) {
      return orderedSets.map((set) => ({
        ...set,
        isUnlocked: true,
      }));
    }

    const firstIncompleteIndex = orderedSets.findIndex((set) => !set.isCompleted);
    return orderedSets.map((set, index) => ({
      ...set,
      isUnlocked: firstIncompleteIndex === -1 ? true : index <= firstIncompleteIndex,
    }));
  }
});

export const getStudentProgressSummary = query({
  args: {},
  handler: async (ctx) => {
    const { profile, userId } = await requireStudentProfile(ctx);
    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    const [topics, levels, puzzleSets, lessons, attempts, lessonAttempts, lessonProgress, puzzleSetProgress, snapshot] = await Promise.all([
      ctx.db.query("topics").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("puzzleSets").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("lessons").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db
        .query("studentProgressSnapshots")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique()
    ]);

    const topicById = new Map(topics.map((topic) => [topic._id, topic] as const));
    const levelById = new Map(levels.map((level) => [level._id, level] as const));
    const availablePuzzleSets = puzzleSets.filter(
      (set) => activeGrade === "ALL" || set.gradeLevel === activeGrade
    );
    const availableLessons = lessons.filter(
      (lesson) =>
        topicById.has(lesson.topicId) && (activeGrade === "ALL" || lesson.gradeLevel === activeGrade)
    );

    const availablePuzzleSetIds = new Set(availablePuzzleSets.map((set) => set._id));
    const availableLessonIds = new Set(availableLessons.map((lesson) => lesson._id));
    const filteredAttempts = attempts.filter((attempt) => availablePuzzleSetIds.has(attempt.puzzleSetId));
    const filteredLessonAttempts = lessonAttempts.filter((attempt) =>
      availableLessonIds.has(attempt.lessonId)
    );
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
    const completedLessonIds = new Set(
      filteredLessonProgress.filter((item) => item.state === "completed").map((item) => item.lessonId)
    );
    const completedPuzzleSetIds = new Set(
      filteredPuzzleProgress.filter((item) => item.state === "completed").map((item) => item.puzzleSetId)
    );
    const completedLessonCount = completedLessonIds.size;
    const completedPuzzleSetCount = completedPuzzleSetIds.size;
    const inProgressLessonCount = waitingContent.unfinishedLessonCount;
    const inProgressPuzzleSetCount = waitingContent.unfinishedPuzzleSetCount;
    const starsTotal =
      filteredLessonProgress.reduce((sum, item) => sum + item.starCount, 0) +
      filteredPuzzleProgress.reduce((sum, item) => sum + item.starCount, 0);
    const overallStarsTotal =
      lessonProgress.reduce((sum, item) => sum + item.starCount, 0) +
      puzzleSetProgress.reduce((sum, item) => sum + item.starCount, 0);

    const week = getCurrentWeekActivity([
      ...filteredAttempts.map((attempt) => attempt.completedAt),
      ...filteredLessonAttempts.map((attempt) => attempt.completedAt)
    ]);
    const overallWeek = getCurrentWeekActivity([
      ...attempts.map((attempt) => attempt.completedAt),
      ...lessonAttempts.map((attempt) => attempt.completedAt)
    ]);

    const weeklyStreakCount = week.activeCount;
    const overallWeeklyStreakCount = overallWeek.activeCount;
    // Fire reflects weekly active-day streak, not content volume in a single day.
    const fireTotal = weeklyStreakCount;
    const overallFireTotal = overallWeeklyStreakCount;
    const persistedCompletedLessonCount = snapshot?.completedLessonCount ?? completedLessonCount;
    const persistedCompletedPuzzleSetCount = snapshot?.completedPuzzleSetCount ?? completedPuzzleSetCount;
    const persistedCompletedContentCount =
      snapshot?.completedContentCount ?? persistedCompletedLessonCount + persistedCompletedPuzzleSetCount;
    const persistedTotalContentCount =
      snapshot?.totalContentCount ?? availableLessons.length + availablePuzzleSets.length;
    const persistedOverallProgressPercent =
      snapshot?.overallProgressPercent ??
      (persistedTotalContentCount > 0
        ? Math.round((persistedCompletedContentCount / persistedTotalContentCount) * 100)
        : 0);

    const subjectSummaries = buildSubjectSummaries({
      availableLessons,
      availablePuzzleSets,
      completedLessonIds,
      completedPuzzleSetIds,
      topicById
    });

    return {
      learnerName: profile.displayName?.trim() || null,
      activeGrade,
      starsTotal: snapshot?.starsTotal ?? starsTotal,
      fireTotal,
      overallStarsTotal,
      overallFireTotal,
      overallWeeklyStreakCount,
      overallWeeklyActivity: overallWeek.days,
      fireBreakdown: {
        weeklyStreakDays: weeklyStreakCount,
        completedLessons: persistedCompletedLessonCount,
        completedPuzzleSets: persistedCompletedPuzzleSetCount
      },
      weeklyStreakCount,
      weeklyActivity: week.days,
      completedLessonCount: persistedCompletedLessonCount,
      completedPuzzleSetCount: persistedCompletedPuzzleSetCount,
      inProgressLessonCount: snapshot?.inProgressLessonCount ?? inProgressLessonCount,
      inProgressPuzzleSetCount: snapshot?.inProgressPuzzleSetCount ?? inProgressPuzzleSetCount,
      overallProgressPercent: persistedOverallProgressPercent,
      totalContentCount: persistedTotalContentCount,
      completedContentCount: persistedCompletedContentCount,
      motivationState: resolveMotivationState({
        weeklyStreakCount,
        fireTotal,
        completedContentCount: persistedCompletedContentCount
      }),
      subjectSummaries
    };
  }
});

export const getOverallStatsByGradeForStudent = query({
  args: {},
  handler: async (ctx) => {
    const { profile, userId } = await requireStudentProfile(ctx);

    const [topics, puzzleSets, lessons, attempts, lessonAttempts, lessonProgress, puzzleSetProgress] =
      await Promise.all([
        ctx.db.query("topics").collect(),
        ctx.db.query("puzzleSets").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
        ctx.db.query("lessons").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
        ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect()
      ]);

    const topicById = new Map(topics.map((topic) => [topic._id, topic] as const));
    const availablePuzzleSets = puzzleSets;
    const availableLessons = lessons.filter((lesson) => topicById.has(lesson.topicId));

    const lessonStatusById = buildBestLessonStatusMap(lessonAttempts);
    const lessonProgressById = new Map(lessonProgress.map((item) => [item.lessonId, item] as const));
    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const puzzleProgressBySet = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));

    const overallCounts = createGradeStatusCounts();
    const byGradeCounts = new Map<ContentGradeLevel, GradeStatusCounts>();
    for (const gradeLevel of CONTENT_GRADE_LEVELS) {
      byGradeCounts.set(gradeLevel, createGradeStatusCounts());
    }

    for (const lesson of availableLessons) {
      const fallbackStatus: LessonStatusOrNotStarted =
        lessonStatusById.get(lesson._id)?.bestStatus ?? "not_started";
      const persistedProgress = lessonProgressById.get(lesson._id);
      const effectiveStatus = mapProgressToReminderStatus(persistedProgress?.state, fallbackStatus);
      const status: ContentStatusKey =
        persistedProgress?.state === "completed" || fallbackStatus === "all_correct"
          ? "completed"
          : effectiveStatus === "read_only" || effectiveStatus === "some_correct"
            ? "in_progress"
            : "new";

      incrementStatusCount(overallCounts.lessons, status);
      const gradeCounts = byGradeCounts.get(lesson.gradeLevel);
      if (gradeCounts) {
        incrementStatusCount(gradeCounts.lessons, status);
      }
    }

    for (const set of availablePuzzleSets) {
      const attemptSummary = attemptSummaryBySet.get(set._id);
      const progress = puzzleProgressBySet.get(set._id);
      const status: ContentStatusKey =
        progress?.state === "completed" || attemptSummary !== undefined
          ? "completed"
          : progress?.state === "in_progress"
            ? "in_progress"
            : "new";

      incrementStatusCount(overallCounts.puzzleSets, status);
      const gradeCounts = byGradeCounts.get(set.gradeLevel);
      if (gradeCounts) {
        incrementStatusCount(gradeCounts.puzzleSets, status);
      }
    }

    const byGrade = CONTENT_GRADE_LEVELS.map((gradeLevel) => ({
      gradeLevel,
      ...summarizeGradeStatus(byGradeCounts.get(gradeLevel) ?? createGradeStatusCounts())
    }));

    return {
      learnerName: profile.displayName?.trim() || null,
      activeGrade: profile.gradeLevel as StudentGradeLevel,
      overall: summarizeGradeStatus(overallCounts),
      byGrade
    };
  }
});

export const listTopicsForStudent = query({
  args: {
    subject
  },
  handler: async (ctx, args) => {
    const { profile, userId } = await requireStudentProfile(ctx);

    const [topics, puzzleSets, puzzles, lessons, lessonAttempts, lessonProgress, attempts, puzzleSetProgress] = await Promise.all([
      ctx.db
        .query("topics")
        .withIndex("by_subject", (q) => q.eq("subject", args.subject))
        .collect(),
      ctx.db.query("puzzleSets").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("puzzles").collect(),
      ctx.db.query("lessons").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect()
    ]);

    const topicIds = new Set(topics.map((topic) => topic._id));
    const puzzleCountBySet = getPuzzleCountBySet(puzzles);
    const puzzleTypesBySet = getPuzzleTypesBySet(puzzles);
    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const puzzleProgressBySet = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));
    const lessonStatusById = buildBestLessonStatusMap(lessonAttempts);
    const lessonProgressById = new Map(lessonProgress.map((item) => [item.lessonId, item] as const));
    const puzzleCountByTopic = new Map<string, Record<StudentGradeLevel, number>>();
    const lessonCountByTopic = new Map<string, Record<StudentGradeLevel, number>>();
    const puzzleSetCountByTopic = new Map<string, Record<StudentGradeLevel, number>>();
    const completedPuzzleSetCountByTopic = new Map<string, Record<StudentGradeLevel, number>>();
    const completedLessonCountByTopic = new Map<string, Record<StudentGradeLevel, number>>();

    for (const topic of topics) {
      puzzleCountByTopic.set(topic._id, createEmptyPuzzleCountByGrade());
      lessonCountByTopic.set(topic._id, createEmptyPuzzleCountByGrade());
      puzzleSetCountByTopic.set(topic._id, createEmptyPuzzleCountByGrade());
      completedPuzzleSetCountByTopic.set(topic._id, createEmptyPuzzleCountByGrade());
      completedLessonCountByTopic.set(topic._id, createEmptyPuzzleCountByGrade());
    }

    // Puzzle sets are no longer grouped under topics. Topic cards now represent lesson-only progress.

    for (const lesson of lessons) {
      if (!topicIds.has(lesson.topicId)) {
        continue;
      }

      const current = lessonCountByTopic.get(lesson.topicId) ?? createEmptyPuzzleCountByGrade();
      current[lesson.gradeLevel] += 1;
      current.ALL += 1;
      lessonCountByTopic.set(lesson.topicId, current);

      const statusSummary = lessonStatusById.get(lesson._id) ?? null;
      const persistedProgress = lessonProgressById.get(lesson._id) ?? null;
      const bestStatusOrNotStarted: LessonStatusOrNotStarted =
        persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? "not_started";
      if (bestStatusOrNotStarted === "all_correct") {
        const completed = completedLessonCountByTopic.get(lesson.topicId) ?? createEmptyPuzzleCountByGrade();
        completed[lesson.gradeLevel] += 1;
        completed.ALL += 1;
        completedLessonCountByTopic.set(lesson.topicId, completed);
      }
    }

    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    return topics
      .sort((left, right) => left.name.localeCompare(right.name))
      .filter((topic) => {
        const lessonCounts = lessonCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade();
        const puzzleSetCounts = puzzleSetCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade();
        if (activeGrade === "ALL") {
          return puzzleSetCounts.ALL > 0 || lessonCounts.ALL > 0;
        }
        return puzzleSetCounts[activeGrade] > 0 || lessonCounts[activeGrade] > 0;
      })
      .map((topic) => ({
        _id: topic._id,
        name: topic.name,
        color: topic.color,
        icon: topic.icon,
        subject: topic.subject,
        puzzleCountByGrade: puzzleCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade(),
        lessonCount:
          (lessonCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade())[activeGrade] ?? 0,
        completedLessons:
          (completedLessonCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade())[activeGrade] ?? 0,
        completedPuzzleSetCount:
          (completedPuzzleSetCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade())[activeGrade] ?? 0,
        puzzleSetCount:
          (puzzleSetCountByTopic.get(topic._id) ?? createEmptyPuzzleCountByGrade())[activeGrade] ?? 0
      }));
  }
});

export const listPublishedPuzzleSetsForStudent = query({
  args: {
    subject,
    topicId: v.id("topics")
  },
  handler: async (ctx, args) => {
    const { profile, userId } = await requireStudentProfile(ctx);

    const [topic, puzzleSets, puzzles, attempts, puzzleProgress] = await Promise.all([
      ctx.db.get(args.topicId),
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("puzzles").collect(),
      ctx.db
        .query("attempts")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .collect(),
      ctx.db
        .query("puzzleSetProgress")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .collect()
    ]);

    if (!topic || topic.subject !== args.subject) {
      return [];
    }

    const puzzleTypesBySet = getPuzzleTypesBySet(puzzles);
    const puzzleCountBySet = getPuzzleCountBySet(puzzles);
    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const progressBySet = new Map(puzzleProgress.map((item) => [item.puzzleSetId, item] as const));

    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    return puzzleSets
      .filter((set) => set.isPublished)
      .filter((set) => set.levelId === topic.levelId)
      .filter((set) => set.subject === args.subject)
      .filter((set) => activeGrade === "ALL" || set.gradeLevel === activeGrade)
      .sort((left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt)
      .map((set) => {
        const type = resolvePuzzleSetType(set.puzzleType, puzzleTypesBySet.get(set._id) ?? []);
        const attemptSummary = attemptSummaryBySet.get(set._id) ?? null;
        const progress = progressBySet.get(set._id) ?? null;
        const isCompleted = progress?.state === "completed" || attemptSummary !== null;
        const isInProgress = progress?.state === "in_progress";
        return {
          _id: set._id,
          title: set.title,
          description: set.description ?? null,
          difficulty: set.difficulty,
          gradeLevel: set.gradeLevel,
          totalTimeLimit: set.totalTimeLimit ?? null,
          puzzleCount: puzzleCountBySet.get(set._id) ?? 0,
          puzzleType: type ?? "mixed",
          setOrder: set.setOrder,
          subject: set.subject,
          isCompleted,
          isInProgress: Boolean(isInProgress),
          attemptCount: attemptSummary?.attemptCount ?? progress?.attemptCount ?? 0,
          bestScore: attemptSummary?.bestScore ?? progress?.bestScore ?? null,
          bestPerformanceTier:
            attemptSummary?.bestPerformanceTier ?? progress?.bestPerformanceTier ?? null,
          lastCompletedAt: attemptSummary?.lastCompletedAt ?? progress?.lastCompletedAt ?? null
        };
      });
  }
});

async function resolveLearnerActiveGrade(ctx: any, learner: LearnerContext | null): Promise<StudentGradeLevel> {
  if (learner?.mode === "signed_in") {
    const profile = await ctx.db
      .query("studentProfiles")
      .withIndex("by_userId", (q: any) => q.eq("userId", learner.userId))
      .unique();
    return (profile?.gradeLevel as StudentGradeLevel) ?? "ALL";
  }

  if (learner?.mode === "guest") {
    const profile = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q: any) => q.eq("deviceId", learner.deviceId))
      .unique();
    return (profile?.gradeLevel as StudentGradeLevel) ?? "ALL";
  }

  return "ALL";
}

async function buildLearnerPuzzleSetForPlayPayload(
  ctx: any,
  {
    learner,
    puzzleSetId,
  }: {
    learner: LearnerContext | null;
    puzzleSetId: Id<"puzzleSets">;
  }
): Promise<any> {
  const puzzleSet = await ctx.db.get(puzzleSetId);
  if (!puzzleSet || !puzzleSet.isPublished) {
    return null;
  }

  const [level, puzzles, attempts, puzzleProgress] = await Promise.all([
    ctx.db.get(puzzleSet.levelId),
    ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q: any) => q.eq("puzzleSetId", puzzleSetId))
      .collect(),
    learner?.mode === "signed_in"
      ? ctx.db
          .query("attempts")
          .withIndex("by_userId_puzzleSetId", (q: any) =>
            q.eq("userId", learner.userId).eq("puzzleSetId", puzzleSetId)
          )
          .collect()
      : Promise.resolve([]),
    learner?.mode === "signed_in"
      ? ctx.db
          .query("puzzleSetProgress")
          .withIndex("by_userId_puzzleSetId", (q: any) =>
            q.eq("userId", learner.userId).eq("puzzleSetId", puzzleSetId)
          )
          .unique()
      : Promise.resolve(null),
  ]);

  if (!level) {
    return null;
  }

  const ordered = puzzles.sort((left: any, right: any) => left.order - right.order);
  const normalizedPuzzles = ordered.map((puzzle: any) => {
    if (puzzle.type === "image-multichoice") {
      const data = parseImageMultiChoiceData(puzzle.data);
      return {
        _id: puzzle._id,
        order: puzzle.order,
        points: puzzle.points,
        timeLimit: puzzle.timeLimit ?? null,
        type: puzzle.type as string,
        data: {
          question: data.question,
          label: data.label,
          imageUrl: data.imageUrl,
          correctChoiceId: data.correctChoiceId,
          choices: data.choices.map((choice) => ({
            id: choice.id,
            text: choice.text
          }))
        }
      };
    }

    if (puzzle.type === "pattern-puzzle") {
      const data = parsePatternPuzzleData(puzzle.data);
      return {
        _id: puzzle._id,
        order: puzzle.order,
        points: puzzle.points,
        timeLimit: puzzle.timeLimit ?? null,
        type: puzzle.type as string,
        data
      };
    }

    if (puzzle.type === "image-arithmetic") {
      const data = parseImageArithmeticData(puzzle.data);
      return {
        _id: puzzle._id,
        order: puzzle.order,
        points: puzzle.points,
        timeLimit: puzzle.timeLimit ?? null,
        type: puzzle.type as string,
        data
      };
    }

    return {
      _id: puzzle._id,
      order: puzzle.order,
      points: puzzle.points,
      timeLimit: puzzle.timeLimit ?? null,
      type: puzzle.type as string,
      data: puzzle.data as Record<string, unknown>
    };
  });

  const bestAttempt = pickBestAttemptForPuzzleSet(attempts);
  const bestRun =
    bestAttempt
      ? getBestRunSummary(bestAttempt)
      : getBestRunFallbackFromProgress({
          puzzleProgress,
          totalQuestions: normalizedPuzzles.length
        });

  const puzzleIds = normalizedPuzzles.map((puzzle: any) => puzzle._id as Id<"puzzles">);
  const [pointsRows, levelProgress] = await Promise.all([
    learner?.mode === "signed_in"
      ? ctx.db
          .query("puzzlePointEarnings")
          .withIndex("by_userId", (q: any) => q.eq("userId", learner.userId))
          .collect()
      : learner?.mode === "guest"
        ? ctx.db
            .query("guestPuzzlePointEarnings")
            .withIndex("by_deviceId", (q: any) => q.eq("deviceId", learner.deviceId))
            .collect()
        : Promise.resolve([]),
    learner?.mode === "signed_in"
      ? ctx.db
          .query("levelProgress")
          .withIndex("by_userId_levelId", (q: any) => q.eq("userId", learner.userId).eq("levelId", level._id))
          .unique()
      : learner?.mode === "guest"
        ? ctx.db
            .query("guestLevelProgress")
            .withIndex("by_deviceId_levelId", (q: any) =>
              q.eq("deviceId", learner.deviceId).eq("levelId", level._id)
            )
            .unique()
        : Promise.resolve(null),
  ]);
  const pointsBankTotal = pointsRows.reduce((sum: number, row: any) => sum + (row.points ?? 0), 0);
  const earnedPuzzleIds = pointsRows
    .map((row: any) => row.puzzleId)
    .filter((puzzleId: Id<"puzzles">) => puzzleIds.includes(puzzleId));

  return {
    _id: puzzleSet._id,
    title: puzzleSet.title,
    description: puzzleSet.description ?? null,
    subject: puzzleSet.subject,
    difficulty: puzzleSet.difficulty,
    gradeLevel: puzzleSet.gradeLevel,
    puzzleType: puzzleSet.puzzleType ?? "mixed",
    setOrder: puzzleSet.setOrder,
    totalTimeLimit: puzzleSet.totalTimeLimit ?? null,
    level: {
      _id: level._id,
      name: level.name,
      levelOrder: level.levelOrder,
      legacyGradeLevel: level.legacyGradeLevel,
      bestStarsEarned: levelProgress?.bestStarsEarned ?? 0,
      lastStarsEarned: levelProgress?.lastStarsEarned ?? 0,
    },
    puzzles: normalizedPuzzles,
    bestRun,
    pointsBankTotal,
    earnedPuzzleIds,
  };
}

export const getLearnerPuzzleSetForPlay = query({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args): Promise<any> => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);
    return buildLearnerPuzzleSetForPlayPayload(ctx, {
      learner,
      puzzleSetId: args.puzzleSetId,
    });
  }
});

export const getLearnerNextPuzzleSetForLevel = query({
  args: {
    levelId: v.id("levels"),
    deviceId: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<any> => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);

    const [puzzleSets, attempts, puzzleSetProgress] = await Promise.all([
      ctx.db.query("puzzleSets").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).collect(),
      learner?.mode === "signed_in"
        ? ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", learner.userId)).collect()
        : Promise.resolve([]),
      learner?.mode === "signed_in"
        ? ctx.db
            .query("puzzleSetProgress")
            .withIndex("by_userId", (q) => q.eq("userId", learner.userId))
            .collect()
        : learner?.mode === "guest"
          ? ctx.db
              .query("guestPuzzleSetProgress")
              .withIndex("by_deviceId", (q) => q.eq("deviceId", learner.deviceId))
              .collect()
          : Promise.resolve([]),
    ]);

    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const progressBySet = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));
    const orderedSets = puzzleSets
      .filter((set) => set.isPublished)
      .sort((left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt)
      .map((set) => ({
        id: set._id,
        isCompleted:
          (progressBySet.get(set._id)?.state === "completed") ||
          attemptSummaryBySet.has(set._id),
      }));

    const nextSet = orderedSets.find((set) => !set.isCompleted);
    if (!nextSet) {
      return null;
    }

    return buildLearnerPuzzleSetForPlayPayload(ctx, {
      learner,
      puzzleSetId: nextSet.id,
    });
  },
});

export const listPublishedPuzzleSetsForLevel = query({
  args: {
    levelId: v.id("levels"),
    subject
  },
  handler: async (ctx, args) => {
    const { profile, userId } = await requireStudentProfile(ctx);

    const [level, puzzleSets, puzzles, attempts, puzzleProgress] = await Promise.all([
      ctx.db.get(args.levelId),
      ctx.db.query("puzzleSets").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).collect(),
      ctx.db.query("puzzles").collect(),
      ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect()
    ]);

    if (!level) {
      return [];
    }

    const puzzleTypesBySet = getPuzzleTypesBySet(puzzles);
    const puzzleCountBySet = getPuzzleCountBySet(puzzles);
    const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
    const progressBySet = new Map(puzzleProgress.map((item) => [item.puzzleSetId, item] as const));
    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    return puzzleSets
      .filter((set) => set.isPublished && set.subject === args.subject)
      .filter((set) => activeGrade === "ALL" || set.gradeLevel === activeGrade)
      .sort((left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt)
      .map((set) => {
        const type = resolvePuzzleSetType(set.puzzleType, puzzleTypesBySet.get(set._id) ?? []);
        const attemptSummary = attemptSummaryBySet.get(set._id) ?? null;
        const progress = progressBySet.get(set._id) ?? null;
        const isCompleted = progress?.state === "completed" || attemptSummary !== null;
        const isInProgress = progress?.state === "in_progress";
        return {
          _id: set._id,
          title: set.title,
          description: set.description ?? null,
          difficulty: set.difficulty,
          gradeLevel: set.gradeLevel,
          totalTimeLimit: set.totalTimeLimit ?? null,
          puzzleCount: puzzleCountBySet.get(set._id) ?? 0,
          puzzleType: type ?? "mixed",
          setOrder: set.setOrder,
          subject: set.subject,
          isCompleted,
          isInProgress: Boolean(isInProgress),
          attemptCount: attemptSummary?.attemptCount ?? progress?.attemptCount ?? 0,
          bestScore: attemptSummary?.bestScore ?? progress?.bestScore ?? null,
          bestPerformanceTier:
            attemptSummary?.bestPerformanceTier ?? progress?.bestPerformanceTier ?? null,
          lastCompletedAt: attemptSummary?.lastCompletedAt ?? progress?.lastCompletedAt ?? null
        };
      });
  }
});

export const getPublishedPuzzleSetForPlay = getLearnerPuzzleSetForPlay;

export const getLearnerLessonForPlay = query({
  args: {
    lessonId: v.id("lessons"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const learner = await resolveLearnerContext(ctx, args.deviceId);
    const lesson = await ctx.db.get(args.lessonId);
    if (!lesson || !lesson.isPublished) {
      return null;
    }

    const topic = await ctx.db.get(lesson.topicId);
    if (!topic) {
      return null;
    }

    const levelId = lesson.levelId ?? topic.levelId ?? null;
    const level = levelId ? await ctx.db.get(levelId) : null;
    const safeContent = normalizeLessonContent(lesson.content);

    const [statusSummary, persistedProgress] =
      learner?.mode === "signed_in"
        ? await Promise.all([
            ctx.db
              .query("lessonAttempts")
              .withIndex("by_userId_lessonId", (q) => q.eq("userId", learner.userId).eq("lessonId", lesson._id))
              .collect()
              .then((attempts) => buildBestLessonStatusMap(attempts).get(lesson._id) ?? null),
            ctx.db
              .query("lessonProgress")
              .withIndex("by_userId_lessonId", (q) => q.eq("userId", learner.userId).eq("lessonId", lesson._id))
              .unique()
          ])
        : learner?.mode === "guest"
          ? await Promise.all([
              Promise.resolve(null),
              ctx.db
                .query("guestLessonProgress")
                .withIndex("by_deviceId_lessonId", (q) =>
                  q.eq("deviceId", learner.deviceId).eq("lessonId", lesson._id)
                )
                .unique()
            ])
          : [null, null];

    const bestStatusOrNotStarted: LessonStatusOrNotStarted =
      persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? "not_started";
    const starCount = getLessonStarCount({
      status: bestStatusOrNotStarted,
      bestCorrectAnswers:
        persistedProgress?.bestCorrectAnswers ?? statusSummary?.bestCorrectAnswers ?? 0,
      bestTotalQuestions:
        persistedProgress?.bestTotalQuestions ?? statusSummary?.bestTotalQuestions ?? 0
    });

    return {
      _id: lesson._id,
      topicId: lesson.topicId,
      title: lesson.title,
      subject: topic.subject,
      difficulty: lesson.difficulty,
      gradeLevel: lesson.gradeLevel,
      updatedAt: lesson.updatedAt,
      level: level
        ? {
            _id: level._id,
            name: level.name,
            levelOrder: level.levelOrder,
            legacyGradeLevel: level.legacyGradeLevel
          }
        : null,
      topic: {
        _id: topic._id,
        name: topic.name,
        subject: topic.subject,
        color: topic.color,
        icon: topic.icon
      },
      content: safeContent,
      questionCount: safeContent.practiceQuestions.length,
      exampleCount: safeContent.examples.length,
      hasVideo: isNonEmptyString(safeContent.videoUrl),
      bestStatus: persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? null,
      bestStatusOrNotStarted,
      starCount: persistedProgress?.starCount ?? starCount,
      attemptCount: persistedProgress?.attemptCount ?? statusSummary?.attemptCount ?? 0,
      lastCompletedAt: persistedProgress?.lastCompletedAt ?? statusSummary?.lastCompletedAt ?? null,
      isCompleted:
        persistedProgress?.state === "completed" || bestStatusOrNotStarted === "all_correct",
      isInProgress: persistedProgress?.state === "in_progress"
    };
  }
});

export const getPublishedLessonForPlay = getLearnerLessonForPlay;

export const listPublishedLessonsForStudent = query({
  args: {
    subject,
    topicId: v.id("topics")
  },
  handler: async (ctx, args) => {
    const { profile, userId } = await requireStudentProfile(ctx);
    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    const [topic, lessons, lessonAttempts, lessonProgress] = await Promise.all([
      ctx.db.get(args.topicId),
      ctx.db
        .query("lessons")
        .withIndex("by_topicId", (q) => q.eq("topicId", args.topicId))
        .collect(),
      ctx.db
        .query("lessonAttempts")
        .withIndex("by_userId_topicId", (q) => q.eq("userId", userId).eq("topicId", args.topicId))
        .collect(),
      ctx.db
        .query("lessonProgress")
        .withIndex("by_userId_topicId", (q) => q.eq("userId", userId).eq("topicId", args.topicId))
        .collect()
    ]);

    if (!topic || topic.subject !== args.subject) {
      return [];
    }

    const lessonStatusById = buildBestLessonStatusMap(lessonAttempts);
    const lessonProgressById = new Map(lessonProgress.map((item) => [item.lessonId, item] as const));

    return lessons
      .filter((lesson) => lesson.isPublished)
      .filter((lesson) => activeGrade === "ALL" || lesson.gradeLevel === activeGrade)
      .sort((left, right) => right.updatedAt - left.updatedAt)
      .map((lesson) => {
        const safeContent = normalizeLessonContent(lesson.content);
        const statusSummary = lessonStatusById.get(lesson._id) ?? null;
        const persistedProgress = lessonProgressById.get(lesson._id) ?? null;
        const bestStatusOrNotStarted: LessonStatusOrNotStarted =
          persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? "not_started";
        const isInProgress = persistedProgress?.state === "in_progress";
        const starCount = getLessonStarCount({
          status: bestStatusOrNotStarted,
          bestCorrectAnswers:
            persistedProgress?.bestCorrectAnswers ?? statusSummary?.bestCorrectAnswers ?? 0,
          bestTotalQuestions:
            persistedProgress?.bestTotalQuestions ?? statusSummary?.bestTotalQuestions ?? 0
        });

        return {
          _id: lesson._id,
          topicId: lesson.topicId,
          title: lesson.title,
          difficulty: lesson.difficulty,
          gradeLevel: lesson.gradeLevel,
          updatedAt: lesson.updatedAt,
          hasVideo: isNonEmptyString(safeContent.videoUrl),
          conceptTitle: safeContent.conceptTitle,
          conceptBodyPreview: safeContent.conceptBody.slice(0, 160),
          exampleCount: safeContent.examples.length,
          questionCount: safeContent.practiceQuestions.length,
          bestStatus: persistedProgress?.bestStatus ?? statusSummary?.bestStatus ?? null,
          bestStatusOrNotStarted,
          starCount: persistedProgress?.starCount ?? starCount,
          attemptCount: persistedProgress?.attemptCount ?? statusSummary?.attemptCount ?? 0,
          lastCompletedAt:
            persistedProgress?.lastCompletedAt ?? statusSummary?.lastCompletedAt ?? null,
          nudge: isInProgress
            ? "Continue this lesson"
            : bestStatusOrNotStarted === "not_started"
              ? "Start this lesson"
              : bestStatusOrNotStarted === "all_correct"
                ? "Great job! Review anytime"
                : "Continue this lesson"
        };
      });
  }
});

export const getPublishedLessonForStudent = query({
  args: {
    lessonId: v.id("lessons")
  },
  handler: async (ctx, args) => {
    const { profile } = await requireStudentProfile(ctx);
    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    const lesson = await ctx.db.get(args.lessonId);
    if (!lesson || !lesson.isPublished) {
      return null;
    }

    if (activeGrade !== "ALL" && lesson.gradeLevel !== activeGrade) {
      return null;
    }

    const topic = await ctx.db.get(lesson.topicId);
    if (!topic) {
      return null;
    }

    const content = normalizeLessonContent(lesson.content);

    return {
      _id: lesson._id,
      topicId: lesson.topicId,
      title: lesson.title,
      difficulty: lesson.difficulty,
      gradeLevel: lesson.gradeLevel,
      updatedAt: lesson.updatedAt,
      topic: {
        _id: topic._id,
        name: topic.name,
        subject: topic.subject,
        color: topic.color,
        icon: topic.icon
      },
      content,
      questionCount: content.practiceQuestions.length,
      exampleCount: content.examples.length,
      hasVideo: isNonEmptyString(content.videoUrl)
    };
  }
});

export const getLessonReminderSummary = query({
  args: {},
  handler: async (ctx) => {
    const { profile, userId } = await requireStudentProfile(ctx);
    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    const [lessons, topics, lessonAttempts, lessonProgress] = await Promise.all([
      ctx.db.query("lessons").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("topics").collect(),
      ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect()
    ]);

    const topicById = new Map(topics.map((topic) => [topic._id, topic] as const));
    const availableLessons = lessons
      .filter((lesson) => activeGrade === "ALL" || lesson.gradeLevel === activeGrade)
      .filter((lesson) => topicById.has(lesson.topicId));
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
      puzzleSets: [],
      lessonAttempts: lessonAttempts.map((attempt) => ({
        lessonId: attempt.lessonId,
        status: attempt.status,
        correctAnswers: attempt.correctAnswers,
        totalQuestionsAtAttempt: attempt.totalQuestionsAtAttempt,
        completedAt: attempt.completedAt
      })),
      lessonProgress: lessonProgress.map((item) => ({
        lessonId: item.lessonId,
        state: item.state,
        lastStartedAt: item.lastStartedAt,
        lastCompletedAt: item.lastCompletedAt
      })),
      puzzleSetProgress: []
    });
    const nextSuggestedLesson = waitingContent.nextLesson;

    return {
      unfinishedCount: waitingContent.unfinishedLessonCount,
      nextLesson: nextSuggestedLesson
        ? {
            lessonId: nextSuggestedLesson.id,
            topicId: nextSuggestedLesson.topicId,
            lessonTitle: nextSuggestedLesson.title,
            topicName: nextSuggestedLesson.topicName,
            subject: nextSuggestedLesson.subject,
            status: nextSuggestedLesson.status
          }
        : null
    };
  }
});

// Despite the legacy name, this query now returns all waiting content plus puzzle review items.
export const getInProgressContentForStudent = query({
  args: {},
  handler: async (ctx) => {
    const { profile, userId } = await requireStudentProfile(ctx);
    const activeGrade = profile.gradeLevel as StudentGradeLevel;

    const [topics, levels, lessons, puzzleSets, attempts, lessonAttempts, lessonProgress, puzzleSetProgress] = await Promise.all([
      ctx.db.query("topics").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("lessons").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("puzzleSets").withIndex("by_isPublished", (q) => q.eq("isPublished", true)).collect(),
      ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect()
    ]);

    const availableLessons = lessons.filter(
      (lesson) => activeGrade === "ALL" || lesson.gradeLevel === activeGrade
    );
    const availablePuzzleSets = puzzleSets.filter(
      (set) => activeGrade === "ALL" || set.gradeLevel === activeGrade
    );
    const availableLessonIds = new Set(availableLessons.map((lesson) => lesson._id));
    const availablePuzzleSetIds = new Set(availablePuzzleSets.map((set) => set._id));
    const filteredAttempts = attempts.filter((attempt) => availablePuzzleSetIds.has(attempt.puzzleSetId));
    const filteredPuzzleSetProgress = puzzleSetProgress.filter((item) =>
      availablePuzzleSetIds.has(item.puzzleSetId)
    );
    const levelById = new Map(levels.map((level) => [level._id, level] as const));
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
      lessonAttempts: lessonAttempts
        .filter((attempt) => availableLessonIds.has(attempt.lessonId))
        .map((attempt) => ({
          lessonId: attempt.lessonId,
          status: attempt.status,
          correctAnswers: attempt.correctAnswers,
          totalQuestionsAtAttempt: attempt.totalQuestionsAtAttempt,
          completedAt: attempt.completedAt
        })),
      lessonProgress: lessonProgress
        .filter((item) => availableLessonIds.has(item.lessonId))
        .map((item) => ({
          lessonId: item.lessonId,
          state: item.state,
          lastStartedAt: item.lastStartedAt,
          lastCompletedAt: item.lastCompletedAt
        })),
      puzzleSetProgress: filteredPuzzleSetProgress.map((item) => ({
          puzzleSetId: item.puzzleSetId,
          state: item.state,
          lastStartedAt: item.lastStartedAt,
          lastCompletedAt: item.lastCompletedAt
        }))
    });
    const reviewPuzzleSets = buildPuzzleReviewItems({
      puzzleSets: availablePuzzleSets,
      attempts: filteredAttempts,
      puzzleSetProgress: filteredPuzzleSetProgress
    });

    return {
      totalWaiting: waitingContent.totalWaiting,
      nextItem: waitingContent.waitingItems[0] ?? null,
      lessons: waitingContent.waitingLessons.map((lesson) => ({
        kind: lesson.kind,
        id: lesson.id,
        title: lesson.title,
        topicId: lesson.topicId,
        topicName: lesson.topicName,
        subject: lesson.subject,
        gradeLevel: lesson.gradeLevel,
        lastStartedAt: lesson.lastActivityAt
      })),
      puzzleSets: waitingContent.waitingPuzzleSets.map((puzzle) => ({
        kind: puzzle.kind,
        id: puzzle.id,
        title: puzzle.title,
        topicId: puzzle.levelId,
        topicName: puzzle.topicName,
        subject: puzzle.subject,
        gradeLevel: puzzle.gradeLevel,
        lastStartedAt: puzzle.lastActivityAt
      })),
      reviewPuzzleSets
    };
  }
});

function getPuzzleTypesBySet(puzzles: { puzzleSetId: string; type: string }[]) {
  const map = new Map<string, string[]>();
  for (const puzzle of puzzles) {
    const existing = map.get(puzzle.puzzleSetId);
    if (existing) {
      existing.push(puzzle.type);
    } else {
      map.set(puzzle.puzzleSetId, [puzzle.type]);
    }
  }
  return map;
}

function getPuzzleCountBySet(puzzles: { puzzleSetId: string }[]) {
  const map = new Map<string, number>();
  for (const puzzle of puzzles) {
    map.set(puzzle.puzzleSetId, (map.get(puzzle.puzzleSetId) ?? 0) + 1);
  }
  return map;
}

function createEmptyPuzzleCountByGrade(): Record<StudentGradeLevel, number> {
  const result = {
    ALL: 0
  } as Record<StudentGradeLevel, number>;

  for (const grade of CONTENT_GRADE_LEVELS) {
    result[grade] = 0;
  }

  return result;
}

function createContentStatusCounts(): ContentStatusCounts {
  return {
    totalCount: 0,
    newCount: 0,
    inProgressCount: 0,
    completedCount: 0
  };
}

function createGradeStatusCounts(): GradeStatusCounts {
  return {
    lessons: createContentStatusCounts(),
    puzzleSets: createContentStatusCounts()
  };
}

function incrementStatusCount(counts: ContentStatusCounts, status: ContentStatusKey) {
  counts.totalCount += 1;
  if (status === "new") {
    counts.newCount += 1;
    return;
  }
  if (status === "in_progress") {
    counts.inProgressCount += 1;
    return;
  }
  counts.completedCount += 1;
}

function toContentStatusSummary(counts: ContentStatusCounts): ContentStatusSummary {
  return {
    ...counts,
    progressPercent: counts.totalCount > 0 ? Math.round((counts.completedCount / counts.totalCount) * 100) : 0
  };
}

function summarizeGradeStatus(counts: GradeStatusCounts): GradeStatusSummary {
  const lessons = toContentStatusSummary(counts.lessons);
  const puzzleSets = toContentStatusSummary(counts.puzzleSets);
  const content = toContentStatusSummary({
    totalCount: lessons.totalCount + puzzleSets.totalCount,
    newCount: lessons.newCount + puzzleSets.newCount,
    inProgressCount: lessons.inProgressCount + puzzleSets.inProgressCount,
    completedCount: lessons.completedCount + puzzleSets.completedCount
  });

  return {
    lessons,
    puzzleSets,
    content
  };
}

function getAttemptSummaryBySet(
  attempts: {
    puzzleSetId: string;
    score: number;
    completedAt: number;
    totalQuestions: number;
    correctAnswers: number;
    durationMs: number;
    maxLives?: number;
    remainingLives?: number;
    completedReason?: CompletedReason;
    performanceTier?: PerformanceTier;
    questionResults?: Array<{ isCorrect: boolean }>;
    answers: Array<{ isCorrect: boolean }>;
  }[]
) {
  const map = new Map<
    string,
    {
      attemptCount: number;
      bestScore: number;
      bestPerformanceTier: PerformanceTier;
      lastCompletedAt: number;
      bestAttempt: (typeof attempts)[number];
    }
  >();

  for (const attempt of attempts) {
    const attemptPerformanceTier = getNormalizedPerformanceTier(attempt);
    const existing = map.get(attempt.puzzleSetId);
    if (!existing) {
      map.set(attempt.puzzleSetId, {
        attemptCount: 1,
        bestScore: attempt.score,
        bestPerformanceTier: attemptPerformanceTier,
        lastCompletedAt: attempt.completedAt,
        bestAttempt: attempt
      });
      continue;
    }

    existing.attemptCount += 1;
    const bestAttempt = pickBestAttemptForPuzzleSet([existing.bestAttempt, attempt]);
    if (bestAttempt === attempt) {
      existing.bestAttempt = attempt;
      existing.bestScore = attempt.score;
      existing.bestPerformanceTier = attemptPerformanceTier;
    }
    existing.lastCompletedAt = Math.max(existing.lastCompletedAt, attempt.completedAt);
  }

  return map;
}

function pickBestAttemptForPuzzleSet(
  attempts: Array<{
    score: number;
    correctAnswers: number;
    totalQuestions: number;
    durationMs: number;
    maxLives?: number;
    remainingLives?: number;
    completedAt: number;
    completedReason?: CompletedReason;
    performanceTier?: PerformanceTier;
    questionResults?: Array<{ isCorrect: boolean }>;
    answers: Array<{ isCorrect: boolean }>;
  }>
) {
  let best: (typeof attempts)[number] | null = null;

  for (const attempt of attempts) {
    if (!best) {
      best = attempt;
      continue;
    }

    const tierDelta = comparePerformanceTier(
      getNormalizedPerformanceTier(attempt),
      getNormalizedPerformanceTier(best)
    );
    if (tierDelta > 0) {
      best = attempt;
      continue;
    }
    if (tierDelta < 0) {
      continue;
    }

    if (attempt.score > best.score) {
      best = attempt;
      continue;
    }
    if (attempt.score < best.score) {
      continue;
    }

    if (attempt.correctAnswers > best.correctAnswers) {
      best = attempt;
      continue;
    }
    if (attempt.correctAnswers < best.correctAnswers) {
      continue;
    }

    const attemptMaxLives = attempt.maxLives ?? 3;
    const bestMaxLives = best.maxLives ?? 3;
    const attemptRemainingLives =
      attempt.remainingLives ??
      ((attempt.completedReason ?? "completed") === "out_of_lives" ? 0 : attemptMaxLives);
    const bestRemainingLives =
      best.remainingLives ??
      ((best.completedReason ?? "completed") === "out_of_lives" ? 0 : bestMaxLives);

    if (attemptRemainingLives > bestRemainingLives) {
      best = attempt;
      continue;
    }
    if (attemptRemainingLives < bestRemainingLives) {
      continue;
    }

    if (attempt.durationMs < best.durationMs) {
      best = attempt;
      continue;
    }
    if (attempt.durationMs > best.durationMs) {
      continue;
    }

    if (attempt.completedAt > best.completedAt) {
      best = attempt;
    }
  }

  return best;
}

function getBestRunSummary(attempt: {
  correctAnswers: number;
  totalQuestions: number;
  durationMs: number;
  maxLives?: number;
  remainingLives?: number;
  completedAt: number;
  completedReason?: CompletedReason;
  performanceTier?: PerformanceTier;
  questionResults?: Array<{ isCorrect: boolean }>;
  answers: Array<{ isCorrect: boolean }>;
}) {
  const normalizedCompletedReason =
    attempt.completedReason ??
    ((attempt.questionResults?.length ?? attempt.answers.length) < attempt.totalQuestions
      ? "out_of_lives"
      : "completed");
  const normalizedPerformanceTier = getNormalizedPerformanceTier(attempt);
  const maxLives = attempt.maxLives ?? 3;
  const remainingLives =
    attempt.remainingLives ??
    (normalizedCompletedReason === "out_of_lives" ? 0 : maxLives);
  const answeredQuestions = attempt.questionResults?.length ?? attempt.answers.length;
  const accuracy =
    attempt.totalQuestions > 0
      ? Math.round((attempt.correctAnswers / attempt.totalQuestions) * 100)
      : 0;

  return {
    answeredQuestions,
    totalQuestions: attempt.totalQuestions,
    correctAnswers: attempt.correctAnswers,
    wrongAnswers: Math.max(0, answeredQuestions - attempt.correctAnswers),
    maxLives,
    remainingLives,
    accuracy,
    durationMs: attempt.durationMs,
    completedAt: attempt.completedAt,
    completedReason: normalizedCompletedReason,
    performanceTier: normalizedPerformanceTier
  };
}

function getBestRunFallbackFromProgress({
  puzzleProgress,
  totalQuestions
}: {
  puzzleProgress:
    | {
        state: "in_progress" | "completed";
        bestScore: number;
        bestPerformanceTier?: PerformanceTier;
        lastStartedAt: number;
        lastCompletedAt?: number;
        attemptCount: number;
      }
    | null
    | undefined;
  totalQuestions: number;
}) {
  if (
    !puzzleProgress ||
    puzzleProgress.state !== "completed" ||
    puzzleProgress.attemptCount <= 0 ||
    totalQuestions <= 0
  ) {
    return null;
  }

  const correctAnswers = Math.max(0, Math.min(totalQuestions, Math.round(puzzleProgress.bestScore / 100)));
  const accuracy = Math.round((correctAnswers / totalQuestions) * 100);

  return {
    answeredQuestions: totalQuestions,
    totalQuestions,
    correctAnswers,
    wrongAnswers: Math.max(0, totalQuestions - correctAnswers),
    maxLives: 3,
    remainingLives: 0,
    accuracy,
    durationMs: 0,
    completedAt: puzzleProgress.lastCompletedAt ?? puzzleProgress.lastStartedAt,
    completedReason: "completed" as const,
    performanceTier: puzzleProgress.bestPerformanceTier ?? "practice"
  };
}

function buildPuzzleReviewItems({
  puzzleSets,
  attempts,
  puzzleSetProgress
}: {
  puzzleSets: Array<{
    _id: string;
    levelId: string;
    subject: "MATH" | "VALUES";
    title: string;
    gradeLevel: ContentGradeLevel;
    updatedAt: number;
  }>;
  attempts: Array<{
    puzzleSetId: string;
    score: number;
    completedAt: number;
    totalQuestions: number;
    correctAnswers: number;
    durationMs: number;
    maxLives?: number;
    remainingLives?: number;
    completedReason?: CompletedReason;
    performanceTier?: PerformanceTier;
    questionResults?: Array<{ isCorrect: boolean }>;
    answers: Array<{ isCorrect: boolean }>;
  }>;
  puzzleSetProgress: Array<{
    puzzleSetId: string;
    state: "in_progress" | "completed";
    bestScore: number;
    bestPerformanceTier?: PerformanceTier;
    lastStartedAt: number;
    lastCompletedAt?: number;
  }>;
}) {
  const attemptSummaryBySet = getAttemptSummaryBySet(attempts);
  const progressBySet = new Map(puzzleSetProgress.map((item) => [item.puzzleSetId, item] as const));

  return puzzleSets
    .map((set) => {
      const progress = progressBySet.get(set._id) ?? null;
      const attemptSummary = attemptSummaryBySet.get(set._id) ?? null;
      const bestPerformanceTier =
        attemptSummary?.bestPerformanceTier ?? progress?.bestPerformanceTier ?? null;

      if (bestPerformanceTier === null || bestPerformanceTier === "great") {
        return null;
      }

      return {
        kind: "puzzle_set" as const,
        id: set._id,
        title: set.title,
        topicId: set.levelId,
        topicName: "Level Puzzle Set",
        subject: set.subject,
        gradeLevel: set.gradeLevel,
        bestPerformanceTier: bestPerformanceTier as Exclude<PerformanceTier, "great">,
        bestScore: attemptSummary?.bestScore ?? progress?.bestScore ?? 0,
        lastCompletedAt: attemptSummary?.lastCompletedAt ?? progress?.lastCompletedAt ?? 0
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((left, right) => right.lastCompletedAt - left.lastCompletedAt);
}

function resolvePuzzleSetType(storedPuzzleType: unknown, puzzleTypes: string[]) {
  const normalizedStoredType = isSupportedType(storedPuzzleType) ? storedPuzzleType : null;
  const validPuzzleTypes = puzzleTypes.filter((type): type is SupportedType =>
    isSupportedType(type)
  );
  const uniqueTypes = [...new Set(validPuzzleTypes)];

  if (uniqueTypes.length > 1) {
    return normalizedStoredType;
  }

  return normalizedStoredType ?? uniqueTypes[0] ?? null;
}

function isSupportedType(value: unknown): value is SupportedType {
  return (
    value === "image-multichoice" ||
    value === "memory-match" ||
    value === "pattern-puzzle" ||
    value === "word-pair-matching" ||
    value === "word-scramble" ||
    value === "word-search" ||
    value === "word-to-picture-matching" ||
    value === "image-counter" ||
    value === "picture-to-picture-matching" ||
    value === "image-arithmetic"
  );
}

type ParsedImageChoice = {
  id: string;
  text: string;
  isCorrect: boolean;
};

type ParsedImageMultiChoiceData = {
  question: string;
  label: string;
  imageUrl: string;
  correctChoiceId: string;
  choices: ParsedImageChoice[];
  narrationToken?: string;
  narrationCountMode?: "auto" | "fixed" | "none";
  narrationFixedCount?: number;
  narrationClipByKey?: Record<string, string>;
};

function parseImageMultiChoiceData(value: unknown): ParsedImageMultiChoiceData {
  const data = assertObject(value, "Puzzle data");
  const question = assertNonEmptyString(data.question, "Question");
  const rawLabel = typeof data.label === "string" ? data.label.trim() : "";
  const label = rawLabel.length > 0 ? rawLabel : "Question";
  const imageUrl =
    toNonEmptyString(data.imageUrl) ??
    toNonEmptyString(data.image) ??
    toNonEmptyString(data.visual) ??
    "";

  if (!Array.isArray(data.choices) || data.choices.length < 2) {
    throw new ConvexError("Image multi-choice puzzle needs at least 2 choices.");
  }

  const choices = data.choices.map((rawChoice) => {
    const choice = assertObject(rawChoice, "Choice");
    return {
      id: assertNonEmptyString(choice.id, "Choice id"),
      text: assertNonEmptyString(choice.text, "Choice text"),
      isCorrect: assertBoolean(choice.isCorrect, "Choice correctness")
    };
  });

  const correctChoices = choices.filter((choice) => choice.isCorrect).length;
  if (correctChoices !== 1) {
    throw new ConvexError("Image multi-choice puzzle must have exactly one correct choice.");
  }
  const correctChoiceId = choices.find((choice) => choice.isCorrect)?.id;
  if (!correctChoiceId) {
    throw new ConvexError("Image multi-choice puzzle is missing a correct choice.");
  }

  return {
    question,
    label,
    imageUrl,
    correctChoiceId,
    choices,
    ...parseOptionalNarrationMeta(data)
  };
}

type ParsedPatternPuzzleData = {
  sequence: string[];
  missingIndex: number;
  choices: string[];
  correctChoice: string;
};

type ParsedImageArithmeticChoice = {
  id: string;
  text: string;
  isCorrect: boolean;
};

type ParsedImageArithmeticData = {
  instruction: string;
  image: string;
  leftCount: number;
  rightCount: number;
  operation: "add" | "subtract" | "multiply" | "divide" | "greater-than" | "less-than";
  choices: ParsedImageArithmeticChoice[];
  narrationToken?: string;
  narrationCountMode?: "auto" | "fixed" | "none";
  narrationFixedCount?: number;
  narrationClipByKey?: Record<string, string>;
};

function parsePatternPuzzleData(value: unknown): ParsedPatternPuzzleData {
  const data = assertObject(value, "Pattern puzzle data");
  if (!Array.isArray(data.sequence) || data.sequence.length < 3) {
    throw new ConvexError("Pattern puzzle sequence must have at least 3 values.");
  }
  const sequence = data.sequence.map((part) => assertNonEmptyString(part, "Sequence value"));
  if (typeof data.missingIndex !== "number" || !Number.isInteger(data.missingIndex)) {
    throw new ConvexError("Pattern puzzle missing index must be a whole number.");
  }
  if (data.missingIndex < 0 || data.missingIndex >= sequence.length) {
    throw new ConvexError("Pattern puzzle missing index is out of range.");
  }
  if (!Array.isArray(data.choices) || data.choices.length < 2) {
    throw new ConvexError("Pattern puzzle must have at least 2 choices.");
  }
  const choices = data.choices.map((choice) => assertNonEmptyString(choice, "Pattern choice"));
  const correctChoice = assertNonEmptyString(data.correctChoice, "Pattern correct choice");
  if (!choices.includes(correctChoice)) {
    throw new ConvexError("Pattern correct choice must exist in choices.");
  }

  return {
    sequence,
    missingIndex: data.missingIndex,
    choices,
    correctChoice
  };
}

function parseImageArithmeticData(value: unknown): ParsedImageArithmeticData {
  const data = assertObject(value, "Image arithmetic data");
  const instruction = assertNonEmptyString(data.instruction, "Instruction");
  const image =
    toNonEmptyString(data.image) ??
    toNonEmptyString(data.imageUrl) ??
    toNonEmptyString(data.visual) ??
    "";

  const leftCount = assertPositiveWholeNumber(data.leftCount, "Left count");
  const rightCount = assertPositiveWholeNumber(data.rightCount, "Right count");

  const operation = assertNonEmptyString(data.operation, "Operation");
  if (
    operation !== "add" &&
    operation !== "subtract" &&
    operation !== "multiply" &&
    operation !== "divide" &&
    operation !== "greater-than" &&
    operation !== "less-than"
  ) {
    throw new ConvexError("Invalid image arithmetic operation.");
  }

  if (!Array.isArray(data.choices) || data.choices.length < 2) {
    throw new ConvexError("Image arithmetic puzzle needs at least 2 choices.");
  }

  const choices = data.choices.map((rawChoice) => {
    const choice = assertObject(rawChoice, "Choice");
    return {
      id: assertNonEmptyString(choice.id, "Choice id"),
      text: assertNonEmptyString(choice.text, "Choice text"),
      isCorrect: assertBoolean(choice.isCorrect, "Choice correctness")
    };
  });

  return {
    instruction,
    image,
    leftCount,
    rightCount,
    operation,
    choices,
    ...parseOptionalNarrationMeta(data)
  };
}

function parseOptionalNarrationMeta(data: Record<string, unknown>): {
  narrationToken?: string;
  narrationCountMode?: "auto" | "fixed" | "none";
  narrationFixedCount?: number;
  narrationClipByKey?: Record<string, string>;
} {
  const narrationToken = toNonEmptyString(data.narrationToken) ?? undefined;
  const rawCountMode = toNonEmptyString(data.narrationCountMode);
  const narrationCountMode =
    rawCountMode === "auto" || rawCountMode === "fixed" || rawCountMode === "none"
      ? rawCountMode
      : undefined;
  const narrationFixedCount =
    typeof data.narrationFixedCount === "number" &&
    Number.isInteger(data.narrationFixedCount) &&
    data.narrationFixedCount > 0
      ? data.narrationFixedCount
      : undefined;
  const rawClipMap =
    data.narrationClipByKey &&
    typeof data.narrationClipByKey === "object" &&
    !Array.isArray(data.narrationClipByKey)
      ? (data.narrationClipByKey as Record<string, unknown>)
      : null;
  const narrationClipByKey = rawClipMap
    ? Object.fromEntries(
        Object.entries(rawClipMap)
          .filter(([key, value]) => key.trim().length > 0 && typeof value === "string" && value.trim().length > 0)
          .map(([key, value]) => [key, String(value).trim()]),
      )
    : undefined;

  return {
    ...(narrationToken ? { narrationToken } : {}),
    ...(narrationCountMode ? { narrationCountMode } : {}),
    ...(narrationFixedCount !== undefined ? { narrationFixedCount } : {}),
    ...(narrationClipByKey && Object.keys(narrationClipByKey).length > 0 ? { narrationClipByKey } : {}),
  };
}

function getNormalizedPerformanceTier(attempt: {
  totalQuestions: number;
  correctAnswers: number;
  completedReason?: CompletedReason;
  performanceTier?: PerformanceTier;
  questionResults?: Array<{ isCorrect: boolean }>;
  answers: Array<{ isCorrect: boolean }>;
}): PerformanceTier {
  if (attempt.performanceTier) {
    return attempt.performanceTier;
  }

  const totalAnswered =
    attempt.questionResults?.length ?? attempt.answers.length ?? attempt.correctAnswers;
  const completedReason =
    attempt.completedReason ??
    (totalAnswered < attempt.totalQuestions ? "out_of_lives" : "completed");
  if (completedReason !== "completed") {
    return "practice";
  }

  const accuracy =
    attempt.totalQuestions > 0
      ? Math.round((attempt.correctAnswers / attempt.totalQuestions) * 100)
      : 0;
  if (accuracy >= 90) {
    return "great";
  }
  if (accuracy >= 60) {
    return "good";
  }
  return "practice";
}

function comparePerformanceTier(left: PerformanceTier, right: PerformanceTier) {
  return getPerformanceRank(left) - getPerformanceRank(right);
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

function getLessonStarCount({
  status,
  bestCorrectAnswers,
  bestTotalQuestions
}: {
  status: LessonStatusOrNotStarted;
  bestCorrectAnswers: number;
  bestTotalQuestions: number;
}) {
  if (status === "all_correct") {
    return 5;
  }
  if (status === "not_started") {
    return 0;
  }
  if (status === "read_only") {
    return 1;
  }

  const safeTotal = Math.max(1, bestTotalQuestions);
  const ratio = bestCorrectAnswers / safeTotal;
  const scaled = Math.round(ratio * 5);
  return Math.max(2, Math.min(4, scaled));
}

function buildSubjectSummaries({
  availableLessons,
  availablePuzzleSets,
  completedLessonIds,
  completedPuzzleSetIds,
  topicById
}: {
  availableLessons: Array<{ _id: string; topicId: string }>;
  availablePuzzleSets: Array<{ _id: string; subject: "MATH" | "VALUES" }>;
  completedLessonIds: Set<string>;
  completedPuzzleSetIds: Set<string>;
  topicById: Map<string, { subject: "MATH" | "VALUES" }>;
}) {
  const subjectMap = new Map<
    "MATH" | "VALUES",
    {
      id: "MATH" | "VALUES";
      label: "Math" | "Values";
      lessonTotal: number;
      lessonCompleted: number;
      puzzleSetTotal: number;
      puzzleSetCompleted: number;
    }
  >([
    [
      "MATH",
      {
        id: "MATH",
        label: "Math",
        lessonTotal: 0,
        lessonCompleted: 0,
        puzzleSetTotal: 0,
        puzzleSetCompleted: 0
      }
    ],
    [
      "VALUES",
      {
        id: "VALUES",
        label: "Values",
        lessonTotal: 0,
        lessonCompleted: 0,
        puzzleSetTotal: 0,
        puzzleSetCompleted: 0
      }
    ]
  ]);

  for (const lesson of availableLessons) {
    const subject = topicById.get(lesson.topicId)?.subject;
    if (!subject) {
      continue;
    }

    const summary = subjectMap.get(subject);
    if (!summary) {
      continue;
    }

    summary.lessonTotal += 1;
    if (completedLessonIds.has(lesson._id)) {
      summary.lessonCompleted += 1;
    }
  }

  for (const puzzleSet of availablePuzzleSets) {
    const subject = puzzleSet.subject;
    if (!subject) {
      continue;
    }

    const summary = subjectMap.get(subject);
    if (!summary) {
      continue;
    }

    summary.puzzleSetTotal += 1;
    if (completedPuzzleSetIds.has(puzzleSet._id)) {
      summary.puzzleSetCompleted += 1;
    }
  }

  return [...subjectMap.values()].map((summary) => {
    const totalCount = summary.lessonTotal + summary.puzzleSetTotal;
    const completedCount = summary.lessonCompleted + summary.puzzleSetCompleted;
    return {
      ...summary,
      totalCount,
      completedCount,
      progressPercent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
    };
  });
}

function getCurrentWeekActivity(activityTimestamps: number[]) {
  const today = getManilaDateParts(Date.now());
  const mondayIndex = (today.weekday + 6) % 7;
  const startOfWeek = shiftManilaDate(today, -mondayIndex);
  const activityKeys = new Set(activityTimestamps.map((timestamp) => getManilaDateKey(timestamp)));

  const days = Array.from({ length: 7 }, (_, index) => {
    const day = shiftManilaDate(startOfWeek, index);
    const isoKey = createDateKey(day.year, day.month, day.day);
    return {
      key: isoKey,
      label: WEEKDAY_LABELS[index]!,
      isActive: activityKeys.has(isoKey),
      isToday: isoKey === createDateKey(today.year, today.month, today.day)
    };
  });

  return {
    days,
    activeCount: days.filter((day) => day.isActive).length
  };
}

function resolveMotivationState({
  weeklyStreakCount,
  fireTotal,
  completedContentCount
}: {
  weeklyStreakCount: number;
  fireTotal: number;
  completedContentCount: number;
}) {
  if (weeklyStreakCount >= 4 || fireTotal >= 12) {
    return "celebrating" as const;
  }
  if (weeklyStreakCount >= 1 || completedContentCount >= 3) {
    return "active" as const;
  }
  if (completedContentCount >= 1) {
    return "nudge" as const;
  }
  return "resting" as const;
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"] as const;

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

function normalizeLessonContent(value: unknown) {
  const content = isObject(value) ? value : {};

  return {
    videoUrl: toNonEmptyString(content.videoUrl),
    conceptTitle: toStringSafe(content.conceptTitle),
    conceptBody: toStringSafe(content.conceptBody),
    examples: normalizeExamples(content.examples),
    practiceQuestions: normalizePracticeQuestions(content.practiceQuestions)
  };
}

function normalizeExamples(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as Array<{
      id: string;
      prompt: string;
      visual?: string;
      steps: string[];
      answer: string;
    }>;
  }

  return value
    .map((rawExample, index) => {
      if (!isObject(rawExample)) {
        return null;
      }

      const steps = Array.isArray(rawExample.steps)
        ? rawExample.steps
            .map((step) => (typeof step === "string" ? step.trim() : ""))
            .filter((step) => step.length > 0)
        : [];
      const visual = toNonEmptyString(rawExample.visual);

      return {
        id: toFallbackId(rawExample.id, `example-${index + 1}`),
        prompt: toStringSafe(rawExample.prompt),
        ...(visual ? { visual } : {}),
        steps,
        answer: toStringSafe(rawExample.answer)
      };
    })
    .filter((example): example is NonNullable<typeof example> => example !== null);
}

function normalizePracticeQuestions(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as Array<{
      id: string;
      prompt: string;
      visual?: string;
      choices: Array<{ id: string; text: string; isCorrect: boolean }>;
    }>;
  }

  return value
    .map((rawQuestion, index) => {
      if (!isObject(rawQuestion)) {
        return null;
      }

      const choices = Array.isArray(rawQuestion.choices)
        ? rawQuestion.choices
            .map((rawChoice, choiceIndex) => {
              if (!isObject(rawChoice)) {
                return null;
              }

              return {
                id: toFallbackId(rawChoice.id, `choice-${index + 1}-${choiceIndex + 1}`),
                text: toStringSafe(rawChoice.text),
                isCorrect: Boolean(rawChoice.isCorrect)
              };
            })
            .filter((choice): choice is NonNullable<typeof choice> => choice !== null)
            .filter((choice) => choice.text.length > 0)
        : [];
      const visual = toNonEmptyString(rawQuestion.visual);

      return {
        id: toFallbackId(rawQuestion.id, `question-${index + 1}`),
        prompt: toStringSafe(rawQuestion.prompt),
        ...(visual ? { visual } : {}),
        choices
      };
    })
    .filter((question): question is NonNullable<typeof question> => question !== null)
    .filter((question) => question.prompt.length > 0 || question.choices.length > 0);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toStringSafe(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function toNonEmptyString(value: unknown) {
  const parsed = toStringSafe(value);
  return parsed.length > 0 ? parsed : null;
}

function toFallbackId(value: unknown, fallback: string) {
  const parsed = toStringSafe(value);
  return parsed.length > 0 ? parsed : fallback;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function assertObject(value: unknown, label: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ConvexError(`${label} must be an object.`);
  }
  return value as Record<string, unknown>;
}

function assertNonEmptyString(value: unknown, fieldName: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ConvexError(`${fieldName} is required.`);
  }
  return value.trim();
}

function assertBoolean(value: unknown, fieldName: string) {
  if (typeof value !== "boolean") {
    throw new ConvexError(`${fieldName} must be true or false.`);
  }
  return value;
}

function assertPositiveWholeNumber(value: unknown, fieldName: string) {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new ConvexError(`${fieldName} must be a positive whole number.`);
  }
  return value;
}
