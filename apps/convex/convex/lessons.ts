import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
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

const lessonContentValidator = v.object({
  videoUrl: v.optional(v.string()),
  conceptTitle: v.string(),
  conceptBody: v.string(),
  examples: v.array(
    v.object({
      id: v.string(),
      prompt: v.string(),
      visual: v.optional(v.string()),
      steps: v.array(v.string()),
      answer: v.string()
    })
  ),
  practiceQuestions: v.array(
    v.object({
      id: v.string(),
      prompt: v.string(),
      visual: v.optional(v.string()),
      choices: v.array(
        v.object({
          id: v.string(),
          text: v.string(),
          isCorrect: v.boolean()
        })
      )
    })
  )
});

type LessonContent = {
  videoUrl?: string;
  conceptTitle: string;
  conceptBody: string;
  examples: Array<{
    id: string;
    prompt: string;
    visual?: string;
    steps: string[];
    answer: string;
  }>;
  practiceQuestions: Array<{
    id: string;
    prompt: string;
    visual?: string;
    choices: Array<{
      id: string;
      text: string;
      isCorrect: boolean;
    }>;
  }>;
};

export const listLessons = query({
  args: {
    subject: v.optional(subject),
    pathId: v.optional(v.id("learningPaths")),
    levelId: v.optional(v.id("levels")),
    topicId: v.optional(v.id("topics")),
    difficulty: v.optional(difficulty),
    gradeLevel: v.optional(gradeLevel),
    isPublished: v.optional(v.boolean()),
    search: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const [lessons, topics, levels, paths] = await Promise.all([
      ctx.db.query("lessons").collect(),
      ctx.db.query("topics").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("learningPaths").collect()
    ]);

    const search = args.search?.trim().toLowerCase();
    const topicById = new Map(topics.map((topic) => [topic._id, topic]));
    const levelById = new Map(levels.map((level) => [level._id, level] as const));
    const pathById = new Map(paths.map((path) => [path._id, path] as const));

    return lessons
      .map((lesson) => {
        const topic = topicById.get(lesson.topicId) ?? null;
        const level = lesson.levelId ? levelById.get(lesson.levelId) ?? null : null;
        const path = level ? pathById.get(level.pathId) ?? null : null;
        return {
          ...lesson,
          level,
          path,
          topic,
          exampleCount: lesson.content.examples.length,
          questionCount: lesson.content.practiceQuestions.length
        };
      })
      .filter((lesson) => (args.subject ? lesson.topic?.subject === args.subject : true))
      .filter((lesson) => (args.pathId ? lesson.path?._id === args.pathId : true))
      .filter((lesson) => (args.levelId ? lesson.levelId === args.levelId : true))
      .filter((lesson) => (args.topicId ? lesson.topicId === args.topicId : true))
      .filter((lesson) => (args.difficulty ? lesson.difficulty === args.difficulty : true))
      .filter((lesson) => (args.gradeLevel ? lesson.gradeLevel === args.gradeLevel : true))
      .filter((lesson) =>
        args.isPublished === undefined ? true : lesson.isPublished === args.isPublished
      )
      .filter((lesson) =>
        search
          ? lesson.title.toLowerCase().includes(search) ||
            lesson.topic?.name.toLowerCase().includes(search) ||
            false
          : true
      )
      .sort((left, right) => right.updatedAt - left.updatedAt);
  }
});

export const createLesson = mutation({
  args: {
    topicId: v.id("topics"),
    levelId: v.id("levels"),
    title: v.string(),
    difficulty,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const topic = await ctx.db.get(args.topicId);
    if (!topic) {
      throw new ConvexError("Topic not found.");
    }
    const legacyGrade = await resolveLegacyGradeLevelOrThrow(ctx, args.levelId);

    const title = args.title.trim();
    if (!title) {
      throw new ConvexError("Lesson title is required.");
    }

    const now = Date.now();
    const lessonId = await ctx.db.insert("lessons", {
      topicId: args.topicId,
      levelId: args.levelId,
      title,
      difficulty: args.difficulty,
      gradeLevel: legacyGrade,
      isPublished: false,
      content: {
        videoUrl: "",
        conceptTitle: "",
        conceptBody: "",
        examples: [],
        practiceQuestions: []
      },
      createdAt: now,
      updatedAt: now
    });

    return { lessonId };
  }
});

export const updateLessonMetadata = mutation({
  args: {
    lessonId: v.id("lessons"),
    topicId: v.id("topics"),
    levelId: v.id("levels"),
    title: v.string(),
    difficulty,
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.lessonId);
    if (!existing) {
      throw new ConvexError("Lesson not found.");
    }

    const topic = await ctx.db.get(args.topicId);
    if (!topic) {
      throw new ConvexError("Topic not found.");
    }
    const legacyGrade = await resolveLegacyGradeLevelOrThrow(ctx, args.levelId);

    const title = args.title.trim();
    if (!title) {
      throw new ConvexError("Lesson title is required.");
    }

    await ctx.db.patch(args.lessonId, {
      topicId: args.topicId,
      levelId: args.levelId,
      title,
      difficulty: args.difficulty,
      gradeLevel: legacyGrade,
      updatedAt: Date.now()
    });

    return { lessonId: args.lessonId };
  }
});

export const updateLessonContent = mutation({
  args: {
    lessonId: v.id("lessons"),
    content: lessonContentValidator
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.lessonId);
    if (!existing) {
      throw new ConvexError("Lesson not found.");
    }

    const normalized = normalizeContent(args.content);
    validateLessonContentStructure(normalized);

    await ctx.db.patch(args.lessonId, {
      content: normalized,
      updatedAt: Date.now()
    });

    return { lessonId: args.lessonId };
  }
});

export const setLessonPublished = mutation({
  args: {
    lessonId: v.id("lessons"),
    isPublished: v.boolean()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.lessonId);
    if (!existing) {
      throw new ConvexError("Lesson not found.");
    }

    if (args.isPublished) {
      validatePublishRequirements(existing.content as LessonContent);
    }

    await ctx.db.patch(args.lessonId, {
      isPublished: args.isPublished,
      updatedAt: Date.now()
    });

    return { lessonId: args.lessonId, isPublished: args.isPublished };
  }
});


export const unlinkLessonFromLevel = mutation({
  args: {
    lessonId: v.id("lessons")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.lessonId);
    if (!existing) {
      throw new ConvexError("Lesson not found.");
    }

    await ctx.db.patch(args.lessonId, {
      levelId: undefined,
      updatedAt: Date.now()
    });

    return { lessonId: args.lessonId };
  }
});
export const deleteLesson = mutation({
  args: {
    lessonId: v.id("lessons")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.lessonId);
    if (!existing) {
      throw new ConvexError("Lesson not found.");
    }

    await ctx.db.delete(args.lessonId);
    return { deleted: true as const };
  }
});

export const getLessonDetail = query({
  args: {
    lessonId: v.id("lessons")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const lesson = await ctx.db.get(args.lessonId);
    if (!lesson) {
      return null;
    }

    const [topic, level] = await Promise.all([
      ctx.db.get(lesson.topicId),
      lesson.levelId ? ctx.db.get(lesson.levelId) : Promise.resolve(null)
    ]);
    const path = level ? await ctx.db.get(level.pathId) : null;

    return {
      ...lesson,
      level,
      path,
      topic,
      exampleCount: lesson.content.examples.length,
      questionCount: lesson.content.practiceQuestions.length
    };
  }
});

function normalizeContent(input: LessonContent): LessonContent {
  const normalized: LessonContent = {
    conceptTitle: input.conceptTitle.trim(),
    conceptBody: input.conceptBody.trim(),
    examples: input.examples.map((example) => ({
      id: example.id.trim(),
      prompt: example.prompt.trim(),
      ...(example.visual?.trim() ? { visual: example.visual.trim() } : {}),
      steps: example.steps.map((step) => step.trim()),
      answer: example.answer.trim()
    })),
    practiceQuestions: input.practiceQuestions.map((question) => ({
      id: question.id.trim(),
      prompt: question.prompt.trim(),
      ...(question.visual?.trim() ? { visual: question.visual.trim() } : {}),
      choices: question.choices.map((choice) => ({
        id: choice.id.trim(),
        text: choice.text.trim(),
        isCorrect: choice.isCorrect
      }))
    }))
  };

  if (input.videoUrl !== undefined) {
    normalized.videoUrl = input.videoUrl.trim();
  }

  return normalized;
}

function validateLessonContentStructure(content: LessonContent) {
  for (const example of content.examples) {
    if (!example.id) {
      throw new ConvexError("Example id is required.");
    }
  }

  for (const question of content.practiceQuestions) {
    if (!question.id) {
      throw new ConvexError("Question id is required.");
    }

    if (question.choices.length < 2) {
      throw new ConvexError("Each question needs at least two choices.");
    }

    if (question.choices.some((choice) => !choice.id)) {
      throw new ConvexError("Choice id is required.");
    }
  }
}

function validatePublishRequirements(content: LessonContent) {
  if (!content.videoUrl?.trim()) {
    throw new ConvexError("Video is required before publishing.");
  }

  for (const example of content.examples) {
    if (!example.prompt) {
      throw new ConvexError("Each worked example needs a prompt before publishing.");
    }
    if (!example.answer) {
      throw new ConvexError("Each worked example needs a final answer before publishing.");
    }
    if (example.steps.length < 1 || example.steps.some((step) => !step)) {
      throw new ConvexError("Each worked example needs at least one non-empty step.");
    }
  }

  for (const question of content.practiceQuestions) {
    if (!question.prompt) {
      throw new ConvexError("Each practice question needs a prompt before publishing.");
    }
    if (question.choices.length < 2) {
      throw new ConvexError("Each practice question needs at least two choices.");
    }

    const correctCount = question.choices.filter((choice) => choice.isCorrect).length;
    if (correctCount !== 1) {
      throw new ConvexError("Each practice question must have exactly one correct choice.");
    }
    if (question.choices.some((choice) => !choice.text)) {
      throw new ConvexError("Practice question choices cannot be empty.");
    }
  }
}
