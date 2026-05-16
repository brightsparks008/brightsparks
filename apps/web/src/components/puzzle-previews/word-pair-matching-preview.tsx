"use client";

import { type WordPairMatchingData } from "@/types/puzzle";

type WordPairMatchingPreviewProps = {
  data: WordPairMatchingData;
};

export function WordPairMatchingPreview({ data }: WordPairMatchingPreviewProps) {
  return (
    <section className="space-y-3">
      <p className="text-sm text-zinc-700">{data.instruction || "Instruction preview"}</p>
      <div className="grid gap-2">
        {data.pairs.map((pair, index) => (
          <article key={pair.id} className="grid grid-cols-2 gap-2 rounded-md border border-zinc-200 p-2 text-sm">
            <span className="rounded-md bg-zinc-50 px-2 py-1">
              {index + 1}. {pair.left || "..."}
            </span>
            <span className="rounded-md bg-zinc-50 px-2 py-1">{pair.right || "..."}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

