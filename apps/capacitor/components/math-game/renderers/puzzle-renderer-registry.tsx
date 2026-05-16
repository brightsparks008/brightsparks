"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Check, X, Volume2 } from "lucide-react"
import { Component, createElement, type ReactElement, type ReactNode, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { HybridPuzzleType } from "@/lib/hybrid/types"
import { VisualObjects } from "@/components/math-game/shared-ui"
import { cn } from "@/lib/utils"
import {
  getPuzzleAnswerKey,
  isTaskAnswerCorrect,
} from "@/components/math-game/puzzle-task"
import type {
  ConcretePuzzleTask,
  ImageArithmeticTask,
  ImageCounterTask,
  ImageMultiChoiceTask,
  MemoryMatchCardContent,
  MemoryMatchTask,
  MixedPuzzleTask,
  PatternPuzzleTask,
  PictureToPictureMatchingTask,
  PuzzleAnswer,
  PuzzleTask,
  WordPairMatchingTask,
  WordScrambleTask,
  WordSearchTask,
  WordToPictureMatchingTask,
  VisualTapContext,
} from "@/types/game-types"

export interface PuzzleRendererProps {
  task: PuzzleTask
  isAnimating: boolean
  onAnswer: (answer: PuzzleAnswer) => void
  disabled: boolean
  showResult: boolean
  selectedAnswer: PuzzleAnswer | null
  shouldBounce?: boolean
  shouldSpinEmojis?: boolean
  shouldFlyUpEmojis?: boolean
  shouldShakeEmojis?: boolean
  showGuidedHint?: boolean
  isPreReaderMode?: boolean
  isPromptNarrating?: boolean
  activeNarratedOptionKey?: string | null
  onRepeatPrompt?: () => void
  onVisualItemPress?: (context: VisualTapContext) => void
}

type RendererComponent = (props: PuzzleRendererProps) => ReactElement

const operationSymbols: Record<ImageArithmeticTask["operation"], string> = {
  add: "+",
  subtract: "-",
  multiply: "×",
  divide: "÷",
  "greater-than": ">",
  "less-than": "<",
}

// ============================================================================
// Theming — kid-friendly characters & vibrant gradients per puzzle type.
// ============================================================================

interface PuzzleTheme {
  emoji: string
  label: string
  border: string
  panelGradient: string
  bodyGradient: string
  accentRing: string
  buttonBg: string
  buttonBorder: string
  buttonShadow: string
  promptBg: string
  leftAccents: string[]
  rightAccents: string[]
}

const PUZZLE_TYPE_THEME: Record<string, PuzzleTheme> = {
  "image-multichoice": {
    emoji: "🦊", label: "Spot it!",
    border: "border-violet-300",
    panelGradient: "from-violet-200 via-purple-100 to-indigo-200",
    bodyGradient: "from-white/80 to-violet-50/60",
    accentRing: "ring-violet-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-violet-300",
    buttonShadow: "shadow-[0_6px_0_rgba(139,92,246,0.4)]",
    promptBg: "bg-violet-50",
    leftAccents: ["⭐"], rightAccents: ["✨"],
  },
  "image-counter": {
    emoji: "🐸", label: "Count it!",
    border: "border-lime-400",
    panelGradient: "from-lime-200 via-green-100 to-emerald-200",
    bodyGradient: "from-white/80 to-lime-50/60",
    accentRing: "ring-lime-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-lime-400",
    buttonShadow: "shadow-[0_6px_0_rgba(132,204,22,0.45)]",
    promptBg: "bg-lime-50",
    leftAccents: ["🍃", "🌱"], rightAccents: ["🌻", "🐞"],
  },
  "image-arithmetic": {
    emoji: "🐼", label: "Add it up!",
    border: "border-orange-300",
    panelGradient: "from-orange-200 via-amber-100 to-yellow-200",
    bodyGradient: "from-white/80 to-amber-50/60",
    accentRing: "ring-orange-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-orange-400",
    buttonShadow: "shadow-[0_6px_0_rgba(251,146,60,0.45)]",
    promptBg: "bg-amber-50",
    leftAccents: ["🍎", "🍊"], rightAccents: ["🌟", "🍋"],
  },
  "pattern-puzzle": {
    emoji: "🐙", label: "Find the pattern!",
    border: "border-cyan-300",
    panelGradient: "from-cyan-200 via-sky-100 to-blue-200",
    bodyGradient: "from-white/80 to-cyan-50/60",
    accentRing: "ring-cyan-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-cyan-400",
    buttonShadow: "shadow-[0_6px_0_rgba(34,211,238,0.45)]",
    promptBg: "bg-cyan-50",
    leftAccents: ["🔷"], rightAccents: ["🔶"],
  },
  "memory-match": {
    emoji: "🐰", label: "Memory match!",
    border: "border-pink-300",
    panelGradient: "from-pink-200 via-rose-100 to-fuchsia-200",
    bodyGradient: "from-white/80 to-pink-50/60",
    accentRing: "ring-pink-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-pink-300",
    buttonShadow: "shadow-[0_6px_0_rgba(244,114,182,0.45)]",
    promptBg: "bg-pink-50",
    leftAccents: ["🌷"], rightAccents: ["🌸"],
  },
  "word-pair-matching": {
    emoji: "🦉", label: "Match the pair!",
    border: "border-emerald-300",
    panelGradient: "from-emerald-200 via-teal-100 to-cyan-200",
    bodyGradient: "from-white/80 to-emerald-50/60",
    accentRing: "ring-emerald-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-emerald-400",
    buttonShadow: "shadow-[0_6px_0_rgba(16,185,129,0.45)]",
    promptBg: "bg-emerald-50",
    leftAccents: ["🍀"], rightAccents: ["🌿"],
  },
  "word-scramble": {
    emoji: "🦁", label: "Unscramble!",
    border: "border-amber-300",
    panelGradient: "from-amber-200 via-orange-100 to-yellow-200",
    bodyGradient: "from-white/80 to-amber-50/60",
    accentRing: "ring-amber-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-amber-400",
    buttonShadow: "shadow-[0_6px_0_rgba(245,158,11,0.45)]",
    promptBg: "bg-amber-50",
    leftAccents: ["🔤"], rightAccents: ["📝"],
  },
  "word-search": {
    emoji: "🐯", label: "Find the words!",
    border: "border-indigo-300",
    panelGradient: "from-indigo-200 via-violet-100 to-purple-200",
    bodyGradient: "from-white/80 to-indigo-50/60",
    accentRing: "ring-indigo-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-indigo-400",
    buttonShadow: "shadow-[0_6px_0_rgba(129,140,248,0.45)]",
    promptBg: "bg-indigo-50",
    leftAccents: ["🔍"], rightAccents: ["📖"],
  },
  "word-to-picture-matching": {
    emoji: "🐬", label: "Word to picture!",
    border: "border-sky-300",
    panelGradient: "from-sky-200 via-blue-100 to-indigo-200",
    bodyGradient: "from-white/80 to-sky-50/60",
    accentRing: "ring-sky-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-sky-400",
    buttonShadow: "shadow-[0_6px_0_rgba(56,189,248,0.45)]",
    promptBg: "bg-sky-50",
    leftAccents: ["🌊"], rightAccents: ["⛵"],
  },
  "picture-to-picture-matching": {
    emoji: "🐨", label: "Match the pictures!",
    border: "border-fuchsia-300",
    panelGradient: "from-fuchsia-200 via-pink-100 to-rose-200",
    bodyGradient: "from-white/80 to-fuchsia-50/60",
    accentRing: "ring-fuchsia-300/60",
    buttonBg: "bg-white",
    buttonBorder: "border-fuchsia-400",
    buttonShadow: "shadow-[0_6px_0_rgba(232,121,249,0.45)]",
    promptBg: "bg-fuchsia-50",
    leftAccents: ["🎨"], rightAccents: ["🎭"],
  },
}

const DEFAULT_THEME: PuzzleTheme = {
  emoji: "🧩", label: "Play!",
  border: "border-cyan-300",
  panelGradient: "from-cyan-200 via-sky-100 to-indigo-200",
  bodyGradient: "from-white/80 to-cyan-50/60",
  accentRing: "ring-cyan-300/60",
  buttonBg: "bg-white",
  buttonBorder: "border-cyan-300",
  buttonShadow: "shadow-[0_6px_0_rgba(34,211,238,0.4)]",
  promptBg: "bg-cyan-50",
  leftAccents: ["⭐"], rightAccents: ["✨"],
}

function getTheme(task: PuzzleTask): PuzzleTheme {
  return PUZZLE_TYPE_THEME[task.type] ?? DEFAULT_THEME
}

function InvalidTaskCard({ title }: { title: string }) {
  return (
    <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-4 text-center text-sm font-bold text-rose-700">
      <span className="mr-1">⚠️</span>{title}
    </div>
  )
}

// ============================================================================
// Header — puzzle-type badge + prompt + audio replay button.
// ============================================================================

function PromptHeader({
  task,
  isPreReaderMode,
  isPromptNarrating,
  onRepeatPrompt,
}: {
  task: PuzzleTask
  isPreReaderMode?: boolean
  isPromptNarrating?: boolean
  onRepeatPrompt?: () => void
}) {
  const shouldReduceMotion = useReducedMotion()
  const theme = getTheme(task)

  return (
    <div className={cn(
      "flex w-full shrink-0 items-center justify-between gap-2 rounded-2xl border-[3px] bg-white/90 px-2.5 py-1.5 shadow-[0_4px_0_rgba(15,23,42,0.1)] backdrop-blur-sm sm:gap-3 sm:px-4 sm:py-2",
      theme.border,
    )}>
      <motion.p
        className="flex-1 text-center text-[clamp(1rem,2.6vh,1.55rem)] font-black tracking-tight text-slate-900"
        animate={isPromptNarrating ? { opacity: [1, 0.65, 1] } : { opacity: 1 }}
        transition={isPromptNarrating && !shouldReduceMotion ? { duration: 0.8, repeat: 4 } : undefined}
      >
        {task.promptText}
      </motion.p>

      {onRepeatPrompt ? (
        <motion.button
          type="button"
          onClick={onRepeatPrompt}
          whileTap={{ scale: 0.92 }}
          animate={isPromptNarrating ? { scale: [1, 1.12, 1] } : { scale: 1 }}
          transition={isPromptNarrating && !shouldReduceMotion ? { duration: 0.6, repeat: Infinity } : undefined}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-[3px] border-sky-300 bg-sky-50 text-sky-600 shadow-[0_4px_0_rgba(14,165,233,0.45)] hover:bg-sky-100 sm:h-11 sm:w-11"
          aria-label="Repeat question"
        >
          <Volume2 className="h-5 w-5" strokeWidth={2.5} />
        </motion.button>
      ) : <div className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" aria-hidden />}
    </div>
  )
}

// ============================================================================
// Landscape shell — three layouts, all fill the available landscape area.
//   "split"   → header + 2 panes (left visuals, right options)   Layout 1
//   "grid"    → header + full-width body (free-form grid)        Layout 2
//   "compare" → split layout with side accent emojis             Layout 3
// ============================================================================

function LandscapeShell({
  task,
  layout,
  leftPane,
  rightPane,
  body,
  bodyInsetClassName,
  shouldBounce,
  isPreReaderMode,
  isPromptNarrating,
  onRepeatPrompt,
  withSideAccents,
}: {
  task: PuzzleTask
  layout: "split" | "grid" | "compare"
  leftPane?: ReactNode
  rightPane?: ReactNode
  body?: ReactNode
  bodyInsetClassName?: string
  shouldBounce?: boolean
  isPreReaderMode?: boolean
  isPromptNarrating?: boolean
  onRepeatPrompt?: () => void
  withSideAccents?: boolean
}) {
  const shouldReduceMotion = useReducedMotion()
  const theme = getTheme(task)
  const hasRightPane = rightPane !== undefined && rightPane !== null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{
        opacity: 1, y: 0,
        scale: shouldBounce && !shouldReduceMotion ? [1, 1.015, 1] : 1,
      }}
      exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -12, scale: 0.98 }}
      transition={shouldReduceMotion ? { duration: 0 } : { type: "tween", duration: 0.25, ease: "easeOut" }}
      className="mx-auto flex h-full max-h-full w-full max-w-5xl flex-col"
    >
      <div className={cn(
        "relative flex h-full min-h-0 flex-col gap-1.5 overflow-hidden rounded-[24px] border-[3px] p-[1.5%] sm:gap-2 sm:p-[2%]",
        theme.border,
        `bg-gradient-to-br ${theme.panelGradient}`,
        "shadow-[0_10px_0_rgba(15,23,42,0.1),0_18px_42px_rgba(15,23,42,0.18)]",
      )}>
        <PromptHeader
          task={task}
          isPreReaderMode={isPreReaderMode}
          isPromptNarrating={isPromptNarrating}
          onRepeatPrompt={onRepeatPrompt}
        />

        <div className={cn(
          "relative flex min-h-0 flex-1 overflow-hidden rounded-[20px] border-2 border-white/70 p-[1.5%] sm:p-[2%]",
          bodyInsetClassName,
          `bg-gradient-to-br ${theme.bodyGradient}`,
          "shadow-inner",
        )}>
          {withSideAccents ? <SideAccents theme={theme} /> : null}

          {layout === "grid" ? (
            <div className={cn(
              "relative z-10 flex h-full min-h-0 w-full items-stretch justify-center",
              withSideAccents ? "px-[6%]" : "",
            )}>
              {body}
            </div>
          ) : (
            <div className={cn(
              "relative z-10 grid h-full min-h-0 w-full items-stretch gap-[2%] sm:gap-[3%]",
              hasRightPane ? "grid-cols-[1.25fr_1fr]" : "grid-cols-1",
              withSideAccents ? "px-[6%]" : "",
            )}>
              <div className="flex h-full min-h-0 items-center justify-center overflow-hidden">{leftPane}</div>
              {hasRightPane ? (
                <div className="flex h-full min-h-0 items-stretch justify-center overflow-hidden">{rightPane}</div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function SideAccents({ theme }: { theme: PuzzleTheme }) {
  const shouldReduceMotion = useReducedMotion()
  return (
    <>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-0 flex w-[5%] flex-col items-center justify-around py-[3%]">
        {theme.leftAccents.map((emoji, i) => (
          <motion.span
            key={i}
            className="text-[clamp(1.2rem,3.6vh,2.2rem)] opacity-85 drop-shadow-sm"
            animate={shouldReduceMotion ? undefined : { y: [0, -6, 0], rotate: [-5, 5, -5] }}
            transition={shouldReduceMotion ? undefined : { duration: 3 + i * 0.4, repeat: Infinity, ease: "easeInOut" }}
          >
            {emoji}
          </motion.span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 z-0 flex w-[5%] flex-col items-center justify-around py-[3%]">
        {theme.rightAccents.map((emoji, i) => (
          <motion.span
            key={i}
            className="text-[clamp(1.2rem,3.6vh,2.2rem)] opacity-85 drop-shadow-sm"
            animate={shouldReduceMotion ? undefined : { y: [0, -6, 0], rotate: [5, -5, 5] }}
            transition={shouldReduceMotion ? undefined : { duration: 3 + i * 0.4, repeat: Infinity, ease: "easeInOut" }}
          >
            {emoji}
          </motion.span>
        ))}
      </div>
    </>
  )
}

// ============================================================================
// Visual prompt panel (left side of split layouts).
// ============================================================================

function VisualPanel({ task, children }: { task: PuzzleTask; children: ReactNode }) {
  const theme = getTheme(task)
  return (
    <div className={cn(
      "flex h-full w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-white/85 bg-white/80 p-[3%] shadow-[0_4px_0_rgba(15,23,42,0.08)] backdrop-blur-sm ring-1",
      theme.accentRing,
    )}>
      <div className="flex h-full w-full items-center justify-center">{children}</div>
    </div>
  )
}

// ============================================================================
// Vertical option stack (right pane of split layouts).
// ============================================================================

function buildOptionState(
  selectedAnswer: PuzzleAnswer | null,
  answer: PuzzleAnswer,
  showResult: boolean,
  task: PuzzleTask,
) {
  const selectedKey = getPuzzleAnswerKey(selectedAnswer)
  const answerKey = getPuzzleAnswerKey(answer)
  return {
    answerKey,
    isSelected: selectedKey !== null && selectedKey === answerKey,
    isCorrect: showResult ? isTaskAnswerCorrect(task, answer) : false,
  }
}

function getStableShuffleSeed(seedParts: string[]): number {
  return seedParts.join(":").split("").reduce((hash, char) => {
    return (hash * 31 + char.charCodeAt(0)) >>> 0
  }, 2166136261)
}

export function stableShuffleBySeed<T>(items: readonly T[], seedParts: string[]): T[] {
  const shuffled = [...items]
  let seed = getStableShuffleSeed(seedParts)

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const swapIndex = seed % (index + 1)
    const current = shuffled[index]!
    shuffled[index] = shuffled[swapIndex]!
    shuffled[swapIndex] = current
  }

  return shuffled
}

function shuffleForTask<T>(items: readonly T[], task: PuzzleTask, placementKey: string): T[] {
  if (items.length <= 1) return [...items]
  return stableShuffleBySeed(items, [task.type, task.id, placementKey])
}

interface ChoiceDescriptor {
  key: string
  label: string
  answer: PuzzleAnswer
  imageUrl?: string
  tapContext?: VisualTapContext
}

function BigOptionButton({
  label,
  imageUrl,
  onClick,
  disabled,
  showResult,
  isSelected,
  isCorrect,
  hinted,
  isNarratedActive,
  index,
  choiceCount,
  theme,
}: {
  label: string
  imageUrl?: string
  onClick: () => void
  disabled: boolean
  showResult: boolean
  isSelected: boolean
  isCorrect: boolean
  hinted?: boolean
  isNarratedActive?: boolean
  index: number
  choiceCount: number
  theme: PuzzleTheme
}) {
  const shouldReduceMotion = useReducedMotion()
  const minButtonHeight = choiceCount >= 4
    ? "0px"
    : choiceCount >= 3
      ? "0px"
      : "clamp(56px,11vh,96px)"

  const stateStyle = showResult
    ? isCorrect
      ? "border-emerald-400 bg-emerald-50 text-emerald-900 shadow-[0_6px_0_rgba(16,185,129,0.5)]"
      : isSelected
        ? "border-rose-400 bg-rose-50 text-rose-900 shadow-[0_6px_0_rgba(244,63,94,0.45)]"
        : "border-slate-200 bg-white/70 text-slate-400 shadow-[0_4px_0_rgba(15,23,42,0.1)]"
    : hinted
      ? "border-amber-400 bg-amber-50 text-slate-900 shadow-[0_6px_0_rgba(245,158,11,0.45)]"
      : cn(theme.buttonBorder, theme.buttonBg, "text-slate-900", theme.buttonShadow)

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      initial={shouldReduceMotion ? false : { opacity: 0, x: 24, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 280, damping: 20, delay: index * 0.06 }}
      whileHover={disabled ? {} : { scale: 1.02, y: -2 }}
      whileTap={disabled ? {} : { scale: 0.96, y: 4 }}
      className={cn(
        "relative flex w-full items-center justify-center gap-2 overflow-hidden text-center transition-all duration-150",
        choiceCount >= 3
          ? "flex-1 basis-0 min-h-0 rounded-xl border-2 px-2 py-1.5"
          : "flex-1 min-h-0 rounded-2xl border-[3px] px-3 py-2",
        stateStyle,
      )}
      style={{ minHeight: minButtonHeight }}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          className="h-[clamp(36px,7vh,56px)] w-[clamp(36px,7vh,56px)] shrink-0 rounded-lg border border-white/70 bg-white object-contain p-0.5 shadow-sm"
        />
      ) : null}
      <span
        className={cn(
          "font-black tracking-tight",
          choiceCount >= 3
            ? "text-[clamp(0.95rem,2.2vh,1.3rem)]"
            : "text-[clamp(1.05rem,2.8vh,1.6rem)]",
        )}
      >
        {label}
      </span>

      {showResult && isCorrect && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md"
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </motion.div>
      )}
      {showResult && isSelected && !isCorrect && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-rose-500 text-white shadow-md"
        >
          <X className="h-4 w-4" strokeWidth={3} />
        </motion.div>
      )}

      {!disabled && !showResult && isNarratedActive && (
        <motion.div
          className="absolute inset-0 rounded-2xl border-[3px] border-violet-400"
          animate={{ opacity: [0.85, 0.3, 0.85] }}
          transition={{ duration: 0.8, repeat: 3, ease: "easeInOut" }}
        />
      )}
    </motion.button>
  )
}

function OptionStack({
  task,
  choices,
  props,
}: {
  task: PuzzleTask
  choices: ChoiceDescriptor[]
  props: PuzzleRendererProps
}) {
  const theme = getTheme(task)
  const hasManyChoices = choices.length >= 3

  return (
    <div className={cn(
      "flex h-full min-h-0 w-full flex-col pr-1",
      hasManyChoices ? "justify-start gap-[1.5%] overflow-y-auto" : "justify-center gap-[2.5%] overflow-hidden",
    )}>
      {choices.map((choice, index) => {
        const optionState = buildOptionState(props.selectedAnswer, choice.answer, props.showResult, task)
        return (
          <BigOptionButton
            key={choice.key}
            label={choice.label}
            imageUrl={choice.imageUrl}
            onClick={() => {
              if (choice.tapContext) props.onVisualItemPress?.(choice.tapContext)
              props.onAnswer(choice.answer)
            }}
            disabled={props.disabled}
            showResult={props.showResult}
            isSelected={optionState.isSelected}
            isCorrect={optionState.isCorrect}
            hinted={props.showGuidedHint && optionState.isCorrect && !props.showResult}
            isNarratedActive={props.activeNarratedOptionKey === optionState.answerKey}
            index={index}
            choiceCount={choices.length}
            theme={theme}
          />
        )
      })}
    </div>
  )
}

// ============================================================================
// Match card (Layout 2 grid tile — uniform size, fully visible).
// ============================================================================

function MatchCard({
  label,
  imageUrl,
  onClick,
  disabled,
  showResult,
  isSelected,
  isCorrect,
  hinted,
  isNarratedActive,
  index,
  theme,
}: {
  label?: string
  imageUrl?: string
  onClick: () => void
  disabled: boolean
  showResult: boolean
  isSelected: boolean
  isCorrect: boolean
  hinted?: boolean
  isNarratedActive?: boolean
  index: number
  theme: PuzzleTheme
}) {
  const shouldReduceMotion = useReducedMotion()

  const stateStyle = showResult
    ? isCorrect
      ? "border-emerald-400 bg-emerald-50 shadow-[0_6px_0_rgba(16,185,129,0.5)]"
      : isSelected
        ? "border-rose-400 bg-rose-50 shadow-[0_6px_0_rgba(244,63,94,0.45)]"
        : "border-slate-200 bg-white/60 opacity-65 shadow-[0_4px_0_rgba(15,23,42,0.1)]"
    : hinted
      ? "border-amber-400 bg-amber-50 shadow-[0_6px_0_rgba(245,158,11,0.45)]"
      : isSelected
        ? "border-sky-400 bg-sky-50 shadow-[0_6px_0_rgba(14,165,233,0.45)]"
        : cn(theme.buttonBorder, theme.buttonBg, theme.buttonShadow)

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 280, damping: 20, delay: index * 0.04 }}
      whileHover={disabled ? {} : { scale: 1.04, y: -2 }}
      whileTap={disabled ? {} : { scale: 0.96, y: 3 }}
      className={cn(
        "relative flex h-full w-full min-h-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-[3px] p-[6%] text-center transition-all duration-150",
        stateStyle,
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={label ?? ""}
          className="max-h-[80%] max-w-[88%] flex-1 rounded-xl object-contain"
        />
      ) : null}
      {label ? (
        <span className="text-[clamp(0.95rem,2.6vh,1.4rem)] font-black leading-tight text-slate-900 line-clamp-2">
          {label}
        </span>
      ) : null}

      {showResult && isCorrect && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 14 }}
          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md"
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </motion.div>
      )}
      {showResult && isSelected && !isCorrect && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 14 }}
          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-rose-500 text-white shadow-md"
        >
          <X className="h-4 w-4" strokeWidth={3} />
        </motion.div>
      )}

      {!disabled && !showResult && isNarratedActive && (
        <motion.div
          className="absolute inset-0 rounded-2xl border-[3px] border-violet-400"
          animate={{ opacity: [0.85, 0.3, 0.85] }}
          transition={{ duration: 0.8, repeat: 3, ease: "easeInOut" }}
        />
      )}
    </motion.button>
  )
}

// Compute a balanced grid (cols × rows) for n cards on a wide canvas.
function computeGridShape(count: number): { cols: number; rows: number } {
  if (count <= 2) return { cols: 2, rows: 1 }
  if (count <= 4) return { cols: 4, rows: 1 }
  if (count <= 6) return { cols: 3, rows: 2 }
  if (count <= 8) return { cols: 4, rows: 2 }
  if (count <= 9) return { cols: 3, rows: 3 }
  if (count <= 12) return { cols: 4, rows: 3 }
  return { cols: 5, rows: Math.ceil(count / 5) }
}

// Layout 2 helper: hero prompt card on the left, options grid on the right.
function PromptAndChoiceGrid({
  task,
  promptLabel,
  promptValue,
  choices,
  props,
}: {
  task: PuzzleTask
  promptLabel?: string
  promptValue: string
  choices: ChoiceDescriptor[]
  props: PuzzleRendererProps
}) {
  const theme = getTheme(task)
  const { cols } = computeGridShape(choices.length)

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-[1fr_1.6fr] gap-[3%]">
      <div className={cn(
        "flex h-full w-full flex-col items-center justify-center gap-2 rounded-2xl border-[3px] border-white/85 p-[4%] text-center shadow-[0_5px_0_rgba(15,23,42,0.1)] backdrop-blur-sm",
        theme.promptBg,
      )}>
        {promptLabel ? (
          <p className="rounded-full bg-white/80 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-700">
            {promptLabel}
          </p>
        ) : null}
        <p className="text-[clamp(1.4rem,5.5vh,3rem)] font-black tracking-tight text-slate-900">
          {promptValue}
        </p>
      </div>

      <div
        className="grid h-full w-full gap-[3%]"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {choices.map((choice, index) => {
          const optionState = buildOptionState(props.selectedAnswer, choice.answer, props.showResult, task)
          return (
            <MatchCard
              key={choice.key}
              label={choice.label}
              imageUrl={choice.imageUrl}
              onClick={() => {
                if (choice.tapContext) props.onVisualItemPress?.(choice.tapContext)
                props.onAnswer(choice.answer)
              }}
              disabled={props.disabled}
              showResult={props.showResult}
              isSelected={optionState.isSelected}
              isCorrect={optionState.isCorrect}
              hinted={props.showGuidedHint && optionState.isCorrect && !props.showResult}
              isNarratedActive={props.activeNarratedOptionKey === optionState.answerKey}
              index={index}
              theme={theme}
            />
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// Renderers — Layout 1 (split: visual | option stack).
// ============================================================================

function isImageTokenUrl(token: string): boolean {
  return (
    token.startsWith("http://") ||
    token.startsWith("https://") ||
    token.startsWith("/") ||
    token.startsWith("data:image/")
  )
}

function parseChoiceCount(text: string): number | null {
  const parsed = Number.parseInt(text.trim(), 10)
  if (!Number.isFinite(parsed)) return null
  return parsed
}

function getArithmeticVisualCellSize(count: number): string {
  if (count >= 18) return "clamp(22px,4.6vh,38px)"
  if (count >= 13) return "clamp(26px,5.2vh,46px)"
  if (count >= 9) return "clamp(30px,6vh,54px)"
  if (count >= 6) return "clamp(36px,7vh,64px)"
  return "clamp(42px,8vh,78px)"
}

function getArithmeticVisualGridColumns(count: number): number {
  if (count >= 16) return 5
  if (count >= 10) return 4
  if (count >= 5) return 3
  if (count >= 3) return 2
  return Math.max(count, 1)
}

function ArithmeticVisualObjects({
  count,
  visualToken,
  fallbackEmoji,
  isAnimating,
  shouldSpin,
  shouldFlyUp,
  shouldShake,
  onPress,
}: {
  count: number
  visualToken: string
  fallbackEmoji: string
  isAnimating: boolean
  shouldSpin?: boolean
  shouldFlyUp?: boolean
  shouldShake?: boolean
  onPress?: () => void
}) {
  const shouldReduceMotion = useReducedMotion()
  const shouldRenderAsImage = isImageTokenUrl(visualToken)
  const visualEmoji = shouldRenderAsImage || visualToken.length === 0 ? fallbackEmoji : visualToken
  const cellSize = getArithmeticVisualCellSize(count)
  const gridColumns = getArithmeticVisualGridColumns(count)
  const displayCount = Math.min(count, 30)
  const showOverflowCount = count > displayCount

  const getMotionState = (index: number) => {
    if (shouldReduceMotion) {
      return {
        initial: false,
        animate: { opacity: 1, scale: 1 },
        transition: { duration: 0 },
      }
    }

    if (shouldSpin) {
      return {
        initial: { scale: 0, rotate: -120, opacity: 0 },
        animate: {
          scale: isAnimating ? [0, 1.12, 1] : 1,
          rotate: [0, 360],
          opacity: 1,
        },
        transition: { type: "tween", ease: "easeOut", delay: index * 0.025, duration: 0.5 },
      }
    }

    if (shouldFlyUp) {
      return {
        initial: { scale: 1, y: 0, opacity: 1 },
        animate: { scale: [1, 1.08, 0.85], y: [-4, -42, -90], opacity: [1, 0.9, 0] },
        transition: { duration: 0.85, delay: index * 0.018, ease: "easeOut" },
      }
    }

    if (shouldShake) {
      return {
        initial: { scale: 1, x: 0 },
        animate: { scale: [1, 0.96, 1], x: [0, -6, 6, -4, 4, 0] },
        transition: { duration: 0.42, delay: index * 0.012, ease: "easeInOut" },
      }
    }

    return {
      initial: { scale: 0.85, opacity: 0 },
      animate: { scale: isAnimating ? [0.85, 1.08, 1] : 1, opacity: 1 },
      transition: { type: "tween", ease: "easeOut", delay: index * 0.02, duration: 0.25 },
    }
  }

  const content = (
    <div
      className="grid h-full max-h-full w-full max-w-full place-content-center place-items-center gap-[clamp(3px,1.1vh,8px)] overflow-hidden"
      style={{
        gridTemplateColumns: `repeat(${gridColumns}, minmax(0, ${cellSize}))`,
        gridAutoRows: cellSize,
      }}
    >
      {Array.from({ length: displayCount }).map((_, index) => (
        <motion.div
          key={index}
          {...getMotionState(index)}
          className="flex h-full w-full items-center justify-center select-none"
        >
          {shouldRenderAsImage ? (
            <img
              src={visualToken}
              alt=""
              className="h-full w-full rounded-md border border-slate-200 bg-white object-contain p-[6%] shadow-sm"
              draggable={false}
            />
          ) : (
            <span
              className="block leading-none"
              style={{ fontSize: `calc(${cellSize} * 0.86)` }}
            >
              {visualEmoji}
            </span>
          )}
        </motion.div>
      ))}
      {showOverflowCount ? (
        <motion.span
          initial={shouldReduceMotion ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
          className="flex h-full w-full items-center justify-center rounded-md bg-white/75 text-center font-black leading-none text-slate-700"
          style={{ fontSize: `calc(${cellSize} * 0.42)` }}
        >
          +{count - displayCount}
        </motion.span>
      ) : null}
    </div>
  )

  if (!onPress) return content

  return (
    <button
      type="button"
      onClick={onPress}
      className="flex h-full min-h-0 w-full items-center justify-center overflow-hidden"
      aria-label={`Play narration for ${count} ${fallbackEmoji}`}
    >
      {content}
    </button>
  )
}

function getMultiChoiceVisualRepeatCount(task: ImageMultiChoiceTask): number | null {
  if (task.choices.length === 0) return null
  const parsedChoices = task.choices.map((choice) => parseChoiceCount(choice.text))
  if (parsedChoices.some((value) => value === null)) return null
  const correctChoice = task.choices.find((choice) => choice.id === task.correctChoiceId)
  if (!correctChoice) return null
  const parsedCorrect = parseChoiceCount(correctChoice.text)
  if (!parsedCorrect || parsedCorrect < 1) return null
  return parsedCorrect
}

function ImageMultiChoiceRenderer(props: PuzzleRendererProps) {
  const [fullscreenImage, setFullscreenImage] = useState<{ imageUrl: string; alt: string } | null>(null)

  if (props.task.type !== "image-multichoice") {
    return <InvalidTaskCard title="Unable to render image-multichoice puzzle." />
  }
  const task: ImageMultiChoiceTask = props.task
  const imageToken = task.imageUrl.trim()
  const shouldRenderAsImage = isImageTokenUrl(imageToken)
  const visualRepeatCount = getMultiChoiceVisualRepeatCount(task)
  const shouldRenderRepeatedVisuals = visualRepeatCount !== null
  const repeatedVisualToken = shouldRenderAsImage ? task.objectType.emoji : imageToken
  const canOpenFullscreenImage = shouldRenderAsImage && !shouldRenderRepeatedVisuals

  const choices: ChoiceDescriptor[] = shuffleForTask(task.choices, task, "choices").map((choice) => ({
    key: choice.id,
    label: choice.text,
    answer: { kind: "choice", value: choice.id } as const,
    tapContext: { target: "choice", choiceId: choice.id } as const,
  }))

  return (
    <>
      <LandscapeShell
        task={task}
        layout="split"
        shouldBounce={props.shouldBounce}
        isPromptNarrating={props.isPromptNarrating}
        isPreReaderMode={props.isPreReaderMode}
        onRepeatPrompt={props.onRepeatPrompt}
        leftPane={
          <VisualPanel task={task}>
            {imageToken.length === 0 ? (
              <span className="text-[clamp(2rem,8vh,5rem)]">{getTheme(task).emoji}</span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (canOpenFullscreenImage) {
                    setFullscreenImage({ imageUrl: imageToken, alt: task.label || "Puzzle prompt image" })
                    return
                  }

                  props.onVisualItemPress?.({ target: "prompt", count: visualRepeatCount ?? 1 })
                }}
                className={cn(
                  "flex h-full w-full items-center justify-center rounded-xl",
                  canOpenFullscreenImage ? "cursor-zoom-in" : "",
                )}
              >
                {shouldRenderRepeatedVisuals ? (
                  shouldRenderAsImage ? (
                    <div className="flex h-full max-h-full w-full max-w-full flex-wrap items-center justify-center gap-[3%] overflow-hidden">
                      {Array.from({ length: visualRepeatCount }).map((_, i) => (
                        <img
                          key={i}
                          src={imageToken}
                          alt=""
                          className="h-[clamp(40px,9vh,84px)] w-[clamp(40px,9vh,84px)] rounded-lg border border-slate-200 bg-white object-contain p-1 shadow-sm"
                        />
                      ))}
                    </div>
                  ) : (
                    <VisualObjects
                      count={visualRepeatCount}
                      emoji={repeatedVisualToken}
                      isAnimating={props.isAnimating}
                      sizeVariant="compact"
                      shouldSpin={props.shouldSpinEmojis}
                      shouldFlyUp={props.shouldFlyUpEmojis}
                      shouldShake={props.shouldShakeEmojis}
                    />
                  )
                ) : shouldRenderAsImage ? (
                  <img
                    src={imageToken}
                    alt={task.label || "Puzzle prompt image"}
                    onPointerUp={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      setFullscreenImage({ imageUrl: imageToken, alt: task.label || "Puzzle prompt image" })
                    }}
                    onClick={(event) => event.stopPropagation()}
                    className="max-h-full max-w-full cursor-zoom-in rounded-xl border border-slate-200 bg-white object-contain p-2 shadow-sm"
                  />
                ) : (
                  <p className="text-[clamp(1.5rem,5vh,3rem)] font-black text-slate-900">{task.imageUrl}</p>
                )}
              </button>
            )}
          </VisualPanel>
        }
        rightPane={<OptionStack task={task} choices={choices} props={props} />}
      />

      <AnimatePresence>
        {fullscreenImage ? (
          <FullscreenImagePreview
            imageUrl={fullscreenImage.imageUrl}
            alt={fullscreenImage.alt}
            onClose={() => setFullscreenImage(null)}
          />
        ) : null}
      </AnimatePresence>
    </>
  )
}

function ImageCounterRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "image-counter") {
    return <InvalidTaskCard title="Unable to render image-counter puzzle." />
  }
  const task: ImageCounterTask = props.task
  const imageToken = task.imageLabel.trim()
  const shouldRenderAsImage = isImageTokenUrl(imageToken)
  const visualEmoji = shouldRenderAsImage ? task.objectType.emoji : (imageToken || task.objectType.emoji)
  const optionSuffix = shouldRenderAsImage || visualEmoji.length === 0 ? "" : ` ${visualEmoji}`

  const choices: ChoiceDescriptor[] = shuffleForTask(task.answerOptions, task, "answer-options").map((option) => ({
    key: `${option}`,
    label: `${option}${optionSuffix}`,
    answer: { kind: "number", value: option } as const,
  }))

  return (
    <LandscapeShell
      task={task}
      layout="split"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      withSideAccents
      leftPane={
        <VisualPanel task={task}>
          {shouldRenderAsImage ? (
            <button
              type="button"
              onClick={() => props.onVisualItemPress?.({ target: "visual", count: task.targetCount })}
              className="flex h-full w-full flex-wrap items-center justify-center gap-[3%] overflow-hidden p-1"
              disabled={props.disabled}
            >
              {Array.from({ length: task.targetCount }).map((_, index) => (
                <img
                  key={index}
                  src={imageToken}
                  alt=""
                  className="h-[clamp(40px,9vh,84px)] w-[clamp(40px,9vh,84px)] rounded-lg border border-slate-200 bg-white object-contain p-1 shadow-sm"
                />
              ))}
            </button>
          ) : (
            <VisualObjects
              count={task.targetCount}
              emoji={visualEmoji}
              isAnimating={props.isAnimating}
              sizeVariant="compact"
              shouldSpin={props.shouldSpinEmojis}
              shouldFlyUp={props.shouldFlyUpEmojis}
              shouldShake={props.shouldShakeEmojis}
              onPress={() => props.onVisualItemPress?.({ target: "visual", count: task.targetCount })}
            />
          )}
        </VisualPanel>
      }
      rightPane={<OptionStack task={task} choices={choices} props={props} />}
    />
  )
}

function PatternPuzzleRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "pattern-puzzle") {
    return <InvalidTaskCard title="Unable to render pattern-puzzle." />
  }
  const task: PatternPuzzleTask = props.task

  const choices: ChoiceDescriptor[] = shuffleForTask(task.choices, task, "choices").map((choice) => ({
    key: choice,
    label: choice,
    answer: { kind: "text", value: choice } as const,
  }))

  return (
    <LandscapeShell
      task={task}
      layout="split"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      leftPane={
        <VisualPanel task={task}>
          <div className="flex h-full w-full flex-wrap items-center justify-center gap-2">
            {task.sequence.map((value, index) => {
              const isMissing = index === task.missingIndex
              return (
                <motion.div
                  key={`${value}-${index}`}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: index * 0.05, type: "spring", stiffness: 280, damping: 18 }}
                  className={cn(
                    "flex min-h-[clamp(48px,9vh,84px)] min-w-[clamp(48px,9vh,84px)] items-center justify-center rounded-2xl border-[3px] px-2 py-2 text-[clamp(1.4rem,4vh,2.6rem)] font-black",
                    isMissing
                      ? "border-dashed border-cyan-500 bg-cyan-100 text-cyan-700 shadow-[0_4px_0_rgba(34,211,238,0.45)]"
                      : "border-cyan-300 bg-white text-slate-900 shadow-[0_4px_0_rgba(15,23,42,0.12)]",
                  )}
                >
                  {isMissing ? "?" : value}
                </motion.div>
              )
            })}
          </div>
        </VisualPanel>
      }
      rightPane={<OptionStack task={task} choices={choices} props={props} />}
    />
  )
}

function WordScrambleRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "word-scramble") {
    return <InvalidTaskCard title="Unable to render word-scramble puzzle." />
  }
  const task: WordScrambleTask = props.task

  const letters = useMemo(() => Array.from(task.scrambledWord), [task.scrambledWord])
  const answerLetters = useMemo(() => Array.from(task.correctAnswer), [task.correctAnswer])
  const [selectedLetterIndexes, setSelectedLetterIndexes] = useState<number[]>([])
  const submittedAnswerRef = useRef(false)
  const selectedLetters = useMemo(() => selectedLetterIndexes.map((index) => letters[index] ?? ""), [letters, selectedLetterIndexes])
  const selectedIndexSet = useMemo(() => new Set(selectedLetterIndexes), [selectedLetterIndexes])
  const { onAnswer } = props

  useEffect(() => {
    setSelectedLetterIndexes([])
    submittedAnswerRef.current = false
  }, [task.id])

  useEffect(() => {
    if (props.showResult) return
    submittedAnswerRef.current = false
  }, [props.showResult])

  useEffect(() => {
    if (submittedAnswerRef.current) return
    if (selectedLetterIndexes.length !== answerLetters.length) return
    submittedAnswerRef.current = true
    onAnswer({ kind: "text", value: selectedLetters.join("") })
  }, [answerLetters.length, onAnswer, selectedLetterIndexes.length, selectedLetters])

  const handleLetterPress = useCallback(
    (index: number) => {
      if (props.disabled || props.showResult) return
      setSelectedLetterIndexes((current) => {
        if (current.includes(index) || current.length >= answerLetters.length) return current
        return [...current, index]
      })
    },
    [answerLetters.length, props.disabled, props.showResult],
  )

  const handleSelectedLetterPress = useCallback(
    (slotIndex: number) => {
      if (props.disabled || props.showResult) return
      setSelectedLetterIndexes((current) => current.filter((_, index) => index !== slotIndex))
    },
    [props.disabled, props.showResult],
  )

  return (
    <LandscapeShell
      task={task}
      layout="split"
      bodyInsetClassName="p-[1%] sm:p-[1.25%]"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      leftPane={
        <VisualPanel task={task}>
          <div className="flex h-full w-full flex-col items-center justify-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Your answer">
              {answerLetters.map((_, index) => (
                <motion.button
                  key={`answer-${index}`}
                  type="button"
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: index * 0.04, duration: 0.16 }}
                  onClick={() => handleSelectedLetterPress(index)}
                  disabled={!selectedLetters[index] || props.disabled || props.showResult}
                  aria-label={selectedLetters[index] ? `Remove letter ${selectedLetters[index]}` : `Empty letter slot ${index + 1}`}
                  className={cn(
                    "flex min-h-[clamp(48px,8vh,72px)] min-w-[clamp(42px,7vh,64px)] items-center justify-center rounded-lg border-[3px] px-2 py-1 text-[clamp(1.45rem,4vh,2.5rem)] font-black uppercase transition-colors duration-75 touch-manipulation",
                    selectedLetters[index]
                      ? "border-amber-500 bg-white text-slate-950 shadow-[0_3px_0_rgba(245,158,11,0.45)] active:bg-amber-100"
                      : "border-dashed border-amber-300 bg-white/70 text-transparent",
                  )}
                >
                  {selectedLetters[index] ?? "_"}
                </motion.button>
              ))}
            </div>
          </div>
        </VisualPanel>
      }
      rightPane={
        <VisualPanel task={task}>
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 pt-0">
            <p className="text-sm font-extrabold text-slate-800">Pick letters in order</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {letters.map((ch, i) => {
                const isSelected = selectedIndexSet.has(i)
                return (
                  <motion.button
                    key={`${ch}-${i}`}
                    type="button"
                    initial={{ y: -8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: i * 0.025, duration: 0.1 }}
                    onClick={() => handleLetterPress(i)}
                    disabled={isSelected || props.disabled || props.showResult}
                    aria-label={`Choose letter ${ch}`}
                    className={cn(
                      "flex min-h-[clamp(48px,8vh,72px)] min-w-[clamp(44px,7vh,64px)] items-center justify-center rounded-lg border-[3px] px-2 py-1 text-[clamp(1.45rem,4vh,2.5rem)] font-black uppercase text-slate-900 shadow-[0_4px_0_rgba(245,158,11,0.45)] transition-colors duration-75 touch-manipulation",
                      isSelected
                        ? "border-slate-200 bg-slate-100 text-slate-400 shadow-none"
                        : "border-amber-400 bg-white active:bg-amber-100",
                    )}
                  >
                    {ch}
                  </motion.button>
                )
              })}
            </div>
          </div>
        </VisualPanel>
      }
    />
  )
}

function WordSearchRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "word-search") {
    return <InvalidTaskCard title="Unable to render word-search puzzle." />
  }
  const task: WordSearchTask = props.task

  const choices: ChoiceDescriptor[] = shuffleForTask(task.answerOptions, task, "answer-options").map((choice) => ({
    key: choice,
    label: choice,
    answer: { kind: "text", value: choice } as const,
  }))

  return (
    <LandscapeShell
      task={task}
      layout="split"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      leftPane={
        <VisualPanel task={task}>
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden">
            <p className="rounded-full bg-indigo-100 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-800">
              Letter grid
            </p>
            <div className="rounded-xl border-2 border-indigo-200 bg-white p-3 font-mono shadow-inner">
              {task.gridRows.map((row, index) => (
                <p key={`${row}-${index}`} className="text-[clamp(0.85rem,2.4vh,1.3rem)] font-bold leading-snug tracking-[0.3em] text-slate-700">
                  {row}
                </p>
              ))}
            </div>
          </div>
        </VisualPanel>
      }
      rightPane={<OptionStack task={task} choices={choices} props={props} />}
    />
  )
}

// ============================================================================
// Renderer — Layout 3 (image arithmetic, with side accents).
// ============================================================================

function ImageArithmeticRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "image-arithmetic") {
    return <InvalidTaskCard title="Unable to render image-arithmetic puzzle." />
  }
  const task: ImageArithmeticTask = props.task
  const isCompareMode = task.operation === "greater-than" || task.operation === "less-than"
  const comparePrompt = task.operation === "greater-than" ? "Tap the group with more" : "Tap the group with fewer"
  const visualToken = task.imageLabel.trim()

  const choices: ChoiceDescriptor[] = shuffleForTask(task.choices, task, "choices").map((choice) => ({
    key: choice.id,
    label: choice.text,
    answer: { kind: "choice", value: choice.id } as const,
    tapContext: { target: "choice", choiceId: choice.id } as const,
  }))

  const leftChoice = task.choices.find((choice) => {
    const normalized = choice.text.trim().toLowerCase()
    const parsed = parseChoiceCount(choice.text)
    return normalized.includes("left") || parsed === task.leftCount
  })
  const rightChoice = task.choices.find((choice) => {
    const normalized = choice.text.trim().toLowerCase()
    const parsed = parseChoiceCount(choice.text)
    return normalized.includes("right") || parsed === task.rightCount
  })
  const hasSideChoices = Boolean(leftChoice && rightChoice && leftChoice.id !== rightChoice.id)

  if (isCompareMode) {
    return (
      <LandscapeShell
        task={task}
        layout="split"
        shouldBounce={props.shouldBounce}
        isPromptNarrating={props.isPromptNarrating}
        isPreReaderMode={props.isPreReaderMode}
        onRepeatPrompt={props.onRepeatPrompt}
        withSideAccents
        leftPane={
          <div className="flex h-full w-full flex-col gap-2">
            <p className="text-center text-sm font-extrabold text-slate-700 sm:text-base">{comparePrompt}</p>
            <div className="grid h-full min-h-0 flex-1 grid-cols-2 gap-2">
              {[
                { side: "left" as const, count: task.leftCount, choice: leftChoice },
                { side: "right" as const, count: task.rightCount, choice: rightChoice },
              ].map((group) => {
                const answer: PuzzleAnswer = { kind: "choice", value: group.choice?.id ?? `fallback-${group.side}` }
                const { isSelected, isCorrect } = buildOptionState(props.selectedAnswer, answer, props.showResult, task)
                const useFallbackStyle = !hasSideChoices || !group.choice
                const groupStyle = props.showResult
                  ? isCorrect
                    ? "border-emerald-400 bg-emerald-50 shadow-[0_6px_0_rgba(16,185,129,0.5)]"
                    : isSelected
                      ? "border-rose-400 bg-rose-50 shadow-[0_6px_0_rgba(244,63,94,0.45)]"
                      : "border-slate-200 bg-white/60"
                  : isSelected
                    ? "border-sky-400 bg-sky-50 shadow-[0_6px_0_rgba(14,165,233,0.45)]"
                    : "border-orange-300 bg-white shadow-[0_5px_0_rgba(251,146,60,0.4)] hover:bg-orange-50"

                return (
                  <button
                    key={group.side}
                    type="button"
                    disabled={props.disabled || useFallbackStyle}
                    onClick={() => {
                      if (!group.choice) return
                      props.onVisualItemPress?.({ target: group.side, count: group.count })
                      props.onAnswer({ kind: "choice", value: group.choice.id })
                    }}
                    className={cn(
                      "relative flex h-full min-h-0 flex-col items-center justify-center gap-1 rounded-2xl border-[3px] p-2 text-center transition-all duration-150",
                      groupStyle,
                    )}
                  >
                    <span className="rounded-lg bg-slate-800/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                      {group.side === "left" ? "Left" : "Right"}
                    </span>
                    <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
                      <ArithmeticVisualObjects
                        count={group.count}
                        visualToken={visualToken}
                        fallbackEmoji={task.objectType.emoji}
                        isAnimating={props.isAnimating}
                        shouldSpin={props.shouldSpinEmojis}
                        shouldFlyUp={props.shouldFlyUpEmojis}
                        shouldShake={props.shouldShakeEmojis}
                      />
                    </div>
                    <div className="text-lg font-black text-slate-700">{group.count}</div>
                  </button>
                )
              })}
            </div>
          </div>
        }
        rightPane={hasSideChoices ? undefined : <OptionStack task={task} choices={choices} props={props} />}
      />
    )
  }

  return (
    <LandscapeShell
      task={task}
      layout="split"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      withSideAccents
      leftPane={
        <VisualPanel task={task}>
          <div className="grid h-full min-h-0 w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[clamp(6px,1.6vh,14px)] overflow-hidden">
            <div className="flex h-full min-h-0 items-center justify-center overflow-hidden">
              <ArithmeticVisualObjects
                count={task.leftCount}
                visualToken={visualToken}
                fallbackEmoji={task.objectType.emoji}
                isAnimating={props.isAnimating}
                shouldSpin={props.shouldSpinEmojis}
                shouldFlyUp={props.shouldFlyUpEmojis}
                shouldShake={props.shouldShakeEmojis}
                onPress={() => props.onVisualItemPress?.({ target: "left", count: task.leftCount })}
              />
            </div>
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="text-[clamp(2.4rem,7vh,4.8rem)] font-black text-orange-500 drop-shadow-sm"
            >
              {operationSymbols[task.operation]}
            </motion.span>
            <div className="flex h-full min-h-0 items-center justify-center overflow-hidden">
              <ArithmeticVisualObjects
                count={task.rightCount}
                visualToken={visualToken}
                fallbackEmoji={task.objectType.emoji}
                isAnimating={props.isAnimating}
                shouldSpin={props.shouldSpinEmojis}
                shouldFlyUp={props.shouldFlyUpEmojis}
                shouldShake={props.shouldShakeEmojis}
                onPress={() => props.onVisualItemPress?.({ target: "right", count: task.rightCount })}
              />
            </div>
          </div>
        </VisualPanel>
      }
      rightPane={<OptionStack task={task} choices={choices} props={props} />}
    />
  )
}

// ============================================================================
// Renderers — Layout 2 (grid).
// ============================================================================

const MEMORY_MATCH_PREVIEW_MS = 2000
const MEMORY_MATCH_MISMATCH_MS = 650

interface MemoryMatchTile {
  id: string
  pairId: string
  label: string
  content: MemoryMatchCardContent
  side: "left" | "right"
}

function buildMemoryMatchTiles(task: MemoryMatchTask): MemoryMatchTile[] {
  const tiles = task.pairs.flatMap((pair) => [
    {
      id: `${pair.id}-left`,
      pairId: pair.id,
      label: pair.leftLabel,
      content: pair.left,
      side: "left" as const,
    },
    {
      id: `${pair.id}-right`,
      pairId: pair.id,
      label: pair.rightLabel,
      content: pair.right,
      side: "right" as const,
    },
  ])

  return shuffleForTask(tiles, task, "memory-tiles")
}

function MemoryMatchCardFace({ content, label }: { content: MemoryMatchCardContent; label: string }) {
  if (content.mode === "image") {
    return (
      <img
        src={content.value}
        alt={label}
        className="h-auto max-h-full w-auto max-w-full rounded-lg object-contain"
        draggable={false}
      />
    )
  }

  if (content.mode === "emoji") {
    return (
      <span aria-label={label} className="text-[clamp(3rem,10vh,5.5rem)] leading-none">
        {content.value}
      </span>
    )
  }

  return <span className="line-clamp-3">{content.value}</span>
}

interface MemoryMatchBoardState {
  isPreviewing: boolean
  selectedTileIds: string[]
  matchedPairIds: string[]
  mismatchTileIds: string[]
}

type MemoryMatchBoardProps = PuzzleRendererProps & { task: MemoryMatchTask }

class MemoryMatchBoard extends Component<MemoryMatchBoardProps, MemoryMatchBoardState> {
  private previewTimer: number | null = null
  private mismatchTimer: number | null = null
  private submittedAnswer = false

  state: MemoryMatchBoardState = {
    isPreviewing: true,
    selectedTileIds: [],
    matchedPairIds: [],
    mismatchTileIds: [],
  }

  componentDidMount() {
    this.startPreview()
  }

  componentDidUpdate(previousProps: MemoryMatchBoardProps, previousState: MemoryMatchBoardState) {
    if (previousProps.task.id !== this.props.task.id) {
      this.resetBoard()
      return
    }

    if (previousState.matchedPairIds.length !== this.state.matchedPairIds.length) {
      this.submitIfComplete()
    }
  }

  componentWillUnmount() {
    this.clearTimers()
  }

  private clearTimers() {
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer)
      this.previewTimer = null
    }
    if (this.mismatchTimer !== null) {
      window.clearTimeout(this.mismatchTimer)
      this.mismatchTimer = null
    }
  }

  private startPreview() {
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer)
    }
    this.previewTimer = window.setTimeout(() => {
      this.previewTimer = null
      this.setState({ isPreviewing: false })
    }, MEMORY_MATCH_PREVIEW_MS)
  }

  private resetBoard() {
    this.clearTimers()
    this.submittedAnswer = false
    this.setState({
      isPreviewing: true,
      selectedTileIds: [],
      matchedPairIds: [],
      mismatchTileIds: [],
    })
    this.startPreview()
  }

  private submitIfComplete() {
    const { task } = this.props
    if (this.submittedAnswer) return
    if (task.pairs.length === 0 || this.state.matchedPairIds.length !== task.pairs.length) return
    this.submittedAnswer = true
    this.props.onAnswer({ kind: "choice", value: task.correctChoiceId })
  }

  private handleTileTap = (tile: MemoryMatchTile, tiles: MemoryMatchTile[]) => {
    const { disabled, onVisualItemPress } = this.props
    const { isPreviewing, matchedPairIds, mismatchTileIds, selectedTileIds } = this.state
    if (disabled || isPreviewing || mismatchTileIds.length > 0) return
    if (matchedPairIds.includes(tile.pairId) || selectedTileIds.includes(tile.id)) return

    onVisualItemPress?.({ target: "choice", choiceId: tile.pairId, count: 1 })

    if (selectedTileIds.length === 0) {
      this.setState({ selectedTileIds: [tile.id] })
      return
    }

    const firstTile = tiles.find((candidate) => candidate.id === selectedTileIds[0])
    if (!firstTile) {
      this.setState({ selectedTileIds: [tile.id] })
      return
    }

    const nextSelection = [firstTile.id, tile.id]
    if (firstTile.pairId === tile.pairId) {
      this.setState((current) => ({
        selectedTileIds: [],
        matchedPairIds: current.matchedPairIds.includes(tile.pairId)
          ? current.matchedPairIds
          : [...current.matchedPairIds, tile.pairId],
        mismatchTileIds: [],
      }))
      return
    }

    this.setState({ selectedTileIds: nextSelection, mismatchTileIds: nextSelection })
    if (this.mismatchTimer !== null) {
      window.clearTimeout(this.mismatchTimer)
    }
    this.mismatchTimer = window.setTimeout(() => {
      this.mismatchTimer = null
      this.setState((current) => {
        const isSameMismatch =
          current.mismatchTileIds.length === 2 &&
          current.mismatchTileIds.includes(firstTile.id) &&
          current.mismatchTileIds.includes(tile.id)

        return isSameMismatch
          ? { selectedTileIds: [], mismatchTileIds: [] }
          : null
      })
    }, MEMORY_MATCH_MISMATCH_MS)
  }

  render() {
    const { task } = this.props
    const theme = getTheme(task)
    const tiles = buildMemoryMatchTiles(task)
    const { cols } = computeGridShape(tiles.length)
    const { isPreviewing, matchedPairIds, mismatchTileIds, selectedTileIds } = this.state

    return (
      <LandscapeShell
        task={task}
        layout="grid"
        shouldBounce={this.props.shouldBounce}
        isPromptNarrating={this.props.isPromptNarrating}
        isPreReaderMode={this.props.isPreReaderMode}
        onRepeatPrompt={this.props.onRepeatPrompt}
        body={
          <div
            className="grid h-full min-h-0 w-full gap-[2.5%] pb-1"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {tiles.map((tile) => {
              const isMatched = matchedPairIds.includes(tile.pairId)
              const isSelected = selectedTileIds.includes(tile.id)
              const isMismatch = mismatchTileIds.includes(tile.id)
              const isFaceUp = isPreviewing || isMatched || isSelected || isMismatch

              const stateClass = isMatched
                ? "border-emerald-400 bg-emerald-50 text-emerald-900 shadow-[0_5px_0_rgba(16,185,129,0.45)]"
                : isMismatch
                  ? "border-rose-400 bg-rose-50 text-rose-900 shadow-[0_5px_0_rgba(244,63,94,0.4)]"
                  : isSelected
                    ? "border-sky-400 bg-sky-50 text-sky-900 shadow-[0_5px_0_rgba(14,165,233,0.4)]"
                    : isFaceUp
                      ? cn(theme.buttonBorder, "bg-white text-slate-900", theme.buttonShadow)
                      : "border-slate-300 bg-slate-100 text-slate-500 shadow-[0_5px_0_rgba(100,116,139,0.28)]"

              return (
                <motion.button
                  key={tile.id}
                  type="button"
                  onClick={() => this.handleTileTap(tile, tiles)}
                  disabled={this.props.disabled || isPreviewing || isMatched}
                  data-testid={`memory-card-${tile.id}`}
                  data-face={isFaceUp ? "up" : "down"}
                  data-matched={isMatched ? "true" : "false"}
                  aria-label={isFaceUp ? tile.label : "Memory card"}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{
                    opacity: 1,
                    scale: isMatched ? [1, 1.04, 1] : 1,
                    x: isMismatch ? [0, -8, 8, -5, 5, 0] : 0,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 22,
                    x: { type: "tween", duration: 0.32, ease: "easeOut" },
                    scale: { type: "tween", duration: 0.24, ease: "easeInOut" },
                  }}
                  whileHover={this.props.disabled || isPreviewing || isMatched ? {} : { scale: 1.02 }}
                  whileTap={this.props.disabled || isPreviewing || isMatched ? {} : { scale: 0.97 }}
                  className={cn(
                    "relative flex h-full min-h-[72px] w-full items-center justify-center overflow-hidden rounded-xl border-[3px] p-[4%] text-center text-[clamp(1rem,3vh,1.55rem)] font-black leading-tight transition-colors duration-150",
                    stateClass,
                  )}
                >
                  {isFaceUp ? (
                    <>
                      <MemoryMatchCardFace content={tile.content} label={tile.label} />
                      {isMatched ? (
                        <span className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span className="h-[34%] w-[34%] rounded-lg border-2 border-slate-300 bg-white/75" aria-hidden />
                  )}
                </motion.button>
              )
            })}
          </div>
        }
      />
    )
  }
}

function MemoryMatchRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "memory-match") {
    return <InvalidTaskCard title="Unable to render memory-match puzzle." />
  }
  return <MemoryMatchBoard {...props} task={props.task} />
}

function WordPairMatchingRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "word-pair-matching") {
    return <InvalidTaskCard title="Unable to render word-pair-matching puzzle." />
  }
  const task: WordPairMatchingTask = props.task

  const choices: ChoiceDescriptor[] = shuffleForTask(task.rightOptions, task, "right-options").map((choice) => ({
    key: choice.id,
    label: choice.text,
    answer: { kind: "choice", value: choice.id } as const,
  }))

  return (
    <LandscapeShell
      task={task}
      layout="grid"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      body={
        <PromptAndChoiceGrid
          task={task}
          promptValue={task.leftPrompt}
          choices={choices}
          props={props}
        />
      }
    />
  )
}

function WordToPictureMatchingRenderer(props: PuzzleRendererProps) {
  const shouldReduceMotion = useReducedMotion()
  if (props.task.type !== "word-to-picture-matching") {
    return <InvalidTaskCard title="Unable to render word-to-picture-matching puzzle." />
  }
  const task: WordToPictureMatchingTask = props.task
  const pairModePairs = task.pairs ?? []
  const isPairMode = pairModePairs.length > 1
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null)
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([])
  const [mismatchPair, setMismatchPair] = useState<{ wordId: string; imageId: string } | null>(null)
  const submittedPairModeAnswerRef = useRef(false)

  const imageChoicesForPairs = useMemo(() => {
    const entries = pairModePairs.map((pair) => ({ id: pair.id, imageUrl: pair.imageUrl }))
    return shuffleForTask(entries, task, "pair-mode-images")
  }, [pairModePairs, task.id])

  useEffect(() => {
    setSelectedWordId(null)
    setMatchedPairIds([])
    setMismatchPair(null)
    submittedPairModeAnswerRef.current = false
  }, [task.id])

  useEffect(() => {
    if (!isPairMode || submittedPairModeAnswerRef.current) return
    if (pairModePairs.length === 0 || matchedPairIds.length !== pairModePairs.length) return
    submittedPairModeAnswerRef.current = true
    props.onAnswer({ kind: "choice", value: task.correctChoiceId })
  }, [isPairMode, matchedPairIds.length, pairModePairs.length, props, task.correctChoiceId])

  const handleWordTap = useCallback((wordId: string) => {
    if (props.disabled || matchedPairIds.includes(wordId)) return
    setSelectedWordId(wordId)
    props.onVisualItemPress?.({ target: "visual", count: 1 })
  }, [matchedPairIds, props])

  const handleImageTap = useCallback((imageId: string) => {
    if (props.disabled) return
    props.onVisualItemPress?.({ target: "choice", choiceId: imageId, count: 1 })
    if (!selectedWordId || matchedPairIds.includes(imageId)) return

    if (selectedWordId === imageId) {
      setMatchedPairIds((current) => (current.includes(imageId) ? current : [...current, imageId]))
      setSelectedWordId(null)
      setMismatchPair(null)
      return
    }

    setMismatchPair({ wordId: selectedWordId, imageId })
    setSelectedWordId(null)
    props.onAnswer({
      kind: "choice",
      value: resolveWordToPictureMismatchChoiceId(task, imageId),
    })
    setTimeout(() => {
      setMismatchPair((current) =>
        current?.wordId === selectedWordId && current.imageId === imageId ? null : current,
      )
    }, 420)
  }, [matchedPairIds, props, selectedWordId, task])

  if (isPairMode) {
    return (
      <LandscapeShell
        task={task}
        layout="grid"
        shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
        isPreReaderMode={props.isPreReaderMode}
        onRepeatPrompt={props.onRepeatPrompt}
        body={
          <div className="grid h-full min-h-0 w-full grid-cols-2 gap-[3%]">
            <div className="grid h-full min-h-0 grid-cols-2 auto-rows-fr gap-[5%]">
              {pairModePairs.map((pair, index) => {
                const isMatched = matchedPairIds.includes(pair.id)
                const isSelected = selectedWordId === pair.id
                const isMismatch = mismatchPair?.wordId === pair.id
                const wordTileClass = isMatched
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900 shadow-[0_6px_0_rgba(16,185,129,0.5)]"
                  : isMismatch
                    ? "border-rose-400 bg-rose-50 text-rose-900 shadow-[0_6px_0_rgba(244,63,94,0.45)]"
                    : isSelected
                      ? "border-sky-400 bg-sky-50 text-sky-900 shadow-[0_6px_0_rgba(14,165,233,0.45)]"
                      : "border-sky-300 bg-white text-slate-900 shadow-[0_5px_0_rgba(56,189,248,0.4)]"

                return (
                  <motion.button
                    key={`word-${pair.id}`}
                    type="button"
                    onClick={() => handleWordTap(pair.id)}
                    disabled={props.disabled || isMatched}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      x: isMismatch ? [0, -10, 10, -8, 8, -4, 4, 0] : 0,
                      scale: isMatched ? [1, 1.06, 1] : 1,
                    }}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 260,
                            damping: 20,
                            delay: index * 0.04,
                            x: { type: "tween", duration: 0.38, ease: "easeOut" },
                            scale: { type: "tween", duration: 0.28, ease: "easeInOut" },
                          }
                    }
                    whileHover={props.disabled || isMatched ? {} : { scale: 1.03, y: -2 }}
                    whileTap={props.disabled || isMatched ? {} : { scale: 0.97, y: 3 }}
                    className={cn(
                      "relative flex h-full w-full min-h-0 items-center justify-center overflow-hidden rounded-2xl border-[3px] p-[5%] text-center text-[clamp(1.1rem,3vh,1.6rem)] font-black leading-tight transition-all duration-150",
                      wordTileClass,
                    )}
                  >
                    <span className="line-clamp-3">{pair.word}</span>
                    {isMatched ? (
                      <span className="absolute right-[5%] top-[6%] inline-flex h-[22%] aspect-square items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_5px_14px_rgba(16,185,129,0.45)]">
                        <Check className="h-[58%] w-[58%]" strokeWidth={3} />
                      </span>
                    ) : null}
                  </motion.button>
                )
              })}
            </div>

            <div className="grid h-full min-h-0 grid-cols-2 auto-rows-fr gap-[5%]">
              {imageChoicesForPairs.map((choice, index) => {
                const isMatched = matchedPairIds.includes(choice.id)
                const isMismatch = mismatchPair?.imageId === choice.id

                return (
                  <motion.div
                    key={`image-${choice.id}`}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 20, delay: index * 0.04 }}
                    className="h-full w-full"
                  >
                    <GameTile
                      imageUrl={choice.imageUrl}
                      alt={`Image option ${index + 1}`}
                      disabled={props.disabled}
                      matched={isMatched}
                      mismatch={Boolean(isMismatch)}
                      dashed
                      onClick={() => handleImageTap(choice.id)}
                    />
                  </motion.div>
                )
              })}
            </div>
          </div>
        }
      />
    )
  }

  // Single-word mode → prompt + image card grid (Layout 2).
  const singleChoices: ChoiceDescriptor[] = shuffleForTask(task.choices, task, "choices").map((choice) => ({
    key: choice.id,
    label: "",
    imageUrl: choice.imageUrl,
    answer: { kind: "choice", value: choice.id } as const,
    tapContext: { target: "choice", choiceId: choice.id, count: 1 } as const,
  }))

  return (
    <LandscapeShell
      task={task}
      layout="grid"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      body={
        <PromptAndChoiceGrid
          task={task}
          promptLabel="Find this"
          promptValue={task.targetWord}
          choices={singleChoices}
          props={props}
        />
      }
    />
  )
}

export function resolveWordToPictureMismatchChoiceId(
  task: WordToPictureMatchingTask,
  tappedImageId: string,
): string {
  if (tappedImageId !== task.correctChoiceId) {
    return tappedImageId
  }

  const firstIncorrectChoice = task.choices.find((choice) => choice.id !== task.correctChoiceId)
  return firstIncorrectChoice?.id ?? `mismatch-${tappedImageId}`
}

// ============================================================================
// Picture-to-picture matching — tap-to-select primary, drag still supported.
// ============================================================================

interface PictureMatchDragState {
  selectedSourceId: string | null
  draggedSourceId: string | null
  hoverTargetId: string | null
  matchedPairIds: string[]
  mismatchState: { sourceId: string; targetId: string } | null
  burstTargetId: string | null
  dragGhost: { imageUrl: string; x: number; y: number } | null
}

function useDragAndDrop({
  taskId,
  disabled,
  onVisualItemPress,
}: {
  taskId: string
  disabled: boolean
  onVisualItemPress?: (context: VisualTapContext) => void
}) {
  const [state, setState] = useState<PictureMatchDragState>({
    selectedSourceId: null,
    draggedSourceId: null,
    hoverTargetId: null,
    matchedPairIds: [],
    mismatchState: null,
    burstTargetId: null,
    dragGhost: null,
  })

  useEffect(() => {
    setState({
      selectedSourceId: null,
      draggedSourceId: null,
      hoverTargetId: null,
      matchedPairIds: [],
      mismatchState: null,
      burstTargetId: null,
      dragGhost: null,
    })
  }, [taskId])

  const handleMatchAttempt = useCallback((sourceId: string, targetId: string) => {
    onVisualItemPress?.({ target: "choice", choiceId: targetId, count: 1 })

    if (sourceId === targetId) {
      setState((current) => ({
        ...current,
        matchedPairIds: current.matchedPairIds.includes(targetId)
          ? current.matchedPairIds
          : [...current.matchedPairIds, targetId],
        selectedSourceId: null,
        draggedSourceId: null,
        hoverTargetId: null,
        mismatchState: null,
        burstTargetId: targetId,
        dragGhost: null,
      }))

      setTimeout(() => {
        setState((current) => (current.burstTargetId === targetId ? { ...current, burstTargetId: null } : current))
      }, 420)
      return
    }

    setState((current) => ({
      ...current,
      mismatchState: { sourceId, targetId },
      selectedSourceId: null,
      draggedSourceId: null,
      hoverTargetId: null,
      dragGhost: null,
    }))

    setTimeout(() => {
      setState((current) =>
        current.mismatchState?.sourceId === sourceId && current.mismatchState.targetId === targetId
          ? { ...current, mismatchState: null }
          : current,
      )
    }, 480)
  }, [onVisualItemPress])

  const handleSourceDragStart = useCallback((event: ReactPointerEvent<HTMLButtonElement>, sourceId: string, imageUrl: string) => {
    if (disabled || state.matchedPairIds.includes(sourceId) || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const rect = event.currentTarget.getBoundingClientRect()
    setState((current) => ({
      ...current,
      selectedSourceId: sourceId,
      draggedSourceId: sourceId,
      dragGhost: {
        imageUrl,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      },
    }))
    onVisualItemPress?.({ target: "visual", choiceId: sourceId, count: 1 })
  }, [disabled, onVisualItemPress, state.matchedPairIds])

  const handleSourceDrag = useCallback((event: ReactPointerEvent<HTMLButtonElement>, imageUrl: string) => {
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-picture-match-target]")
    const hoverTargetId = target instanceof HTMLElement ? target.dataset.pictureMatchTarget ?? null : null

    setState((current) =>
      current.draggedSourceId
        ? {
            ...current,
            hoverTargetId,
            dragGhost: {
              imageUrl,
              x: event.clientX,
              y: event.clientY,
            },
          }
        : current,
    )
  }, [])

  const handleSourceDragEnd = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-picture-match-target]")
    const targetId = target instanceof HTMLElement ? target.dataset.pictureMatchTarget : undefined
    const sourceId = state.draggedSourceId

    if (sourceId && targetId) {
      handleMatchAttempt(sourceId, targetId)
      return
    }

    setState((current) => ({
      ...current,
      selectedSourceId: null,
      draggedSourceId: null,
      hoverTargetId: null,
      dragGhost: null,
    }))
  }, [handleMatchAttempt, state.draggedSourceId])

  const handleTargetDragEnter = useCallback((targetId: string) => {
    setState((current) => ({ ...current, hoverTargetId: targetId }))
  }, [])

  const handleTargetDragLeave = useCallback((targetId: string) => {
    setState((current) => ({
      ...current,
      hoverTargetId: current.hoverTargetId === targetId ? null : current.hoverTargetId,
    }))
  }, [])

  return {
    ...state,
    handleMatchAttempt,
    handleSourceDragStart,
    handleSourceDrag,
    handleSourceDragEnd,
    handleTargetDragEnter,
    handleTargetDragLeave,
  }
}

function MatchBurst({ active }: { active: boolean }) {
  if (!active) return null

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 18 }).map((_, index) => {
        const angle = (Math.PI * 2 * index) / 18
        const distance = 26 + (index % 3) * 8
        const x = Math.cos(angle) * distance
        const y = Math.sin(angle) * distance
        return (
          <motion.span
            key={index}
            className={cn(
              "absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full",
              index % 2 === 0 ? "bg-amber-300" : "bg-yellow-200",
            )}
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.35 }}
            animate={{ opacity: [0, 1, 0], x: [0, x], y: [0, y], scale: [0.35, 1, 0.6] }}
            transition={{ duration: 0.5, ease: "easeOut", delay: index * 0.01 }}
          />
        )
      })}
    </div>
  )
}

function GameTile({
  imageUrl,
  alt,
  disabled,
  matched,
  selected,
  dragging,
  dropActive,
  mismatch,
  dashed,
  canDrag = false,
  onClick,
  dropTargetId,
  onPointerDragStart,
  onPointerDrag,
  onPointerDragEnd,
  onPointerDragEnter,
  onPointerDragLeave,
  onImageClick,
  showBurst = false,
}: {
  imageUrl: string
  alt: string
  disabled: boolean
  matched: boolean
  selected?: boolean
  dragging?: boolean
  dropActive?: boolean
  mismatch?: boolean
  dashed?: boolean
  canDrag?: boolean
  onClick?: () => void
  dropTargetId?: string
  onPointerDragStart?: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerDrag?: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerDragEnd?: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerDragEnter?: () => void
  onPointerDragLeave?: () => void
  onImageClick?: () => void
  showBurst?: boolean
}) {
  const tileStyle = matched
    ? "border-emerald-400 bg-emerald-50 shadow-[0_6px_0_rgba(16,185,129,0.5)]"
    : mismatch
      ? "border-rose-400 bg-rose-50 shadow-[0_6px_0_rgba(244,63,94,0.45)]"
      : dropActive
        ? "border-amber-400 bg-amber-50 shadow-[0_6px_0_rgba(245,158,11,0.45)]"
        : selected || dragging
          ? "border-sky-400 bg-sky-50 shadow-[0_6px_0_rgba(14,165,233,0.45)]"
          : dashed
            ? "border-fuchsia-300/70 bg-white/85 shadow-[0_5px_0_rgba(232,121,249,0.35)] hover:bg-fuchsia-50"
            : "border-fuchsia-300 bg-white shadow-[0_5px_0_rgba(232,121,249,0.4)] hover:bg-fuchsia-50"

  return (
    <motion.button
      type="button"
      draggable={false}
      onClick={(event) => {
        if (onImageClick) {
          event.stopPropagation()
          onImageClick()
          return
        }

        onClick?.()
      }}
      data-picture-match-target={dropTargetId}
      onPointerDown={canDrag ? onPointerDragStart : undefined}
      onPointerMove={canDrag ? onPointerDrag : undefined}
      onPointerUp={canDrag ? onPointerDragEnd : undefined}
      onPointerCancel={canDrag ? onPointerDragEnd : undefined}
      onPointerEnter={onPointerDragEnter}
      onPointerLeave={onPointerDragLeave}
      aria-disabled={disabled || matched}
      tabIndex={disabled || matched ? -1 : 0}
      animate={
        mismatch
          ? { x: [0, -10, 10, -8, 8, -4, 4, 0] }
          : matched
            ? { scale: [1, 1.07, 1] }
            : { x: 0, scale: 1 }
      }
      transition={{ duration: mismatch ? 0.42 : matched ? 0.34 : 0.12, ease: "easeOut" }}
      whileHover={disabled || matched ? {} : { scale: 1.03, y: -2 }}
      whileTap={disabled || matched ? {} : { scale: 0.97, y: 3 }}
      className={cn(
        "relative flex h-full w-full min-h-0 items-center justify-center overflow-hidden rounded-2xl border-[3px] p-0 transition-all duration-150",
        canDrag ? "touch-none cursor-grab active:cursor-grabbing" : "",
        dashed ? "border-dashed" : "border-solid",
        tileStyle,
      )}
    >
      <img
        src={imageUrl}
        alt={alt}
        className={cn(
          "pointer-events-none m-0 h-full max-h-full w-auto max-w-full rounded-none bg-white object-contain p-0",
          onImageClick ? "cursor-zoom-in" : "",
        )}
      />

      {matched ? (
        <span className="absolute right-[5%] top-[6%] inline-flex h-[22%] aspect-square items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_5px_14px_rgba(16,185,129,0.45)]">
          <Check className="h-[58%] w-[58%]" strokeWidth={3} />
        </span>
      ) : null}

      <MatchBurst active={showBurst} />
    </motion.button>
  )
}

function FullscreenImagePreview({
  imageUrl,
  alt,
  onClose,
}: {
  imageUrl: string
  alt: string
  onClose: () => void
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  return (
    <motion.div
      className="fixed inset-0 z-[180] flex items-center justify-center bg-slate-950/85 p-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Full screen picture"
      onClick={onClose}
    >
      <img
        src={imageUrl}
        alt={alt}
        className="m-0 h-full max-h-full w-auto max-w-full rounded-none object-contain p-0"
        onClick={(event) => event.stopPropagation()}
      />
      <button
        type="button"
        className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/30 bg-white/90 text-slate-900"
        aria-label="Close full screen picture"
        onClick={onClose}
      >
        <X className="h-6 w-6" strokeWidth={2.5} />
      </button>
    </motion.div>
  )
}

function PictureToPictureMatchingRenderer(props: PuzzleRendererProps) {
  const shouldReduceMotion = useReducedMotion()
  if (props.task.type !== "picture-to-picture-matching") {
    return <InvalidTaskCard title="Unable to render picture-to-picture-matching puzzle." />
  }
  const task: PictureToPictureMatchingTask = props.task
  const submittedAnswerRef = useRef(false)
  const [celebrationPulse, setCelebrationPulse] = useState(false)
  const [fullscreenImage, setFullscreenImage] = useState<{ imageUrl: string; alt: string } | null>(null)

  const pairs = useMemo(() => {
    if (task.pairs.length > 0) {
      return shuffleForTask(task.pairs, task, "source-pairs")
    }
    return shuffleForTask(task.choices, task, "source-choices").map((choice) => ({
      id: choice.id,
      sourceImageUrl: task.sourceImageUrl,
      targetImageUrl: choice.imageUrl,
    }))
  }, [task])

  const targetPairs = useMemo(() => {
    return shuffleForTask(pairs, task, "target-pairs")
  }, [pairs, task.id])

  const {
    selectedSourceId,
    draggedSourceId,
    hoverTargetId,
    matchedPairIds,
    mismatchState,
    burstTargetId,
    dragGhost,
    handleSourceDragStart,
    handleSourceDrag,
    handleSourceDragEnd,
    handleTargetDragEnter,
    handleTargetDragLeave,
  } = useDragAndDrop({
    taskId: task.id,
    disabled: props.disabled,
    onVisualItemPress: props.onVisualItemPress,
  })

  useEffect(() => {
    if (pairs.length === 0 || submittedAnswerRef.current) return
    if (matchedPairIds.length !== pairs.length) return
    submittedAnswerRef.current = true
    setCelebrationPulse(true)
    props.onAnswer({ kind: "choice", value: task.correctChoiceId })
  }, [matchedPairIds.length, pairs.length, props, task.correctChoiceId])

  useEffect(() => {
    submittedAnswerRef.current = false
    setCelebrationPulse(false)
    setFullscreenImage(null)
  }, [task.id])

  const allPairsMatched = pairs.length > 0 && matchedPairIds.length === pairs.length

  return (
    <LandscapeShell
      task={task}
      layout="grid"
      shouldBounce={props.shouldBounce}
      isPromptNarrating={props.isPromptNarrating}
      isPreReaderMode={props.isPreReaderMode}
      onRepeatPrompt={props.onRepeatPrompt}
      body={
        <div className="relative grid h-full min-h-0 w-full grid-cols-2 gap-[3%]">
          <div className="grid h-full min-h-0 grid-cols-2 auto-rows-fr gap-[5%]">
            {pairs.map((pair, index) => {
              const isMatched = matchedPairIds.includes(pair.id)
              const isSelected = selectedSourceId === pair.id
              const isDragging = draggedSourceId === pair.id
              const isMismatch = mismatchState?.sourceId === pair.id

              return (
                <motion.div
                  key={pair.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 20, delay: index * 0.04 }}
                  className="h-full w-full"
                >
                  <GameTile
                    imageUrl={pair.sourceImageUrl}
                    alt={`Source ${index + 1}`}
                    disabled={props.disabled}
                    matched={isMatched}
                    selected={isSelected}
                    dragging={isDragging}
                    mismatch={Boolean(isMismatch)}
                    canDrag
                    onPointerDragStart={(event) => handleSourceDragStart(event, pair.id, pair.sourceImageUrl)}
                    onPointerDrag={(event) => handleSourceDrag(event, pair.sourceImageUrl)}
                    onPointerDragEnd={handleSourceDragEnd}
                  />
                </motion.div>
              )
            })}
          </div>

          <div className="grid h-full min-h-0 grid-cols-2 auto-rows-fr gap-[5%]">
            {targetPairs.map((targetPair, index) => {
              const isTargetMatched = matchedPairIds.includes(targetPair.id)
              const isTargetMismatch = mismatchState?.targetId === targetPair.id
              const isDropActive = !isTargetMatched && hoverTargetId === targetPair.id && draggedSourceId !== null

              return (
                <motion.div
                  key={targetPair.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={shouldReduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 20, delay: index * 0.04 }}
                  className="h-full w-full"
                >
                  <GameTile
                    imageUrl={targetPair.targetImageUrl}
                    alt={`Target ${index + 1}`}
                    disabled={props.disabled}
                    matched={isTargetMatched}
                    dropActive={isDropActive}
                    mismatch={Boolean(isTargetMismatch)}
                    dashed
                    dropTargetId={targetPair.id}
                    showBurst={burstTargetId === targetPair.id}
                    onPointerDragEnter={() => {
                      if (props.disabled || isTargetMatched || draggedSourceId === null) return
                      handleTargetDragEnter(targetPair.id)
                    }}
                    onPointerDragLeave={() => handleTargetDragLeave(targetPair.id)}
                    onImageClick={() => setFullscreenImage({ imageUrl: targetPair.targetImageUrl, alt: `Target ${index + 1}` })}
                  />
                </motion.div>
              )
            })}
          </div>

          {dragGhost ? (
            <motion.div
              className="pointer-events-none fixed z-[130]"
              style={{ left: dragGhost.x - 34, top: dragGhost.y - 34 }}
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 0.24, repeat: Infinity, ease: "easeInOut" }}
            >
              <img
                src={dragGhost.imageUrl}
                alt=""
                className="h-[68px] w-[68px] rounded-2xl border-2 border-amber-300 bg-white p-1.5 shadow-[0_8px_22px_rgba(15,23,42,0.35)]"
              />
            </motion.div>
          ) : null}

          {allPairsMatched && celebrationPulse ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-x-[28%] top-[40%] z-30 rounded-2xl border-[3px] border-emerald-400 bg-emerald-50 px-3 py-3 text-center text-[clamp(0.85rem,2.4vh,1.1rem)] font-black text-emerald-900 shadow-[0_8px_0_rgba(5,150,105,0.4)]"
            >
              Great matching! 🎉
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {Array.from({ length: 16 }).map((_, index) => {
                  const angle = (Math.PI * 2 * index) / 16
                  const distance = 24 + (index % 4) * 6
                  const x = Math.cos(angle) * distance
                  const y = Math.sin(angle) * distance
                  return (
                    <motion.span
                      key={index}
                      className={cn(
                        "absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full",
                        index % 3 === 0 ? "bg-fuchsia-300" : index % 2 === 0 ? "bg-amber-300" : "bg-cyan-300",
                      )}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                      animate={{ opacity: [0, 1, 0], x: [0, x], y: [0, y], scale: [0.5, 1, 0.6] }}
                      transition={{ duration: 0.7, ease: "easeOut", delay: index * 0.02 }}
                    />
                  )
                })}
              </div>
            </motion.div>
          ) : null}

          <AnimatePresence>
            {fullscreenImage ? (
              <FullscreenImagePreview
                imageUrl={fullscreenImage.imageUrl}
                alt={fullscreenImage.alt}
                onClose={() => setFullscreenImage(null)}
              />
            ) : null}
          </AnimatePresence>
        </div>
      }
    />
  )
}

// ============================================================================
// Mixed renderer + registry
// ============================================================================

function MixedPuzzleRenderer(props: PuzzleRendererProps) {
  if (props.task.type !== "mixed") {
    return <InvalidTaskCard title="Unable to render mixed puzzle." />
  }
  const task: MixedPuzzleTask = props.task
  const renderer = PUZZLE_RENDERER_REGISTRY[task.resolvedType]
  if (!renderer) {
    return <InvalidTaskCard title="Mixed puzzle could not resolve a renderer." />
  }
  return createElement(renderer, {
    ...props,
    task: task.resolvedTask,
  })
}

export const PUZZLE_RENDERER_REGISTRY: Record<HybridPuzzleType, RendererComponent> = {
  "image-multichoice": ImageMultiChoiceRenderer,
  "image-counter": ImageCounterRenderer,
  "image-arithmetic": ImageArithmeticRenderer,
  "pattern-puzzle": PatternPuzzleRenderer,
  "memory-match": MemoryMatchRenderer,
  "word-pair-matching": WordPairMatchingRenderer,
  "word-scramble": WordScrambleRenderer,
  "word-search": WordSearchRenderer,
  "word-to-picture-matching": WordToPictureMatchingRenderer,
  "picture-to-picture-matching": PictureToPictureMatchingRenderer,
  mixed: MixedPuzzleRenderer,
}

export function getRendererForPuzzleType(type: HybridPuzzleType): RendererComponent {
  return PUZZLE_RENDERER_REGISTRY[type]
}

export function renderPuzzleTaskByType(type: HybridPuzzleType, props: PuzzleRendererProps): ReactElement {
  const renderer = getRendererForPuzzleType(type)
  return createElement(renderer, props)
}

export function getActiveRendererType(task: PuzzleTask | null): Exclude<HybridPuzzleType, "mixed"> | null {
  if (!task) return null
  return task.type === "mixed" ? task.resolvedType : task.type
}

export function isConcreteTask(task: PuzzleTask): task is ConcretePuzzleTask {
  return task.type !== "mixed"
}
