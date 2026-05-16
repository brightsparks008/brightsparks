"use client";

import { useState } from "react";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { createMemoryPair } from "@/lib/validators/puzzle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";
import { type MatchCardValue, type MemoryMatchData, type MemoryPair } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  PairBadge,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";

type MemoryMatchEditorProps = {
  value: MemoryMatchData;
  onChange: (next: MemoryMatchData) => void;
  disabled?: boolean;
};

export function MemoryMatchEditor({ value, onChange, disabled = false }: MemoryMatchEditorProps) {
  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🃏"
        title="Build Matching Pairs"
        description="Choose text or image for each pair. The card will be duplicated to create a matching pair."
        accent="violet"
      />

      <EditorCard className="flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-700">
          <input
            type="checkbox"
            checked={value.shuffleCards}
            onChange={(event) => onChange({ ...value, shuffleCards: event.target.checked })}
            disabled={disabled}
            className="rounded"
          />
          Shuffle card order for learners
        </label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          className={addButtonClass()}
          onClick={() => onChange({ ...value, pairs: [...value.pairs, createMemoryPair()] })}
        >
          <Plus className="size-4" />
          Add Pair
        </Button>
      </EditorCard>

      <div className="space-y-3">
        {value.pairs.map((pair, index) => (
          <article key={pair.id} className="space-y-3 rounded-xl border-2 border-zinc-100 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PairBadge number={index + 1} />
                <p className="text-sm font-semibold text-zinc-800">Pair {index + 1}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={disabled || value.pairs.length <= 2}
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
            </div>
            <div className="grid gap-3">
              <PairSide
                title="Card Content"
                value={pair.left}
                disabled={disabled}
                onChange={(nextValue) =>
                  onChange({
                    ...value,
                    pairs: value.pairs.map((item) =>
                      item.id === pair.id ? { ...item, left: nextValue, right: nextValue } : item
                    )
                  })
                }
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function PairSide({
  title,
  value,
  onChange,
  disabled
}: {
  title: string;
  value: MatchCardValue;
  onChange: (next: MatchCardValue) => void;
  disabled: boolean;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isImage = value.mode === "image";
  const isUrl = isImage && value.value.startsWith("http");

  return (
    <div className="space-y-2 rounded-xl border-2 border-violet-100 bg-violet-50/30 p-3">
      <p className="text-xs font-semibold text-violet-700">{title}</p>
      <select
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs disabled:opacity-50"
        value={value.mode}
        disabled={disabled}
        onChange={(event) =>
          onChange({ ...value, mode: event.target.value as MatchCardValue["mode"] })
        }
      >
        <option value="text">Text</option>
        <option value="image">Image</option>
      </select>
      <div className="flex gap-2">
        {!isImage && (
          <Input
            value={value.value}
            onChange={(event) => onChange({ ...value, value: event.target.value })}
            placeholder="Enter text"
            disabled={disabled}
            className="flex-1"
          />
        )}
        {isImage && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => setPickerOpen(true)}
            className="w-full gap-1.5"
          >
            <ImageIcon className="size-4" />
            {value.value ? "Change Image" : "Browse Image"}
          </Button>
        )}
      </div>
      {isUrl && (
        <div className="mt-1 h-14 w-14 overflow-hidden rounded-xl border-2 border-violet-100 shadow-sm">
          <img src={value.value} alt="Preview" className="h-full w-full object-cover" />
        </div>
      )}

      <ImagePickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(url) => {
          onChange({ ...value, value: url });
        }}
      />
    </div>
  );
}

export function normalizeMemoryPairs(pairs: MemoryPair[]) {
  return pairs.map((pair) => ({
    ...pair,
    left: { ...pair.left },
    right: { ...pair.left }
  }));
}
