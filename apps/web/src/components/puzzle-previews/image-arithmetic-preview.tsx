"use client";

import { type ImageArithmeticData } from "@/types/puzzle";

type ImageArithmeticPreviewProps = {
  data: ImageArithmeticData;
};

const OP_SYMBOLS: Record<ImageArithmeticData["operation"], string> = {
  add: "+",
  subtract: "-",
  multiply: "×",
  divide: "÷",
  "greater-than": ">",
  "less-than": "<"
};

export function ImageArithmeticPreview({ data }: ImageArithmeticPreviewProps) {
  const isUrl = data.image.startsWith("http://") || data.image.startsWith("https://");
  const leftItems = Array.from({ length: Math.max(1, data.leftCount || 1) });
  const rightItems = Array.from({ length: Math.max(1, data.rightCount || 1) });

  return (
    <section className="space-y-4">
      <p className="text-center text-sm font-semibold text-zinc-800">
        {data.instruction || "Solve the image arithmetic puzzle"}
      </p>

      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <VisualGroup items={leftItems} image={data.image} isUrl={isUrl} />
          <div className="text-center text-3xl font-extrabold text-zinc-700">
            {OP_SYMBOLS[data.operation]}
          </div>
          <VisualGroup items={rightItems} image={data.image} isUrl={isUrl} />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {data.choices.map((choice) => (
          <div
            key={choice.id}
            className={`rounded-full border px-4 py-2 text-center text-sm font-semibold ${choice.isCorrect ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-zinc-200 bg-white text-zinc-700"}`}
          >
            {choice.text}
          </div>
        ))}
      </div>
    </section>
  );
}

function VisualGroup({
  items,
  image,
  isUrl
}: {
  items: unknown[];
  image: string;
  isUrl: boolean;
}) {
  return (
    <div className="grid min-h-24 grid-cols-4 place-items-center gap-2 rounded-lg border border-zinc-200 bg-white p-3">
      {items.map((_, index) => (
        <div key={index} className="flex h-10 w-10 items-center justify-center rounded-md bg-zinc-50 text-2xl">
          {isUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={`Item ${index + 1}`} className="h-full w-full object-contain" />
          ) : (
            <span>{image || "*"}</span>
          )}
        </div>
      ))}
    </div>
  );
}
