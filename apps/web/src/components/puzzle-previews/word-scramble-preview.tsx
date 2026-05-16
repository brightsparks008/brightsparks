"use client";

import { Shuffle } from "lucide-react";
import { type WordScrambleData } from "@/types/puzzle";
import { scrambleWord } from "@/lib/utils/scramble";
import { useMemo } from "react";

type WordScramblePreviewProps = {
  data: WordScrambleData;
};

export function WordScramblePreview({ data }: WordScramblePreviewProps) {
  // Memoize the scrambled word so it doesn't flicker on every re-render
  // unless the actual word changes.
  const scrambled = useMemo(() => scrambleWord(data.word), [data.word]);

  return (
    <section className="space-y-4 text-center">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-zinc-600 uppercase tracking-widest flex items-center justify-center gap-2">
          <Shuffle className="size-4" /> SCRAMBLED WORD
        </p>
        <div className="text-3xl font-mono font-bold tracking-[0.2em] bg-zinc-100 py-4 px-6 rounded-lg border border-zinc-200 shadow-sm inline-block">
          {scrambled || "WORD"}
        </div>
      </div>

      {data.hint && (
        <div className="rounded-md border border-zinc-200 bg-amber-50 p-3 text-sm text-zinc-800 italic">
          <span className="font-semibold not-italic">Hint:</span> {data.hint}
        </div>
      )}

      <div className="pt-4 border-t border-dashed border-zinc-200">
        <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Target Answer</p>
        <p className="text-sm font-bold text-emerald-600">{data.word || "Not set"}</p>
      </div>
    </section>
  );
}
