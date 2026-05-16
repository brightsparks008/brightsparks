"use client";

import { useMemo, useState } from "react";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmojiPickerButton } from "@/components/ui/emoji-picker-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";
import {
  withGeneratedImageArithmeticChoices,
  computeImageArithmeticAnswer
} from "@/lib/validators/image-arithmetic";
import { type ImageArithmeticData, type ImageArithmeticOperation } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  EditorInfoBox,
  addButtonClass,
} from "./editor-shell";
import { NarrationSettingsEditor } from "./narration-settings-editor";

type ImageArithmeticEditorProps = {
  value: ImageArithmeticData;
  onChange: (next: ImageArithmeticData) => void;
  disabled?: boolean;
};

const OPERATION_OPTIONS: Array<{ value: ImageArithmeticOperation; label: string; symbol: string }> = [
  { value: "add", label: "Add", symbol: "+" },
  { value: "subtract", label: "Subtract", symbol: "-" },
  { value: "multiply", label: "Multiply", symbol: "×" },
  { value: "divide", label: "Divide", symbol: "÷" },
  { value: "greater-than", label: "Greater Than", symbol: ">" },
  { value: "less-than", label: "Less Than", symbol: "<" }
];

export function ImageArithmeticEditor({
  value,
  onChange,
  disabled = false
}: ImageArithmeticEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const isUrl = value.image.startsWith("http://") || value.image.startsWith("https://");
  const operation = OPERATION_OPTIONS.find((item) => item.value === value.operation) ?? OPERATION_OPTIONS[0]!;

  const resolvedChoices = useMemo(
    () =>
      withGeneratedImageArithmeticChoices({
        instruction: value.instruction,
        image: value.image,
        leftCount: Math.max(1, Math.floor(value.leftCount || 1)),
        rightCount: Math.max(1, Math.floor(value.rightCount || 1)),
        operation: value.operation
      }).choices,
    [value.image, value.instruction, value.leftCount, value.operation, value.rightCount]
  );

  const computedAnswer = computeImageArithmeticAnswer(value.leftCount, value.rightCount, value.operation);

  const pushChange = (
    patch: Partial<Omit<ImageArithmeticData, "choices">>
  ) => {
    onChange(
      withGeneratedImageArithmeticChoices({
        instruction: patch.instruction ?? value.instruction,
        image: patch.image ?? value.image,
        leftCount: patch.leftCount ?? value.leftCount,
        rightCount: patch.rightCount ?? value.rightCount,
        operation: patch.operation ?? value.operation
      })
    );
  };

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="➕"
        title="Setup Image Arithmetic"
        description="Define visual counts and operation. Choices are auto-generated and saved with the puzzle."
        accent="violet"
      />

      <EditorCard className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="image-arithmetic-instruction">Instruction</Label>
          <Textarea
            id="image-arithmetic-instruction"
            rows={2}
            value={value.instruction}
            onChange={(event) => pushChange({ instruction: event.target.value })}
            placeholder="How many apples are there in total?"
            disabled={disabled}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="image-arithmetic-image">Shared Visual (Emoji or Image URL)</Label>
          <div className="flex gap-2">
            <Input
              id="image-arithmetic-image"
              value={value.image}
              onChange={(event) => pushChange({ image: event.target.value })}
              placeholder="apple or https://..."
              disabled={disabled}
              className="flex-1"
            />
            <EmojiPickerButton
              disabled={disabled}
              onSelect={(emoji) => {
                pushChange({ image: emoji });
              }}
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
          {value.image ? (
            isUrl ? (
              <div className="mt-1 h-16 w-16 overflow-hidden rounded-xl border-2 border-violet-100 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={value.image} alt="Visual preview" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className="mt-1 inline-flex h-16 min-w-16 items-center justify-center rounded-xl border-2 border-violet-100 bg-violet-50 px-3 text-3xl shadow-sm">
                {value.image}
              </div>
            )
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="image-arithmetic-left">Left Count</Label>
            <Input
              id="image-arithmetic-left"
              type="number"
              min={1}
              step={1}
              value={value.leftCount}
              onChange={(event) => pushChange({ leftCount: Math.max(1, parseInt(event.target.value, 10) || 1) })}
              disabled={disabled}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image-arithmetic-operation">Operation</Label>
            <select
              id="image-arithmetic-operation"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
              value={value.operation}
              onChange={(event) => pushChange({ operation: event.target.value as ImageArithmeticOperation })}
              disabled={disabled}
            >
              {OPERATION_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.symbol} {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="image-arithmetic-right">Right Count</Label>
            <Input
              id="image-arithmetic-right"
              type="number"
              min={1}
              step={1}
              value={value.rightCount}
              onChange={(event) => pushChange({ rightCount: Math.max(1, parseInt(event.target.value, 10) || 1) })}
              disabled={disabled}
            />
          </div>
        </div>

        <EditorInfoBox>
          <span className="font-semibold">{operation.symbol} {operation.label}</span>
          {" — Expected answer: "}
          <span className="font-bold text-amber-800">{String(computedAnswer)}</span>
        </EditorInfoBox>
      </EditorCard>

      <NarrationSettingsEditor
        value={value}
        onChange={onChange}
        disabled={disabled}
        defaultAutoCount={value.leftCount}
      />

      <EditorCard className="space-y-3">
        <h5 className="text-sm font-semibold text-zinc-800">Auto-generated Choices <span className="ml-1 text-xs font-normal text-zinc-400">(read-only)</span></h5>
        <div className="grid gap-2 sm:grid-cols-2">
          {resolvedChoices.map((choice) => (
            <div
              key={choice.id}
              className={`rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors ${
                choice.isCorrect
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                  : "border-zinc-100 bg-zinc-50 text-zinc-600"
              }`}
            >
              {choice.text}
              {choice.isCorrect ? <span className="ml-2 text-xs font-bold">✓ Correct</span> : ""}
            </div>
          ))}
        </div>
      </EditorCard>

      <ImagePickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(url) => {
          pushChange({ image: url });
        }}
      />
    </section>
  );
}
