"use client";

import { ImageMultiChoiceEditor } from "./image-multi-choice-editor";
import { MemoryMatchEditor } from "./memory-match-editor";
import { PatternPuzzleEditor } from "./pattern-puzzle-editor";
import { WordPairMatchingEditor } from "./word-pair-matching-editor";
import { WordScrambleEditor } from "./word-scramble-editor";
import { WordSearchEditor } from "./word-search-editor";
import { WordToPictureMatchingEditor } from "./word-to-picture-matching-editor";
import { PictureToPictureMatchingEditor } from "./picture-to-picture-matching-editor";
import { ImageCounterEditor } from "./image-counter-editor";
import { ImageArithmeticEditor } from "./image-arithmetic-editor";
import { type PuzzleDraft } from "@/types/puzzle";

type PuzzleEditorPanelProps = {
  draft: PuzzleDraft;
  onChange: (next: PuzzleDraft) => void;
  disabled?: boolean;
};

export function PuzzleEditorPanel({ draft, onChange, disabled = false }: PuzzleEditorPanelProps) {
  switch (draft.type) {
    case "image-multichoice":
      return (
        <ImageMultiChoiceEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "memory-match":
      return (
        <MemoryMatchEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "pattern-puzzle":
      return (
        <PatternPuzzleEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "word-pair-matching":
      return (
        <WordPairMatchingEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "word-scramble":
      return (
        <WordScrambleEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "word-search":
      return (
        <WordSearchEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "word-to-picture-matching":
      return (
        <WordToPictureMatchingEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "picture-to-picture-matching":
      return (
        <PictureToPictureMatchingEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "image-counter":
      return (
        <ImageCounterEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );

    case "image-arithmetic":
      return (
        <ImageArithmeticEditor
          value={draft.data}
          onChange={(next) => onChange({ ...draft, data: next })}
          disabled={disabled}
        />
      );
  }
}
