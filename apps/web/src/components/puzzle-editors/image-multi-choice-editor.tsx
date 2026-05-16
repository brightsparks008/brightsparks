"use client";

import { useMemo, useRef, useState } from "react";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmojiPickerButton } from "@/components/ui/emoji-picker-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";
import { cn } from "@/lib/utils";
import { type ImageChoice, type ImageMultiChoiceData } from "@/types/puzzle";
import {
  EditorSectionHeader,
  EditorCard,
  CorrectChoicePill,
  addButtonClass,
  deleteButtonClass,
} from "./editor-shell";
import { NarrationSettingsEditor } from "./narration-settings-editor";

type ImageMultiChoiceEditorProps = {
  value: ImageMultiChoiceData;
  onChange: (next: ImageMultiChoiceData) => void;
  disabled?: boolean;
};

export function ImageMultiChoiceEditor({
  value,
  onChange,
  disabled = false
}: ImageMultiChoiceEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const questionInputRef = useRef<HTMLInputElement | null>(null);
  const promptVisualInputRef = useRef<HTMLInputElement | null>(null);
  const [manualVisualMode, setManualVisualMode] = useState<"image" | "emoji" | null>(null);
  const visualMode = isLikelyUrl(value.imageUrl)
    ? "image"
    : value.imageUrl
      ? "emoji"
      : (manualVisualMode ?? "image");
  const isImageMode = useMemo(() => visualMode === "image", [visualMode]);
  const emojiGraphemes = useMemo(() => splitGraphemes(value.imageUrl), [value.imageUrl]);
  const hasSingleEmoji = emojiGraphemes.length <= 1;

  return (
    <section className="space-y-5">
      <EditorSectionHeader
        icon="🖼️"
        title="Question & Answers"
        description="Keep it simple and child-friendly. Pick exactly one correct answer."
        accent="sky"
      />

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="imc-question">Question</Label>
          <div className="flex items-center gap-2">
            <Input
              id="imc-question"
              ref={questionInputRef}
              value={value.question}
              onChange={(event) => onChange({ ...value, question: event.target.value })}
              placeholder="Which shape is shown in the picture?"
              disabled={disabled}
            />
            <EmojiPickerButton
              disabled={disabled}
              onSelect={(emoji) => {
                const next = insertEmojiAtCursor(value.question, emoji, questionInputRef.current);
                onChange({ ...value, question: next });
              }}
            />
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label>Prompt Visual</Label>
          <div className="inline-flex rounded-md border border-zinc-200 bg-white p-1">
            <Button
              type="button"
              size="sm"
              variant={isImageMode ? "default" : "ghost"}
              disabled={disabled}
              onClick={() => {
                setManualVisualMode("image");
                if (!isLikelyUrl(value.imageUrl)) {
                  onChange({ ...value, imageUrl: "" });
                }
              }}
            >
              Image
            </Button>
            <Button
              type="button"
              size="sm"
              variant={!isImageMode ? "default" : "ghost"}
              disabled={disabled}
              onClick={() => {
                setManualVisualMode("emoji");
                if (isLikelyUrl(value.imageUrl)) {
                  onChange({ ...value, imageUrl: "" });
                }
              }}
            >
              Emoji
            </Button>
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="imc-image-url">{isImageMode ? "Image" : "Emoji"}</Label>
          <div className="flex gap-2">
            <Input
              id="imc-image-url"
              ref={promptVisualInputRef}
              value={value.imageUrl}
              onChange={(event) => onChange({ ...value, imageUrl: event.target.value })}
              placeholder={isImageMode ? "https://..." : "🐱"}
              disabled={disabled}
              className="flex-1"
            />
            {isImageMode ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => setPickerOpen(true)}
                className="shrink-0 gap-1.5"
              >
                <ImageIcon className="size-4" />
                Browse
              </Button>
            ) : (
              <EmojiPickerButton
                disabled={disabled}
                onSelect={(emoji) => {
                  const next = insertEmojiAtCursor(
                    value.imageUrl,
                    emoji,
                    promptVisualInputRef.current
                  );
                  onChange({ ...value, imageUrl: next });
                }}
              />
            )}
          </div>
          {value.imageUrl ? (
            isImageMode ? (
              <div className="mt-1.5 h-20 w-20 overflow-hidden rounded-xl border-2 border-sky-100 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={value.imageUrl} alt="Preview" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div
                className={cn(
                  "mt-1.5 inline-flex max-w-full items-center rounded-xl border-2 border-sky-100 bg-white shadow-sm",
                  hasSingleEmoji
                    ? "h-20 w-20 justify-center text-5xl"
                    : "min-h-12 gap-1.5 overflow-x-auto px-2 py-2 text-3xl leading-none whitespace-nowrap"
                )}
              >
                {hasSingleEmoji
                  ? value.imageUrl
                  : emojiGraphemes.map((emoji, index) => (
                      <span key={`${emoji}-${index}`} className="shrink-0 leading-none">
                        {emoji}
                      </span>
                    ))}
              </div>
            )
          ) : null}
          <p className="text-xs text-zinc-500">
            {isImageMode
              ? "Choose from media or paste an image URL."
              : "Use a single emoji for best results."}
          </p>
        </div>
      </div>

      <ImagePickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(url) => {
          onChange({ ...value, imageUrl: url });
        }}
      />

      <EditorCard className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h5 className="text-sm font-semibold text-zinc-900">Answer Choices</h5>
            <p className="text-xs text-zinc-500">Add at least 2 choices and select the correct one.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            className={addButtonClass()}
            onClick={() =>
              onChange({
                ...value,
                choices: [
                  ...value.choices,
                  { id: choiceId(), text: "", isCorrect: value.choices.length === 0 }
                ]
              })
            }
          >
            <Plus className="size-4" />
            Add Choice
          </Button>
        </div>
        <div className="space-y-2">
          {value.choices.map((choice, index) => (
            <ChoiceRow
              key={choice.id}
              choice={choice}
              index={index}
              disabled={disabled}
              canDelete={value.choices.length > 2}
              onChange={(nextChoice) => {
                onChange({
                  ...value,
                  choices: value.choices.map((item) => (item.id === choice.id ? nextChoice : item))
                });
              }}
              onMarkCorrect={() =>
                onChange({
                  ...value,
                  choices: value.choices.map((item) => ({
                    ...item,
                    isCorrect: item.id === choice.id
                  }))
                })
              }
              onDelete={() =>
                onChange({
                  ...value,
                  choices: value.choices.filter((item) => item.id !== choice.id)
                })
              }
            />
          ))}
        </div>
      </EditorCard>

      <NarrationSettingsEditor
        value={value}
        onChange={onChange}
        disabled={disabled}
        defaultAutoCount={1}
      />
    </section>
  );
}

function ChoiceRow({
  choice,
  index,
  disabled,
  canDelete,
  onChange,
  onMarkCorrect,
  onDelete
}: {
  choice: ImageChoice;
  index: number;
  disabled: boolean;
  canDelete: boolean;
  onChange: (next: ImageChoice) => void;
  onMarkCorrect: () => void;
  onDelete: () => void;
}) {
  const choiceInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <article
      className={cn(
        "grid gap-2 rounded-xl border-2 p-2.5 transition-colors sm:grid-cols-[auto_1fr_auto_auto] sm:items-center",
        choice.isCorrect
          ? "border-emerald-200 bg-emerald-50/60"
          : "border-zinc-100 bg-white"
      )}
    >
      <CorrectChoicePill
        checked={choice.isCorrect}
        onChange={onMarkCorrect}
        disabled={disabled}
        name="image-multi-choice-correct"
      />
      <div className="flex items-center gap-2">
        <Input
          ref={choiceInputRef}
          value={choice.text}
          onChange={(event) => onChange({ ...choice, text: event.target.value })}
          placeholder={`Choice ${index + 1}`}
          disabled={disabled}
        />
        <EmojiPickerButton
          disabled={disabled}
          onSelect={(emoji) => {
            const next = insertEmojiAtCursor(choice.text, emoji, choiceInputRef.current);
            onChange({ ...choice, text: next });
          }}
        />
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled={disabled || !canDelete}
        onClick={onDelete}
        className={deleteButtonClass()}
      >
        <Trash2 className="size-4" />
      </Button>
    </article>
  );
}

function insertEmojiAtCursor(current: string, emoji: string, input: HTMLInputElement | null) {
  if (!input) return `${current}${emoji}`;
  const start = input.selectionStart ?? current.length;
  const end = input.selectionEnd ?? current.length;
  const next = `${current.slice(0, start)}${emoji}${current.slice(end)}`;
  const cursor = start + emoji.length;
  requestAnimationFrame(() => {
    input.focus();
    input.setSelectionRange(cursor, cursor);
  });
  return next;
}

function choiceId() {
  return `choice-${Math.random().toString(36).slice(2, 8)}`;
}

function isLikelyUrl(value: string) {
  return value.startsWith("http://") || value.startsWith("https://");
}

function splitGraphemes(value: string) {
  if (!value.trim()) return [];
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
    return Array.from(segmenter.segment(value), (segment) => segment.segment).filter((segment) =>
      segment.trim()
    );
  }
  return Array.from(value).filter((segment) => segment.trim());
}
