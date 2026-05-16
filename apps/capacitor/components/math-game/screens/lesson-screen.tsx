"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { ChevronLeft, CircleCheck, Film, Lightbulb, NotebookPen } from "lucide-react"
import type { LessonForPlay } from "@/lib/hybrid/types"
import { SceneBackground } from "@/components/math-game/shared-ui"

export type LessonFlowStep = "required_video" | "optional_example" | "done"

const SUBJECT_LABEL: Record<string, string> = {
  MATH: "Math",
  VALUES: "Values",
}

function getStepHint(text: string, index: number): string {
  const lower = text.toLowerCase()
  if (lower.includes("look") || lower.includes("picture") || lower.includes("see")) return "Look"
  if (lower.includes("count") || lower.includes("number")) return "Count"
  if (lower.includes("tap") || lower.includes("touch") || lower.includes("press")) return "Tap"
  if (lower.includes("add") || lower.includes("plus")) return "Add"
  if (lower.includes("subtract") || lower.includes("minus") || lower.includes("take")) return "Take away"
  if (lower.includes("draw") || lower.includes("write")) return "Write"
  return `Step ${index + 1}`
}

function hasFollowUpContent(lesson: LessonForPlay): boolean {
  return Boolean(
    lesson.content.conceptTitle ||
      lesson.content.conceptBody ||
      lesson.content.examples.length > 0 ||
      lesson.content.practiceQuestions.length > 0,
  )
}

export function getInitialStep(lesson: LessonForPlay): LessonFlowStep {
  if (lesson.hasVideo && lesson.content.videoUrl) {
    return "required_video"
  }
  if (hasFollowUpContent(lesson)) {
    return "optional_example"
  }
  return "done"
}

export function getNextStep(current: LessonFlowStep, lesson: LessonForPlay): LessonFlowStep {
  if (current === "required_video") {
    return hasFollowUpContent(lesson) ? "optional_example" : "done"
  }

  if (current === "optional_example") {
    return "done"
  }

  return "done"
}

export function LessonScreen({
  lesson,
  onBack,
  onCompleteLesson,
  onCompleteAndContinue,
  sceneImage,
}: {
  lesson: LessonForPlay
  onBack: () => void
  onCompleteLesson: () => void
  onCompleteAndContinue: () => void
  sceneImage?: string
}) {
  const completionFiredRef = useRef(false)
  const continueFiredRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [step, setStep] = useState<LessonFlowStep>(() => getInitialStep(lesson))
  const [videoLoadFailed, setVideoLoadFailed] = useState(false)
  const hasRequiredVideo = lesson.hasVideo && Boolean(lesson.content.videoUrl)
  const hasLessonDetails = Boolean(lesson.content.conceptTitle || lesson.content.conceptBody)
  const hasFollowUp = hasFollowUpContent(lesson)

  const stepCount = useMemo(() => {
    let total = 1
    if (hasFollowUp) total += 1
    return total
  }, [hasFollowUp])

  const currentStepIndex = useMemo(() => {
    if (step === "required_video") return 1
    if (step === "optional_example") return hasRequiredVideo ? 2 : 1
    return stepCount
  }, [hasRequiredVideo, step, stepCount])

  const completeLessonOnce = () => {
    if (completionFiredRef.current) return
    completionFiredRef.current = true
    onCompleteLesson()
  }

  const goToNextStep = () => {
    setStep((current) => getNextStep(current, lesson))
  }

  const skipRequiredVideo = () => {
    completeLessonOnce()
    goToNextStep()
  }

  const rewatchRequiredVideo = () => {
    const video = videoRef.current
    if (!video) return

    video.currentTime = 0
    void video.play()
  }

  useEffect(() => {
    if (hasRequiredVideo) {
      return
    }
    completeLessonOnce()
  }, [hasRequiredVideo])

  useEffect(() => {
    if (step !== "done" || continueFiredRef.current) {
      return
    }
    continueFiredRef.current = true
    const timer = window.setTimeout(() => {
      onCompleteAndContinue()
    }, 700)
    return () => window.clearTimeout(timer)
  }, [onCompleteAndContinue, step])

  const subjectLabel = SUBJECT_LABEL[lesson.subject] ?? "Lesson"

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="onboarding-screen absolute inset-0 z-20 overflow-hidden"
    >
      {sceneImage && <SceneBackground src={sceneImage} overlay="rgba(10, 18, 32, 0.22)" />}

      <div className="relative z-20 mx-auto flex h-full w-full max-w-2xl flex-col px-4 pb-5 pt-[max(0.8rem,env(safe-area-inset-top))] sm:px-6">
        {step === "required_video" ? (
          <>
            <div className="flex items-center justify-end gap-2 text-xs font-semibold text-white/85">
              <span>{subjectLabel} lesson</span>
              <span>Step {currentStepIndex} of {stepCount}</span>
            </div>
            <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/30 bg-black/75">
              <div className="flex items-center gap-2 px-3 py-2 text-[11px] font-semibold text-white/80">
                <Film className="h-3.5 w-3.5" />
                Required video
              </div>
              <div className="relative min-h-0 flex-1">
                <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={rewatchRequiredVideo}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/45 bg-black/75 px-3 text-xs font-bold text-white"
                    aria-label="Rewatch lesson video"
                  >
                    Rewatch
                  </button>
                  <button
                    type="button"
                    onClick={skipRequiredVideo}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/70 bg-white px-4 text-xs font-bold text-slate-900"
                    aria-label="Skip lesson video"
                  >
                    Skip
                  </button>
                </div>
                <video
                  ref={videoRef}
                  className="h-full w-full object-contain"
                  controls={false}
                  autoPlay
                  playsInline
                  disablePictureInPicture
                  controlsList="nodownload noplaybackrate noremoteplayback"
                  onEnded={() => {
                    completeLessonOnce()
                    goToNextStep()
                  }}
                  onError={() => {
                    setVideoLoadFailed(true)
                  }}
                  data-testid="lesson-required-video"
                >
                  <source src={lesson.content.videoUrl ?? undefined} />
                </video>
              </div>
            </div>
            {videoLoadFailed ? (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
                Video could not load. Exit and retry later.
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    Back
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/85 text-slate-700"
                aria-label="Back to lesson and puzzle list"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-[clamp(1.1rem,2.5vh,1.45rem)] font-bold text-white">
                  {lesson.title}
                </h1>
                <p className="truncate text-xs font-semibold text-white/85">
                  {subjectLabel} lesson - Step {currentStepIndex} of {stepCount}
                </p>
              </div>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto pb-2">
              {step === "optional_example" ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-white/65 bg-white px-5 py-5"
                >
                  {hasLessonDetails ? (
                    <section className="border-b border-slate-200 pb-4">
                      {lesson.content.conceptTitle ? (
                        <p className="text-base font-bold leading-snug text-slate-900">
                          {lesson.content.conceptTitle}
                        </p>
                      ) : null}
                      {lesson.content.conceptBody ? (
                        <p className="mt-2 text-[15px] leading-relaxed text-slate-700">
                          {lesson.content.conceptBody}
                        </p>
                      ) : null}
                    </section>
                  ) : null}

                  {lesson.content.examples.length > 0 ? (
                    <section className={hasLessonDetails ? "mt-4" : ""}>
                      <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                        <Lightbulb className="h-4 w-4" />
                        Worked Examples
                      </div>
                      <div className="space-y-4">
                        {lesson.content.examples.map((example, exampleIndex) => (
                          <div key={example.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                            <p className="text-base font-bold leading-snug text-slate-900">
                              {example.prompt || `Example ${exampleIndex + 1}`}
                            </p>
                            {example.steps.length > 0 ? (
                              <ol className="mt-3 space-y-2">
                                {example.steps.map((stepText, index) => (
                                  <li key={`${example.id}-step-${index}`} className="flex items-start gap-2.5">
                                    <span
                                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-xs font-bold text-slate-700 ring-1 ring-slate-200"
                                      aria-hidden="true"
                                    >
                                      {index + 1}
                                    </span>
                                    <span className="flex-1 pt-0.5 text-[15px] leading-snug text-slate-700">
                                      <span className="mr-1.5 font-semibold text-slate-800">
                                        {getStepHint(stepText, index)}:
                                      </span>
                                      {stepText}
                                    </span>
                                  </li>
                                ))}
                              </ol>
                            ) : null}
                            {example.answer ? (
                              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                                <p className="text-xs font-semibold text-emerald-700">Answer</p>
                                <p className="text-[16px] font-bold text-emerald-800">{example.answer}</p>
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  {lesson.content.practiceQuestions.length > 0 ? (
                    <section className="mt-5">
                      <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-sky-700">
                        <NotebookPen className="h-4 w-4" />
                        Practice Questions
                      </div>
                      <div className="space-y-4">
                        {lesson.content.practiceQuestions.map((question, questionIndex) => (
                          <div key={question.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                            <p className="text-base font-bold leading-snug text-slate-900">
                              {questionIndex + 1}. {question.prompt}
                            </p>
                            {question.choices.length > 0 ? (
                              <div className="mt-3 space-y-2">
                                {question.choices.map((choice) => (
                                  <div
                                    key={choice.id}
                                    className={[
                                      "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[15px] font-medium",
                                      choice.isCorrect
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                        : "border-slate-200 bg-slate-50 text-slate-600",
                                    ].join(" ")}
                                  >
                                    <span
                                      className={[
                                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                                        choice.isCorrect
                                          ? "bg-emerald-600 text-white"
                                          : "bg-white text-slate-500 ring-1 ring-slate-200",
                                      ].join(" ")}
                                      aria-hidden="true"
                                    >
                                      {choice.isCorrect ? "OK" : ""}
                                    </span>
                                    <span>{choice.text}</span>
                                    {choice.isCorrect ? (
                                      <span className="ml-auto text-xs font-semibold text-emerald-700">Correct</span>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}

                  <div className="mt-5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={goToNextStep}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
                    >
                      Skip
                    </button>
                    <button
                      type="button"
                      onClick={goToNextStep}
                      className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
                    >
                      Got it
                    </button>
                  </div>
                </motion.div>
              ) : null}

              {step === "done" ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-white/65 bg-white px-5 py-5"
                >
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CircleCheck className="h-5 w-5" />
                    <p className="text-base font-bold">Lesson complete</p>
                  </div>
                  <p className="mt-2 text-[15px] text-slate-600">
                    Ready to play.
                  </p>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={onCompleteAndContinue}
                      className="rounded-lg bg-emerald-600 px-5 py-3 text-[15px] font-bold text-white"
                    >
                      Continue
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </div>
          </>
        )}
        {step !== "required_video" && step !== "done" ? (
          <div className="mt-2 text-[11px] font-medium text-white/80">Lesson details</div>
        ) : null}
        {step === "required_video" ? (
          <div className="mt-2 text-[11px] font-medium text-white/80">
            Watch full video to continue this lesson.
          </div>
        ) : null}
        {step === "done" ? (
          <div className="mt-2 text-[11px] font-medium text-white/80">
            Completion saved.
          </div>
        ) : null}
      </div>
    </motion.div>
  )
}
