import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/admin";
import { resolveLegacyGradeLevelOrThrow } from "./lib/levels";

const subject = v.union(v.literal("MATH"), v.literal("VALUES"));
const difficulty = v.union(v.literal("EASY"), v.literal("MEDIUM"), v.literal("HARD"));
const gradeLevel = v.union(
  v.literal("K"),
  v.literal("1"),
  v.literal("2"),
  v.literal("3"),
  v.literal("4"),
  v.literal("5"),
  v.literal("6")
);
const supportedPuzzleType = v.union(
  v.literal("image-multichoice"),
  v.literal("memory-match"),
  v.literal("pattern-puzzle"),
  v.literal("word-pair-matching"),
  v.literal("word-scramble"),
  v.literal("word-search"),
  v.literal("word-to-picture-matching"),
  v.literal("picture-to-picture-matching"),
  v.literal("image-counter"),
  v.literal("image-arithmetic")
);

type SupportedType =
  | "image-multichoice"
  | "memory-match"
  | "pattern-puzzle"
  | "word-pair-matching"
  | "word-scramble"
  | "word-search"
  | "word-to-picture-matching"
  | "picture-to-picture-matching"
  | "image-counter"
  | "image-arithmetic";

export const listPuzzleSets = query({
  args: {
    subject: v.optional(subject),
    pathId: v.optional(v.id("learningPaths")),
    levelId: v.optional(v.id("levels")),
    difficulty: v.optional(difficulty),
    gradeLevel: v.optional(gradeLevel),
    isPublished: v.optional(v.boolean()),
    search: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const [puzzleSets, puzzles, levels, paths] = await Promise.all([
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("puzzles").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("learningPaths").collect()
    ]);

    const search = args.search?.trim().toLowerCase();
    const levelById = new Map(levels.map((level) => [level._id, level] as const));
    const pathById = new Map(paths.map((path) => [path._id, path] as const));
    const puzzleCountBySet = new Map<string, number>();
    const puzzleTypesBySet = new Map<string, string[]>();

    for (const puzzle of puzzles) {
      const key = puzzle.puzzleSetId;
      puzzleCountBySet.set(key, (puzzleCountBySet.get(key) ?? 0) + 1);
      const existingTypes = puzzleTypesBySet.get(key);
      if (existingTypes) {
        existingTypes.push(puzzle.type);
      } else {
        puzzleTypesBySet.set(key, [puzzle.type]);
      }
    }

    return puzzleSets
      .map((set) => {
        const level = levelById.get(set.levelId) ?? null;
        const path = level ? pathById.get(level.pathId) ?? null : null;
        const resolvedType = resolvePuzzleSetType({
          storedPuzzleType: set.puzzleType,
          puzzleTypes: puzzleTypesBySet.get(set._id) ?? []
        });
        return {
          ...set,
          level,
          path,
          puzzleCount: puzzleCountBySet.get(set._id) ?? 0,
          resolvedPuzzleType: resolvedType.puzzleType,
          hasMixedPuzzleTypes: resolvedType.hasMixedTypes
        };
      })
      .filter((set) => (args.subject ? set.subject === args.subject : true))
      .filter((set) => (args.pathId ? set.path?._id === args.pathId : true))
      .filter((set) => (args.levelId ? set.levelId === args.levelId : true))
      .filter((set) => (args.difficulty ? set.difficulty === args.difficulty : true))
      .filter((set) => (args.gradeLevel ? set.gradeLevel === args.gradeLevel : true))
      .filter((set) =>
        args.isPublished === undefined ? true : set.isPublished === args.isPublished
      )
      .filter((set) => {
        if (!search) return true;
        return (
          set.title.toLowerCase().includes(search) ||
          set.level?.name.toLowerCase().includes(search) ||
          set.path?.name.toLowerCase().includes(search) ||
          false
        );
      })
      .sort((left, right) => {
        if (left.levelId !== right.levelId) {
          const leftPathOrder = left.path?.displayOrder ?? Number.MAX_SAFE_INTEGER;
          const rightPathOrder = right.path?.displayOrder ?? Number.MAX_SAFE_INTEGER;
          if (leftPathOrder !== rightPathOrder) {
            return leftPathOrder - rightPathOrder;
          }
          const leftLevelOrder = left.level?.levelOrder ?? Number.MAX_SAFE_INTEGER;
          const rightLevelOrder = right.level?.levelOrder ?? Number.MAX_SAFE_INTEGER;
          if (leftLevelOrder !== rightLevelOrder) {
            return leftLevelOrder - rightLevelOrder;
          }
        }
        if (left.setOrder !== right.setOrder) {
          return left.setOrder - right.setOrder;
        }
        return left.updatedAt - right.updatedAt;
      });
  }
});

export const createPuzzleSet = mutation({
  args: {
    subject,
    levelId: v.id("levels"),
    setOrder: v.number(),
    title: v.string(),
    description: v.optional(v.string()),
    puzzleType: supportedPuzzleType,
    difficulty,
    totalTimeLimit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    await requireLevel(ctx, args.levelId);
    const legacyGrade = await resolveLegacyGradeLevelOrThrow(ctx, args.levelId);
    const setOrder = normalizeSetOrder(args.setOrder);

    const title = args.title.trim();
    if (!title) {
      throw new ConvexError("Puzzle set title is required.");
    }

    const description = args.description?.trim();
    const now = Date.now();
    const puzzleSetId = await ctx.db.insert("puzzleSets", {
      subject: args.subject,
      levelId: args.levelId,
      setOrder,
      title,
      puzzleType: args.puzzleType,
      difficulty: args.difficulty,
      gradeLevel: legacyGrade,
      isPublished: false,
      createdAt: now,
      updatedAt: now,
      ...(description ? { description } : {}),
      ...(args.totalTimeLimit !== undefined ? { totalTimeLimit: args.totalTimeLimit } : {})
    });

    return { puzzleSetId };
  }
});

export const updatePuzzleSetMetadata = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    subject,
    levelId: v.id("levels"),
    setOrder: v.number(),
    title: v.string(),
    description: v.optional(v.string()),
    puzzleType: supportedPuzzleType,
    difficulty,
    totalTimeLimit: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.puzzleSetId);
    if (!existing) {
      throw new ConvexError("Puzzle set not found.");
    }

    await requireLevel(ctx, args.levelId);
    const legacyGrade = await resolveLegacyGradeLevelOrThrow(ctx, args.levelId);
    const setOrder = normalizeSetOrder(args.setOrder);

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();

    const conflictingPuzzle = puzzles.find((puzzle) => puzzle.type !== args.puzzleType);
    if (conflictingPuzzle) {
      throw new ConvexError(
        "Cannot change puzzle type: this set already contains puzzles of another type."
      );
    }

    const title = args.title.trim();
    if (!title) {
      throw new ConvexError("Puzzle set title is required.");
    }

    const description = args.description?.trim();
    await ctx.db.replace(args.puzzleSetId, {
      subject: args.subject,
      levelId: args.levelId,
      setOrder,
      title,
      puzzleType: args.puzzleType,
      createdAt: existing.createdAt,
      updatedAt: Date.now(),
      isPublished: existing.isPublished,
      difficulty: args.difficulty,
      gradeLevel: legacyGrade,
      ...(description ? { description } : {}),
      ...(args.totalTimeLimit !== undefined ? { totalTimeLimit: args.totalTimeLimit } : {})
    });

    return { puzzleSetId: args.puzzleSetId };
  }
});

export const deletePuzzleSet = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.puzzleSetId);
    if (!existing) {
      throw new ConvexError("Puzzle set not found.");
    }

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();

    for (const puzzle of puzzles) {
      await ctx.db.delete(puzzle._id);
    }

    await ctx.db.delete(args.puzzleSetId);

    return { deleted: true as const };
  }
});

export const setPuzzleSetPublished = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    isPublished: v.boolean()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.puzzleSetId);
    if (!existing) {
      throw new ConvexError("Puzzle set not found.");
    }

    await ctx.db.patch(args.puzzleSetId, {
      isPublished: args.isPublished,
      updatedAt: Date.now()
    });

    return { puzzleSetId: args.puzzleSetId, isPublished: args.isPublished };
  }
});

export const duplicatePuzzleSet = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const source = await ctx.db.get(args.puzzleSetId);
    if (!source) {
      throw new ConvexError("Puzzle set not found.");
    }

    const now = Date.now();
    const newSetId = await ctx.db.insert("puzzleSets", {
      levelId: source.levelId,
      subject: source.subject,
      setOrder: await getNextSetOrderForLevel(ctx, source.levelId),
      title: `Copy of ${source.title}`,
      difficulty: source.difficulty,
      gradeLevel: source.gradeLevel,
      isPublished: false,
      createdAt: now,
      updatedAt: now,
      ...(source.description ? { description: source.description } : {}),
      ...(source.puzzleType ? { puzzleType: source.puzzleType } : {}),
      ...(source.totalTimeLimit !== undefined ? { totalTimeLimit: source.totalTimeLimit } : {})
    });

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();

    const sorted = puzzles.sort((a, b) => a.order - b.order);
    for (const puzzle of sorted) {
      await ctx.db.insert("puzzles", {
        puzzleSetId: newSetId,
        type: puzzle.type,
        order: puzzle.order,
        data: puzzle.data,
        points: puzzle.points,
        createdAt: now,
        updatedAt: now,
        ...(puzzle.timeLimit !== undefined ? { timeLimit: puzzle.timeLimit } : {})
      });
    }

    return { puzzleSetId: newSetId };
  }
});

export const reorderPuzzleSets = mutation({
  args: {
    orderedPuzzleSetIds: v.array(v.id("puzzleSets"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const puzzleSets = await Promise.all(
      args.orderedPuzzleSetIds.map((id) => ctx.db.get(id))
    );

    const missing = puzzleSets.findIndex((set) => set === null);
    if (missing !== -1) {
      throw new ConvexError(`Puzzle set at index ${missing} not found.`);
    }

    const now = Date.now();
    for (const [index, puzzleSetId] of args.orderedPuzzleSetIds.entries()) {
      await ctx.db.patch(puzzleSetId, {
        setOrder: index + 1,
        updatedAt: now
      });
    }

    return { updated: args.orderedPuzzleSetIds.length };
  }
});

export const updatePuzzleSetLevelAndOrder = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    levelId: v.id("levels")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.puzzleSetId);
    if (!existing) {
      throw new ConvexError("Puzzle set not found.");
    }

    await requireLevel(ctx, args.levelId);
    const legacyGrade = await resolveLegacyGradeLevelOrThrow(ctx, args.levelId);
    
    let newSetOrder = existing.setOrder;
    if (existing.levelId !== args.levelId) {
       newSetOrder = await getNextSetOrderForLevel(ctx, args.levelId);
    }

    await ctx.db.patch(args.puzzleSetId, {
      levelId: args.levelId,
      gradeLevel: legacyGrade,
      setOrder: newSetOrder,
      updatedAt: Date.now()
    });

    return { puzzleSetId: args.puzzleSetId };
  }
});

export const getPuzzleSetDetail = query({
  args: {
    puzzleSetId: v.id("puzzleSets")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const puzzleSet = await ctx.db.get(args.puzzleSetId);
    if (!puzzleSet) {
      return null;
    }

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();
    const level = await ctx.db.get(puzzleSet.levelId);
    const path = level ? await ctx.db.get(level.pathId) : null;

    return {
      ...puzzleSet,
      ...resolvePuzzleSetType({
        storedPuzzleType: puzzleSet.puzzleType,
        puzzleTypes: puzzles.map((puzzle) => puzzle.type)
      }),
      level,
      path,
      puzzles: puzzles.sort((left, right) => left.order - right.order)
    };
  }
});

export const backfillPuzzleSetHierarchy = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [puzzleSets, topics] = await Promise.all([
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("topics").collect()
    ]);
    const topicById = new Map(topics.map((topic) => [topic._id, topic] as const));
    const updatedIds: Array<Id<"puzzleSets">> = [];

    type BackfillRow = {
      id: Id<"puzzleSets">;
      levelId: Id<"levels">;
      updatedAt: number;
      createdAt: number;
      topicOrder: number;
      title: string;
      fallbackSubject: "MATH" | "VALUES";
      needsSubject: boolean;
      needsOrder: boolean;
    };

    const rowsByLevel = new Map<string, BackfillRow[]>();
    for (const puzzleSet of puzzleSets as Array<any>) {
      const topic = puzzleSet.topicId ? topicById.get(puzzleSet.topicId) ?? null : null;
      const resolvedLevelId = puzzleSet.levelId ?? topic?.levelId ?? null;
      if (!resolvedLevelId) {
        continue;
      }
      const fallbackSubject = (puzzleSet.subject ?? topic?.subject ?? "MATH") as "MATH" | "VALUES";
      const needsSubject = puzzleSet.subject === undefined;
      const needsOrder = puzzleSet.setOrder === undefined;
      const list = rowsByLevel.get(resolvedLevelId) ?? [];
      list.push({
        id: puzzleSet._id,
        levelId: resolvedLevelId,
        updatedAt: puzzleSet.updatedAt,
        createdAt: puzzleSet.createdAt,
        topicOrder: topic?.topicOrder ?? Number.MAX_SAFE_INTEGER,
        title: puzzleSet.title ?? "",
        fallbackSubject,
        needsSubject,
        needsOrder
      });
      rowsByLevel.set(resolvedLevelId, list);
    }

    for (const [, rows] of rowsByLevel.entries()) {
      const sorted = [...rows].sort((left, right) => {
        if (left.topicOrder !== right.topicOrder) return left.topicOrder - right.topicOrder;
        if (left.createdAt !== right.createdAt) return left.createdAt - right.createdAt;
        if (left.updatedAt !== right.updatedAt) return left.updatedAt - right.updatedAt;
        return left.title.localeCompare(right.title);
      });
      for (let index = 0; index < sorted.length; index += 1) {
        const row = sorted[index]!;
        if (!row.needsSubject && !row.needsOrder) {
          continue;
        }
        await ctx.db.patch(row.id, {
          ...(row.needsSubject ? { subject: row.fallbackSubject } : {}),
          ...(row.needsOrder ? { setOrder: index + 1 } : {}),
          ...(row.needsSubject || row.needsOrder ? { levelId: row.levelId } : {}),
          updatedAt: Date.now()
        } as never);
        updatedIds.push(row.id);
      }
    }

    return {
      updatedCount: updatedIds.length,
      updatedIds
    };
  }
});

async function requireLevel(ctx: any, levelId: Id<"levels">) {
  const level = await ctx.db.get(levelId);
  if (!level) {
    throw new ConvexError("Level not found.");
  }
}

async function getNextSetOrderForLevel(
  ctx: any,
  levelId: Id<"levels">
) {
  const sets = await ctx.db
    .query("puzzleSets")
    .withIndex("by_levelId", (q: any) => q.eq("levelId", levelId))
    .collect();
  const maxOrder = sets.reduce((max: number, current: any) => Math.max(max, current.setOrder), 0);
  return maxOrder + 1;
}

function normalizeSetOrder(raw: number) {
  if (!Number.isInteger(raw) || raw < 1) {
    throw new ConvexError("Set order must be a whole number greater than 0.");
  }
  return raw;
}

function resolvePuzzleSetType({
  storedPuzzleType,
  puzzleTypes
}: {
  storedPuzzleType: unknown;
  puzzleTypes: string[];
}) {
  const normalizedStoredType = isSupportedType(storedPuzzleType) ? storedPuzzleType : null;
  const validPuzzleTypes = puzzleTypes.filter((type): type is SupportedType =>
    isSupportedType(type)
  );
  const uniqueTypes = [...new Set(validPuzzleTypes)];

  const hasMixedTypes = uniqueTypes.length > 1;
  if (hasMixedTypes) {
    return {
      puzzleType: normalizedStoredType,
      hasMixedTypes
    };
  }

  const inferredType = uniqueTypes[0] ?? null;
  return {
    puzzleType: normalizedStoredType ?? inferredType,
    hasMixedTypes
  };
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
    value === "picture-to-picture-matching" ||
    value === "image-counter" ||
    value === "image-arithmetic"
  );
}
