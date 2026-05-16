"use client"

import Link from "next/link"
import { useMemo, useRef, useState } from "react"
import { ArrowLeft, RotateCcw } from "lucide-react"
import { loadGameData } from "@/lib/game-data-loader"
import { mapPuzzleToTask } from "@/components/math-game/puzzle-task"
import { renderPuzzleTaskByType } from "@/components/math-game/renderers/puzzle-renderer-registry"
import {
  DESIGNABLE_PUZZLE_TYPES,
  DESIGN_PUZZLE_FIXTURES,
  type DesignablePuzzleType,
} from "@/components/math-game/dev/puzzle-design-fixtures"
import type { PuzzleAnswer } from "@/types/game-types"
import { getPuzzleTypeMeta } from "@/components/math-game/puzzle-type-meta"

const GAME_DATA = loadGameData()

export function PuzzleDesignLab() {
  const [selectedType, setSelectedType] = useState<DesignablePuzzleType>(DESIGNABLE_PUZZLE_TYPES[0])
  const [selectedAnswer, setSelectedAnswer] = useState<PuzzleAnswer | null>(null)
  const [showResult, setShowResult] = useState(false)
  const previewRef = useRef<HTMLElement | null>(null)

  const fixture = DESIGN_PUZZLE_FIXTURES[selectedType]
  const task = useMemo(() => mapPuzzleToTask(fixture, 0, GAME_DATA), [fixture])

  function handleAnswer(answer: PuzzleAnswer) {
    setSelectedAnswer(answer)
    setShowResult(true)
  }

  function handleReset() {
    setSelectedAnswer(null)
    setShowResult(false)
  }

  function handleSelectType(type: DesignablePuzzleType) {
    setSelectedType(type)
    setSelectedAnswer(null)
    setShowResult(false)

    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      })
    }
  }

  return (
    <main className="h-[100dvh] overflow-y-auto bg-gradient-to-b from-cyan-50 via-sky-50 to-indigo-50 px-4 pb-8 pt-4 sm:px-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Puzzle Design Lab</h1>
            <p className="text-sm font-medium text-slate-600">
              Dev-only previews using Convex-shaped puzzle payloads
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Game
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-slate-700">Puzzle Type</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {DESIGNABLE_PUZZLE_TYPES.map((type) => {
                const isActive = type === selectedType
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSelectType(type)}
                    className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${
                      isActive
                        ? "border-slate-900 bg-slate-100 text-slate-900"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {getPuzzleTypeMeta(type).label}
                  </button>
                )
              })}
            </div>
          </section>

          <section ref={previewRef} className="rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Selected Type</p>
                <p className="text-lg font-black text-slate-900">{getPuzzleTypeMeta(selectedType).label}</p>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-cyan-100/45 to-indigo-100/45 p-4 sm:p-6">
              {renderPuzzleTaskByType(task.type, {
                task,
                isAnimating: false,
                onAnswer: handleAnswer,
                disabled: showResult,
                showResult,
                selectedAnswer,
                shouldBounce: false,
                shouldSpinEmojis: false,
                shouldFlyUpEmojis: false,
                shouldShakeEmojis: false,
                showGuidedHint: false,
                isPromptNarrating: false,
                activeNarratedOptionKey: null,
              })}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
