"use client";

import { SmilePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const DEFAULT_EMOJIS = [
  "\u2B50",
  "\uD83C\uDF1F",
  "\uD83D\uDE80",
  "\uD83E\uDDE0",
  "\uD83D\uDCDA",
  "\uD83C\uDFAF",
  "\uD83D\uDDFA\uFE0F",
  "\uD83C\uDFC6",
  "\uD83C\uDFA8",
  "\uD83E\uDDE9",
  "\uD83D\uDD2C",
  "\uD83C\uDF08",
  "\uD83C\uDF4E",
  "\u270F\uFE0F",
  "\uD83D\uDCA1",
  "\uD83D\uDE0A",
  "\uD83D\uDE04",
  "\uD83C\uDF89",
  "\uD83D\uDE4C",
  "\u2764\uFE0F"
] as const;

type EmojiPickerButtonProps = {
  onSelect: (emoji: string) => void;
  disabled?: boolean;
  className?: string;
};

export function EmojiPickerButton({ onSelect, disabled = false, className }: EmojiPickerButtonProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className={className}
          disabled={disabled}
          aria-label="Insert emoji"
          title="Insert emoji"
        >
          <SmilePlus className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-2">
        <div className="grid grid-cols-5 gap-1">
          {DEFAULT_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelect(emoji)}
              className="hover:bg-accent focus-visible:ring-ring/40 inline-flex h-9 w-9 items-center justify-center rounded-md text-lg outline-none focus-visible:ring-2"
              aria-label={`Add ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
