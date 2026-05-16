"use client";

import { type PictureToPictureMatchingData } from "@/types/puzzle";

type PictureToPictureMatchingPreviewProps = {
  data: PictureToPictureMatchingData;
};

export function PictureToPictureMatchingPreview({ data }: PictureToPictureMatchingPreviewProps) {
  const validPairs = data.pairs.filter(
    (pair) => pair.sourceImageUrl.trim().length > 0 && pair.targetImageUrl.trim().length > 0
  );
  const showcasePair = validPairs[0] ?? null;

  return (
    <section className="space-y-4">
      <p className="text-sm font-semibold text-zinc-800">
        {data.instruction || "Preview Instruction"}
      </p>

      {!showcasePair ? (
        <div className="rounded-md border border-dashed border-zinc-300 bg-zinc-50 px-3 py-6 text-center text-xs text-zinc-500">
          Add at least one complete source and target pair to preview gameplay.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2">
            <p className="mb-1 text-xs font-medium text-zinc-500">Reference Image</p>
            <div className="h-20 rounded-md border border-zinc-200 bg-white flex items-center justify-center">
              <img
                src={showcasePair.sourceImageUrl}
                alt="Reference"
                className="h-full w-full rounded-md object-contain p-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {validPairs.map((pair, index) => (
              <div
                key={pair.id}
                className="rounded-md border border-zinc-200 bg-white p-1.5"
              >
                <div className="h-16 rounded-sm border border-zinc-200 bg-zinc-50 flex items-center justify-center">
                  <img
                    src={pair.targetImageUrl}
                    alt={`Choice ${index + 1}`}
                    className="h-full w-full rounded-sm object-contain p-1"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
