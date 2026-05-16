"use client";

import { ArrowDown, ArrowUp, Plus, WandSparkles, Trash2 } from "lucide-react";
import { patternHint, suggestPatternChoices } from "@/lib/validators/puzzle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type PatternPuzzleData } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  CorrectChoicePill,
  MissingChoicePill,
  EditorInfoBox,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";

type PatternPuzzleEditorProps = {
  value: PatternPuzzleData;
  onChange: (next: PatternPuzzleData) => void;
  disabled?: boolean;
};

export function PatternPuzzleEditor({ value, onChange, disabled = false }: PatternPuzzleEditorProps) {
  const hint = patternHint(value);

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🔢"
        title="Define Pattern Sequence"
        description="Build the sequence in order, then mark which position should appear as a question mark."
        accent="orange"
      />

      <EditorCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-zinc-800">Sequence Builder</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className={addButtonClass()}
            onClick={() => onChange({ ...value, sequence: [...value.sequence, ""], missingIndex: value.sequence.length })}
          >
            <Plus className="size-4" />
            Add Item
          </Button>
        </div>
        <div className="space-y-2">
          {value.sequence.map((part, index) => (
            <article key={`part-${index}`} className="grid gap-2 rounded-xl border-2 border-zinc-100 bg-zinc-50/50 p-2.5 md:grid-cols-[1fr_auto_auto_auto_auto] md:items-center">
              <Input
                value={part}
                onChange={(event) =>
                  onChange({
                    ...value,
                    sequence: value.sequence.map((item, itemIndex) =>
                      itemIndex === index ? event.target.value : item
                    )
                  })
                }
                placeholder={`Value ${index + 1}`}
                disabled={disabled}
              />
              <MissingChoicePill
                checked={value.missingIndex === index}
                onChange={() => onChange({ ...value, missingIndex: index })}
                disabled={disabled}
                name="pattern-missing-index"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled || index === 0}
                onClick={() => onChange({ ...value, sequence: move(value.sequence, index, index - 1), missingIndex: remapIndex(value.missingIndex, index, index - 1) })}
              >
                <ArrowUp className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled || index === value.sequence.length - 1}
                onClick={() => onChange({ ...value, sequence: move(value.sequence, index, index + 1), missingIndex: remapIndex(value.missingIndex, index, index + 1) })}
              >
                <ArrowDown className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled || value.sequence.length <= 3}
                className={deleteButtonClass()}
                onClick={() => onChange(removeSequenceIndex(value, index))}
              >
                <Trash2 className="size-4" />
              </Button>
            </article>
          ))}
        </div>
      </EditorCard>

      <EditorCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-zinc-800">Answer Choices</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className={addButtonClass()}
            onClick={() => onChange(suggestPatternChoices(value))}
          >
            <WandSparkles className="size-4" />
            Auto-Suggest
          </Button>
        </div>
        <div className="space-y-2">
          {value.choices.map((choice, index) => (
            <article key={`choice-${index}`} className="grid gap-2 rounded-xl border-2 border-zinc-100 p-2.5 transition-colors sm:grid-cols-[auto_1fr_auto] sm:items-center" style={value.correctChoice === choice ? { borderColor: '#6ee7b7', backgroundColor: 'rgba(236,253,245,0.6)' } : {}}>
              <CorrectChoicePill
                checked={value.correctChoice === choice}
                onChange={() => onChange({ ...value, correctChoice: choice })}
                disabled={disabled}
                name="pattern-correct-choice"
              />
              <Input
                value={choice}
                onChange={(event) => {
                  const nextChoices = value.choices.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item
                  );
                  onChange({
                    ...value,
                    choices: nextChoices,
                    correctChoice: value.correctChoice === choice ? event.target.value : value.correctChoice
                  });
                }}
                placeholder={`Choice ${index + 1}`}
                disabled={disabled}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled || value.choices.length <= 2}
                className={deleteButtonClass()}
                onClick={() => {
                  const nextChoices = value.choices.filter((_, itemIndex) => itemIndex !== index);
                  onChange({
                    ...value,
                    choices: nextChoices,
                    correctChoice:
                      value.correctChoice === choice ? nextChoices[0] ?? "" : value.correctChoice
                  });
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </article>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          className={addButtonClass()}
          onClick={() => onChange({ ...value, choices: [...value.choices, ""] })}
        >
          <Plus className="size-4" />
          Add Choice
        </Button>
      </EditorCard>

      <EditorInfoBox>
        {hint ?? "Tip: numeric sequences support auto-detection for arithmetic/geometric patterns."}
      </EditorInfoBox>
    </section>
  );
}

function move(items: string[], from: number, to: number) {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved ?? "");
  return next;
}

function remapIndex(currentIndex: number, from: number, to: number) {
  if (currentIndex === from) {
    return to;
  }
  if (from < to && currentIndex > from && currentIndex <= to) {
    return currentIndex - 1;
  }
  if (to < from && currentIndex >= to && currentIndex < from) {
    return currentIndex + 1;
  }
  return currentIndex;
}

function removeSequenceIndex(value: PatternPuzzleData, index: number): PatternPuzzleData {
  const nextSequence = value.sequence.filter((_, itemIndex) => itemIndex !== index);
  const nextMissing =
    value.missingIndex === index
      ? Math.max(0, Math.min(index, nextSequence.length - 1))
      : value.missingIndex > index
        ? value.missingIndex - 1
        : value.missingIndex;

  return {
    ...value,
    sequence: nextSequence,
    missingIndex: nextMissing
  };
}

