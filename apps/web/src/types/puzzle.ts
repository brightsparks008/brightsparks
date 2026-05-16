export const SPRINT3_PUZZLE_TYPES = [
  "image-multichoice",
  "memory-match",
  "pattern-puzzle",
  "word-pair-matching"
] as const;

export const ALL_PUZZLE_TYPES = [
  ...SPRINT3_PUZZLE_TYPES,
  "word-scramble",
  "word-to-picture-matching",
  "picture-to-picture-matching",
  "word-search",
  "image-counter",
  "image-arithmetic"
] as const;

export type Sprint3PuzzleType = (typeof SPRINT3_PUZZLE_TYPES)[number];
export type PuzzleType = (typeof ALL_PUZZLE_TYPES)[number];

export type ImageChoice = {
  id: string;
  text: string;
  isCorrect: boolean;
};

export type NarrationCountMode = "auto" | "fixed" | "none";

export type VisualNarrationConfig = {
  narrationToken?: string | undefined;
  narrationCountMode?: NarrationCountMode | undefined;
  narrationFixedCount?: number | undefined;
  narrationClipByKey?: Record<string, string> | undefined;
};

export type ImageMultiChoiceData = {
  question: string;
  label: string;
  imageUrl: string;
  choices: ImageChoice[];
} & VisualNarrationConfig;

export type MatchCardValue = {
  mode: "text" | "image";
  value: string;
};

export type MemoryPair = {
  id: string;
  left: MatchCardValue;
  right: MatchCardValue;
};

export type MemoryMatchData = {
  pairs: MemoryPair[];
  shuffleCards: boolean;
};

export type PatternPuzzleData = {
  sequence: string[];
  missingIndex: number;
  choices: string[];
  correctChoice: string;
};

export type WordPair = {
  id: string;
  left: string;
  right: string;
};

export type WordScrambleData = {
  word: string;
  hint: string;
};

export type WordSearchData = {
  words: string[];
  gridSize: number;
  grid: string[][];
};

export type WordToPicturePair = {
  id: string;
  word: string;
  imageUrl: string;
};

export type WordToPictureMatchingData = {
  instruction: string;
  pairs: WordToPicturePair[];
} & VisualNarrationConfig;

export type PictureToPicturePair = {
  id: string;
  sourceImageUrl: string;
  targetImageUrl: string;
};

export type PictureToPictureMatchingData = {
  instruction: string;
  pairs: PictureToPicturePair[];
} & VisualNarrationConfig;

export type ImageCounterData = {
  instruction: string;
  image: string;
  count: number;
} & VisualNarrationConfig;

export type ImageArithmeticOperation =
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "greater-than"
  | "less-than";

export type ImageArithmeticData = {
  instruction: string;
  image: string;
  leftCount: number;
  rightCount: number;
  operation: ImageArithmeticOperation;
  choices: ImageChoice[];
} & VisualNarrationConfig;

export type WordPairMatchingData = {
  instruction: string;
  pairs: WordPair[];
};

export type PuzzleData =
  | ImageMultiChoiceData
  | MemoryMatchData
  | PatternPuzzleData
  | WordPairMatchingData
  | WordScrambleData
  | WordSearchData
  | WordToPictureMatchingData
  | PictureToPictureMatchingData
  | ImageCounterData
  | ImageArithmeticData;

export type PuzzleDraft =
  | {
      type: "image-multichoice";
      data: ImageMultiChoiceData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "memory-match";
      data: MemoryMatchData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "pattern-puzzle";
      data: PatternPuzzleData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "word-pair-matching";
      data: WordPairMatchingData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "word-scramble";
      data: WordScrambleData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "word-search";
      data: WordSearchData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "word-to-picture-matching";
      data: WordToPictureMatchingData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "picture-to-picture-matching";
      data: PictureToPictureMatchingData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "image-counter";
      data: ImageCounterData;
      points: number;
      timeLimit: number | undefined;
    }
  | {
      type: "image-arithmetic";
      data: ImageArithmeticData;
      points: number;
      timeLimit: number | undefined;
    };

export const PUZZLE_TYPE_LABELS: Record<PuzzleType, string> = {
  "image-multichoice": "Image Multiple Choice",
  "memory-match": "Memory Match",
  "pattern-puzzle": "Pattern Puzzle",
  "word-pair-matching": "Word Pair Matching",
  "word-scramble": "Word Scramble",
  "word-search": "Word Search",
  "word-to-picture-matching": "Word to Picture Matching",
  "picture-to-picture-matching": "Picture to Picture Matching",
  "image-counter": "Image Counter",
  "image-arithmetic": "Image Arithmetic"
};

export const PUZZLE_TYPE_SHORT_LABELS: Record<PuzzleType, string> = {
  "image-multichoice": "Image Choice",
  "memory-match": "Memory Match",
  "pattern-puzzle": "Pattern Puzzle",
  "word-pair-matching": "Word Pair Match",
  "word-scramble": "Word Scramble",
  "word-search": "Word Search",
  "word-to-picture-matching": "Word to Picture",
  "picture-to-picture-matching": "Picture Match",
  "image-counter": "Image Counter",
  "image-arithmetic": "Image Arithmetic"
};

export const PUZZLE_DESCRIPTIONS: Record<PuzzleType, string> = {
  "image-multichoice": "Question + image with selectable answer options.",
  "memory-match": "Build card pairs and optionally shuffle card order.",
  "pattern-puzzle": "Sequence with a missing value and distractor choices.",
  "word-pair-matching": "Match terms between left and right text columns.",
  "word-scramble": "Unscramble the letters to form the correct word.",
  "word-search": "Find words hidden in the generated letter grid.",
  "word-to-picture-matching": "Match words to their corresponding images.",
  "picture-to-picture-matching": "Match source images to target images.",
  "image-counter": "Count the number of times an image appears.",
  "image-arithmetic": "Solve arithmetic/comparison with repeated visuals."
};

export function isSupportedType(value: string): value is PuzzleType {
  return (ALL_PUZZLE_TYPES as readonly string[]).includes(value);
}

function id(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultPuzzleDraft(type: PuzzleType): PuzzleDraft {
  if (type === "image-multichoice") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        question: "",
        label: "",
        imageUrl: "",
        narrationCountMode: "auto",
        choices: [
          { id: id("choice"), text: "", isCorrect: true },
          { id: id("choice"), text: "", isCorrect: false }
        ]
      }
    } as Extract<PuzzleDraft, { type: "image-multichoice" }>;
  }

  if (type === "memory-match") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        shuffleCards: true,
        pairs: [
          {
            id: id("pair"),
            left: { mode: "text", value: "" },
            right: { mode: "text", value: "" }
          },
          {
            id: id("pair"),
            left: { mode: "text", value: "" },
            right: { mode: "text", value: "" }
          }
        ]
      }
    } as Extract<PuzzleDraft, { type: "memory-match" }>;
  }

  if (type === "pattern-puzzle") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        sequence: ["2", "4", "6", "?"],
        missingIndex: 3,
        choices: ["8", "7", "10"],
        correctChoice: "8"
      }
    } as Extract<PuzzleDraft, { type: "pattern-puzzle" }>;
  }

  if (type === "word-pair-matching") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        instruction: "Match each word with its related word.",
        pairs: [
          { id: id("pair"), left: "", right: "" },
          { id: id("pair"), left: "", right: "" },
          { id: id("pair"), left: "", right: "" }
        ]
      }
    } as Extract<PuzzleDraft, { type: "word-pair-matching" }>;
  }

  if (type === "word-scramble") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        word: "",
        hint: ""
      }
    } as Extract<PuzzleDraft, { type: "word-scramble" }>;
  }

  if (type === "word-search") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        words: ["APPLE", "BEE", "TREE"],
        gridSize: 10,
        grid: [] as string[][]
      }
    } as Extract<PuzzleDraft, { type: "word-search" }>;
  }

  if (type === "word-to-picture-matching") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        instruction: "Match each word with its correct image.",
        narrationCountMode: "auto",
        pairs: [
          { id: id("pair"), word: "", imageUrl: "" },
          { id: id("pair"), word: "", imageUrl: "" },
          { id: id("pair"), word: "", imageUrl: "" }
        ]
      }
    } as Extract<PuzzleDraft, { type: "word-to-picture-matching" }>;
  }

  if (type === "picture-to-picture-matching") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        instruction: "Match each source image with its target image.",
        narrationCountMode: "auto",
        pairs: [{ id: id("pair"), sourceImageUrl: "", targetImageUrl: "" }]
      }
    } as Extract<PuzzleDraft, { type: "picture-to-picture-matching" }>;
  }

  if (type === "image-counter") {
    return {
      type,
      points: 100,
      timeLimit: undefined,
      data: {
        instruction: "How many items are there?",
        image: "apple",
        count: 3,
        narrationCountMode: "auto",
      }
    } as Extract<PuzzleDraft, { type: "image-counter" }>;
  }

  return {
    type,
    points: 100,
    timeLimit: undefined,
    data: {
      instruction: "Solve the picture arithmetic.",
      image: "apple",
      leftCount: 2,
      rightCount: 1,
      operation: "add",
      narrationCountMode: "auto",
      choices: [
        { id: id("choice"), text: "3", isCorrect: true },
        { id: id("choice"), text: "2", isCorrect: false },
        { id: id("choice"), text: "4", isCorrect: false }
      ]
    }
  } as Extract<PuzzleDraft, { type: "image-arithmetic" }>;
}

