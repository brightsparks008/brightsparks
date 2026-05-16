"use client";

import { cn } from "@/lib/utils";
import { type ReactNode } from "react";

type AccentColor = "sky" | "violet" | "amber" | "emerald" | "rose" | "orange" | "indigo";

const ACCENT = {
  sky: {
    wrap: "from-sky-50 to-blue-50 border-sky-100",
    badge: "bg-sky-400 text-white",
  },
  violet: {
    wrap: "from-violet-50 to-purple-50 border-violet-100",
    badge: "bg-violet-400 text-white",
  },
  amber: {
    wrap: "from-amber-50 to-yellow-50 border-amber-100",
    badge: "bg-amber-400 text-white",
  },
  emerald: {
    wrap: "from-emerald-50 to-teal-50 border-emerald-100",
    badge: "bg-emerald-400 text-white",
  },
  rose: {
    wrap: "from-rose-50 to-pink-50 border-rose-100",
    badge: "bg-rose-400 text-white",
  },
  orange: {
    wrap: "from-orange-50 to-amber-50 border-orange-100",
    badge: "bg-orange-400 text-white",
  },
  indigo: {
    wrap: "from-indigo-50 to-violet-50 border-indigo-100",
    badge: "bg-indigo-400 text-white",
  },
} satisfies Record<AccentColor, { wrap: string; badge: string }>;

type EditorSectionHeaderProps = {
  icon: string;
  title: string;
  description?: string;
  accent?: AccentColor;
};

export function EditorSectionHeader({
  icon,
  title,
  description,
  accent = "sky",
}: EditorSectionHeaderProps) {
  const styles = ACCENT[accent];
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border bg-gradient-to-r px-4 py-3",
        styles.wrap
      )}
    >
      <div
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm shadow-sm",
          styles.badge
        )}
      >
        {icon}
      </div>
      <div>
        <h4 className="text-sm font-bold text-zinc-900">{title}</h4>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-500">{description}</p>
        )}
      </div>
    </div>
  );
}

export function EditorCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border-2 border-zinc-100 bg-white p-4 shadow-sm", className)}>
      {children}
    </div>
  );
}

export function EditorCardHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      {children}
    </div>
  );
}

export function PairBadge({
  number,
  className,
}: {
  number: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-600",
        className
      )}
    >
      {number}
    </span>
  );
}

export function EditorInfoBox({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-700",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CorrectChoicePill({
  checked,
  onChange,
  disabled,
  name,
}: {
  checked: boolean;
  onChange: () => void;
  disabled: boolean;
  name?: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer select-none items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-semibold whitespace-nowrap transition-all",
        checked
          ? "border-emerald-400 bg-emerald-50 text-emerald-700"
          : "border-zinc-200 bg-white text-zinc-400 hover:border-zinc-300 hover:text-zinc-600",
        disabled && "cursor-not-allowed opacity-60"
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="sr-only"
      />
      <span className="text-[10px]">{checked ? "✓" : "○"}</span>
      <span>{checked ? "Correct" : "Correct?"}</span>
    </label>
  );
}

export function MissingChoicePill({
  checked,
  onChange,
  disabled,
  name,
}: {
  checked: boolean;
  onChange: () => void;
  disabled: boolean;
  name?: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer select-none items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-semibold whitespace-nowrap transition-all",
        checked
          ? "border-orange-400 bg-orange-50 text-orange-700"
          : "border-zinc-200 bg-white text-zinc-400 hover:border-zinc-300 hover:text-zinc-600",
        disabled && "cursor-not-allowed opacity-60"
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="sr-only"
      />
      <span className="text-[10px]">{checked ? "?" : "○"}</span>
      <span>{checked ? "Missing" : "Missing?"}</span>
    </label>
  );
}

export function addButtonClass(extra?: string) {
  return cn(
    "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 hover:border-sky-300",
    extra
  );
}

export function deleteButtonClass(extra?: string) {
  return cn("text-zinc-400 hover:bg-rose-50 hover:text-rose-500", extra);
}
