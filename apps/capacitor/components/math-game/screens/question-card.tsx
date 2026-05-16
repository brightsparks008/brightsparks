"use client"

import { motion } from "framer-motion"
import { useMemo } from "react"
import type { Question } from "@/types/game-types"
import { VisualObjects, AnswerButton } from "@/components/math-game/shared-ui"
import { getQuestionAnswerOptions } from "@/lib/question-options"

export function QuestionCard({
  question,
  isAnimating,
  onAnswer,
  disabled,
  showResult,
  selectedAnswer,
  shouldBounce = false,
  shouldSpinEmojis = false,
  shouldFlyUpEmojis = false,
  shouldShakeEmojis = false,
  showGuidedHint = false,
  isQuestionNarrating = false,
  activeNarratedOptionValue = null,
}: {
  question: Question
  isAnimating: boolean
  onAnswer: (value: number) => void
  disabled: boolean
  showResult: boolean
  selectedAnswer: number | null
  shouldBounce?: boolean
  shouldSpinEmojis?: boolean
  shouldFlyUpEmojis?: boolean
  shouldShakeEmojis?: boolean
  showGuidedHint?: boolean
  isQuestionNarrating?: boolean
  activeNarratedOptionValue?: number | null
}) {
  const options = useMemo(() => {
    const baseOptions = getQuestionAnswerOptions(question)
    const shuffled = [...baseOptions]

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
    }

    return shuffled
  }, [
    question.promptText,
    question.questionStyle,
    question.correctAnswer,
    question.wrongAnswer,
    question.visualLeft,
    question.visualRight,
    question.targetNumber,
    question.answerOptions.join("|"),
  ])

  const renderVisualPrompt = () => {
    if (question.questionStyle === "which-has-more") {
      return (
        <div className="space-y-2">
          <p className="text-center text-sm font-extrabold text-slate-700">Tap the group with more</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border-2 border-white/70 bg-white/75 p-2.5 shadow-sm">
              <div className="mb-1 text-center">
                <span className="rounded-md bg-slate-800/85 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  Left Group
                </span>
              </div>
              <VisualObjects
                count={question.visualLeft}
                emoji={question.objectType.emoji}
                isAnimating={isAnimating}
                sizeVariant="compact"
                shouldSpin={shouldSpinEmojis}
                shouldFlyUp={shouldFlyUpEmojis}
                shouldShake={shouldShakeEmojis}
              />
              <p className="mt-1 text-center text-xs font-black text-slate-700">{question.visualLeft}</p>
            </div>
            <div className="rounded-xl border-2 border-white/70 bg-white/75 p-2.5 shadow-sm">
              <div className="mb-1 text-center">
                <span className="rounded-md bg-slate-800/85 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  Right Group
                </span>
              </div>
              <VisualObjects
                count={question.visualRight ?? 0}
                emoji={question.objectType.emoji}
                isAnimating={isAnimating}
                sizeVariant="compact"
                shouldSpin={shouldSpinEmojis}
                shouldFlyUp={shouldFlyUpEmojis}
                shouldShake={shouldShakeEmojis}
              />
              <p className="mt-1 text-center text-xs font-black text-slate-700">{question.visualRight ?? 0}</p>
            </div>
          </div>
        </div>
      )
    }

    if (question.questionStyle === "tap-the-number") {
      return (
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-3">
            <p className="text-[clamp(1.9rem,5vh,3.1rem)] font-black text-slate-900">
              {question.targetNumber ?? question.correctAnswer}
            </p>
          </div>
          <VisualObjects
            count={question.targetNumber ?? question.correctAnswer}
            emoji={question.objectType.emoji}
            isAnimating={isAnimating}
            sizeVariant="compact"
            shouldSpin={shouldSpinEmojis}
            shouldFlyUp={shouldFlyUpEmojis}
            shouldShake={shouldShakeEmojis}
          />
        </div>
      )
    }

    if (question.questionStyle === "finish-the-pattern") {
      const sequence = question.patternSequence ?? [1, 2, 3]
      return (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {sequence.map((value, index) => (
            <div key={`${value}-${index}`} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
              <VisualObjects
                count={value}
                emoji={question.objectType.emoji}
                isAnimating={isAnimating}
                sizeVariant="compact"
                shouldSpin={shouldSpinEmojis}
                shouldFlyUp={shouldFlyUpEmojis}
                shouldShake={shouldShakeEmojis}
              />
            </div>
          ))}
          <div className="flex min-h-16 min-w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-3 py-3 text-3xl font-black text-slate-400">
            ?
          </div>
        </div>
      )
    }

    return (
      <div className="flex flex-wrap items-center justify-center gap-4">
        {question.topic === "counting" ? (
          <VisualObjects
            count={question.visualLeft}
            emoji={question.objectType.emoji}
            isAnimating={isAnimating}
            sizeVariant="compact"
            shouldSpin={shouldSpinEmojis}
            shouldFlyUp={shouldFlyUpEmojis}
            shouldShake={shouldShakeEmojis}
          />
        ) : (
          <>
            <VisualObjects
              count={question.visualLeft}
              emoji={question.objectType.emoji}
              isAnimating={isAnimating}
              sizeVariant="compact"
              shouldSpin={shouldSpinEmojis}
              shouldFlyUp={shouldFlyUpEmojis}
              shouldShake={shouldShakeEmojis}
            />
            <span className="text-[clamp(2rem,6vh,4rem)] font-black text-slate-500">{question.operator}</span>
            {question.visualRight !== undefined ? (
              <VisualObjects
                count={question.visualRight}
                emoji={question.objectType.emoji}
                isAnimating={isAnimating}
                sizeVariant="compact"
                shouldSpin={shouldSpinEmojis}
                shouldFlyUp={shouldFlyUpEmojis}
                shouldShake={shouldShakeEmojis}
              />
            ) : null}
          </>
        )}
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{
        opacity: 1,
        y: 0,
        scale: shouldBounce ? [1, 1.02, 1] : 1,
      }}
      exit={{ opacity: 0, y: -18 }}
      transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
      className="w-full"
    >
      <div className="rounded-2xl border border-white/55 bg-gradient-to-b from-cyan-100/52 via-sky-100/45 to-indigo-100/52 p-4 shadow-[0_14px_40px_rgba(15,23,42,0.2)] backdrop-blur-md sm:p-5">
        <div className="text-center">
          <motion.p
            className="text-[clamp(1rem,2.3vh,1.4rem)] font-black tracking-[-0.01em] text-slate-900"
            animate={isQuestionNarrating ? { opacity: [1, 0.65, 1] } : { opacity: 1 }}
            transition={isQuestionNarrating ? { duration: 0.8, repeat: 4 } : undefined}
          >
            {question.promptText}
          </motion.p>
        </div>

        <div className="mt-4">{renderVisualPrompt()}</div>

        {showGuidedHint ? (
          <div className="mt-4 text-center">
            <span className="inline-flex rounded-xl border border-amber-200 bg-amber-100/90 px-3 py-2 text-sm font-semibold text-amber-800 shadow-[0_4px_14px_rgba(217,119,6,0.14)]">
              {question.hintText ?? "Try this one"}
            </span>
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {options.map((option) => (
            <AnswerButton
              key={option.value}
              option={option}
              emoji={question.objectType.emoji}
              onClick={() => onAnswer(option.value)}
              disabled={disabled}
              showResult={showResult}
              isSelected={selectedAnswer === option.value}
              hinted={showGuidedHint && option.isCorrect && !showResult}
              isNarratedActive={activeNarratedOptionValue === option.value}
            />
          ))}
        </div>
      </div>
    </motion.div>
  )
}
