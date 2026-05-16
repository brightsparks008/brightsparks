"use client";

import { useState } from "react";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";
import { type WordToPictureMatchingData } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  PairBadge,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";
import { NarrationSettingsEditor } from "./narration-settings-editor";

type WordToPictureMatchingEditorProps = {
  value: WordToPictureMatchingData;
  onChange: (next: WordToPictureMatchingData) => void;
  disabled?: boolean;
};

export function WordToPictureMatchingEditor({
  value,
  onChange,
  disabled = false
}: WordToPictureMatchingEditorProps) {
  const [activePairId, setActivePairId] = useState<string | null>(null);

  const pairClipKeys = value.pairs.map((pair, index) => ({
    key: `choice:${pair.id}`,
    label: `Pair ${index + 1}: ${pair.word.trim() || `Word ${index + 1}`}`,
  }));

  const applyPairs = (pairs: WordToPictureMatchingData["pairs"]) => {
    onChange({
      ...value,
      pairs,
      narrationClipByKey: pruneChoiceNarrationClipMap(pairs, value.narrationClipByKey),
    });
  };

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="??"
        title="Add Word & Picture Pairs"
        description="Use 2 to 6 pairs. Each row is one correct word-to-picture match."
        accent="amber"
      />

      <EditorCard className="border-amber-200/70 bg-amber-50/60">
        <p className="text-sm font-semibold text-amber-900">How this puzzle works</p>
        <p className="mt-1 text-xs text-amber-800">
          Every row below is a correct pair. During play, words and pictures are shuffled, and the learner matches
          each word to its paired image.
        </p>
      </EditorCard>

      <div className="space-y-2">
        <Label htmlFor="wtp-instruction">Instruction</Label>
        <Textarea
          id="wtp-instruction"
          rows={2}
          value={value.instruction}
          onChange={(event) => onChange({ ...value, instruction: event.target.value })}
          placeholder="Match each word with its correct picture."
          disabled={disabled}
        />
      </div>

      <EditorCard className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-zinc-800">Correct Pairs ({value.pairs.length}/6)</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || value.pairs.length >= 6}
            className={addButtonClass()}
            onClick={() =>
              applyPairs([
                ...value.pairs,
                {
                  id: `wwp-${Math.random().toString(36).slice(2, 8)}`,
                  word: "",
                  imageUrl: "",
                }
              ])
            }
          >
            <Plus className="size-4" />
            Add Pair
          </Button>
        </div>
        <div className="space-y-3">
          {value.pairs.map((pair, index) => (
            <article
              key={pair.id}
              className="rounded-xl border-2 border-zinc-100 bg-zinc-50/40 p-3"
            >
              <div className="mb-2 flex items-center gap-2">
                <PairBadge number={index + 1} />
                <span className="text-xs font-semibold text-zinc-700">Correct Pair {index + 1}</span>
                <code className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700">
                  id: {pair.id}
                </code>
              </div>
              <div className="grid gap-2 md:grid-cols-[1fr_2fr_auto] md:items-start">
                <div className="space-y-1">
                  <Label className="text-xs text-zinc-500">Word</Label>
                  <Input
                    value={pair.word}
                    onChange={(event) =>
                      applyPairs(
                        value.pairs.map((item) =>
                          item.id === pair.id ? { ...item, word: event.target.value } : item
                        ),
                      )
                    }
                    placeholder={`Word ${index + 1}`}
                    disabled={disabled}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-zinc-500">Image</Label>
                  <div className="flex gap-2">
                    <Input
                      value={pair.imageUrl}
                      onChange={(event) =>
                        applyPairs(
                          value.pairs.map((item) =>
                            item.id === pair.id ? { ...item, imageUrl: event.target.value } : item
                          ),
                        )
                      }
                      placeholder={`https://...`}
                      disabled={disabled}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled}
                      onClick={() => setActivePairId(pair.id)}
                      className={addButtonClass("shrink-0 gap-1.5")}
                    >
                      <ImageIcon className="size-4" />
                      Browse
                    </Button>
                  </div>
                  {pair.imageUrl && pair.imageUrl.startsWith("http") && (
                    <div className="mt-1.5 h-16 w-16 overflow-hidden rounded-xl border-2 border-amber-100 shadow-sm">
                      <img src={pair.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                    </div>
                  )}
                  <p className="text-[11px] text-zinc-500">
                    Correct match: {pair.word || `Word ${index + 1}`} to this image.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className={deleteButtonClass("self-start mt-6")}
                  disabled={disabled || value.pairs.length <= 2}
                  onClick={() => applyPairs(value.pairs.filter((item) => item.id !== pair.id))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      </EditorCard>

      <ImagePickerModal
        open={activePairId !== null}
        onOpenChange={(open) => {
          if (!open) setActivePairId(null);
        }}
        onSelect={(url) => {
          if (activePairId) {
            applyPairs(
              value.pairs.map((item) =>
                item.id === activePairId ? { ...item, imageUrl: url } : item
              ),
            );
          }
          setActivePairId(null);
        }}
      />

      <NarrationSettingsEditor
        value={value}
        onChange={onChange}
        disabled={disabled}
        defaultAutoCount={1}
        extraClipKeys={pairClipKeys}
      />
    </section>
  );
}

function pruneChoiceNarrationClipMap(
  pairs: WordToPictureMatchingData["pairs"],
  clipMap: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (!clipMap) {
    return undefined;
  }
  const allowedChoiceKeys = new Set(pairs.map((pair) => `choice:${pair.id}`));
  const entries = Object.entries(clipMap).filter(([rawKey, rawValue]) => {
    const key = rawKey.trim();
    const value = rawValue.trim();
    if (!key || !value) {
      return false;
    }
    if (!key.startsWith("choice:")) {
      return true;
    }
    return allowedChoiceKeys.has(key);
  });
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}
