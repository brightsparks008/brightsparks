import { z } from "zod";
import {
  createDefaultPuzzleDraft,
  type MemoryPair,
  type PatternPuzzleData,
  type PuzzleDraft,
  type PuzzleType,
  type WordPair,
  type WordScrambleData,
  type WordSearchData,
  type WordToPicturePair,
  type WordToPictureMatchingData,
  type PictureToPicturePair,
  type ImageCounterData
} from "@/types/puzzle";
import {
  computeImageArithmeticAnswer,
  withGeneratedImageArithmeticChoices
} from "@/lib/validators/image-arithmetic";

const imageChoiceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1, "Each answer choice needs text."),
  isCorrect: z.boolean()
});

const narrationClipByKeySchema = z.record(z.string(), z.string().min(1)).optional();
const visualNarrationSchema = z
  .object({
    narrationToken: z.string().trim().optional(),
    narrationCountMode: z.enum(["auto", "fixed", "none"]).optional().default("auto"),
    narrationFixedCount: z.number().int().min(1).max(50).optional(),
    narrationClipByKey: narrationClipByKeySchema,
  })
  .superRefine((value, ctx) => {
    if (value.narrationCountMode === "fixed" && value.narrationFixedCount === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fixed narration mode requires a fixed count.",
        path: ["narrationFixedCount"],
      });
    }
  });

const imageMultiChoiceSchema = z
  .object({
    question: z.string().min(1, "Question is required."),
    label: z.string().optional().default(""),
    imageUrl: z.string().optional().default(""),
    narrationToken: visualNarrationSchema.shape.narrationToken,
    narrationCountMode: visualNarrationSchema.shape.narrationCountMode,
    narrationFixedCount: visualNarrationSchema.shape.narrationFixedCount,
    narrationClipByKey: visualNarrationSchema.shape.narrationClipByKey,
    choices: z.array(imageChoiceSchema).min(2, "Add at least 2 choices.")
  })
  .superRefine((value, ctx) => {
    if (value.narrationCountMode === "fixed" && value.narrationFixedCount === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fixed narration mode requires a fixed count.",
        path: ["narrationFixedCount"],
      });
    }
  })
  .refine((value) => value.choices.filter((choice) => choice.isCorrect).length === 1, {
    message: "Mark exactly one correct choice.",
    path: ["choices"]
  });

const memoryPairSchema = z.object({
  id: z.string().min(1),
  left: z.object({
    mode: z.enum(["text", "image"]),
    value: z.string().min(1, "Left card is required.")
  }),
  right: z.object({
    mode: z.enum(["text", "image"]),
    value: z.string().min(1, "Right card is required.")
  })
});

const memoryMatchSchema = z.object({
  pairs: z.array(memoryPairSchema).min(2, "Add at least 2 memory pairs."),
  shuffleCards: z.boolean()
});

const patternPuzzleSchema = z
  .object({
    sequence: z.array(z.string().min(1)).min(3, "Sequence needs at least 3 values."),
    missingIndex: z.number().int().nonnegative(),
    choices: z.array(z.string().min(1)).min(2, "Add at least 2 answer choices."),
    correctChoice: z.string().min(1, "Correct answer is required.")
  })
  .refine((value) => value.missingIndex < value.sequence.length, {
    message: "Missing position must be inside the sequence.",
    path: ["missingIndex"]
  })
  .refine((value) => value.choices.includes(value.correctChoice), {
    message: "Correct answer must be one of the choices.",
    path: ["correctChoice"]
  });

const wordPairSchema = z.object({
  id: z.string().min(1),
  left: z.string().min(1, "Left text is required."),
  right: z.string().min(1, "Right text is required.")
});

const wordPairMatchingSchema = z.object({
  instruction: z.string().min(1, "Instruction is required."),
  pairs: z.array(wordPairSchema).min(3, "Add at least 3 pairs.").max(8, "Maximum is 8 pairs.")
});

const wordScrambleSchema = z.object({
  word: z
    .string()
    .min(1, "Word to scramble is required.")
    .regex(/^[A-Za-z]+$/, "Only use letters without spaces."),
  hint: z.string().optional()
});

const wordSearchSchema = z.object({
  words: z
    .array(
      z
        .string()
        .min(2, "Each word must be at least 2 letters.")
        .regex(/^[A-Za-z]+$/, "Only use letters without spaces.")
    )
    .min(2, "Add at least 2 words."),
  gridSize: z.number().int().min(5).max(15),
  grid: z.array(z.array(z.string().length(1))).min(1, "Please generate the grid before saving.")
});

const wordToPicturePairSchema = z.object({
  id: z.string().min(1),
  word: z.string().min(1, "Word is required."),
  imageUrl: z.string().url("Use a valid image URL.")
});

const wordToPictureMatchingSchema = z
  .object({
    instruction: z.string().min(1, "Instruction is required."),
    pairs: z.array(wordToPicturePairSchema).min(2, "Add at least 2 pairs."),
    narrationToken: visualNarrationSchema.shape.narrationToken,
    narrationCountMode: visualNarrationSchema.shape.narrationCountMode,
    narrationFixedCount: visualNarrationSchema.shape.narrationFixedCount,
    narrationClipByKey: visualNarrationSchema.shape.narrationClipByKey,
  })
  .superRefine((value, ctx) => {
    if (value.narrationCountMode === "fixed" && value.narrationFixedCount === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fixed narration mode requires a fixed count.",
        path: ["narrationFixedCount"],
      });
    }
  });

const pictureToPicturePairSchema = z.object({
  id: z.string().min(1),
  sourceImageUrl: z.string().url("Use a valid image URL."),
  targetImageUrl: z.string().url("Use a valid image URL.")
});

const pictureToPictureMatchingSchema = z
  .object({
    instruction: z.string().min(1, "Instruction is required."),
    pairs: z.array(pictureToPicturePairSchema).min(1, "Add at least 1 pair."),
    narrationToken: visualNarrationSchema.shape.narrationToken,
    narrationCountMode: visualNarrationSchema.shape.narrationCountMode,
    narrationFixedCount: visualNarrationSchema.shape.narrationFixedCount,
    narrationClipByKey: visualNarrationSchema.shape.narrationClipByKey,
  })
  .superRefine((value, ctx) => {
    if (value.narrationCountMode === "fixed" && value.narrationFixedCount === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fixed narration mode requires a fixed count.",
        path: ["narrationFixedCount"],
      });
    }
  });

const imageCounterSchema = z.object({
  instruction: z.string().min(1, "Instruction is required."),
  image: z.string().min(1, "Image or emoji is required."),
  count: z.number().int().min(1, "Must be at least 1").max(20, "Maximum is 20 items"),
  narrationToken: visualNarrationSchema.shape.narrationToken,
  narrationCountMode: visualNarrationSchema.shape.narrationCountMode,
  narrationFixedCount: visualNarrationSchema.shape.narrationFixedCount,
  narrationClipByKey: visualNarrationSchema.shape.narrationClipByKey,
}).superRefine((value, ctx) => {
  if (value.narrationCountMode === "fixed" && value.narrationFixedCount === undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Fixed narration mode requires a fixed count.",
      path: ["narrationFixedCount"],
    });
  }
});

const imageArithmeticChoiceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1, "Choice text is required."),
  isCorrect: z.boolean()
});

const imageArithmeticSchema = z
  .object({
    instruction: z.string().min(1, "Instruction is required."),
    image: z.string().min(1, "Image or emoji is required."),
    leftCount: z.number().int().min(1, "Left count must be a positive whole number."),
    rightCount: z.number().int().min(1, "Right count must be a positive whole number."),
    operation: z.enum(["add", "subtract", "multiply", "divide", "greater-than", "less-than"]),
    narrationToken: visualNarrationSchema.shape.narrationToken,
    narrationCountMode: visualNarrationSchema.shape.narrationCountMode,
    narrationFixedCount: visualNarrationSchema.shape.narrationFixedCount,
    narrationClipByKey: visualNarrationSchema.shape.narrationClipByKey,
    choices: z.array(imageArithmeticChoiceSchema)
  })
  .superRefine((value, ctx) => {
    if (value.narrationCountMode === "fixed" && value.narrationFixedCount === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Fixed narration mode requires a fixed count.",
        path: ["narrationFixedCount"],
      });
    }

    if (value.operation === "subtract" && value.leftCount < value.rightCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Subtraction must not result in a negative answer.",
        path: ["leftCount"]
      });
    }

    if (value.operation === "divide") {
      if (value.rightCount === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Division requires a non-zero right count.",
          path: ["rightCount"]
        });
      }
      if (value.rightCount !== 0 && value.leftCount % value.rightCount !== 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Division must produce an exact whole number.",
          path: ["leftCount"]
        });
      }
    }

    const correctChoices = value.choices.filter((choice) => choice.isCorrect);
    const uniqueTexts = new Set(value.choices.map((choice) => choice.text.trim().toLowerCase()));

    if (value.operation === "greater-than" || value.operation === "less-than") {
      if (value.choices.length !== 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comparison puzzles must have exactly two choices.",
          path: ["choices"]
        });
      }
      const normalized = value.choices.map((choice) => choice.text.trim().toLowerCase());
      const hasTrue = normalized.includes("true");
      const hasFalse = normalized.includes("false");
      if (!hasTrue || !hasFalse) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Comparison choices must be True and False.",
          path: ["choices"]
        });
      }
    } else {
      if (value.choices.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Numeric operations must have at least two choices.",
          path: ["choices"]
        });
      }
      if (uniqueTexts.size !== value.choices.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Duplicate choice text is not allowed.",
          path: ["choices"]
        });
      }
    }

    if (correctChoices.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Mark exactly one correct choice.",
        path: ["choices"]
      });
    }

    const answer = computeImageArithmeticAnswer(value.leftCount, value.rightCount, value.operation);
    const expectedAnswerText =
      typeof answer === "boolean" ? (answer ? "True" : "False") : String(answer);
    const correctChoice = correctChoices[0];
    if (correctChoice && correctChoice.text.trim() !== expectedAnswerText) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Generated correct choice does not match the computed answer.",
        path: ["choices"]
      });
    }
  });

const pointsSchema = z.number().int().positive("Points must be a positive whole number.");
const timeLimitSchema = z.number().int().positive().optional();

export function validatePuzzleDraft(draft: PuzzleDraft): string | null {
  const baseResult = z.object({ points: pointsSchema, timeLimit: timeLimitSchema }).safeParse({
    points: draft.points,
    timeLimit: draft.timeLimit
  });
  if (!baseResult.success) {
    return baseResult.error.issues[0]?.message ?? "Invalid puzzle scoring setup.";
  }

  const parser = getTypeParser(draft.type);
  const result = parser.safeParse(draft.data);
  return result.success ? null : (result.error.issues[0]?.message ?? "Invalid puzzle data.");
}

export function coercePuzzleDraftFromStored(value: {
  type: string;
  data: unknown;
  points: number;
  timeLimit?: number;
}): PuzzleDraft | null {
  if (!isSupportedType(value.type)) {
    return null;
  }

  const safePoints = Number.isInteger(value.points) && value.points > 0 ? value.points : 100;
  const safeTimeLimit =
    value.timeLimit !== undefined && Number.isInteger(value.timeLimit) && value.timeLimit > 0
      ? value.timeLimit
      : undefined;

  if (value.type === "image-multichoice") {
    const base = createDefaultPuzzleDraft("image-multichoice") as Extract<
      PuzzleDraft,
      { type: "image-multichoice" }
    >;
    const result = imageMultiChoiceSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    };
  }

  if (value.type === "memory-match") {
    const base = createDefaultPuzzleDraft("memory-match") as Extract<
      PuzzleDraft,
      { type: "memory-match" }
    >;
    const result = memoryMatchSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    };
  }

  if (value.type === "pattern-puzzle") {
    const base = createDefaultPuzzleDraft("pattern-puzzle") as Extract<
      PuzzleDraft,
      { type: "pattern-puzzle" }
    >;
    const result = patternPuzzleSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    };
  }

  if (value.type === "word-pair-matching") {
    const base = createDefaultPuzzleDraft("word-pair-matching");
    const result = wordPairMatchingSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    } as PuzzleDraft;
  }

  if (value.type === "word-scramble") {
    const base = createDefaultPuzzleDraft("word-scramble");
    const result = wordScrambleSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    } as PuzzleDraft;
  }

  if (value.type === "word-search") {
    const base = createDefaultPuzzleDraft("word-search");
    const result = wordSearchSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    } as PuzzleDraft;
  }

  if (value.type === "word-to-picture-matching") {
    const base = createDefaultPuzzleDraft("word-to-picture-matching");
    const result = wordToPictureMatchingSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    } as PuzzleDraft;
  }

  if (value.type === "picture-to-picture-matching") {
    const base = createDefaultPuzzleDraft("picture-to-picture-matching");
    const result = pictureToPictureMatchingSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success ? result.data : base.data
    } as PuzzleDraft;
  }

  if (value.type === "image-arithmetic") {
    const base = createDefaultPuzzleDraft("image-arithmetic");
    const result = imageArithmeticSchema.safeParse(value.data);
    return {
      ...base,
      points: safePoints,
      timeLimit: safeTimeLimit,
      data: result.success
        ? withGeneratedImageArithmeticChoices({
            instruction: result.data.instruction,
            image: result.data.image,
            leftCount: result.data.leftCount,
            rightCount: result.data.rightCount,
            operation: result.data.operation,
            narrationToken: result.data.narrationToken,
            narrationCountMode: result.data.narrationCountMode,
            narrationFixedCount: result.data.narrationFixedCount,
            narrationClipByKey: result.data.narrationClipByKey,
          })
        : base.data
    } as PuzzleDraft;
  }

  const base = createDefaultPuzzleDraft("image-counter");
  const result = imageCounterSchema.safeParse(value.data);
  return {
    ...base,
    points: safePoints,
    timeLimit: safeTimeLimit,
    data: result.success ? result.data : base.data
  } as PuzzleDraft;
}

function getTypeParser(type: PuzzleType) {
  switch (type) {
    case "image-multichoice":
      return imageMultiChoiceSchema;
    case "memory-match":
      return memoryMatchSchema;
    case "pattern-puzzle":
      return patternPuzzleSchema;
    case "word-pair-matching":
      return wordPairMatchingSchema;
    case "word-scramble":
      return wordScrambleSchema;
    case "word-search":
      return wordSearchSchema;
    case "word-to-picture-matching":
      return wordToPictureMatchingSchema;
    case "picture-to-picture-matching":
      return pictureToPictureMatchingSchema;
    case "image-counter":
      return imageCounterSchema;
    case "image-arithmetic":
      return imageArithmeticSchema;
  }
}

function isSupportedType(value: string): value is PuzzleType {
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

export function createPictureToPicturePair(): PictureToPicturePair {
  return {
    id: `picture-pair-${Math.random().toString(36).slice(2, 8)}`,
    sourceImageUrl: "",
    targetImageUrl: ""
  };
}

export function patternHint(data: PatternPuzzleData): string | null {
  const numbers = numericSequenceWithoutMissing(data);
  if (numbers.length < 3) {
    return null;
  }

  const differences = numbers.slice(1).map((value, index) => value - numbers[index]!);
  const ratio = numbers
    .slice(1)
    .map((value, index) => (numbers[index] === 0 ? null : value / numbers[index]!));

  const arithmetic = differences.every((value) => value === differences[0]);
  if (arithmetic) {
    return `Detected arithmetic pattern (+${differences[0]} each step).`;
  }

  const firstRatio = ratio[0];
  if (firstRatio !== null && ratio.every((value) => value === firstRatio)) {
    return `Detected geometric pattern (x${firstRatio} each step).`;
  }

  return "No simple arithmetic/geometric pattern detected.";
}

export function suggestPatternChoices(data: PatternPuzzleData): PatternPuzzleData {
  const numbers = numericSequenceWithoutMissing(data);
  if (numbers.length < 2) {
    return data;
  }

  const missingPosition = data.missingIndex;
  const sequenceNumbers = data.sequence.map((part) => Number(part));
  const hasNaN = sequenceNumbers.some(
    (value, index) => index !== missingPosition && Number.isNaN(value)
  );
  if (hasNaN) {
    return data;
  }

  const inferred = inferMissingValue(sequenceNumbers, missingPosition);
  if (inferred === null || Number.isNaN(inferred)) {
    return data;
  }

  const correct = String(inferred);
  const distractors = [inferred + 1, inferred - 1, inferred + 2]
    .map((value) => String(value))
    .filter((value) => value !== correct);

  const uniqueChoices = [correct, ...distractors]
    .filter((value, index, self) => self.indexOf(value) === index)
    .slice(0, 4);

  return {
    ...data,
    choices: uniqueChoices,
    correctChoice: correct
  };
}

function inferMissingValue(sequence: number[], missingIndex: number): number | null {
  const known = sequence.filter((value, index) => index !== missingIndex && !Number.isNaN(value));
  if (known.length < 2) {
    return null;
  }

  const arithmeticDiffs = known.slice(1).map((value, index) => value - known[index]!);
  if (arithmeticDiffs.every((value) => value === arithmeticDiffs[0])) {
    const step = arithmeticDiffs[0] ?? 0;
    if (missingIndex === 0) {
      return sequence[1]! - step;
    }
    return sequence[missingIndex - 1]! + step;
  }

  const firstNonZeroIndex = known.findIndex((value) => value !== 0);
  if (firstNonZeroIndex === -1) {
    return null;
  }

  const geometricRatios = known.slice(1).map((value, index) => {
    const previous = known[index]!;
    return previous === 0 ? null : value / previous;
  });
  const firstRatio = geometricRatios.find((value) => value !== null);

  if (
    firstRatio !== undefined &&
    firstRatio !== null &&
    geometricRatios.every((value) => value === firstRatio)
  ) {
    if (missingIndex === 0) {
      return sequence[1]! / firstRatio;
    }
    return sequence[missingIndex - 1]! * firstRatio;
  }

  return null;
}

function numericSequenceWithoutMissing(data: PatternPuzzleData) {
  return data.sequence
    .map((item, index) => (index === data.missingIndex ? null : Number(item)))
    .filter((value): value is number => value !== null && !Number.isNaN(value));
}

export function createMemoryPair(): MemoryPair {
  return {
    id: `pair-${Math.random().toString(36).slice(2, 8)}`,
    left: { mode: "text", value: "" },
    right: { mode: "text", value: "" }
  };
}

export function createWordPair(): WordPair {
  return {
    id: `pair-${Math.random().toString(36).slice(2, 8)}`,
    left: "",
    right: ""
  };
}

export function isPatternData(
  value: Extract<PuzzleDraft, { type: "pattern-puzzle" }>["data"]
): value is PatternPuzzleData {
  return "sequence" in value && "missingIndex" in value;
}

