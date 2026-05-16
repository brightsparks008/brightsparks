"use client";

import { type MemoryMatchData } from "@/types/puzzle";

type MemoryMatchPreviewProps = {
  data: MemoryMatchData;
};

export function MemoryMatchPreview({ data }: MemoryMatchPreviewProps) {
  return (
    <section className="space-y-3">
      <p className="text-sm text-zinc-700">
        {data.pairs.length * 2} cards ({data.pairs.length} pairs){" "}
        {data.shuffleCards ? "with shuffle enabled." : "without shuffle."}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {data.pairs.flatMap((pair) => [
          <CardSide
            key={`${pair.id}-left`}
            label="Card"
            value={pair.left.value}
            mode={pair.left.mode}
          />,
          <CardSide
            key={`${pair.id}-right`}
            label="Card"
            value={pair.right.value}
            mode={pair.right.mode}
          />
        ])}
      </div>
    </section>
  );
}

function CardSide({
  label,
  value,
  mode
}: {
  label: string;
  value: string;
  mode: "text" | "image";
}) {
  return (
    <article className="rounded-md border border-zinc-200 bg-zinc-50 p-2 text-xs">
      <p className="font-semibold text-zinc-700">
        {label} • {mode === "image" ? "Image" : "Text"}
      </p>
      {mode === "image" ? (
        value ? (
          <div className="mt-1 h-12 w-12 overflow-hidden rounded-md border border-zinc-200">
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          </div>
        ) : (
          <p className="mt-1 text-zinc-600">Not set</p>
        )
      ) : (
        <p className="mt-1 truncate text-zinc-600">{value || "Not set"}</p>
      )}
    </article>
  );
}
