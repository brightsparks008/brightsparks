"use client";

import { cn } from "@/lib/utils";
import { type PuzzleType, PUZZLE_TYPE_SHORT_LABELS, ALL_PUZZLE_TYPES } from "@/types/puzzle";

type SelectorProps = {
  selectedType: PuzzleType | null;
  onSelect: (type: PuzzleType) => void;
};

export function PuzzleTypeSelector({ selectedType, onSelect }: SelectorProps) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Puzzle Type
        </h3>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ALL_PUZZLE_TYPES.map((type) => {
          const isSelected = selectedType === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => onSelect(type)}
              className={cn(
                "rounded-full border px-4 py-2.5 text-left text-sm font-medium transition",
                isSelected
                  ? "border-purple-400 bg-purple-50 text-slate-900"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              {PUZZLE_TYPE_SHORT_LABELS[type]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
