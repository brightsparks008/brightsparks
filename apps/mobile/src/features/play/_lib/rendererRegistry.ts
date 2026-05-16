import type { KnownPuzzleType } from "./types";

const COMPLETION_REQUIRED_TYPES: ReadonlySet<string> = new Set<KnownPuzzleType>([
  "memory-match",
  "word-pair-matching",
  "word-scramble",
  "word-search",
  "word-to-picture-matching"
]);

export function isCompletionRequiredType(type: string): boolean {
  return COMPLETION_REQUIRED_TYPES.has(type);
}

export function isImageMultiChoiceType(type: string): boolean {
  return type === "image-multichoice";
}

