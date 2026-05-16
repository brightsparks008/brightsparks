"use client";

import { ImageMultiChoicePreview } from "@/components/puzzle-previews/image-multi-choice-preview";
import { MemoryMatchPreview } from "@/components/puzzle-previews/memory-match-preview";
import { PatternPuzzlePreview } from "@/components/puzzle-previews/pattern-puzzle-preview";
import { WordPairMatchingPreview } from "@/components/puzzle-previews/word-pair-matching-preview";
import { WordScramblePreview } from "@/components/puzzle-previews/word-scramble-preview";
import { WordSearchPreview } from "@/components/puzzle-previews/word-search-preview";
import { WordToPictureMatchingPreview } from "@/components/puzzle-previews/word-to-picture-matching-preview";
import { PictureToPictureMatchingPreview } from "@/components/puzzle-previews/picture-to-picture-matching-preview";
import { ImageCounterPreview } from "@/components/puzzle-previews/image-counter-preview";
import { ImageArithmeticPreview } from "@/components/puzzle-previews/image-arithmetic-preview";
import { type PuzzleDraft } from "@/types/puzzle";

type PuzzlePreviewPanelProps = {
  draft: PuzzleDraft;
};

export function PuzzlePreviewPanel({ draft }: PuzzlePreviewPanelProps) {
  if (draft.type === "image-multichoice") {
    return <ImageMultiChoicePreview data={draft.data} />;
  }
  if (draft.type === "memory-match") {
    return <MemoryMatchPreview data={draft.data} />;
  }
  if (draft.type === "pattern-puzzle") {
    return <PatternPuzzlePreview data={draft.data} />;
  }
  if (draft.type === "word-pair-matching") {
    return <WordPairMatchingPreview data={draft.data} />;
  }
  if (draft.type === "word-scramble") {
    return <WordScramblePreview data={draft.data} />;
  }
  if (draft.type === "word-search") {
    return <WordSearchPreview data={draft.data} />;
  }
  if (draft.type === "word-to-picture-matching") {
    return <WordToPictureMatchingPreview data={draft.data} />;
  }
  if (draft.type === "picture-to-picture-matching") {
    return <PictureToPictureMatchingPreview data={draft.data} />;
  }
  if (draft.type === "image-counter") {
    return <ImageCounterPreview data={draft.data} />;
  }
  return <ImageArithmeticPreview data={draft.data} />;
}
