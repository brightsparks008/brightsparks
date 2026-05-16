"use client";

import { type ImageCounterData } from "@/types/puzzle";

type ImageCounterPreviewProps = {
  data: ImageCounterData;
};

export function ImageCounterPreview({ data }: ImageCounterPreviewProps) {
  // Generate an array based on the count to render the items
  const items = Array.from({ length: Math.min(Math.max(data.count || 1, 1), 20) });

  // Basic heuristic to check if the image string is a URL or an emoji/character
  const isUrl = data.image?.startsWith("http") || data.image?.startsWith("/");

  return (
    <section className="space-y-6 text-center">
      <p className="text-sm font-semibold text-zinc-800">
        {data.instruction || "Preview Instruction"}
      </p>

      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 flex flex-wrap justify-center items-center gap-4">
        {items.map((_, index) => (
          <div key={index} className="w-12 h-12 flex items-center justify-center text-4xl">
            {isUrl ? (
              <img
                src={data.image}
                alt={`Item ${index + 1}`}
                className="w-full h-full object-contain drop-shadow-sm"
              />
            ) : (
              <span className="drop-shadow-sm">{data.image || "🍎"}</span>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-2">
        {/* Mock answer buttons showing correct answer and a distractor */}
        <div className="px-6 py-3 bg-white border-2 border-zinc-200 rounded-full font-bold text-zinc-400">
          {data.count === 1 ? 2 : data.count - 1}
        </div>
        <div className="px-6 py-3 bg-emerald-50 border-2 border-emerald-500 rounded-full font-bold text-emerald-600">
          {data.count || 1}
        </div>
        <div className="px-6 py-3 bg-white border-2 border-zinc-200 rounded-full font-bold text-zinc-400">
          {data.count + 1}
        </div>
      </div>
    </section>
  );
}
