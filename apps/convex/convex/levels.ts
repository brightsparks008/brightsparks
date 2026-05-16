import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/admin";

type LegacyGradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6";

function deriveLegacyGradeFromLevelOrder(levelOrder: number): LegacyGradeLevel {
  const rounded = Math.max(1, Math.min(7, Math.round(levelOrder)));
  const gradeByOrder: LegacyGradeLevel[] = ["K", "1", "2", "3", "4", "5", "6"];
  return gradeByOrder[rounded - 1] ?? "6";
}

export const listLevels = query({
  args: {
    pathId: v.optional(v.id("learningPaths"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const [paths, levels] = await Promise.all([
      ctx.db.query("learningPaths").collect(),
      args.pathId
        ? ctx.db.query("levels").withIndex("by_pathId", (q) => q.eq("pathId", args.pathId!)).collect()
        : ctx.db.query("levels").collect()
    ]);
    const pathById = new Map(paths.map((path) => [path._id, path] as const));

    return levels
      .map((level) => ({
        ...level,
        path: pathById.get(level.pathId) ?? null
      }))
      .sort((left, right) => {
        const leftPathOrder = pathById.get(left.pathId)?.displayOrder ?? Number.MAX_SAFE_INTEGER;
        const rightPathOrder = pathById.get(right.pathId)?.displayOrder ?? Number.MAX_SAFE_INTEGER;
        return leftPathOrder - rightPathOrder || left.levelOrder - right.levelOrder;
      });
  }
});

export const createLevel = mutation({
  args: {
    pathId: v.id("learningPaths"),
    name: v.string(),
    levelOrder: v.number(),
    mapIcon: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const path = await ctx.db.get(args.pathId);
    if (!path) {
      throw new ConvexError("Path not found.");
    }
    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Level name is required.");
    }
    const now = Date.now();
    const levelId = await ctx.db.insert("levels", {
      pathId: args.pathId,
      name,
      levelOrder: args.levelOrder,
      legacyGradeLevel: deriveLegacyGradeFromLevelOrder(args.levelOrder),
      ...(args.mapIcon?.trim() ? { mapIcon: args.mapIcon.trim() } : {}),
      createdAt: now,
      updatedAt: now
    });
    return { levelId };
  }
});

export const updateLevel = mutation({
  args: {
    levelId: v.id("levels"),
    pathId: v.id("learningPaths"),
    name: v.string(),
    levelOrder: v.number(),
    mapIcon: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const [existing, path] = await Promise.all([ctx.db.get(args.levelId), ctx.db.get(args.pathId)]);
    if (!existing) {
      throw new ConvexError("Level not found.");
    }
    if (!path) {
      throw new ConvexError("Path not found.");
    }

    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Level name is required.");
    }

    await ctx.db.patch(args.levelId, {
      pathId: args.pathId,
      name,
      levelOrder: args.levelOrder,
      legacyGradeLevel: deriveLegacyGradeFromLevelOrder(args.levelOrder),
      ...(args.mapIcon?.trim() ? { mapIcon: args.mapIcon.trim() } : { mapIcon: undefined }),
      updatedAt: Date.now()
    });

    return { levelId: args.levelId };
  }
});

export const deleteLevel = mutation({
  args: {
    levelId: v.id("levels")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.levelId);
    if (!existing) {
      throw new ConvexError("Level not found.");
    }

    const [firstTopic, firstPuzzleSet, firstLesson, firstPathProgress] = await Promise.all([
      ctx.db.query("topics").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).first(),
      ctx.db.query("puzzleSets").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).first(),
      ctx.db.query("lessons").withIndex("by_levelId", (q) => q.eq("levelId", args.levelId)).first(),
      ctx.db
        .query("userPathProgress")
        .filter((q) => q.eq(q.field("currentLevelId"), args.levelId))
        .first()
    ]);

    if (firstTopic || firstPuzzleSet || firstLesson || firstPathProgress) {
      throw new ConvexError("Cannot delete level while it is referenced.");
    }

    await ctx.db.delete(args.levelId);
    return { deleted: true as const };
  }
});

export const reorderLevels = mutation({
  args: {
    pathId: v.id("learningPaths"),
    orderedLevelIds: v.array(v.id("levels"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const levels = await ctx.db
      .query("levels")
      .withIndex("by_pathId", (q) => q.eq("pathId", args.pathId))
      .collect();

    if (levels.length !== args.orderedLevelIds.length) {
      throw new ConvexError("Reorder payload does not match level count.");
    }

    const byId = new Set(levels.map((level) => level._id));
    for (const levelId of args.orderedLevelIds) {
      if (!byId.has(levelId)) {
        throw new ConvexError("Reorder payload includes levels from another path.");
      }
    }

    const now = Date.now();
    for (const [index, levelId] of args.orderedLevelIds.entries()) {
      await ctx.db.patch(levelId, {
        levelOrder: index + 1,
        updatedAt: now
      });
    }

    return { updated: args.orderedLevelIds.length };
  }
});
