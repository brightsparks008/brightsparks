import type { HybridPuzzleType, PuzzleSetForPlay } from "@/lib/hybrid/types"

export type DesignablePuzzleType = Exclude<HybridPuzzleType, "mixed">

export const DESIGNABLE_PUZZLE_TYPES: DesignablePuzzleType[] = [
  "image-multichoice",
  "memory-match",
  "pattern-puzzle",
  "word-pair-matching",
  "word-scramble",
  "word-search",
  "word-to-picture-matching",
  "picture-to-picture-matching",
  "image-counter",
  "image-arithmetic",
]

function createFixture(
  puzzleType: DesignablePuzzleType,
  data: Record<string, unknown>,
  title: string,
): PuzzleSetForPlay {
  return {
    id: `design-set-${puzzleType}`,
    title,
    description: `Design fixture for ${puzzleType}`,
    subject: "MATH",
    difficulty: "EASY",
    gradeLevel: "K",
    puzzleType,
    setOrder: 1,
    totalTimeLimit: null,
    level: {
      id: "design-level",
      name: "Design Level",
      levelOrder: 1,
      legacyGradeLevel: "K",
    },
    puzzles: [
      {
        id: `design-puzzle-${puzzleType}`,
        order: 0,
        points: 10,
        timeLimit: null,
        type: puzzleType,
        data,
      },
    ],
  }
}

export const DESIGN_PUZZLE_FIXTURES: Record<DesignablePuzzleType, PuzzleSetForPlay> = {
  "image-multichoice": createFixture(
    "image-multichoice",
    {
      question: "Which picture shows an animal?",
      label: "Animal",
      imageUrl: "/images/mascot-icon.webp",
      correctChoiceId: "choice-animal",
      choices: [
        { id: "choice-animal", text: "Animal" },
        { id: "choice-fruit", text: "Fruit" },
      ],
    },
    "Image Multiple Choice",
  ),
  "memory-match": createFixture(
    "memory-match",
    {
      pairs: [
        {
          id: "pair-1",
          left: { mode: "text", value: "Sun" },
          right: { mode: "text", value: "Day" },
        },
        {
          id: "pair-2",
          left: { mode: "text", value: "Moon" },
          right: { mode: "text", value: "Night" },
        },
      ],
    },
    "Memory Match",
  ),
  "pattern-puzzle": createFixture(
    "pattern-puzzle",
    {
      sequence: ["🍎", "🍌", "🍎", "🍌"],
      missingIndex: 3,
      choices: ["🍌", "🍓"],
      correctChoice: "🍌",
    },
    "Pattern Puzzle",
  ),
  "word-pair-matching": createFixture(
    "word-pair-matching",
    {
      instruction: "Match related words",
      pairs: [
        { id: "pair-1", left: "Big", right: "Large" },
        { id: "pair-2", left: "Small", right: "Tiny" },
      ],
    },
    "Word Pair Matching",
  ),
  "word-scramble": createFixture(
    "word-scramble",
    {
      word: "planet",
    },
    "Word Scramble",
  ),
  "word-search": createFixture(
    "word-search",
    {
      words: ["STAR", "MOON"],
      gridSize: 6,
    },
    "Word Search",
  ),
  "word-to-picture-matching": createFixture(
    "word-to-picture-matching",
    {
      instruction: "Choose the correct picture",
      pairs: [
        {
          id: "pair-1",
          word: "Mascot",
          imageUrl: "/images/mascot-icon.webp",
        },
        {
          id: "pair-2",
          word: "Placeholder",
          imageUrl: "/placeholder.jpg",
        },
      ],
    },
    "Word to Picture Matching",
  ),
  "picture-to-picture-matching": createFixture(
    "picture-to-picture-matching",
    {
      pairs: [
        {
          id: "pair-1",
          sourceImageUrl: "/images/mascot-icon.webp",
          targetImageUrl: "/images/mascot-icon.webp",
        },
        {
          id: "pair-2",
          sourceImageUrl: "/placeholder.jpg",
          targetImageUrl: "/placeholder.jpg",
        },
      ],
    },
    "Picture to Picture Matching",
  ),
  "image-counter": createFixture(
    "image-counter",
    {
      instruction: "Count the stars",
      image: "⭐",
      count: 4,
    },
    "Image Counter",
  ),
  "image-arithmetic": createFixture(
    "image-arithmetic",
    {
      instruction: "How many all together?",
      image: "🍎",
      leftCount: 2,
      rightCount: 3,
      operation: "add",
      correctChoiceId: "choice-5",
      choices: [
        { id: "choice-5", text: "5", isCorrect: true },
        { id: "choice-4", text: "4", isCorrect: false },
      ],
    },
    "Image Arithmetic",
  ),
}
