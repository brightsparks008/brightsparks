import { mapPuzzleToTask } from "@/components/math-game/puzzle-task"
import {
  DESIGNABLE_PUZZLE_TYPES,
  DESIGN_PUZZLE_FIXTURES,
} from "@/components/math-game/dev/puzzle-design-fixtures"
import type { GameData } from "@/types/game-types"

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

describe("DESIGN_PUZZLE_FIXTURES", () => {
  test.each(DESIGNABLE_PUZZLE_TYPES)("maps fixture for %s using mapPuzzleToTask", (type) => {
    const fixture = DESIGN_PUZZLE_FIXTURES[type]
    const task = mapPuzzleToTask(fixture, 0, gameData)
    expect(task.type).toBe(type)
  })
})
