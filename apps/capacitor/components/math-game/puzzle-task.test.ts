import { mapPuzzleToTask, resolvePuzzleTypeForTask } from "@/components/math-game/puzzle-task"
import { PUZZLE_RENDERER_REGISTRY } from "@/components/math-game/renderers/puzzle-renderer-registry"
import type { GameData } from "@/types/game-types"
import type { HybridPuzzleType, PuzzleSetForPlay } from "@/lib/hybrid/types"

const gameData: GameData = {
  objects: [{ emoji: "🍎", singular: "apple", plural: "apples" }],
  grades: [],
  personas: [],
  mascotMessages: {
    welcome: [],
    personaSelect: [],
    gradeCalibration: [],
    topicSelect: [],
    encouragement: [],
    correct: [],
    incorrect: [],
    celebration: [],
  },
  scenes: [],
}

function buildPuzzleSet(type: HybridPuzzleType, puzzleType: HybridPuzzleType, data: Record<string, unknown>): PuzzleSetForPlay {
  return {
    id: "set_1",
    title: "Set 1",
    description: null,
    subject: "MATH",
    difficulty: "EASY",
    gradeLevel: "1",
    puzzleType: type,
    setOrder: 1,
    totalTimeLimit: null,
    level: {
      id: "level_1",
      name: "Level 1",
      levelOrder: 1,
      legacyGradeLevel: "1",
    },
    puzzles: [
      {
        id: "p_1",
        order: 0,
        points: 10,
        timeLimit: null,
        type: puzzleType,
        data,
      },
    ],
  }
}

describe("mapPuzzleToTask", () => {
  it.each([
    ["image-multichoice", { question: "Q", imageUrl: "https://example.com/1.png", correctChoiceId: "a", choices: [{ id: "a", text: "1" }, { id: "b", text: "2" }] }],
    ["image-counter", { instruction: "Count", image: "🍎", count: 3 }],
    ["image-arithmetic", { instruction: "Solve", image: "🍎", leftCount: 2, rightCount: 1, operation: "add", choices: [{ id: "a", text: "3", isCorrect: true }, { id: "b", text: "4", isCorrect: false }] }],
    ["pattern-puzzle", { sequence: ["A", "B", "A"], missingIndex: 1, choices: ["A", "B"], correctChoice: "B" }],
    ["memory-match", { pairs: [{ id: "1", left: { mode: "text", value: "Sun" }, right: { mode: "text", value: "Day" } }, { id: "2", left: { mode: "text", value: "Moon" }, right: { mode: "text", value: "Night" } }] }],
    ["word-pair-matching", { instruction: "Match", pairs: [{ id: "1", left: "Hot", right: "Cold" }, { id: "2", left: "Up", right: "Down" }] }],
    ["word-scramble", { word: "planet" }],
    ["word-search", { words: ["STAR", "MOON"], gridSize: 6 }],
    ["word-to-picture-matching", { instruction: "Pick", pairs: [{ id: "1", word: "Cat", imageUrl: "https://example.com/cat.png" }, { id: "2", word: "Dog", imageUrl: "https://example.com/dog.png" }] }],
    ["picture-to-picture-matching", { instruction: "Match", pairs: [{ id: "1", sourceImageUrl: "https://example.com/a.png", targetImageUrl: "https://example.com/b.png" }] }],
  ] as const)("maps %s to a concrete task", (type, data) => {
    const set = buildPuzzleSet(type, type, data)
    const task = mapPuzzleToTask(set, 0, gameData)
    expect(task.type).toBe(type)
  })

  it("returns mixed task and prefers puzzle item type when set is mixed", () => {
    const set = buildPuzzleSet("mixed", "image-counter", { instruction: "Count", image: "🍎", count: 2 })
    const task = mapPuzzleToTask(set, 0, gameData)

    expect(task.type).toBe("mixed")
    if (task.type === "mixed") {
      expect(task.resolvedType).toBe("image-counter")
      expect(task.resolutionPolicy).toBe("item-type")
    }
  })

  it("resolves mixed task deterministically from puzzle data", () => {
    const set = buildPuzzleSet("mixed", "mixed", {
      sequence: ["A", "B", "A"],
      missingIndex: 1,
      choices: ["A", "B"],
      correctChoice: "B",
    })
    const task = mapPuzzleToTask(set, 0, gameData)

    expect(task.type).toBe("mixed")
    if (task.type === "mixed") {
      expect(task.resolvedType).toBe("pattern-puzzle")
      expect(task.resolutionPolicy).toBe("inferred-data")
    }
  })

  it("throws for unknown mixed task data", () => {
    const set = buildPuzzleSet("mixed", "mixed", { something: "unknown" })
    expect(() => mapPuzzleToTask(set, 0, gameData)).toThrow("Unknown puzzle type")
  })

  it("builds three answer options for image-counter when source does not provide them", () => {
    const set = buildPuzzleSet("image-counter", "image-counter", {
      instruction: "Count apples",
      image: "🍎",
      count: 2,
    })
    const task = mapPuzzleToTask(set, 0, gameData)
    expect(task.type).toBe("image-counter")
    if (task.type === "image-counter") {
      expect(task.answerOptions.length).toBe(3)
      expect(task.answerOptions).toEqual(expect.arrayContaining([2]))
    }
  })

  it("keeps provided image-counter answer options while ensuring the correct value exists", () => {
    const set = buildPuzzleSet("image-counter", "image-counter", {
      instruction: "Count apples",
      image: "🍎",
      count: 3,
      answerOptions: [1, 5],
    })
    const task = mapPuzzleToTask(set, 0, gameData)
    expect(task.type).toBe("image-counter")
    if (task.type === "image-counter") {
      expect(task.answerOptions).toEqual(expect.arrayContaining([3, 1, 5]))
      expect(task.answerOptions.length).toBeGreaterThanOrEqual(3)
    }
  })

  it("preserves all word-to-picture pairs for pair-mode rendering", () => {
    const set = buildPuzzleSet("word-to-picture-matching", "word-to-picture-matching", {
      instruction: "Match each word to image",
      pairs: [
        { id: "w2p-1", word: "star", imageUrl: "https://example.com/star.png" },
        { id: "w2p-2", word: "duck", imageUrl: "https://example.com/duck.png" },
      ],
    })
    const task = mapPuzzleToTask(set, 0, gameData)
    expect(task.type).toBe("word-to-picture-matching")
    if (task.type === "word-to-picture-matching") {
      expect(task.pairs).toEqual([
        { id: "w2p-1", word: "star", imageUrl: "https://example.com/star.png" },
        { id: "w2p-2", word: "duck", imageUrl: "https://example.com/duck.png" },
      ])
    }
  })

  it("keeps all memory-match pairs while preserving compatibility fields", () => {
    const set = buildPuzzleSet("memory-match", "memory-match", {
      pairs: [
        { id: "sun", left: { mode: "text", value: "Sun" }, right: { mode: "text", value: "Day" } },
        { id: "moon", left: { mode: "text", value: "Moon" }, right: { mode: "text", value: "Night" } },
      ],
    })
    const task = mapPuzzleToTask(set, 0, gameData)

    expect(task.type).toBe("memory-match")
    if (task.type === "memory-match") {
      expect(task.pairs).toEqual([
        {
          id: "sun",
          left: { mode: "text", value: "Sun" },
          right: { mode: "text", value: "Day" },
          leftLabel: "Sun",
          rightLabel: "Day",
        },
        {
          id: "moon",
          left: { mode: "text", value: "Moon" },
          right: { mode: "text", value: "Night" },
          leftLabel: "Moon",
          rightLabel: "Night",
        },
      ])
      expect(task.targetPairId).toBe("sun")
      expect(task.leftPrompt).toBe("Sun")
      expect(task.rightOptions).toEqual([
        { id: "sun", label: "Day" },
        { id: "moon", label: "Night" },
      ])
      expect(task.correctChoiceId).toBe("sun")
    }
  })

  it("preserves memory-match image and emoji card content", () => {
    const set = buildPuzzleSet("memory-match", "memory-match", {
      pairs: [
        { id: "apple", left: { mode: "emoji", value: "🍎" }, right: { mode: "image", value: "/apple.png" } },
        { id: "star", left: { mode: "text", value: "Star" }, right: { mode: "emoji", value: "⭐" } },
      ],
    })
    const task = mapPuzzleToTask(set, 0, gameData)

    expect(task.type).toBe("memory-match")
    if (task.type === "memory-match") {
      expect(task.pairs[0]).toEqual({
        id: "apple",
        left: { mode: "emoji", value: "🍎" },
        right: { mode: "image", value: "/apple.png" },
        leftLabel: "🍎",
        rightLabel: "Right image 1",
      })
    }
  })
})

describe("resolvePuzzleTypeForTask", () => {
  it("uses set type policy when puzzle item type is mixed", () => {
    const set = buildPuzzleSet("image-counter", "mixed", { instruction: "Count", image: "🍎", count: 2 })
    const result = resolvePuzzleTypeForTask(set.puzzles[0]!, set.puzzleType)
    expect(result.resolvedType).toBe("image-counter")
    expect(result.resolutionPolicy).toBe("set-type")
  })
})

describe("PUZZLE_RENDERER_REGISTRY", () => {
  it("has explicit renderers for every supported hybrid puzzle type", () => {
    const expected: HybridPuzzleType[] = [
      "image-multichoice",
      "image-counter",
      "image-arithmetic",
      "pattern-puzzle",
      "memory-match",
      "word-pair-matching",
      "word-scramble",
      "word-search",
      "word-to-picture-matching",
      "picture-to-picture-matching",
      "mixed",
    ]

    for (const type of expected) {
      expect(PUZZLE_RENDERER_REGISTRY[type]).toBeDefined()
    }
  })
})
