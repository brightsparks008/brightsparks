import {
  resolveWordToPictureMismatchChoiceId,
  stableShuffleBySeed,
} from "@/components/math-game/renderers/puzzle-renderer-registry"
import type { WordToPictureMatchingTask } from "@/types/game-types"

function createTask(overrides?: Partial<WordToPictureMatchingTask>): WordToPictureMatchingTask {
  return {
    id: "word-picture-1",
    type: "word-to-picture-matching",
    promptText: "Match the word to the picture.",
    hintText: "Look carefully.",
    objectType: { emoji: "⭐", singular: "star", plural: "stars" },
    supportsNarration: true,
    supportsGuidedHint: false,
    targetWord: "star",
    pairs: [
      { id: "star", word: "star", imageUrl: "/star.png" },
      { id: "duck", word: "duck", imageUrl: "/duck.png" },
    ],
    choices: [
      { id: "star", imageUrl: "/star.png" },
      { id: "duck", imageUrl: "/duck.png" },
    ],
    correctChoiceId: "star",
    ...overrides,
  }
}

describe("resolveWordToPictureMismatchChoiceId", () => {
  test("returns the tapped choice when it is already incorrect", () => {
    const task = createTask()
    expect(resolveWordToPictureMismatchChoiceId(task, "duck")).toBe("duck")
  })

  test("returns a guaranteed incorrect choice when the tapped image is the globally correct choice", () => {
    const task = createTask()
    expect(resolveWordToPictureMismatchChoiceId(task, "star")).toBe("duck")
  })

  test("falls back to synthetic mismatch id when no alternate choice exists", () => {
    const task = createTask({
      choices: [{ id: "star", imageUrl: "/star.png" }],
    })
    expect(resolveWordToPictureMismatchChoiceId(task, "star")).toBe("mismatch-star")
  })
})

describe("stableShuffleBySeed", () => {
  test("keeps option placement stable for the same puzzle seed", () => {
    const options = ["correct", "near", "far", "silly"]

    expect(stableShuffleBySeed(options, ["image-counter", "count-7", "answer-options"])).toEqual(
      stableShuffleBySeed(options, ["image-counter", "count-7", "answer-options"]),
    )
  })

  test("varies placement across different puzzle seeds", () => {
    const options = ["correct", "near", "far", "silly"]

    expect(stableShuffleBySeed(options, ["image-counter", "count-7", "answer-options"])).not.toEqual(
      stableShuffleBySeed(options, ["image-counter", "count-8", "answer-options"]),
    )
  })

  test("does not mutate the source options", () => {
    const options = ["correct", "near", "far", "silly"]

    stableShuffleBySeed(options, ["word-search", "search-1", "answer-options"])

    expect(options).toEqual(["correct", "near", "far", "silly"])
  })
})
