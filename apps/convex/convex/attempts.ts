import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { requireStudentProfile } from "./lib/student";
import { markPuzzleSetCompleted, recomputeAndSaveStudentSnapshot } from "./lib/studentProgress";

const supportedPuzzleType = v.union(
  v.literal("image-multichoice"),
  v.literal("memory-match"),
  v.literal("pattern-puzzle"),
  v.literal("word-pair-matching"),
  v.literal("word-scramble"),
  v.literal("word-search"),
  v.literal("word-to-picture-matching"),
  v.literal("image-counter"),
  v.literal("picture-to-picture-matching"),
  v.literal("image-arithmetic")
);
const completedReason = v.union(
  v.literal("completed"),
  v.literal("out_of_lives"),
  v.literal("abandoned")
);
const performanceTier = v.union(v.literal("great"), v.literal("good"), v.literal("practice"));
const questionResult = v.object({
  puzzleId: v.id("puzzles"),
  puzzleType: supportedPuzzleType,
  isCorrect: v.boolean(),
  responseKey: v.optional(v.string())
});

type SupportedPuzzleType =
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
type AttemptPuzzleType = SupportedPuzzleType | "mixed";
type CompletedReason = "completed" | "out_of_lives" | "abandoned";
type PerformanceTier = "great" | "good" | "practice";
type NormalizedQuestionResult = {
  puzzleId: Id<"puzzles">;
  puzzleType: SupportedPuzzleType;
  isCorrect: boolean;
  responseKey?: string;
};

export const submitImageMultiChoiceAttempt = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    startedAt: v.number(),
    completedAt: v.number(),
    durationMs: v.number(),
    answers: v.array(
      v.object({
        puzzleId: v.id("puzzles"),
        selectedChoiceId: v.string()
      })
    )
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireStudentProfile(ctx);

    assertValidAttemptWindow(args.startedAt, args.completedAt, args.durationMs);

    const puzzleSet = await ctx.db.get(args.puzzleSetId);
    if (!puzzleSet || !puzzleSet.isPublished) {
      throw new ConvexError("Puzzle set is not available.");
    }
    if (profile.gradeLevel !== "ALL" && puzzleSet.gradeLevel !== profile.gradeLevel) {
      throw new ConvexError("This puzzle set is not available for your grade.");
    }

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();

    const imagePuzzles = puzzles
      .filter((puzzle) => puzzle.type === "image-multichoice")
      .sort((left, right) => left.order - right.order);

    if (imagePuzzles.length === 0) {
      throw new ConvexError("No playable puzzles were found in this set.");
    }
    if (imagePuzzles.length !== puzzles.length) {
      throw new ConvexError("This puzzle set includes unsupported puzzle types.");
    }
    if (imagePuzzles.length !== args.answers.length) {
      throw new ConvexError("All questions must be answered before submission.");
    }

    const seen = new Set<string>();
    const answersByPuzzleId = new Map<string, string>();

    for (const answer of args.answers) {
      if (seen.has(answer.puzzleId)) {
        throw new ConvexError("Duplicate puzzle answers are not allowed.");
      }
      seen.add(answer.puzzleId);
      answersByPuzzleId.set(answer.puzzleId, answer.selectedChoiceId);
    }

    const legacyAnswers: Doc<"attempts">["answers"] = [];
    const questionResults: NormalizedQuestionResult[] = [];

    let correctAnswers = 0;
    for (const puzzle of imagePuzzles) {
      const selectedChoiceId = answersByPuzzleId.get(puzzle._id);
      if (!selectedChoiceId) {
        throw new ConvexError("Missing answer for one or more puzzles.");
      }

      const data = parseImageMultiChoiceData(puzzle.data);
      const matchedChoice = data.choices.find((choice) => choice.id === selectedChoiceId);
      if (!matchedChoice) {
        throw new ConvexError("Selected answer is invalid.");
      }

      const isCorrect = matchedChoice.isCorrect;
      if (isCorrect) {
        correctAnswers += 1;
      }

      legacyAnswers.push({
        puzzleId: puzzle._id,
        selectedChoiceId,
        isCorrect
      });
      questionResults.push({
        puzzleId: puzzle._id,
        puzzleType: "image-multichoice",
        isCorrect,
        responseKey: selectedChoiceId
      });
    }

    const totalQuestions = imagePuzzles.length;
    const score = correctAnswers * 100;
    const normalizedCompletedReason: CompletedReason = "completed";
    const normalizedPerformanceTier = getPerformanceTier({
      completedReason: normalizedCompletedReason,
      totalQuestions,
      correctAnswers
    });
    const maxLives = 3;
    const remainingLives = maxLives;

    const attemptId = await ctx.db.insert("attempts", {
      userId,
      puzzleSetId: args.puzzleSetId,
      puzzleType: "image-multichoice",
      startedAt: args.startedAt,
      completedAt: args.completedAt,
      totalQuestions,
      correctAnswers,
      score,
      durationMs: args.durationMs,
      answers: legacyAnswers,
      maxLives,
      remainingLives,
      completedReason: normalizedCompletedReason,
      performanceTier: normalizedPerformanceTier,
      questionResults
    });

    await markPuzzleSetCompleted(ctx, {
      userId,
      puzzleSetId: args.puzzleSetId,
      score,
      performanceTier: normalizedPerformanceTier,
      completedAt: args.completedAt
    });
    void recomputeAndSaveStudentSnapshot(ctx, {
      userId,
      gradeLevel: profile.gradeLevel
    }).catch(() => {
      // Best-effort snapshot refresh; submission should not block on aggregate recompute.
    });

    return {
      attemptId,
      totalQuestions,
      correctAnswers,
      score,
      durationMs: args.durationMs
    };
  }
});

export const submitPuzzleSetAttempt = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    startedAt: v.number(),
    completedAt: v.number(),
    durationMs: v.number(),
    maxLives: v.number(),
    remainingLives: v.number(),
    completedReason,
    performanceTier,
    questionResults: v.array(questionResult)
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireStudentProfile(ctx);

    assertValidAttemptWindow(args.startedAt, args.completedAt, args.durationMs);
    assertPositiveWholeNumber(args.maxLives, "Max lives");
    if (!Number.isInteger(args.remainingLives) || args.remainingLives < 0) {
      throw new ConvexError("Remaining lives must be zero or more.");
    }
    if (args.remainingLives > args.maxLives) {
      throw new ConvexError("Remaining lives cannot be greater than max lives.");
    }
    if (args.completedReason === "out_of_lives" && args.remainingLives !== 0) {
      throw new ConvexError("Runs that end from losing lives must have 0 remaining lives.");
    }
    if (args.questionResults.length === 0) {
      throw new ConvexError("At least one question result is required.");
    }

    const puzzleSet = await ctx.db.get(args.puzzleSetId);
    if (!puzzleSet || !puzzleSet.isPublished) {
      throw new ConvexError("Puzzle set is not available.");
    }
    if (profile.gradeLevel !== "ALL" && puzzleSet.gradeLevel !== profile.gradeLevel) {
      throw new ConvexError("This puzzle set is not available for your grade.");
    }

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();
    const orderedPuzzles = puzzles.sort((left, right) => left.order - right.order);

    if (orderedPuzzles.length === 0) {
      throw new ConvexError("No playable puzzles were found in this set.");
    }

    const supportedPlayablePuzzles = orderedPuzzles.filter((puzzle) => isSupportedPuzzleType(puzzle.type));
    if (supportedPlayablePuzzles.length !== orderedPuzzles.length) {
      throw new ConvexError("This puzzle set includes unsupported puzzle types.");
    }

    if (
      args.completedReason === "completed" &&
      args.questionResults.length !== supportedPlayablePuzzles.length
    ) {
      throw new ConvexError("Completed runs must include every question result.");
    }
    if (args.questionResults.length > supportedPlayablePuzzles.length) {
      throw new ConvexError("Too many question results were submitted.");
    }

    const puzzleById = new Map(supportedPlayablePuzzles.map((puzzle) => [puzzle._id, puzzle] as const));
    const seenPuzzleIds = new Set<string>();
    const normalizedQuestionResults: NormalizedQuestionResult[] = [];
    const legacyAnswers: Doc<"attempts">["answers"] = [];

    for (const result of args.questionResults) {
      if (seenPuzzleIds.has(result.puzzleId)) {
        throw new ConvexError("Duplicate question results are not allowed.");
      }
      seenPuzzleIds.add(result.puzzleId);

      const puzzle = puzzleById.get(result.puzzleId);
      if (!puzzle) {
        throw new ConvexError("Question result includes a puzzle outside this set.");
      }
      if (!isSupportedPuzzleType(puzzle.type)) {
        throw new ConvexError("Question result includes an unsupported puzzle type.");
      }
      if (result.puzzleType !== puzzle.type) {
        throw new ConvexError("Question result type does not match the puzzle.");
      }

      normalizedQuestionResults.push({
        puzzleId: result.puzzleId,
        puzzleType: result.puzzleType,
        isCorrect: result.isCorrect,
        ...(result.responseKey ? { responseKey: result.responseKey } : {})
      });

      if (result.puzzleType === "image-multichoice" && result.responseKey) {
        legacyAnswers.push({
          puzzleId: result.puzzleId,
          selectedChoiceId: result.responseKey,
          isCorrect: result.isCorrect
        });
      }
    }

    const totalQuestions = supportedPlayablePuzzles.length;
    const correctAnswers = normalizedQuestionResults.filter((result) => result.isCorrect).length;
    const score = correctAnswers * 100;
    const normalizedPerformanceTier = getPerformanceTier({
      completedReason: args.completedReason,
      totalQuestions,
      correctAnswers
    });
    if (args.performanceTier !== normalizedPerformanceTier) {
      throw new ConvexError("Performance tier does not match the submitted results.");
    }

    const attemptId = await ctx.db.insert("attempts", {
      userId,
      puzzleSetId: args.puzzleSetId,
      puzzleType: resolveAttemptPuzzleType(puzzleSet.puzzleType, supportedPlayablePuzzles),
      startedAt: args.startedAt,
      completedAt: args.completedAt,
      totalQuestions,
      correctAnswers,
      score,
      durationMs: args.durationMs,
      answers: legacyAnswers,
      maxLives: args.maxLives,
      remainingLives: args.remainingLives,
      completedReason: args.completedReason,
      performanceTier: normalizedPerformanceTier,
      questionResults: normalizedQuestionResults
    });

    if (args.completedReason !== "abandoned") {
      await markPuzzleSetCompleted(ctx, {
        userId,
        puzzleSetId: args.puzzleSetId,
        score,
        performanceTier: normalizedPerformanceTier,
        completedAt: args.completedAt
      });
    }
    void recomputeAndSaveStudentSnapshot(ctx, {
      userId,
      gradeLevel: profile.gradeLevel
    }).catch(() => {
      // Best-effort snapshot refresh; submission should not block on aggregate recompute.
    });

    return {
      attemptId,
      totalQuestions,
      correctAnswers,
      score,
      durationMs: args.durationMs,
      accuracy: getAccuracy(correctAnswers, totalQuestions),
      remainingLives: args.remainingLives,
      completedReason: args.completedReason,
      performanceTier: normalizedPerformanceTier
    };
  }
});

export const getAttemptDetail = query({
  args: {
    attemptId: v.id("attempts")
  },
  handler: async (ctx, args) => {
    const { profile, userId } = await requireStudentProfile(ctx);

    const attempt = await ctx.db.get(args.attemptId);
    if (!attempt || attempt.userId !== userId) {
      return null;
    }

    const normalized = normalizeAttempt(attempt);

    const puzzleSet = await ctx.db.get(attempt.puzzleSetId);
    if (!puzzleSet) {
      return normalized;
    }
    const activeGrade = profile.gradeLevel;
    const level = await ctx.db.get(puzzleSet.levelId);
    const gradeLevelToMatch = activeGrade === "ALL" ? puzzleSet.gradeLevel : activeGrade;

    const puzzleSets = await ctx.db
      .query("puzzleSets")
      .withIndex("by_levelId", (q) => q.eq("levelId", puzzleSet.levelId))
      .collect();

    const sortedSets = puzzleSets
      .filter((set) => set.isPublished && set.gradeLevel === gradeLevelToMatch)
      .sort((a, b) => a.setOrder - b.setOrder || a.updatedAt - b.updatedAt);

    const currentIndex = sortedSets.findIndex((set) => set._id === puzzleSet._id);
    let nextPuzzleSetId: Id<"puzzleSets"> | undefined;
    if (currentIndex >= 0 && currentIndex < sortedSets.length - 1) {
      const nextPuzzleSet = sortedSets[currentIndex + 1];
      if (nextPuzzleSet) {
        nextPuzzleSetId = nextPuzzleSet._id;
      }
    }

    return {
      ...normalized,
      nextPuzzleSetId,
      subject: puzzleSet.subject,
      levelId: puzzleSet.levelId,
      topicName: level?.name ?? "Level"
    };
  }
});

function normalizeAttempt(attempt: Doc<"attempts">) {
  const maxLives = attempt.maxLives ?? 3;
  const normalizedQuestionResults =
    attempt.questionResults && attempt.questionResults.length > 0
      ? attempt.questionResults.map((result) => ({
          puzzleId: result.puzzleId,
          puzzleType: result.puzzleType,
          isCorrect: result.isCorrect,
          ...(result.responseKey ? { responseKey: result.responseKey } : {})
        }))
      : attempt.answers.map((answer) => ({
          puzzleId: answer.puzzleId,
          puzzleType: "image-multichoice" as const,
          isCorrect: answer.isCorrect,
          responseKey: answer.selectedChoiceId
        }));
  const normalizedCompletedReason =
    attempt.completedReason ??
    (normalizedQuestionResults.length < attempt.totalQuestions ? "out_of_lives" : "completed");
  const normalizedPerformanceTier =
    attempt.performanceTier ??
    getPerformanceTier({
      completedReason: normalizedCompletedReason,
      totalQuestions: attempt.totalQuestions,
      correctAnswers: attempt.correctAnswers
    });
  const remainingLives =
    attempt.remainingLives ??
    (normalizedCompletedReason === "out_of_lives" ? 0 : maxLives);

  return {
    ...attempt,
    maxLives,
    remainingLives,
    completedReason: normalizedCompletedReason,
    performanceTier: normalizedPerformanceTier,
    questionResults: normalizedQuestionResults
  };
}

function resolveAttemptPuzzleType(
  storedPuzzleType: unknown,
  puzzles: Array<{ type: string }>
): AttemptPuzzleType {
  if (storedPuzzleType === "mixed") {
    return "mixed";
  }
  if (isSupportedPuzzleType(storedPuzzleType)) {
    return storedPuzzleType;
  }

  const uniqueTypes = [...new Set(puzzles.map((puzzle) => puzzle.type).filter(isSupportedPuzzleType))];
  if (uniqueTypes.length > 1) {
    return "mixed";
  }
  return uniqueTypes[0] ?? "image-multichoice";
}

function getPerformanceTier({
  completedReason,
  totalQuestions,
  correctAnswers
}: {
  completedReason: CompletedReason;
  totalQuestions: number;
  correctAnswers: number;
}): PerformanceTier {
  if (completedReason !== "completed") {
    return "practice";
  }

  const accuracy = getAccuracy(correctAnswers, totalQuestions);
  if (accuracy >= 90) {
    return "great";
  }
  if (accuracy >= 60) {
    return "good";
  }
  return "practice";
}

function getAccuracy(correctAnswers: number, totalQuestions: number) {
  if (totalQuestions <= 0) {
    return 0;
  }
  return Math.round((correctAnswers / totalQuestions) * 100);
}

function assertValidAttemptWindow(startedAt: number, completedAt: number, durationMs: number) {
  if (durationMs < 0) {
    throw new ConvexError("Duration cannot be negative.");
  }
  if (completedAt < startedAt) {
    throw new ConvexError("Completed time cannot be before start time.");
  }
}

function isSupportedPuzzleType(value: unknown): value is SupportedPuzzleType {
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
  isCorrect: boolean;
};

type ParsedImageMultiChoiceData = {
  choices: ParsedImageChoice[];
};

function parseImageMultiChoiceData(value: unknown): ParsedImageMultiChoiceData {
  const data = assertObject(value, "Puzzle data");
  if (!Array.isArray(data.choices) || data.choices.length < 2) {
    throw new ConvexError("Image multi-choice puzzle needs at least 2 choices.");
  }

  const choices = data.choices.map((rawChoice) => {
    const choice = assertObject(rawChoice, "Choice");
    return {
      id: assertNonEmptyString(choice.id, "Choice id"),
      isCorrect: assertBoolean(choice.isCorrect, "Choice correctness")
    };
  });

  const correctChoices = choices.filter((choice) => choice.isCorrect).length;
  if (correctChoices !== 1) {
    throw new ConvexError("Image multi-choice puzzle must have exactly one correct choice.");
  }

  return { choices };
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

function assertPositiveWholeNumber(value: number, fieldName: string) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ConvexError(`${fieldName} must be a positive whole number.`);
  }
}
