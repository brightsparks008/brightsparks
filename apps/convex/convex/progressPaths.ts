import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { requireStudentProfile } from "./lib/student";

function clampStars(value: number) {
  if (!Number.isInteger(value)) {
    throw new ConvexError("Stars must be a whole number.");
  }
  if (value < 0 || value > 3) {
    throw new ConvexError("Stars must be between 0 and 3.");
  }
  return value;
}

export const getPathProgressForCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireStudentProfile(ctx);

    const [paths, levels, topics, pathProgress, topicProgress] = await Promise.all([
      ctx.db.query("learningPaths").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("topics").collect(),
      ctx.db.query("userPathProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ctx.db
        .query("userTopicProgress")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .collect()
    ]);

    const levelById = new Map(levels.map((level) => [level._id, level] as const));
    const topicsByLevel = new Map<string, Array<(typeof topics)[number]>>();
    for (const topic of topics) {
      if (!topic.levelId) continue;
      const list = topicsByLevel.get(topic.levelId) ?? [];
      list.push(topic);
      topicsByLevel.set(topic.levelId, list);
    }
    for (const list of topicsByLevel.values()) {
      list.sort((a, b) => (a.topicOrder ?? Number.MAX_SAFE_INTEGER) - (b.topicOrder ?? Number.MAX_SAFE_INTEGER));
    }
    const topicProgressByTopicId = new Map(topicProgress.map((row) => [row.topicId, row] as const));
    const pathProgressByPathId = new Map(pathProgress.map((row) => [row.pathId, row] as const));

    return paths
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((path) => {
        const pathLevels = levels
          .filter((level) => level.pathId === path._id)
          .sort((a, b) => a.levelOrder - b.levelOrder)
          .map((level) => ({
            ...level,
            topics: (topicsByLevel.get(level._id) ?? []).map((topic) => ({
              ...topic,
              progress: topicProgressByTopicId.get(topic._id) ?? null
            }))
          }));
        return {
          ...path,
          progress: pathProgressByPathId.get(path._id) ?? null,
          levels: pathLevels
        };
      });
  }
});

export const updateCurrentUserTopicProgress = mutation({
  args: {
    topicId: v.id("topics"),
    starsEarned: v.number(),
    lastPlayedAt: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const { userId } = await requireStudentProfile(ctx);

    const topic = await ctx.db.get(args.topicId);
    if (!topic) {
      throw new ConvexError("Topic not found.");
    }
    if (!topic.levelId) {
      throw new ConvexError("Topic has no assigned level.");
    }
    const level = await ctx.db.get(topic.levelId);
    if (!level) {
      throw new ConvexError("Topic level not found.");
    }
    const path = await ctx.db.get(level.pathId);
    if (!path) {
      throw new ConvexError("Learning path not found.");
    }

    const starsEarned = clampStars(args.starsEarned);
    const isCompleted = starsEarned === 3;
    const now = Date.now();
    const existing = await ctx.db
      .query("userTopicProgress")
      .withIndex("by_userId_topicId", (q) => q.eq("userId", userId).eq("topicId", args.topicId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        starsEarned,
        isCompleted,
        updatedAt: now,
        ...(args.lastPlayedAt !== undefined ? { lastPlayedAt: args.lastPlayedAt } : {})
      });
    } else {
      await ctx.db.insert("userTopicProgress", {
        userId,
        topicId: args.topicId,
        starsEarned,
        isCompleted,
        isUnlocked: false,
        createdAt: now,
        updatedAt: now,
        ...(args.lastPlayedAt !== undefined ? { lastPlayedAt: args.lastPlayedAt } : {})
      });
    }

    await recomputePathUnlocks(ctx, {
      userId,
      pathId: path._id
    });

    const refreshed = await ctx.db
      .query("userTopicProgress")
      .withIndex("by_userId_topicId", (q) => q.eq("userId", userId).eq("topicId", args.topicId))
      .unique();

    return {
      topicId: args.topicId,
      starsEarned: refreshed?.starsEarned ?? starsEarned,
      isCompleted: refreshed?.isCompleted ?? isCompleted,
      isUnlocked: refreshed?.isUnlocked ?? false
    };
  }
});

async function recomputePathUnlocks(
  ctx: MutationCtx,
  {
    userId,
    pathId
  }: {
    userId: Id<"users">;
    pathId: Id<"learningPaths">;
  }
) {
  const [levels, allTopics, allTopicProgress, existingPathProgress] = await Promise.all([
    ctx.db
      .query("levels")
      .withIndex("by_pathId", (q) => q.eq("pathId", pathId))
      .collect(),
    ctx.db.query("topics").collect(),
    ctx.db.query("userTopicProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
    ctx.db
      .query("userPathProgress")
      .withIndex("by_userId_pathId", (q) => q.eq("userId", userId).eq("pathId", pathId))
      .unique()
  ]);

  const sortedLevels = [...levels].sort((a, b) => a.levelOrder - b.levelOrder);
  if (sortedLevels.length === 0) {
    return;
  }

    const levelIds = new Set<Id<"levels">>(sortedLevels.map((level) => level._id));
  const topics = allTopics
    .filter((topic) => topic.levelId && levelIds.has(topic.levelId))
    .sort((a, b) => {
      const levelA = sortedLevels.find((level) => level._id === a.levelId)?.levelOrder ?? Number.MAX_SAFE_INTEGER;
      const levelB = sortedLevels.find((level) => level._id === b.levelId)?.levelOrder ?? Number.MAX_SAFE_INTEGER;
      if (levelA !== levelB) return levelA - levelB;
      return (a.topicOrder ?? Number.MAX_SAFE_INTEGER) - (b.topicOrder ?? Number.MAX_SAFE_INTEGER);
    });

  const progressByTopicId = new Map(allTopicProgress.map((row) => [row.topicId, row] as const));
  const now = Date.now();

  const topicIdsByLevel = new Map<Id<"levels">, Id<"topics">[]>();
  for (const topic of topics) {
    if (!topic.levelId) continue;
      const list = topicIdsByLevel.get(topic.levelId) ?? [];
      list.push(topic._id);
      topicIdsByLevel.set(topic.levelId, list);
  }

  const completedByTopicId = new Map<Id<"topics">, boolean>();
  for (const topic of topics) {
    completedByTopicId.set(topic._id, progressByTopicId.get(topic._id)?.isCompleted ?? false);
  }

  for (let levelIndex = 0; levelIndex < sortedLevels.length; levelIndex += 1) {
    const level = sortedLevels[levelIndex]!;
    const topicIds = topicIdsByLevel.get(level._id) ?? [];
    const prevLevel = levelIndex === 0 ? null : sortedLevels[levelIndex - 1]!;
    const prevLevelTopicIds = prevLevel ? topicIdsByLevel.get(prevLevel._id) ?? [] : [];
    const isLevelUnlocked =
      levelIndex === 0 || prevLevelTopicIds.every((topicId) => completedByTopicId.get(topicId) === true);

    for (let topicIndex = 0; topicIndex < topicIds.length; topicIndex += 1) {
      const topicId = topicIds[topicIndex]!;
      const previousTopicId = topicIndex === 0 ? null : topicIds[topicIndex - 1]!;
      const isUnlocked =
        isLevelUnlocked && (topicIndex === 0 || completedByTopicId.get(previousTopicId!) === true);
      const existing = progressByTopicId.get(topicId);
      if (existing) {
        if (existing.isUnlocked !== isUnlocked) {
          await ctx.db.patch(existing._id, {
            isUnlocked,
            updatedAt: now
          });
        }
      } else {
        const docId = await ctx.db.insert("userTopicProgress", {
          userId,
          topicId: topicId as never,
          starsEarned: 0,
          isCompleted: false,
          isUnlocked,
          createdAt: now,
          updatedAt: now
        });
        progressByTopicId.set(topicId, {
          _id: docId,
          _creationTime: now,
          userId,
          topicId: topicId as never,
          starsEarned: 0,
          isCompleted: false,
          isUnlocked,
          createdAt: now,
          updatedAt: now
        });
      }
    }
  }

  // Set current level to the first unlocked level that still has incomplete topics.
  let currentLevelId = sortedLevels[0]!._id;
  for (const level of sortedLevels) {
    const topicIds = topicIdsByLevel.get(level._id) ?? [];
    if (topicIds.length === 0) {
      currentLevelId = level._id;
      continue;
    }
    const firstTopicProgress = progressByTopicId.get(topicIds[0]!);
    const levelUnlocked = firstTopicProgress?.isUnlocked ?? false;
    if (!levelUnlocked) {
      break;
    }
    currentLevelId = level._id;
    const allCompleted = topicIds.every((topicId) => progressByTopicId.get(topicId)?.isCompleted === true);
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
  } else {
    await ctx.db.insert("userPathProgress", {
      userId,
      pathId,
      currentLevelId,
      isActive: true,
      startedAt: now,
      updatedAt: now
    });
  }
}
