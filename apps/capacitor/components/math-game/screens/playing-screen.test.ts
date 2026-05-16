import { canRepeatPromptNarration, getQuestionTimerTone, shouldRenderQuestionTimer } from "@/components/math-game/screens/playing-screen"
import type { ImageCounterTask, PuzzleTask } from "@/types/game-types"

describe("playing-screen timer helpers", () => {
  test("shows timer only when enabled and label exists", () => {
    expect(shouldRenderQuestionTimer(true, "00:30")).toBe(true)
    expect(shouldRenderQuestionTimer(false, "00:30")).toBe(false)
    expect(shouldRenderQuestionTimer(true, null)).toBe(false)
  })

  test("uses warning tone near timeout", () => {
    expect(getQuestionTimerTone({ hasQuestionTimerExpired: false, isQuestionTimerWarning: true })).toBe("warning")
  })

  test("expired tone overrides warning tone", () => {
    expect(getQuestionTimerTone({ hasQuestionTimerExpired: true, isQuestionTimerWarning: true })).toBe("expired")
  })
})

describe("playing-screen narration helpers", () => {
  const baseTask: ImageCounterTask = {
    type: "image-counter",
    id: "task-1",
    promptText: "Count the stars",
    imageUrl: "⭐",
    targetCount: 3,
    answerOptions: [1, 2, 3],
    correctAnswer: 3,
    supportsNarration: true,
  }

  test("returns false when no visual item handler is available", () => {
    expect(canRepeatPromptNarration(baseTask, undefined)).toBe(false)
  })

  test("returns false when task has no resolvable prompt narration clip", () => {
    expect(canRepeatPromptNarration(baseTask, () => undefined)).toBe(false)
  })

  test("returns true when prompt narration clip can be resolved", () => {
    const narratedTask: PuzzleTask = {
      ...baseTask,
      visualNarration: {
        narrationToken: "STAR",
        narrationCountMode: "auto",
      },
    }

    expect(canRepeatPromptNarration(narratedTask, () => undefined)).toBe(true)
  })
})

