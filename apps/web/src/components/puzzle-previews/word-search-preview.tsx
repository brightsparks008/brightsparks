"use client";

import { type WordSearchData } from "@/types/puzzle";

type WordSearchPreviewProps = {
  data: WordSearchData;
};

export function WordSearchPreview({ data }: WordSearchPreviewProps) {
  const validWords = data.words.filter((w) => w.length >= 2);

  return (
    <section className="space-y-4">
      {data.grid.length > 0 ? (
        <div
          className="grid gap-1 bg-zinc-100 p-4 rounded-md justify-center w-fit mx-auto border border-zinc-200"
          style={{ gridTemplateColumns: `repeat(${data.gridSize}, minmax(0, 1fr))` }}
        >
          {data.grid.map((row, y) =>
            row.map((cell, x) => (
              <div
                key={`${y}-${x}`}
                className="w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center font-mono font-bold text-xs sm:text-sm bg-white rounded-sm"
              >
                {cell}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="text-center p-6 bg-zinc-50 border border-dashed rounded-md text-zinc-500 text-sm">
          Grid not yet generated.
        </div>
      )}

      <div className="bg-zinc-50 border border-zinc-200 rounded-md p-3">
        <p className="text-xs font-semibold uppercase text-zinc-500 mb-2">
          Words to Find ({validWords.length})
        </p>
        <div className="flex flex-wrap gap-2">
          {validWords.length > 0 ? (
            validWords.map((word, i) => (
              <span
                key={i}
                className="px-2 py-1 bg-white border border-zinc-200 rounded text-xs font-medium"
              >
                {word}
              </span>
            ))
          ) : (
            <span className="text-xs text-zinc-400">No words added yet</span>
          )}
        </div>
      </div>
    </section>
  );
}
