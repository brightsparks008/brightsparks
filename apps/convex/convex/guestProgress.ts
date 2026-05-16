import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation } from "./_generated/server";
import {
  markLevelCompleted,
  markLessonCompleted,
  markLessonStarted,
  markPuzzlePointsEarned,
  markPuzzleSetCompleted,
  markPuzzleSetStarted,
  recomputeAndSaveStudentSnapshot,
} from "./lib/studentProgress";

const progressEventType = v.union(
  v.literal("topic_started"),
  v.literal("topic_attempted"),
  v.literal("topic_completed"),
  v.literal("lesson_started"),
  v.literal("lesson_completed"),
  v.literal("puzzle_set_started"),
  v.literal("puzzle_set_completed"),
  v.literal("level_completed"),
  v.literal("puzzle_points_earned")
);

export const submitGuestProgressEvent = mutation({
  args: {
    deviceId: v.string(),
    idempotencyKey: v.string(),
    eventType: progressEventType,
    occurredAt: v.number(),
    payload: v.object({
      topicId: v.optional(v.id("topics")),
      starsEarned: v.optional(v.number()),
      levelId: v.optional(v.id("levels")),
      puzzleId: v.optional(v.id("puzzles")),
      points: v.optional(v.number()),
      lessonId: v.optional(v.id("lessons")),
      puzzleSetId: v.optional(v.id("puzzleSets"))
    })
  },
  handler: async (ctx, args) => {
    const deviceId = args.deviceId.trim();
    if (!deviceId) {
      throw new ConvexError("Device id is required.");
    }
    if (!args.idempotencyKey.trim()) {
      throw new ConvexError("Idempotency key is required.");
    }

    const profile = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .unique();

    if (!profile) {
      throw new ConvexError("Guest profile not found for device.");
    }

    const existingEvent = await ctx.db
      .query("guestProgressEvents")
      .withIndex("by_deviceId_idempotencyKey", (q) =>
        q.eq("deviceId", deviceId).eq("idempotencyKey", args.idempotencyKey.trim())
      )
      .unique();
    if (existingEvent) {
      return {
        accepted: true as const,
        deduplicated: true as const,
        eventId: existingEvent._id
      };
    }

    const eventId = await ctx.db.insert("guestProgressEvents", {
      deviceId,
      idempotencyKey: args.idempotencyKey.trim(),
      eventType: args.eventType,
      payload: args.payload,
      createdAt: args.occurredAt,
      processedAt: Date.now()
    });

    if (
      args.eventType === "topic_started" ||
      args.eventType === "topic_attempted" ||
      args.eventType === "topic_completed"
    ) {
      const topicId = args.payload.topicId;
      if (!topicId) {
        throw new ConvexError("Topic id is required for topic events.");
      }

      await upsertGuestTopicProgress(ctx, {
        deviceId,
        topicId,
        starsEarned:
          args.eventType === "topic_completed"
            ? Math.max(0, Math.min(3, Math.round(args.payload.starsEarned ?? 3)))
            : Math.max(0, Math.min(3, Math.round(args.payload.starsEarned ?? 0))),
        isCompleted: args.eventType === "topic_completed",
        occurredAt: args.occurredAt
      });
      await recomputeGuestPathUnlocks(ctx, { deviceId, topicId });
    }

    if (args.eventType === "puzzle_set_started") {
      const puzzleSetId = args.payload.puzzleSetId;
      if (!puzzleSetId) {
        throw new ConvexError("Puzzle set id is required for puzzle-set events.");
      }

      const puzzleSet = await ctx.db.get(puzzleSetId);
      if (!puzzleSet) {
        throw new ConvexError("Puzzle set not found.");
      }

      await markGuestPuzzleSetStarted(ctx, {
        deviceId,
        puzzleSetId,
        startedAt: args.occurredAt,
      });
    }

    if (args.eventType === "puzzle_set_completed") {
      const puzzleSetId = args.payload.puzzleSetId;
      if (!puzzleSetId) {
        throw new ConvexError("Puzzle set id is required for puzzle-set events.");
      }

      const puzzleSet = await ctx.db.get(puzzleSetId);
      if (!puzzleSet) {
        throw new ConvexError("Puzzle set not found.");
      }

      const stars = Math.max(0, Math.min(3, Math.round(args.payload.starsEarned ?? 0)));
      await markGuestPuzzleSetCompleted(ctx, {
        deviceId,
        puzzleSetId,
        score: stars * 100,
        performanceTier: stars >= 3 ? "great" : stars >= 2 ? "good" : "practice",
        completedAt: args.occurredAt,
      });
    }

    if (args.eventType === "level_completed") {
      const levelId = args.payload.levelId;
      if (!levelId) {
        throw new ConvexError("Level id is required for level-completed events.");
      }

      const level = await ctx.db.get(levelId);
      if (!level) {
        throw new ConvexError("Level not found.");
      }

      await markGuestLevelCompleted(ctx, {
        deviceId,
        levelId,
        starsEarned: Math.max(0, Math.min(5, Math.round(args.payload.starsEarned ?? 0))),
        completedAt: args.occurredAt,
      });
    }

    if (args.eventType === "puzzle_points_earned") {
      const puzzleId = args.payload.puzzleId;
      if (!puzzleId) {
        throw new ConvexError("Puzzle id is required for puzzle-points events.");
      }

      const puzzle = await ctx.db.get(puzzleId);
      if (!puzzle) {
        throw new ConvexError("Puzzle not found.");
      }

      await markGuestPuzzlePointsEarned(ctx, {
        deviceId,
        puzzleId,
        points: Math.max(0, Math.floor(args.payload.points ?? puzzle.points ?? 0)),
      });
    }

    if (args.eventType === "lesson_started") {
      const lessonId = args.payload.lessonId;
      if (!lessonId) {
        throw new ConvexError("Lesson id is required for lesson events.");
      }

      const lesson = await ctx.db.get(lessonId);
      if (!lesson || !lesson.isPublished) {
        throw new ConvexError("Lesson not found.");
      }

      await markGuestLessonStarted(ctx, {
        deviceId,
        lessonId,
        topicId: lesson.topicId,
        startedAt: args.occurredAt,
      });
    }

    if (args.eventType === "lesson_completed") {
      const lessonId = args.payload.lessonId;
      if (!lessonId) {
        throw new ConvexError("Lesson id is required for lesson events.");
      }

      const lesson = await ctx.db.get(lessonId);
      if (!lesson || !lesson.isPublished) {
        throw new ConvexError("Lesson not found.");
      }

      await markGuestLessonCompleted(ctx, {
        deviceId,
        lessonId,
        topicId: lesson.topicId,
        completedAt: args.occurredAt,
      });
    }

    const userId = await getAuthUserId(ctx);
    if (userId) {
      const profile = await ctx.db
        .query("studentProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique();
      if (profile) {
        if (args.eventType === "puzzle_set_started") {
          const puzzleSetId = args.payload.puzzleSetId;
          if (puzzleSetId) {
            const puzzleSet = await ctx.db.get(puzzleSetId);
            if (puzzleSet) {
              await markPuzzleSetStarted(ctx, {
                userId,
                puzzleSetId,
                startedAt: args.occurredAt,
              });
            }
          }
        }

        if (args.eventType === "lesson_started") {
          const lessonId = args.payload.lessonId;
          if (lessonId) {
            const lesson = await ctx.db.get(lessonId);
            if (lesson && lesson.isPublished) {
              await markLessonStarted(ctx, {
                userId,
                lessonId,
                topicId: lesson.topicId,
                startedAt: args.occurredAt,
              });
            }
          }
        }

        if (args.eventType === "lesson_completed") {
          const lessonId = args.payload.lessonId;
          if (lessonId) {
            const lesson = await ctx.db.get(lessonId);
            if (lesson && lesson.isPublished) {
              await markLessonCompleted(ctx, {
                userId,
                lessonId,
                topicId: lesson.topicId,
                status: "read_only",
                correctAnswers: 0,
                totalQuestionsAtAttempt: 0,
                completedAt: args.occurredAt,
              });
            }
          }
        }

        if (args.eventType === "puzzle_set_completed") {
          const puzzleSetId = args.payload.puzzleSetId;
          if (puzzleSetId) {
            const puzzleSet = await ctx.db.get(puzzleSetId);
            if (puzzleSet) {
              const stars = Math.max(0, Math.min(3, Math.round(args.payload.starsEarned ?? 0)));
              await markPuzzleSetCompleted(ctx, {
                userId,
                puzzleSetId,
                score: stars * 100,
                starsEarned: stars,
                completedAt: args.occurredAt,
              });
            }
          }
        }

        if (args.eventType === "level_completed") {
          const levelId = args.payload.levelId;
          if (levelId) {
            const level = await ctx.db.get(levelId);
            if (level) {
              await markLevelCompleted(ctx, {
                userId,
                levelId,
                starsEarned: Math.max(0, Math.min(5, Math.round(args.payload.starsEarned ?? 0))),
                completedAt: args.occurredAt,
              });
            }
          }
        }

        if (args.eventType === "puzzle_points_earned") {
          const puzzleId = args.payload.puzzleId;
          if (puzzleId) {
            const puzzle = await ctx.db.get(puzzleId);
            if (puzzle) {
              await markPuzzlePointsEarned(ctx, {
                userId,
                puzzleId,
                points: Math.max(0, Math.floor(args.payload.points ?? puzzle.points ?? 0)),
              });
            }
          }
        }

        void recomputeAndSaveStudentSnapshot(ctx, {
          userId,
          gradeLevel: profile.gradeLevel,
        }).catch(() => {
          // Best-effort aggregate refresh.
        });
      }
    }

    return {
      accepted: true as const,
      deduplicated: false as const,
      eventId
    };
  }
});

async function upsertGuestTopicProgress(
  ctx: MutationCtx,
  {
    deviceId,
    topicId,
    starsEarned,
    isCompleted,
    occurredAt
  }: {
    deviceId: string;
    topicId: Id<"topics">;
    starsEarned: number;
    isCompleted: boolean;
    occurredAt: number;
  }
) {
  const now = Date.now();
  const existing = await ctx.db
    .query("guestTopicProgress")
    .withIndex("by_deviceId_topicId", (q) => q.eq("deviceId", deviceId).eq("topicId", topicId))
    .unique();

  if (existing) {
    await ctx.db.patch(existing._id, {
      starsEarned: Math.max(existing.starsEarned, starsEarned),
      isCompleted: existing.isCompleted || isCompleted,
      isUnlocked: true,
      lastPlayedAt: Math.max(existing.lastPlayedAt ?? 0, occurredAt),
      updatedAt: now
    });
    return;
  }

  await ctx.db.insert("guestTopicProgress", {
    deviceId,
    topicId,
    starsEarned,
    isCompleted,
    isUnlocked: true,
    lastPlayedAt: occurredAt,
    createdAt: now,
    updatedAt: now
  });
}

function getLessonStatusRank(value: "read_only" | "some_correct" | "all_correct") {
  if (value === "all_correct") return 3;
  if (value === "some_correct") return 2;
  return 1;
}

async function markGuestLessonStarted(
  ctx: MutationCtx,
  {
    deviceId,
    lessonId,
    topicId,
    startedAt,
  }: {
    deviceId: string;
    lessonId: Id<"lessons">;
    topicId: Id<"topics">;
    startedAt: number;
  }
) {
  const existing = await ctx.db
    .query("guestLessonProgress")
    .withIndex("by_deviceId_lessonId", (q) => q.eq("deviceId", deviceId).eq("lessonId", lessonId))
    .unique();
  const now = Date.now();

  if (!existing) {
    await ctx.db.insert("guestLessonProgress", {
      deviceId,
      lessonId,
      topicId,
      state: "in_progress",
      bestCorrectAnswers: 0,
      bestTotalQuestions: 0,
      starCount: 0,
      attemptCount: 0,
      lastStartedAt: startedAt,
      updatedAt: now,
    });
    return;
  }

  await ctx.db.patch(existing._id, {
    state: existing.state === "completed" ? "completed" : "in_progress",
    lastStartedAt: Math.max(existing.lastStartedAt, startedAt),
    updatedAt: now,
  });
}

async function markGuestLessonCompleted(
  ctx: MutationCtx,
  {
    deviceId,
    lessonId,
    topicId,
    completedAt,
  }: {
    deviceId: string;
    lessonId: Id<"lessons">;
    topicId: Id<"topics">;
    completedAt: number;
  }
) {
  const existing = await ctx.db
    .query("guestLessonProgress")
    .withIndex("by_deviceId_lessonId", (q) => q.eq("deviceId", deviceId).eq("lessonId", lessonId))
    .unique();
  const now = Date.now();
  const completionStatus = "read_only" as const;

  if (!existing) {
    await ctx.db.insert("guestLessonProgress", {
      deviceId,
      lessonId,
      topicId,
      state: "completed",
      bestStatus: completionStatus,
      bestCorrectAnswers: 0,
      bestTotalQuestions: 0,
      starCount: 1,
      attemptCount: 1,
      lastStartedAt: completedAt,
      lastCompletedAt: completedAt,
      updatedAt: now,
    });
    return;
  }

  const existingRank = existing.bestStatus ? getLessonStatusRank(existing.bestStatus) : 0;
  const completionRank = getLessonStatusRank(completionStatus);
  const nextBestStatus = completionRank > existingRank ? completionStatus : existing.bestStatus;

  await ctx.db.patch(existing._id, {
    state: "completed",
    bestStatus: nextBestStatus,
    starCount: Math.max(existing.starCount, 1),
    attemptCount: existing.attemptCount + 1,
    lastCompletedAt: Math.max(existing.lastCompletedAt ?? 0, completedAt),
    lastStartedAt: Math.max(existing.lastStartedAt, completedAt),
    updatedAt: now,
  });
}

type PerformanceTier = "great" | "good" | "practice";

function getPerformanceRank(value: PerformanceTier) {
  if (value === "great") return 3;
  if (value === "good") return 2;
  return 1;
}

function comparePerformanceTier(left: PerformanceTier, right?: PerformanceTier) {
  if (!right) return 1;
  return getPerformanceRank(left) - getPerformanceRank(right);
}

function getPerformanceTierStars(value: PerformanceTier) {
  if (value === "great") return 3;
  if (value === "good") return 2;
  return 1;
}

async function markGuestPuzzleSetStarted(
  ctx: MutationCtx,
  {
    deviceId,
    puzzleSetId,
    startedAt,
  }: {
    deviceId: string;
    puzzleSetId: Id<"puzzleSets">;
    startedAt: number;
  }
) {
  const existing = await ctx.db
    .query("guestPuzzleSetProgress")
    .withIndex("by_deviceId_puzzleSetId", (q) => q.eq("deviceId", deviceId).eq("puzzleSetId", puzzleSetId))
    .unique();
  const now = Date.now();

  if (!existing) {
    await ctx.db.insert("guestPuzzleSetProgress", {
      deviceId,
      puzzleSetId,
      state: "in_progress",
      bestScore: 0,
      starCount: 0,
      attemptCount: 0,
      lastStartedAt: startedAt,
      updatedAt: now,
    });
    return;
  }

  await ctx.db.patch(existing._id, {
    state: existing.state === "completed" ? "completed" : "in_progress",
    lastStartedAt: Math.max(existing.lastStartedAt, startedAt),
    updatedAt: now,
  });
}

async function markGuestPuzzleSetCompleted(
  ctx: MutationCtx,
  {
    deviceId,
    puzzleSetId,
    score,
    performanceTier,
    completedAt,
  }: {
    deviceId: string;
    puzzleSetId: Id<"puzzleSets">;
    score: number;
    performanceTier: PerformanceTier;
    completedAt: number;
  }
) {
  const existing = await ctx.db
    .query("guestPuzzleSetProgress")
    .withIndex("by_deviceId_puzzleSetId", (q) => q.eq("deviceId", deviceId).eq("puzzleSetId", puzzleSetId))
    .unique();
  const now = Date.now();
  const stars = getPerformanceTierStars(performanceTier);

  if (!existing) {
    await ctx.db.insert("guestPuzzleSetProgress", {
      deviceId,
      puzzleSetId,
      state: "completed",
      bestScore: score,
      bestPerformanceTier: performanceTier,
      starCount: stars,
      attemptCount: 1,
      lastStartedAt: completedAt,
      lastCompletedAt: completedAt,
      updatedAt: now,
    });
    return;
  }

  const nextBestPerformanceTier =
    comparePerformanceTier(performanceTier, existing.bestPerformanceTier) > 0
      ? performanceTier
      : existing.bestPerformanceTier;

  await ctx.db.patch(existing._id, {
    state: "completed",
    bestScore: Math.max(existing.bestScore, score),
    bestPerformanceTier: nextBestPerformanceTier,
    starCount: Math.max(existing.starCount, getPerformanceTierStars(nextBestPerformanceTier ?? "practice")),
    attemptCount: existing.attemptCount + 1,
    lastCompletedAt: Math.max(existing.lastCompletedAt ?? 0, completedAt),
    lastStartedAt: Math.max(existing.lastStartedAt, completedAt),
    updatedAt: now,
  });
}

async function markGuestLevelCompleted(
  ctx: MutationCtx,
  {
    deviceId,
    levelId,
    starsEarned,
    completedAt,
  }: {
    deviceId: string;
    levelId: Id<"levels">;
    starsEarned: number;
    completedAt: number;
  }
) {
  const existing = await ctx.db
    .query("guestLevelProgress")
    .withIndex("by_deviceId_levelId", (q) => q.eq("deviceId", deviceId).eq("levelId", levelId))
    .unique();
  const now = Date.now();
  const normalizedStars = Math.max(0, Math.min(5, Math.round(starsEarned)));

  if (!existing) {
    await ctx.db.insert("guestLevelProgress", {
      deviceId,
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

async function markGuestPuzzlePointsEarned(
  ctx: MutationCtx,
  {
    deviceId,
    puzzleId,
    points,
  }: {
    deviceId: string;
    puzzleId: Id<"puzzles">;
    points: number;
  }
) {
  const existing = await ctx.db
    .query("guestPuzzlePointEarnings")
    .withIndex("by_deviceId_puzzleId", (q) => q.eq("deviceId", deviceId).eq("puzzleId", puzzleId))
    .unique();

  if (existing) {
    return { awardedPoints: 0 };
  }

  await ctx.db.insert("guestPuzzlePointEarnings", {
    deviceId,
    puzzleId,
    points: Math.max(0, Math.floor(points)),
    createdAt: Date.now(),
  });
  return { awardedPoints: Math.max(0, Math.floor(points)) };
}

async function recomputeGuestPathUnlocks(
  ctx: MutationCtx,
  {
    deviceId,
    topicId
  }: {
    deviceId: string;
    topicId: Id<"topics">;
  }
) {
  const topic = await ctx.db.get(topicId);
  if (!topic?.levelId) {
    return;
  }
  const level = await ctx.db.get(topic.levelId);
  if (!level) {
    return;
  }

  const [levels, topics, progressRows, existingPathProgress] = await Promise.all([
    ctx.db
      .query("levels")
      .withIndex("by_pathId", (q) => q.eq("pathId", level.pathId))
      .collect(),
    ctx.db.query("topics").withIndex("by_levelId", (q) => q.eq("levelId", topic.levelId)).collect(),
    ctx.db.query("guestTopicProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
    ctx.db
      .query("guestPathProgress")
      .withIndex("by_deviceId_pathId", (q) => q.eq("deviceId", deviceId).eq("pathId", level.pathId))
      .unique()
  ]);

  const sortedLevels = [...levels].sort((a, b) => a.levelOrder - b.levelOrder);
  if (sortedLevels.length === 0) {
    return;
  }
  const progressByTopicId = new Map(progressRows.map((row) => [row.topicId, row] as const));
  const now = Date.now();

  for (let levelIndex = 0; levelIndex < sortedLevels.length; levelIndex += 1) {
    const currentLevel = sortedLevels[levelIndex]!;
    const levelTopics = topics
      .filter((row) => row.levelId === currentLevel._id)
      .sort((a, b) => (a.topicOrder ?? Number.MAX_SAFE_INTEGER) - (b.topicOrder ?? Number.MAX_SAFE_INTEGER));

    const previousLevel = levelIndex > 0 ? sortedLevels[levelIndex - 1] : null;
    const previousLevelTopics = previousLevel
      ? topics.filter((row) => row.levelId === previousLevel._id)
      : [];
    const isLevelUnlocked =
      levelIndex === 0 ||
      previousLevelTopics.every((row) => progressByTopicId.get(row._id)?.isCompleted === true);

    for (let topicIndex = 0; topicIndex < levelTopics.length; topicIndex += 1) {
      const currentTopic = levelTopics[topicIndex]!;
      const previousTopic = topicIndex > 0 ? levelTopics[topicIndex - 1] : null;
      const isUnlocked =
        isLevelUnlocked &&
        (topicIndex === 0 || progressByTopicId.get(previousTopic!._id)?.isCompleted === true);

      const existing = progressByTopicId.get(currentTopic._id);
      if (existing) {
        if (existing.isUnlocked !== isUnlocked) {
          await ctx.db.patch(existing._id, {
            isUnlocked,
            updatedAt: now
          });
        }
      } else {
        const insertedId = await ctx.db.insert("guestTopicProgress", {
          deviceId,
          topicId: currentTopic._id,
          starsEarned: 0,
          isCompleted: false,
          isUnlocked,
          createdAt: now,
          updatedAt: now
        });
        progressByTopicId.set(currentTopic._id, {
          _id: insertedId,
          _creationTime: now,
          deviceId,
          topicId: currentTopic._id,
          starsEarned: 0,
          isUnlocked,
          isCompleted: false,
          createdAt: now,
          updatedAt: now
        });
      }
    }
  }

  let currentLevelId = sortedLevels[0]!._id;
  for (const currentLevel of sortedLevels) {
    const levelTopics = topics
      .filter((row) => row.levelId === currentLevel._id)
      .sort((a, b) => (a.topicOrder ?? Number.MAX_SAFE_INTEGER) - (b.topicOrder ?? Number.MAX_SAFE_INTEGER));
    if (levelTopics.length === 0) {
      currentLevelId = currentLevel._id;
      continue;
    }
    const firstTopicUnlocked = progressByTopicId.get(levelTopics[0]!._id)?.isUnlocked ?? false;
    if (!firstTopicUnlocked) {
      break;
    }
    currentLevelId = currentLevel._id;
    const allCompleted = levelTopics.every(
      (candidateTopic) => progressByTopicId.get(candidateTopic._id)?.isCompleted === true
    );
    if (!allCompleted) {
      break;
    }
  }

  if (existingPathProgress) {
    await ctx.db.patch(existingPathProgress._id, {
      currentLevelId,
      isActive: true,
      updatedAt: now
    });
    return;
  }

  await ctx.db.insert("guestPathProgress", {
    deviceId,
    pathId: level.pathId,
    currentLevelId,
    isActive: true,
    startedAt: now,
    updatedAt: now
  });
}
