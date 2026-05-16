import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/admin";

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

export const listPuzzlesBySet = query({
  args: {
    puzzleSetId: v.id("puzzleSets")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    return ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect()
      .then((puzzles) => puzzles.sort((left, right) => left.order - right.order));
  }
});

export const reorderPuzzles = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    orderedPuzzleIds: v.array(v.id("puzzles"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const set = await ctx.db.get(args.puzzleSetId);
    if (!set) {
      throw new ConvexError("Puzzle set not found.");
    }

    const puzzles = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();

    if (puzzles.length !== args.orderedPuzzleIds.length) {
      throw new ConvexError("Reorder payload does not match puzzle count.");
    }

    const puzzleIdsInSet = new Set(puzzles.map((puzzle) => puzzle._id));
    for (const puzzleId of args.orderedPuzzleIds) {
      if (!puzzleIdsInSet.has(puzzleId)) {
        throw new ConvexError("Reorder payload includes puzzles from another set.");
      }
    }

    const now = Date.now();
    for (const [order, puzzleId] of args.orderedPuzzleIds.entries()) {
      await ctx.db.patch(puzzleId, {
        order,
        updatedAt: now
      });
    }

    await ctx.db.patch(args.puzzleSetId, {
      updatedAt: now
    });

    return { updated: args.orderedPuzzleIds.length };
  }
});

export const createPuzzle = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets"),
    type: supportedPuzzleType,
    data: v.any(),
    timeLimit: v.optional(v.number()),
    points: v.number()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const puzzleSet = await ctx.db.get(args.puzzleSetId);
    if (!puzzleSet) {
      throw new ConvexError("Puzzle set not found.");
    }

    const existing = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", args.puzzleSetId))
      .collect();

    const resolvedPuzzleType = resolveSetPuzzleType({
      storedPuzzleType: puzzleSet.puzzleType,
      puzzleTypes: existing.map((puzzle) => puzzle.type)
    });

    if (resolvedPuzzleType.hasMixedTypes || resolvedPuzzleType.hasStoredTypeMismatch) {
      throw new ConvexError(
        "This puzzle set has inconsistent puzzle types. Fix set metadata before adding puzzles."
      );
    }
    if (resolvedPuzzleType.puzzleType && args.type !== resolvedPuzzleType.puzzleType) {
      throw new ConvexError(
        "Puzzle type mismatch. This puzzle set only accepts its configured puzzle type."
      );
    }

    assertPositiveWholeNumber(args.points, "Points");
    if (args.timeLimit !== undefined) {
      assertPositiveWholeNumber(args.timeLimit, "Time limit");
    }
    validatePuzzleData(args.type, args.data);

    const nextOrder =
      existing.length === 0 ? 0 : Math.max(...existing.map((puzzle) => puzzle.order)) + 1;
    const nextPuzzleType = resolvedPuzzleType.puzzleType ?? args.type;

    const now = Date.now();
    const puzzleId = await ctx.db.insert("puzzles", {
      puzzleSetId: args.puzzleSetId,
      type: args.type,
      order: nextOrder,
      data: args.data,
      points: args.points,
      createdAt: now,
      updatedAt: now,
      ...(args.timeLimit !== undefined ? { timeLimit: args.timeLimit } : {})
    });

    await ctx.db.patch(args.puzzleSetId, {
      updatedAt: now,
      ...(puzzleSet.puzzleType !== nextPuzzleType ? { puzzleType: nextPuzzleType } : {})
    });

    return { puzzleId };
  }
});

export const updatePuzzle = mutation({
  args: {
    puzzleId: v.id("puzzles"),
    data: v.any(),
    timeLimit: v.optional(v.number()),
    points: v.number()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const puzzle = await ctx.db.get(args.puzzleId);
    if (!puzzle) {
      throw new ConvexError("Puzzle not found.");
    }

    if (!isSupportedType(puzzle.type)) {
      throw new ConvexError(
        `Editing is only available for supported puzzle types. Invalid type: ${puzzle.type}`
      );
    }

    assertPositiveWholeNumber(args.points, "Points");
    if (args.timeLimit !== undefined) {
      assertPositiveWholeNumber(args.timeLimit, "Time limit");
    }
    validatePuzzleData(puzzle.type, args.data);

    const now = Date.now();
    await ctx.db.patch(args.puzzleId, {
      data: args.data,
      points: args.points,
      updatedAt: now,
      ...(args.timeLimit !== undefined ? { timeLimit: args.timeLimit } : { timeLimit: undefined })
    });

    await ctx.db.patch(puzzle.puzzleSetId, {
      updatedAt: now
    });

    return { puzzleId: args.puzzleId };
  }
});

export const deletePuzzle = mutation({
  args: {
    puzzleId: v.id("puzzles")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const puzzle = await ctx.db.get(args.puzzleId);
    if (!puzzle) {
      throw new ConvexError("Puzzle not found.");
    }

    const siblings = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", puzzle.puzzleSetId))
      .collect();

    const now = Date.now();
    await ctx.db.delete(args.puzzleId);

    const remaining = siblings
      .filter((candidate) => candidate._id !== args.puzzleId)
      .sort((left, right) => left.order - right.order);

    for (const [order, candidate] of remaining.entries()) {
      if (candidate.order !== order) {
        await ctx.db.patch(candidate._id, {
          order,
          updatedAt: now
        });
      }
    }

    await ctx.db.patch(puzzle.puzzleSetId, {
      updatedAt: now
    });

    return { deleted: true as const };
  }
});

export const duplicatePuzzle = mutation({
  args: {
    puzzleId: v.id("puzzles"),
    targetPuzzleSetId: v.optional(v.id("puzzleSets"))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const source = await ctx.db.get(args.puzzleId);
    if (!source) {
      throw new ConvexError("Source puzzle not found.");
    }

    const targetSetId = args.targetPuzzleSetId ?? source.puzzleSetId;
    const targetSet = await ctx.db.get(targetSetId);
    if (!targetSet) {
      throw new ConvexError("Target puzzle set not found.");
    }

    // Validate type compatibility with target set
    if (targetSet.puzzleType && targetSet.puzzleType !== source.type) {
      throw new ConvexError(
        "Cannot duplicate: puzzle type does not match the target set's configured type."
      );
    }

    const siblings = await ctx.db
      .query("puzzles")
      .withIndex("by_puzzleSetId", (q) => q.eq("puzzleSetId", targetSetId))
      .collect();

    const nextOrder = siblings.length === 0 ? 0 : Math.max(...siblings.map((p) => p.order)) + 1;

    const now = Date.now();
    const newPuzzleId = await ctx.db.insert("puzzles", {
      puzzleSetId: targetSetId,
      type: source.type,
      order: nextOrder,
      data: source.data,
      points: source.points,
      createdAt: now,
      updatedAt: now,
      ...(source.timeLimit !== undefined ? { timeLimit: source.timeLimit } : {})
    });

    await ctx.db.patch(targetSetId, { updatedAt: now });

    return { puzzleId: newPuzzleId };
  }
});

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

function isSupportedType(type: string): type is SupportedType {
  return (
    type === "image-multichoice" ||
    type === "memory-match" ||
    type === "pattern-puzzle" ||
    type === "word-pair-matching" ||
    type === "word-scramble" ||
    type === "word-search" ||
    type === "word-to-picture-matching" ||
    type === "image-counter" ||
    type === "picture-to-picture-matching" ||
    type === "image-arithmetic"
  );
}

function resolveSetPuzzleType({
  storedPuzzleType,
  puzzleTypes
}: {
  storedPuzzleType: unknown;
  puzzleTypes: string[];
}) {
  const normalizedStoredType = isSupportedTypeFromUnknown(storedPuzzleType)
    ? storedPuzzleType
    : null;
  const supportedTypes = puzzleTypes.filter((type): type is SupportedType => isSupportedType(type));
  const uniqueTypes = [...new Set(supportedTypes)];

  const hasMixedTypes = uniqueTypes.length > 1;
  const inferredType = uniqueTypes[0] ?? null;
  const hasStoredTypeMismatch =
    !hasMixedTypes &&
    normalizedStoredType !== null &&
    inferredType !== null &&
    normalizedStoredType !== inferredType;

  return {
    puzzleType: normalizedStoredType ?? inferredType,
    hasMixedTypes,
    hasStoredTypeMismatch
  };
}

function isSupportedTypeFromUnknown(type: unknown): type is SupportedType {
  return typeof type === "string" && isSupportedType(type);
}

function validatePuzzleData(type: SupportedType, value: unknown) {
  const data = assertObject(value, "Puzzle data");

  if (type === "image-multichoice") {
    assertNonEmptyString(data.question, "Question");
    validateOptionalNarrationFields(data);

    if (!Array.isArray(data.choices) || data.choices.length < 2) {
      throw new ConvexError("Add at least 2 choices.");
    }

    let correctChoices = 0;
    for (const rawChoice of data.choices) {
      const choice = assertObject(rawChoice, "Choice");
      assertNonEmptyString(choice.id, "Choice id");
      assertNonEmptyString(choice.text, "Choice text");
      if (typeof choice.isCorrect !== "boolean") {
        throw new ConvexError("Choice correctness must be true/false.");
      }
      if (choice.isCorrect) {
        correctChoices += 1;
      }
    }

    if (correctChoices !== 1) {
      throw new ConvexError("Mark exactly one correct choice.");
    }
    return;
  }

  if (type === "memory-match") {
    if (!Array.isArray(data.pairs) || data.pairs.length < 2) {
      throw new ConvexError("Add at least 2 memory pairs.");
    }
    if (typeof data.shuffleCards !== "boolean") {
      throw new ConvexError("Shuffle cards must be true or false.");
    }

    for (const rawPair of data.pairs) {
      const pair = assertObject(rawPair, "Pair");
      assertNonEmptyString(pair.id, "Pair id");

      const left = assertObject(pair.left, "Left card");
      const right = assertObject(pair.right, "Right card");
      validateCardSide(left, "Left card");
      validateCardSide(right, "Right card");
    }
    return;
  }

  if (type === "pattern-puzzle") {
    if (!Array.isArray(data.sequence) || data.sequence.length < 3) {
      throw new ConvexError("Sequence must have at least 3 values.");
    }
    data.sequence.forEach((part) => assertNonEmptyString(part, "Sequence value"));
    assertPositiveOrZeroWholeNumber(data.missingIndex, "Missing position");
    const missingIndex = data.missingIndex as number;
    if (missingIndex >= data.sequence.length) {
      throw new ConvexError("Missing position is outside the sequence.");
    }

    if (!Array.isArray(data.choices) || data.choices.length < 2) {
      throw new ConvexError("Add at least 2 choices.");
    }
    data.choices.forEach((choice) => assertNonEmptyString(choice, "Choice"));
    assertNonEmptyString(data.correctChoice, "Correct choice");
    if (!data.choices.includes(data.correctChoice)) {
      throw new ConvexError("Correct choice must exist in choices.");
    }
    return;
  }

  if (type === "word-pair-matching") {
    if (!Array.isArray(data.pairs) || data.pairs.length < 3 || data.pairs.length > 8) {
      throw new ConvexError("Word pair matching needs 3 to 8 pairs.");
    }
    assertNonEmptyString(data.instruction, "Instruction");

    for (const rawPair of data.pairs) {
      const pair = assertObject(rawPair, "Pair");
      assertNonEmptyString(pair.id, "Pair id");
      assertNonEmptyString(pair.left, "Left text");
      assertNonEmptyString(pair.right, "Right text");
    }
    return;
  }

  if (type === "word-scramble") {
    assertNonEmptyString(data.word, "Word to scramble");
    return;
  }

  if (type === "word-search") {
    if (!Array.isArray(data.words) || data.words.length < 2) {
      throw new ConvexError("Word search needs at least 2 words.");
    }
    for (const rawWord of data.words) {
      assertNonEmptyString(rawWord, "Word");
    }
    const gridSize = data.gridSize;
    if (typeof gridSize !== "number" || !Number.isInteger(gridSize) || gridSize <= 0) {
      throw new ConvexError("Grid size must be a positive integer.");
    }
    return;
  }

  if (type === "word-to-picture-matching") {
    assertNonEmptyString(data.instruction, "Instruction");
    if (!Array.isArray(data.pairs) || data.pairs.length < 2) {
      throw new ConvexError("Add at least 2 pairs.");
    }
    for (const rawPair of data.pairs) {
      const pair = assertObject(rawPair, "Pair");
      assertNonEmptyString(pair.id, "Pair id");
      assertNonEmptyString(pair.word, "Word");
      assertNonEmptyString(pair.imageUrl, "Image URL");
    }
    return;
  }

  if (type === "picture-to-picture-matching") {
    assertNonEmptyString(data.instruction, "Instruction");
    if (!Array.isArray(data.pairs) || data.pairs.length < 1) {
      throw new ConvexError("Add at least 1 pair.");
    }
    validateOptionalNarrationFields(data);

    for (const rawPair of data.pairs) {
      const pair = assertObject(rawPair, "Pair");
      assertNonEmptyString(pair.id, "Pair id");
      assertNonEmptyString(pair.sourceImageUrl, "Source image URL");
      assertNonEmptyString(pair.targetImageUrl, "Target image URL");
    }
    return;
  }

  if (type === "image-counter") {
    assertNonEmptyString(data.instruction, "Instruction");
    assertNonEmptyString(data.image, "Image or Emoji");
    assertPositiveWholeNumber(data.count as number, "Count");
    validateOptionalNarrationFields(data);
    return;
  }

  if (type === "image-arithmetic") {
    assertNonEmptyString(data.instruction, "Instruction");
    assertNonEmptyString(data.image, "Image");
    assertPositiveWholeNumber(data.leftCount as number, "Left count");
    assertPositiveWholeNumber(data.rightCount as number, "Right count");
    validateOptionalNarrationFields(data);

    const operation = data.operation;
    if (
      operation !== "add" &&
      operation !== "subtract" &&
      operation !== "multiply" &&
      operation !== "divide" &&
      operation !== "greater-than" &&
      operation !== "less-than"
    ) {
      throw new ConvexError("Operation must be add, subtract, multiply, divide, greater-than, or less-than.");
    }

    const leftCount = data.leftCount as number;
    const rightCount = data.rightCount as number;

    if (operation === "subtract" && leftCount < rightCount) {
      throw new ConvexError("Subtraction must not result in a negative answer.");
    }
    if (operation === "divide") {
      if (rightCount === 0) {
        throw new ConvexError("Division requires a non-zero right count.");
      }
      if (leftCount % rightCount !== 0) {
        throw new ConvexError("Division must produce an exact whole number.");
      }
    }

    if (!Array.isArray(data.choices) || data.choices.length < 2) {
      throw new ConvexError("Add at least 2 choices.");
    }

    const seenChoiceTexts = new Set<string>();
    let correctCount = 0;

    for (const rawChoice of data.choices) {
      const choice = assertObject(rawChoice, "Choice");
      assertNonEmptyString(choice.id, "Choice id");
      assertNonEmptyString(choice.text, "Choice text");
      const text = choice.text as string;
      const normalizedText = text.trim().toLowerCase();
      if (seenChoiceTexts.has(normalizedText)) {
        throw new ConvexError("Choice texts must be unique.");
      }
      seenChoiceTexts.add(normalizedText);
      if (typeof choice.isCorrect !== "boolean") {
        throw new ConvexError("Choice correctness must be true or false.");
      }
      if (choice.isCorrect) {
        correctCount += 1;
      }
    }

    if (correctCount !== 1) {
      throw new ConvexError("Mark exactly one correct choice.");
    }

    if (operation === "greater-than" || operation === "less-than") {
      if (data.choices.length !== 2) {
        throw new ConvexError("Comparison operations require exactly two choices.");
      }
      const normalizedTexts = data.choices.map((rawChoice) => {
        const choice = assertObject(rawChoice, "Choice");
        assertNonEmptyString(choice.text, "Choice text");
        return (choice.text as string).trim().toLowerCase();
      });
      const hasTrue = normalizedTexts.includes("true");
      const hasFalse = normalizedTexts.includes("false");
      if (!hasTrue || !hasFalse) {
        throw new ConvexError("Comparison operations require True and False choices.");
      }
    }

    const correctChoice = data.choices.find((rawChoice) => {
      const choice = assertObject(rawChoice, "Choice");
      return choice.isCorrect === true;
    });
    if (!correctChoice) {
      throw new ConvexError("Image arithmetic is missing the correct choice.");
    }

    const expectedAnswer =
      operation === "add"
        ? leftCount + rightCount
        : operation === "subtract"
          ? leftCount - rightCount
          : operation === "multiply"
            ? leftCount * rightCount
            : operation === "divide"
              ? leftCount / rightCount
              : operation === "greater-than"
                ? leftCount > rightCount
                : leftCount < rightCount;
    const expectedAnswerText = typeof expectedAnswer === "boolean" ? (expectedAnswer ? "True" : "False") : String(expectedAnswer);
    const correctChoiceObject = assertObject(correctChoice, "Choice");
    assertNonEmptyString(correctChoiceObject.text, "Choice text");
    const correctText = correctChoiceObject.text as string;
    if (correctText.trim() !== expectedAnswerText) {
      throw new ConvexError("Correct choice does not match the computed answer.");
    }
    return;
  }
}

function validateCardSide(value: Record<string, unknown>, label: string) {
  if (value.mode !== "text" && value.mode !== "image") {
    throw new ConvexError(`${label} mode must be text or image.`);
  }
  assertNonEmptyString(value.value, `${label} value`);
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
}

function assertPositiveWholeNumber(value: number, fieldName: string) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new ConvexError(`${fieldName} must be a positive whole number.`);
  }
}

function assertPositiveOrZeroWholeNumber(value: unknown, fieldName: string) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new ConvexError(`${fieldName} must be a whole number.`);
  }
}

function validateOptionalNarrationFields(data: Record<string, unknown>) {
  if (data.narrationToken !== undefined && typeof data.narrationToken !== "string") {
    throw new ConvexError("Narration token must be a string.");
  }

  if (
    data.narrationCountMode !== undefined &&
    data.narrationCountMode !== "auto" &&
    data.narrationCountMode !== "fixed" &&
    data.narrationCountMode !== "none"
  ) {
    throw new ConvexError("Narration count mode must be auto, fixed, or none.");
  }

  if (data.narrationFixedCount !== undefined) {
    if (typeof data.narrationFixedCount !== "number" || !Number.isInteger(data.narrationFixedCount) || data.narrationFixedCount <= 0) {
      throw new ConvexError("Narration fixed count must be a positive whole number.");
    }
  }

  if (data.narrationCountMode === "fixed" && data.narrationFixedCount === undefined) {
    throw new ConvexError("Narration fixed count is required when narration count mode is fixed.");
  }

  if (data.narrationClipByKey !== undefined) {
    if (!data.narrationClipByKey || typeof data.narrationClipByKey !== "object" || Array.isArray(data.narrationClipByKey)) {
      throw new ConvexError("Narration clip map must be an object.");
    }
    for (const [key, value] of Object.entries(data.narrationClipByKey as Record<string, unknown>)) {
      if (!key.trim()) {
        throw new ConvexError("Narration clip map keys must not be empty.");
      }
      if (typeof value !== "string" || value.trim().length === 0) {
        throw new ConvexError("Narration clip map values must be non-empty strings.");
      }
    }
  }
}


