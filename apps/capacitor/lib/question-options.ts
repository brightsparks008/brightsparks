import type { AnswerOption, Question } from "@/types/game-types"

export function getQuestionAnswerOptions(question: Question): AnswerOption[] {
  const sourceOptions = question.answerOptions.length > 0 ? question.answerOptions : [question.correctAnswer, question.wrongAnswer]
  const dedupedOptions = Array.from(new Set(sourceOptions))

  if (!dedupedOptions.includes(question.correctAnswer)) {
    dedupedOptions.unshift(question.correctAnswer)
  }

  const clampedOptions = dedupedOptions.slice(0, 2)
  if (!clampedOptions.includes(question.correctAnswer)) {
    clampedOptions[0] = question.correctAnswer
  }

  if (clampedOptions.length === 1) {
    const fallbackOption = question.wrongAnswer === question.correctAnswer ? question.correctAnswer + 1 : question.wrongAnswer
    clampedOptions.push(fallbackOption)
  }

  return clampedOptions.map((value) => ({
    value,
    isCorrect: value === question.correctAnswer,
  }))
}
