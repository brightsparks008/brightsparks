"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type TimeLimitInputProps = {
  valueSeconds: number | undefined;
  onChange: (valueSeconds: number | undefined) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
};

type Unit = "seconds" | "minutes";

export function TimeLimitInput({
  valueSeconds,
  onChange,
  disabled = false,
  label = "Puzzle Time Limit",
  description = "Optional. Enable if this puzzle should override the set-level time."
}: TimeLimitInputProps) {
  const initial = deriveInitial(valueSeconds);
  const [unit, setUnit] = useState<Unit>(initial.unit);
  const [draftAmount, setDraftAmount] = useState(initial.amount);

  const enabled = valueSeconds !== undefined;

  return (
    <div className="space-y-2 rounded-lg border border-zinc-200 p-3">
      <div className="space-y-1">
        <Label className="text-sm font-medium">{label}</Label>
        <p className="text-xs text-zinc-600">{description}</p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          disabled={disabled}
          onChange={(event) => {
            const checked = event.target.checked;
            if (!checked) {
              onChange(undefined);
              return;
            }
            const parsed = Number(draftAmount);
            if (Number.isInteger(parsed) && parsed > 0) {
              onChange(unit === "minutes" ? parsed * 60 : parsed);
              return;
            }
            onChange(unit === "minutes" ? 60 : 60);
          }}
        />
        Enable time limit for this puzzle
      </label>
      <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
        <Input
          type="number"
          min={1}
          step={1}
          value={enabled ? convertSecondsToDisplay(valueSeconds, unit) : draftAmount}
          disabled={disabled || !enabled}
          onChange={(event) => {
            const nextAmount = event.target.value;
            setDraftAmount(nextAmount);
            const parsed = Number(nextAmount);
            if (Number.isInteger(parsed) && parsed > 0) {
              onChange(unit === "minutes" ? parsed * 60 : parsed);
            }
          }}
          placeholder="e.g. 45"
        />
        <select
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs disabled:opacity-50"
          value={unit}
          disabled={disabled || !enabled}
          onChange={(event) => {
            const nextUnit = event.target.value as Unit;
            setUnit(nextUnit);
            if (valueSeconds !== undefined) {
              const displayed = convertSecondsToDisplay(valueSeconds, nextUnit);
              setDraftAmount(displayed);
            }
          }}
        >
          <option value="seconds">Seconds</option>
          <option value="minutes">Minutes</option>
        </select>
      </div>
      {enabled && (!Number.isInteger(Number(draftAmount)) || Number(draftAmount) <= 0) ? (
        <p className="text-xs text-red-600">Use a positive whole number.</p>
      ) : null}
    </div>
  );
}

function deriveInitial(valueSeconds: number | undefined): { amount: string; unit: Unit } {
  if (valueSeconds === undefined) {
    return { amount: "60", unit: "seconds" };
  }
  if (valueSeconds % 60 === 0) {
    return { amount: String(valueSeconds / 60), unit: "minutes" };
  }
  return { amount: String(valueSeconds), unit: "seconds" };
}

function convertSecondsToDisplay(valueSeconds: number | undefined, unit: Unit) {
  if (valueSeconds === undefined) {
    return "60";
  }
  if (unit === "minutes") {
    return String(Math.max(1, Math.round(valueSeconds / 60)));
  }
  return String(valueSeconds);
}
