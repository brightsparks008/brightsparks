import { clampLevelPageIndex, getLevelPageCount, getLevelSlotsForPage, LEVELS_PER_PAGE } from "./level-pagination"
import type { LevelNode } from "@/lib/hybrid/types"

function createLevel(index: number): LevelNode {
  return {
    id: `level_${index}`,
    name: `Level ${index}`,
    levelOrder: index,
    legacyGradeLevel: String(index),
    mapIcon: null,
    isLocked: index > 2,
    topics: [],
  }
}

describe("level pagination", () => {
  test("always uses 6 slots per page with locked placeholders", () => {
    const levels = [createLevel(1), createLevel(2), createLevel(3), createLevel(4)]
    const slots = getLevelSlotsForPage(levels, 0)
    expect(slots).toHaveLength(LEVELS_PER_PAGE)
    expect(slots.filter((slot) => slot.isPlaceholder)).toHaveLength(2)
    expect(slots[5]?.isLocked).toBe(true)
  })

  test("creates additional pages when levels exceed one page", () => {
    const levels = Array.from({ length: 8 }, (_, index) => createLevel(index + 1))
    expect(getLevelPageCount(levels.length)).toBe(2)
    const secondPage = getLevelSlotsForPage(levels, 1)
    expect(secondPage[0]?.id).toBe("level_7")
    expect(secondPage[1]?.id).toBe("level_8")
    expect(secondPage[2]?.isPlaceholder).toBe(true)
  })

  test("clamps invalid page indices safely", () => {
    expect(clampLevelPageIndex(-4, 10)).toBe(0)
    expect(clampLevelPageIndex(20, 4)).toBe(0)
    expect(clampLevelPageIndex(99, 16)).toBe(2)
  })
})

