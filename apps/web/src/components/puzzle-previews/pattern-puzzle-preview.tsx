"use client";

import { type PatternPuzzleData } from "@/types/puzzle";

type PatternPuzzlePreviewProps = {
  data: PatternPuzzleData;
};

export function PatternPuzzlePreview({ data }: PatternPuzzlePreviewProps) {
  return (
    <section className="space-y-3">
      <div>
        <p className="text-sm font-medium">Sequence</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {data.sequence.map((part, index) => (
            <span
              key={`sequence-${index}`}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-sm"
            >
              {index === data.missingIndex ? "?" : part || "..."}
            </span>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-medium">Choices</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {data.choices.map((choice, index) => (
            <span
              key={`choice-${index}`}
              className={`rounded-md border px-2 py-1 text-sm ${
                choice === data.correctChoice
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : "border-zinc-200 bg-zinc-50"
              }`}
            >
              {choice || "..."}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

