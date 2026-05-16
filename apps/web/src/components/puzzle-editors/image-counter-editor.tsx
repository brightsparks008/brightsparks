"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";
import { type ImageCounterData } from "@/types/puzzle";
import { EditorSectionHeader, EditorCard, addButtonClass } from "./editor-shell";
import { NarrationSettingsEditor } from "./narration-settings-editor";

type ImageCounterEditorProps = {
  value: ImageCounterData;
  onChange: (next: ImageCounterData) => void;
  disabled?: boolean;
};

export function ImageCounterEditor({ value, onChange, disabled = false }: ImageCounterEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isUrl = value.image.startsWith("http");

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🔢"
        title="Setup Image Counter"
        description="Provide an image or emoji and the number of times it should appear."
        accent="emerald"
      />

      <EditorCard className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="counter-instruction">Instruction</Label>
          <Textarea
            id="counter-instruction"
            rows={2}
            value={value.instruction}
            onChange={(event) => onChange({ ...value, instruction: event.target.value })}
            placeholder="How many apples are there?"
            disabled={disabled}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="counter-image">Image or Emoji</Label>
            <div className="flex gap-2">
              <Input
                id="counter-image"
                value={value.image}
                onChange={(event) => onChange({ ...value, image: event.target.value })}
                placeholder="🍎 or https://..."
                disabled={disabled}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => setPickerOpen(true)}
                className={addButtonClass("shrink-0 gap-1.5")}
              >
                <ImageIcon className="size-4" />
                Browse
              </Button>
            </div>
            <p className="text-xs text-zinc-500">Can be an emoji or image URL.</p>
            {isUrl && (
              <div className="mt-1.5 h-16 w-16 overflow-hidden rounded-xl border-2 border-emerald-100 shadow-sm">
                <img src={value.image} alt="Preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="counter-count">Count (Correct Answer)</Label>
            <Input
              id="counter-count"
              type="number"
              min={1}
              max={20}
              step={1}
              value={value.count}
              onChange={(event) => onChange({ ...value, count: parseInt(event.target.value) || 1 })}
              disabled={disabled}
            />
            <p className="text-xs text-zinc-500">Between 1 and 20.</p>
          </div>
        </div>
      </EditorCard>

      <NarrationSettingsEditor
        value={value}
        onChange={onChange}
        disabled={disabled}
        defaultAutoCount={value.count}
      />

      <ImagePickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(url) => {
          onChange({ ...value, image: url });
        }}
      />
    </section>
  );
}
