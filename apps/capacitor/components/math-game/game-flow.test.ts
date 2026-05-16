import { canTransition } from "@/components/math-game/game-flow"

describe("game flow transitions", () => {
  test("starts with character setup before learner path selection", () => {
    expect(canTransition("character-select", "welcome-video")).toBe(true)
    expect(canTransition("character-select", "level-map")).toBe(false)
  })

  test("moves from welcome video into learner path selection", () => {
    expect(canTransition("welcome-video", "persona-select")).toBe(true)
    expect(canTransition("welcome-video", "level-map")).toBe(false)
  })

  test("supports learning path selection before levels", () => {
    expect(canTransition("persona-select", "level-map")).toBe(true)
    expect(canTransition("level-map", "persona-select")).toBe(true)
  })

  test("supports direct level-map flow into play", () => {
    expect(canTransition("level-map", "playing")).toBe(true)
    expect(canTransition("puzzle-select", "playing")).toBe(true)
  })

  test("supports opening and closing lesson detail from puzzle select", () => {
    expect(canTransition("level-map", "lesson")).toBe(true)
    expect(canTransition("puzzle-select", "lesson")).toBe(true)
    expect(canTransition("lesson", "playing")).toBe(true)
    expect(canTransition("lesson", "puzzle-select")).toBe(true)
  })

  test("supports back navigation through real learner steps", () => {
    expect(canTransition("puzzle-select", "level-map")).toBe(true)
    expect(canTransition("playing", "level-map")).toBe(true)
  })

  test("supports game over transitions after stars are depleted", () => {
    expect(canTransition("incorrect", "game-over")).toBe(true)
    expect(canTransition("game-over", "playing")).toBe(true)
    expect(canTransition("game-over", "level-map")).toBe(true)
  })
})
