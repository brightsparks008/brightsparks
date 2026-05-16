"use client";

import { Plus, Trash2 } from "lucide-react";
import { createWordPair } from "@/lib/validators/puzzle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type WordPairMatchingData } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  PairBadge,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";

type WordPairMatchingEditorProps = {
  value: WordPairMatchingData;
  onChange: (next: WordPairMatchingData) => void;
  disabled?: boolean;
};

export function WordPairMatchingEditor({
  value,
  onChange,
  disabled = false
}: WordPairMatchingEditorProps) {
  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🔗"
        title="Add Matching Terms"
        description="Use 3 to 8 pairs. Keep words concise and grade-appropriate."
        accent="emerald"
      />

      <div className="space-y-2">
        <Label htmlFor="word-pair-instruction">Instruction</Label>
        <Textarea
          id="word-pair-instruction"
          rows={2}
          value={value.instruction}
          onChange={(event) => onChange({ ...value, instruction: event.target.value })}
          placeholder="Match each value word with its meaning."
          disabled={disabled}
        />
      </div>

      <EditorCard className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-zinc-800">Pairs ({value.pairs.length}/8)</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || value.pairs.length >= 8}
            className={addButtonClass()}
            onClick={() => onChange({ ...value, pairs: [...value.pairs, createWordPair()] })}
          >
            <Plus className="size-4" />
            Add Pair
          </Button>
        </div>
        <div className="space-y-2">
          {value.pairs.map((pair, index) => (
            <article key={pair.id} className="grid gap-2 rounded-xl border-2 border-zinc-100 bg-zinc-50/40 p-2.5 md:grid-cols-[auto_1fr_1fr_auto] md:items-center">
              <PairBadge number={index + 1} />
              <Input
                value={pair.left}
                onChange={(event) =>
                  onChange({
                    ...value,
                    pairs: value.pairs.map((item) =>
                      item.id === pair.id ? { ...item, left: event.target.value } : item
                    )
                  })
                }
                placeholder={`Left ${index + 1}`}
                disabled={disabled}
              />
              <Input
                value={pair.right}
                onChange={(event) =>
                  onChange({
                    ...value,
                    pairs: value.pairs.map((item) =>
                      item.id === pair.id ? { ...item, right: event.target.value } : item
                    )
                  })
                }
                placeholder={`Right ${index + 1}`}
                disabled={disabled}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled || value.pairs.length <= 3}
                className={deleteButtonClass()}
                onClick={() =>
                  onChange({
                    ...value,
                    pairs: value.pairs.filter((item) => item.id !== pair.id)
                  })
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </article>
          ))}
        </div>
      </EditorCard>
    </section>
  );
}

