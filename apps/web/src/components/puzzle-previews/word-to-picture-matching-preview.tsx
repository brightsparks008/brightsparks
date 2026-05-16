"use client";

import { type WordToPictureMatchingData } from "@/types/puzzle";

type WordToPictureMatchingPreviewProps = {
  data: WordToPictureMatchingData;
};

export function WordToPictureMatchingPreview({ data }: WordToPictureMatchingPreviewProps) {
  return (
    <section className="space-y-4 text-center">
      <p className="text-sm font-semibold text-zinc-800">
        {data.instruction || "Preview Instruction"}
      </p>
      <p className="text-xs text-zinc-500">
        In this puzzle, each editor pair is a correct mapping. The learner matches every word to its picture.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Left Side: Words */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-zinc-500 uppercase">Words (Draggable)</p>
          <div className="flex flex-col gap-2">
            {data.pairs.map((pair, index) => (
              <div
                key={`word-${pair.id}-${index}`}
                className="p-3 bg-white border border-zinc-200 shadow-sm rounded-md text-sm font-bold text-zinc-800"
              >
                {pair.word || `Word ${index + 1}`}
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: Images */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-zinc-500 uppercase">Drop Targets</p>
          <div className="flex flex-col gap-2">
            {/* Re-map to simulate a shuffled layout */}
            {data.pairs.map((pair, index) => (
              <div
                key={`img-${pair.id}-${index}`}
                className="p-2 bg-zinc-50 border border-dashed border-zinc-300 rounded-md flex items-center gap-3"
              >
                <div className="w-10 h-10 bg-zinc-200 rounded object-cover overflow-hidden flex-shrink-0">
                  {pair.imageUrl ? (
                    <img
                      src={pair.imageUrl}
                      alt={pair.word}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">
                      IMG
                    </div>
                  )}
                </div>
                <div className="flex-1 border border-dashed border-zinc-200 h-8 rounded bg-white" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
