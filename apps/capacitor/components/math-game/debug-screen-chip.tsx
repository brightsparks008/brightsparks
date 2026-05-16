"use client"

import type { GameScreen } from "@/components/math-game/game-flow"
import { getScreenLabel, isGameplayScreen } from "@/components/math-game/game-flow"
import { getActiveRendererType } from "@/components/math-game/renderers/puzzle-renderer-registry"
import type { PuzzleTask } from "@/types/game-types"

interface DevScreenChipProps {
  screen: GameScreen
  task: PuzzleTask | null
}

export function DevScreenChip({ screen, task }: DevScreenChipProps) {
  if (process.env.NODE_ENV === "production") {
    return null
  }

  const rendererType = isGameplayScreen(screen) ? getActiveRendererType(task) : null

  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-[100] rounded-full border border-white/40 bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
      <span>{getScreenLabel(screen)}</span>
      <span className="ml-2 opacity-70">({screen})</span>
      {rendererType ? (
        <>
          <span className="ml-2 opacity-60">-</span>
          <span className="ml-2">Renderer</span>
          <span className="ml-1 opacity-70">({rendererType})</span>
        </>
      ) : null}
    </div>
  )
}
