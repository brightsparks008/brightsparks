import type { ImageArithmeticData, ImageArithmeticOperation, ImageChoice } from "@/types/puzzle";

const COMPARISON_CHOICES: ReadonlyArray<{ id: string; text: string }> = [
  { id: "bool-true", text: "True" },
  { id: "bool-false", text: "False" }
];

export function computeImageArithmeticAnswer(
  leftCount: number,
  rightCount: number,
  operation: ImageArithmeticOperation
): number | boolean {
  switch (operation) {
    case "add":
      return leftCount + rightCount;
    case "subtract":
      return leftCount - rightCount;
    case "multiply":
      return leftCount * rightCount;
    case "divide":
      return rightCount === 0 ? NaN : leftCount / rightCount;
    case "greater-than":
      return leftCount > rightCount;
    case "less-than":
      return leftCount < rightCount;
    default:
      return NaN;
  }
}

export function generateImageArithmeticChoices(data: {
  leftCount: number;
  rightCount: number;
  operation: ImageArithmeticOperation;
}): ImageChoice[] {
  const answer = computeImageArithmeticAnswer(data.leftCount, data.rightCount, data.operation);

  if (data.operation === "greater-than" || data.operation === "less-than") {
    return COMPARISON_CHOICES.map((choice) => ({
      id: choice.id,
      text: choice.text,
      isCorrect: choice.text === (answer ? "True" : "False")
    }));
  }

  const correctValue = Number(answer);
  const distractorOffsets = [1, -1, 2, -2, 3, -3];

  const baseCandidates = [
    correctValue,
    data.leftCount,
    data.rightCount,
    data.leftCount + data.rightCount,
    data.leftCount * data.rightCount,
    Math.abs(data.leftCount - data.rightCount),
    ...distractorOffsets.map((offset) => correctValue + offset)
  ];

  const uniqueCandidates = [...new Set(baseCandidates)]
    .filter((value) => Number.isInteger(value))
    .filter((value) => Number.isFinite(value))
    .filter((value) => value >= 0);

  const distractors = uniqueCandidates.filter((value) => value !== correctValue).slice(0, 3);
  const choices = [correctValue, ...distractors];
  const insertedAt = normalizedInsertIndex(data.leftCount, data.rightCount, data.operation, choices.length);
  const ordered = insertAt(choices.filter((value) => value !== correctValue), correctValue, insertedAt);

  return ordered.map((value, index) => ({
    id: `arith-choice-${index + 1}`,
    text: String(value),
    isCorrect: value === correctValue
  }));
}

export function withGeneratedImageArithmeticChoices(
  data: Omit<ImageArithmeticData, "choices">
): ImageArithmeticData {
  return {
    ...data,
    choices: generateImageArithmeticChoices(data)
  };
}

function normalizedInsertIndex(leftCount: number, rightCount: number, operation: string, length: number) {
  const seed = `${leftCount}:${rightCount}:${operation}`;
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) | 0;
  }
  return Math.abs(hash) % Math.max(1, length);
}

function insertAt(values: number[], target: number, index: number) {
  const before = values.slice(0, index);
  const after = values.slice(index);
  return [...before, target, ...after];
}
