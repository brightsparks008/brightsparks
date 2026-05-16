import type { LevelNode } from "@/lib/hybrid/types"

export const LEVELS_PER_PAGE = 6

export interface LevelSlot {
  id: string
  label: string
  levelOrder: number
  isLocked: boolean
  isPlaceholder: boolean
  level?: LevelNode
}

export function getLevelPageCount(levelCount: number) {
  return Math.max(1, Math.ceil(levelCount / LEVELS_PER_PAGE))
}

export function clampLevelPageIndex(page: number, levelCount: number) {
  const maxPage = getLevelPageCount(levelCount) - 1
  if (!Number.isFinite(page)) return 0
  return Math.min(Math.max(0, Math.trunc(page)), maxPage)
}

export function getLevelSlotsForPage(levels: LevelNode[], page: number): LevelSlot[] {
  const safePage = clampLevelPageIndex(page, levels.length)
  const start = safePage * LEVELS_PER_PAGE
  const pageLevels = levels.slice(start, start + LEVELS_PER_PAGE)

  const slots: LevelSlot[] = pageLevels.map((level, index) => ({
    id: level.id,
    label: level.name,
    levelOrder: level.levelOrder,
    isLocked: level.isLocked,
    isPlaceholder: false,
    level,
  }))

  for (let slotIndex = pageLevels.length; slotIndex < LEVELS_PER_PAGE; slotIndex += 1) {
    const displayOrder = start + slotIndex + 1
    slots.push({
      id: `placeholder-${safePage}-${slotIndex}`,
      label: `Locked ${displayOrder}`,
      levelOrder: displayOrder,
      isLocked: true,
      isPlaceholder: true,
    })
  }

  return slots
}

