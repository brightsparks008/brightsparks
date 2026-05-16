import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/admin";

type Subject = "MATH" | "VALUES";

const CANONICAL_GRADE_SUBJECT_PATHS = new Set([
  "kinder math",
  "kinder values",
  "grade 1 math",
  "grade 1 values",
  "grade 2 math",
  "grade 2 values",
  "grade 3 math",
  "grade 3 values",
  "grade 4 math",
  "grade 4 values",
  "grade 5 math",
  "grade 5 values",
  "grade 6 math",
  "grade 6 values"
]);

function normalizePathName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function isCanonicalGradeSubjectPath(name: string) {
  return CANONICAL_GRADE_SUBJECT_PATHS.has(normalizePathName(name));
}

function resolvePathSubject(name: string): Subject {
  return normalizePathName(name).endsWith("values") ? "VALUES" : "MATH";
}

export const listLearningPaths = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [paths, levels] = await Promise.all([
      ctx.db.query("learningPaths").collect(),
      ctx.db.query("levels").collect()
    ]);
    const levelCountByPath = new Map<string, number>();
    for (const level of levels) {
      levelCountByPath.set(level.pathId, (levelCountByPath.get(level.pathId) ?? 0) + 1);
    }

    return paths
      .map((path) => ({
        ...path,
        levelCount: levelCountByPath.get(path._id) ?? 0
      }))
      .sort((left, right) => left.displayOrder - right.displayOrder);
  }
});

export const createLearningPath = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.string(),
    sceneImageUrl: v.optional(v.string()),
    displayOrder: v.number(),
    isActive: v.boolean()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Path name is required.");
    }

    const now = Date.now();
    const pathId = await ctx.db.insert("learningPaths", {
      name,
      icon: args.icon.trim(),
      ...(args.sceneImageUrl?.trim() ? { sceneImageUrl: args.sceneImageUrl.trim() } : {}),
      displayOrder: args.displayOrder,
      isActive: args.isActive,
      createdAt: now,
      updatedAt: now,
      ...(args.description?.trim() ? { description: args.description.trim() } : {})
    });

    return { pathId };
  }
});

export const updateLearningPath = mutation({
  args: {
    pathId: v.id("learningPaths"),
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.string(),
    sceneImageUrl: v.optional(v.string()),
    displayOrder: v.number(),
    isActive: v.boolean()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.pathId);
    if (!existing) {
      throw new ConvexError("Path not found.");
    }

    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Path name is required.");
    }

    await ctx.db.patch(args.pathId, {
      name,
      icon: args.icon.trim(),
      ...(args.sceneImageUrl?.trim()
        ? { sceneImageUrl: args.sceneImageUrl.trim() }
        : { sceneImageUrl: undefined }),
      displayOrder: args.displayOrder,
      isActive: args.isActive,
      updatedAt: Date.now(),
      ...(args.description?.trim() ? { description: args.description.trim() } : { description: undefined })
    });

    return { pathId: args.pathId };
  }
});

export const deleteLearningPath = mutation({
  args: {
    pathId: v.id("learningPaths")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.pathId);
    if (!existing) {
      throw new ConvexError("Path not found.");
    }

    const firstLevel = await ctx.db
      .query("levels")
      .withIndex("by_pathId", (q) => q.eq("pathId", args.pathId))
      .first();
    if (firstLevel) {
      throw new ConvexError("Delete all levels under this path first.");
    }

    await ctx.db.delete(args.pathId);
    return { deleted: true as const };
  }
});

export const resetAllLearningData = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const tablesToClear = [
      "attempts",
      "lessonAttempts",
      "lessonProgress",
      "puzzleSetProgress",
      "studentProgressSnapshots",
      "userTopicProgress",
      "userPathProgress",
      "puzzles",
      "lessons",
      "puzzleSets",
      "topics",
      "levels",
      "learningPaths"
    ] as const;

    const deletedByTable: Record<string, number> = {};

    for (const table of tablesToClear) {
      const rows = await ctx.db.query(table).collect();
      deletedByTable[table] = rows.length;
      for (const row of rows) {
        await ctx.db.delete(row._id);
      }
    }

    return {
      deletedByTable,
      totalDeleted: Object.values(deletedByTable).reduce((sum, value) => sum + value, 0)
    };
  }
});

export const bootstrapLearningPathsAndBackfill = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const now = Date.now();

    const paths = await ctx.db.query("learningPaths").collect();
    const pathByName = new Map(paths.map((path) => [path.name.trim().toLowerCase(), path] as const));

    const gradeSpecs = [
      { label: "Kinder", legacyGradeLevel: "K" as const },
      { label: "Grade 1", legacyGradeLevel: "1" as const },
      { label: "Grade 2", legacyGradeLevel: "2" as const },
      { label: "Grade 3", legacyGradeLevel: "3" as const },
      { label: "Grade 4", legacyGradeLevel: "4" as const },
      { label: "Grade 5", legacyGradeLevel: "5" as const },
      { label: "Grade 6", legacyGradeLevel: "6" as const }
    ];

    const defaultSpecs = gradeSpecs.flatMap((grade, gradeIndex) => [
      {
        name: `${grade.label} Math`,
        icon: "🔢",
        description: `${grade.label} math topics`,
        displayOrder: gradeIndex * 2,
        subject: "MATH" as const,
        legacyGradeLevel: grade.legacyGradeLevel
      },
      {
        name: `${grade.label} Values`,
        icon: "🌱",
        description: `${grade.label} values topics`,
        displayOrder: gradeIndex * 2 + 1,
        subject: "VALUES" as const,
        legacyGradeLevel: grade.legacyGradeLevel
      }
    ]);

    const ensuredPathIds = new Map<string, string>();

    let createdPaths = 0;
    for (const spec of defaultSpecs) {
      const key = spec.name.toLowerCase();
      const existing = pathByName.get(key);
      if (existing) {
        ensuredPathIds.set(spec.name, existing._id);
        continue;
      }
      const pathId = await ctx.db.insert("learningPaths", {
        name: spec.name,
        icon: spec.icon,
        description: spec.description,
        displayOrder: spec.displayOrder,
        isActive: true,
        createdAt: now,
        updatedAt: now
      });
      ensuredPathIds.set(spec.name, pathId);
      createdPaths += 1;
    }

    const levels = await ctx.db.query("levels").collect();
    const levelKeyToId = new Map<string, Id<"levels">>();
    for (const level of levels) {
      levelKeyToId.set(`${level.pathId}:${level.levelOrder}`, level._id);
    }

    const levelSpecs: Array<{
      pathName: string;
      subject: "MATH" | "VALUES";
      legacyGradeLevel: "K" | "1" | "2" | "3" | "4" | "5" | "6";
      levelOrder: number;
      name: string;
    }> = defaultSpecs.flatMap((path) =>
      ([1, 2, 3, 4, 5, 6] as const).map((topicOrder) => ({
        pathName: path.name,
        subject: path.subject,
        legacyGradeLevel: path.legacyGradeLevel,
        levelOrder: topicOrder,
        name: `Topic ${topicOrder}`
      }))
    );

    let createdLevels = 0;
    for (const spec of levelSpecs) {
      const pathId = ensuredPathIds.get(spec.pathName);
      if (!pathId) {
        continue;
      }
      const key = `${pathId}:${spec.levelOrder}`;
      const existingLevelId = levelKeyToId.get(key);
      if (existingLevelId) {
        const existingLevel = levels.find((level) => level._id === existingLevelId);
        if (
          existingLevel &&
          (existingLevel.name !== spec.name || existingLevel.legacyGradeLevel !== spec.legacyGradeLevel)
        ) {
          await ctx.db.patch(existingLevelId, {
            name: spec.name,
            legacyGradeLevel: spec.legacyGradeLevel,
            updatedAt: now
          });
        }
        continue;
      }
      const levelId = await ctx.db.insert("levels", {
        pathId: pathId as never,
        name: spec.name,
        levelOrder: spec.levelOrder,
        legacyGradeLevel: spec.legacyGradeLevel,
        createdAt: now,
        updatedAt: now
      });
      levelKeyToId.set(key, levelId);
      createdLevels += 1;
    }

    // Prefer canonical grade-subject paths when legacy four-path data still exists.
    const refreshedPaths = await ctx.db.query("learningPaths").collect();
    const refreshedLevels = await ctx.db.query("levels").collect();
    const pathOrderById = new Map(refreshedPaths.map((path) => [path._id, path.displayOrder] as const));
    const pathMetaById = new Map(
      refreshedPaths.map((path) => [
        path._id,
        {
          displayOrder: path.displayOrder,
          subject: resolvePathSubject(path.name),
          isCanonical: isCanonicalGradeSubjectPath(path.name)
        }
      ] as const)
    );

    const subjectAndGradeToCandidates = new Map<
      string,
      Array<{ levelId: string; pathOrder: number; levelOrder: number; isCanonical: boolean }>
    >();
    for (const level of refreshedLevels) {
      const pathMeta = pathMetaById.get(level.pathId);
      const subject = pathMeta?.subject ?? "MATH";
      const combiKey = `${subject}:${level.legacyGradeLevel}`;
      const list = subjectAndGradeToCandidates.get(combiKey) ?? [];
      list.push({
        levelId: level._id,
        pathOrder: pathOrderById.get(level.pathId) ?? Number.MAX_SAFE_INTEGER,
        levelOrder: level.levelOrder,
        isCanonical: pathMeta?.isCanonical ?? false
      });
      subjectAndGradeToCandidates.set(combiKey, list);
    }
    const subjectAndGradeToLevelId = new Map<string, string>();
    for (const [key, candidates] of subjectAndGradeToCandidates.entries()) {
      const winner = candidates.sort(
        (a, b) =>
          Number(b.isCanonical) - Number(a.isCanonical) ||
          a.pathOrder - b.pathOrder ||
          a.levelOrder - b.levelOrder
      )[0];
      if (winner) {
        subjectAndGradeToLevelId.set(key, winner.levelId);
      }
    }

    const [puzzleSets, lessons, topics] = await Promise.all([
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("lessons").collect(),
      ctx.db.query("topics").collect()
    ]);

    let backfilledPuzzleSets = 0;
    for (const puzzleSet of puzzleSets) {
      if (puzzleSet.levelId) {
        continue;
      }
      const subject = puzzleSet.subject ?? "MATH";
      const levelId = subjectAndGradeToLevelId.get(`${subject}:${puzzleSet.gradeLevel}`);
      if (!levelId) {
        continue;
      }
      await ctx.db.patch(puzzleSet._id, { levelId: levelId as never, updatedAt: now });
      backfilledPuzzleSets += 1;
    }

    let backfilledLessons = 0;
    for (const lesson of lessons) {
      if (lesson.levelId) {
        continue;
      }
      // Lessons don't have subject on themselves, they belong to topics which have subjects.
      // But we can fallback to MATH if we don't have the topic loaded yet, or load topics first.
      const topic = topics.find(t => t._id === lesson.topicId);
      const subject = topic?.subject ?? "MATH";
      const levelId = subjectAndGradeToLevelId.get(`${subject}:${lesson.gradeLevel}`);
      if (!levelId) {
        continue;
      }
      await ctx.db.patch(lesson._id, { levelId: levelId as never, updatedAt: now });
      backfilledLessons += 1;
    }

    const lessonLevelsByTopic = new Map<string, string[]>();
    for (const lesson of lessons) {
      const topic = topics.find(t => t._id === lesson.topicId);
      const subject = topic?.subject ?? "MATH";
      const levelId = lesson.levelId ?? subjectAndGradeToLevelId.get(`${subject}:${lesson.gradeLevel}`);
      if (!levelId) {
        continue;
      }
      const list = lessonLevelsByTopic.get(lesson.topicId) ?? [];
      list.push(levelId);
      lessonLevelsByTopic.set(lesson.topicId, list);
    }
    const setLevelsByTopic = new Map<string, string[]>();
    for (const puzzleSet of puzzleSets) {
      const subject = puzzleSet.subject ?? "MATH";
      const levelId = puzzleSet.levelId ?? subjectAndGradeToLevelId.get(`${subject}:${puzzleSet.gradeLevel}`);
      const topicId = puzzleSet.topicId;
      if (!topicId) {
        continue;
      }
      if (!levelId) {
        continue;
      }
      const list = setLevelsByTopic.get(topicId) ?? [];
      list.push(levelId);
      setLevelsByTopic.set(topicId, list);
    }

    const nextOrderByLevelId = new Map<string, number>();
    for (const topic of topics) {
      if (!topic.levelId || topic.topicOrder === undefined) {
        continue;
      }
      nextOrderByLevelId.set(topic.levelId, Math.max(nextOrderByLevelId.get(topic.levelId) ?? -1, topic.topicOrder));
    }

    let backfilledTopics = 0;
    const unresolvedTopics: string[] = [];

    for (const topic of topics) {
      if (topic.levelId) {
        continue;
      }
      const levelVotes = new Map<string, number>();
      const votes = [...(lessonLevelsByTopic.get(topic._id) ?? []), ...(setLevelsByTopic.get(topic._id) ?? [])];
      for (const levelId of votes) {
        levelVotes.set(levelId, (levelVotes.get(levelId) ?? 0) + 1);
      }
      if (levelVotes.size === 0) {
        unresolvedTopics.push(topic._id);
        continue;
      }
      const ranked = [...levelVotes.entries()].sort((a, b) => b[1] - a[1]);
      if (ranked.length > 1 && ranked[0]![1] === ranked[1]![1]) {
        unresolvedTopics.push(topic._id);
        continue;
      }
      const dominantLevelId = ranked[0]![0];
      const nextOrder = (nextOrderByLevelId.get(dominantLevelId) ?? -1) + 1;
      nextOrderByLevelId.set(dominantLevelId, nextOrder);
      await ctx.db.patch(topic._id, {
        levelId: dominantLevelId as never,
        topicOrder: topic.topicOrder ?? nextOrder,
        updatedAt: now
      });
      backfilledTopics += 1;
    }

    return {
      createdPaths,
      createdLevels,
      backfilledPuzzleSets,
      backfilledLessons,
      backfilledTopics,
      unresolvedTopicCount: unresolvedTopics.length,
      unresolvedTopicIds: unresolvedTopics
    };
  }
});

export const getLevelMapForPath = query({
  args: { pathId: v.id("learningPaths") },
  handler: async (ctx, { pathId }) => {
    await requireAdmin(ctx);

    const [levels, puzzleSets, lessons, topics] = await Promise.all([
      ctx.db.query("levels").withIndex("by_pathId", (q) => q.eq("pathId", pathId)).collect(),
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("lessons").collect(),
      ctx.db.query("topics").collect()
    ]);

    const topicById = new Map(topics.map((t) => [t._id, t] as const));

    return levels
      .sort((a, b) => a.levelOrder - b.levelOrder)
      .map((level) => ({
        ...level,
        puzzleSets: puzzleSets
          .filter((ps) => ps.levelId === level._id)
          .sort((a, b) => a.setOrder - b.setOrder)
          .map((ps) => ({
            _id: ps._id,
            title: ps.title,
            setOrder: ps.setOrder,
            subject: ps.subject,
            difficulty: ps.difficulty,
            puzzleType: ps.puzzleType ?? null,
            isPublished: ps.isPublished,
            topicId: ps.topicId ?? null
          })),
        lessons: lessons
          .filter((l) => l.levelId === level._id)
          .sort((a, b) => a.updatedAt - b.updatedAt)
          .map((l) => ({
            _id: l._id,
            title: l.title,
            topicName: topicById.get(l.topicId)?.name ?? "",
            topicId: l.topicId,
            isPublished: l.isPublished,
            difficulty: l.difficulty
          }))
      }));
  }
});

export const listLevelBackfillCandidates = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [paths, levels] = await Promise.all([
      ctx.db.query("learningPaths").collect(),
      ctx.db.query("levels").collect()
    ]);
    const pathById = new Map(paths.map((path) => [path._id, path] as const));

    const grouped = levels
      .map((level) => ({
        levelId: level._id,
        levelName: level.name,
        legacyGradeLevel: level.legacyGradeLevel,
        pathId: level.pathId,
        pathName: pathById.get(level.pathId)?.name ?? "Unknown path",
        levelOrder: level.levelOrder,
        pathOrder: pathById.get(level.pathId)?.displayOrder ?? Number.MAX_SAFE_INTEGER
      }))
      .sort((a, b) => a.pathOrder - b.pathOrder || a.levelOrder - b.levelOrder);

    const recommendedByGrade = new Map<string, string>();
    for (const row of grouped) {
      if (!recommendedByGrade.has(row.legacyGradeLevel)) {
        recommendedByGrade.set(row.legacyGradeLevel, row.levelId);
      }
    }

    return {
      levels: grouped,
      recommendedByGrade: Object.fromEntries(recommendedByGrade.entries())
    };
  }
});
