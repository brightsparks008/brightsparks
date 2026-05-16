"use client";

import { useState } from "react";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";
import { createPictureToPicturePair } from "@/lib/validators/puzzle";
import { type PictureToPictureMatchingData } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  PairBadge,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";
import { NarrationSettingsEditor } from "./narration-settings-editor";

type PictureToPictureMatchingEditorProps = {
  value: PictureToPictureMatchingData;
  onChange: (next: PictureToPictureMatchingData) => void;
  disabled?: boolean;
};

type ActivePicker = {
  pairId: string;
  side: "source" | "target";
} | null;

export function PictureToPictureMatchingEditor({
  value,
  onChange,
  disabled = false
}: PictureToPictureMatchingEditorProps) {
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);

  const pairClipKeys = value.pairs.map((pair, index) => ({
    key: `choice:${pair.id}`,
    label: `Pair ${index + 1}: target image tap`,
  }));

  const applyPairs = (pairs: PictureToPictureMatchingData["pairs"]) => {
    onChange({
      ...value,
      pairs,
      narrationClipByKey: pruneChoiceNarrationClipMap(pairs, value.narrationClipByKey),
    });
  };

  const updatePair = (pairId: string, updates: Partial<PictureToPictureMatchingData["pairs"][number]>) => {
    applyPairs(value.pairs.map((pair) => (pair.id === pairId ? { ...pair, ...updates } : pair)));
  };

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="IMG"
        title="Add Image Pairings"
        description="Use 1 to 8 pairs. Match each source image to its target image."
        accent="rose"
      />

      <div className="space-y-2">
        <Label htmlFor="ptp-instruction">Instruction</Label>
        <Textarea
          id="ptp-instruction"
          rows={2}
          value={value.instruction}
          onChange={(event) => onChange({ ...value, instruction: event.target.value })}
          placeholder="Match each source image with the correct target image."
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
            onClick={() => applyPairs([...value.pairs, createPictureToPicturePair()])}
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
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PairBadge number={index + 1} />
                  <span className="text-xs font-semibold text-zinc-700">Pair {index + 1}</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={disabled || value.pairs.length <= 1}
                  className={deleteButtonClass()}
                  onClick={() => applyPairs(value.pairs.filter((item) => item.id !== pair.id))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-rose-600">Source Image</Label>
                  <div className="flex gap-2">
                    <Input
                      value={pair.sourceImageUrl}
                      onChange={(event) =>
                        updatePair(pair.id, {
                          sourceImageUrl: event.target.value
                        })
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
                      onClick={() => setActivePicker({ pairId: pair.id, side: "source" })}
                      className={addButtonClass("shrink-0 gap-1.5")}
                    >
                      <ImageIcon className="size-4" />
                      Browse
                    </Button>
                  </div>
                  {pair.sourceImageUrl && pair.sourceImageUrl.startsWith("http") ? (
                    <div className="mt-1.5 h-16 w-16 overflow-hidden rounded-xl border-2 border-rose-100 shadow-sm">
                      <img
                        src={pair.sourceImageUrl}
                        alt="Source preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-semibold text-sky-600">Target Image</Label>
                  <div className="flex gap-2">
                    <Input
                      value={pair.targetImageUrl}
                      onChange={(event) =>
                        updatePair(pair.id, {
                          targetImageUrl: event.target.value
                        })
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
                      onClick={() => setActivePicker({ pairId: pair.id, side: "target" })}
                      className={addButtonClass("shrink-0 gap-1.5")}
                    >
                      <ImageIcon className="size-4" />
                      Browse
                    </Button>
                  </div>
                  {pair.targetImageUrl && pair.targetImageUrl.startsWith("http") ? (
                    <div className="mt-1.5 h-16 w-16 overflow-hidden rounded-xl border-2 border-sky-100 shadow-sm">
                      <img
                        src={pair.targetImageUrl}
                        alt="Target preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </EditorCard>

      <ImagePickerModal
        open={activePicker !== null}
        onOpenChange={(open) => {
          if (!open) setActivePicker(null);
        }}
        onSelect={(url) => {
          if (!activePicker) {
            return;
          }
          updatePair(activePicker.pairId, {
            [activePicker.side === "source" ? "sourceImageUrl" : "targetImageUrl"]: url
          });
          setActivePicker(null);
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
  pairs: PictureToPictureMatchingData["pairs"],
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
