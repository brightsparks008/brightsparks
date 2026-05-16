"use client";

import { useMemo } from "react";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { type ImageMultiChoiceData } from "@/types/puzzle";

type ImageMultiChoicePreviewProps = {
  data: ImageMultiChoiceData;
};

export function ImageMultiChoicePreview({ data }: ImageMultiChoicePreviewProps) {
  const isImage = data.imageUrl.startsWith("http://") || data.imageUrl.startsWith("https://");
  const emojiGraphemes = useMemo(() => splitGraphemes(data.imageUrl), [data.imageUrl]);
  const hasSingleEmoji = emojiGraphemes.length <= 1;

  return (
    <section className="space-y-3">
      <p className="text-sm font-semibold">{data.question || "Question preview"}</p>
      <div className="rounded-md border border-dashed border-zinc-300 bg-zinc-50 p-3 text-xs text-zinc-600">
        {data.imageUrl ? (
          isImage ? (
            <div className="space-y-1">
              <p className="font-medium text-zinc-800">Image</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={data.imageUrl} alt={data.label || "Puzzle prompt"} className="h-20 w-20 rounded object-cover" />
              <p className="truncate text-[11px] text-zinc-500">{data.imageUrl}</p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="font-medium text-zinc-800">Emoji</p>
              <div
                className={cn(
                  "inline-flex max-w-full items-center rounded-md border border-zinc-200 bg-white",
                  hasSingleEmoji
                    ? "h-20 w-20 justify-center text-5xl"
                    : "min-h-12 gap-1.5 overflow-x-auto px-2 py-2 text-3xl leading-none whitespace-nowrap"
                )}
              >
                {hasSingleEmoji
                  ? data.imageUrl
                  : emojiGraphemes.map((emoji, index) => (
                      <span key={`${emoji}-${index}`} className="shrink-0 leading-none">
                        {emoji}
                      </span>
                    ))}
              </div>
            </div>
          )
        ) : (
          "Image or emoji will appear here."
        )}
      </div>
      {data.label ? <p className="text-xs text-zinc-600">Label: {data.label}</p> : null}
      <div className="space-y-2">
        {data.choices.map((choice, index) => (
          <div
            key={choice.id}
            className="flex items-center justify-between rounded-md border border-zinc-200 px-3 py-2 text-sm"
          >
            <span>
              {index + 1}. {choice.text || "Untitled choice"}
            </span>
            {choice.isCorrect ? <CheckCircle2 className="size-4 text-emerald-600" /> : null}
          </div>
        ))}
      </div>
    </section>
  );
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

