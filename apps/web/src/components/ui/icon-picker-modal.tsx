"use client";

import { useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { ImagePickerModal } from "@/components/ui/image-picker-modal";

const DEFAULT_EMOJI_CHOICES = [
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
  "\uD83E\uDE84",
  "\uD83E\uDD89",
  "\uD83C\uDF31",
  "\uD83E\uDD84",
  "\uD83C\uDFB5"
] as const;

type IconPickerModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (icon: string) => void;
  value?: string;
  title?: string;
  description?: string;
};

export function IconPickerModal({
  open,
  onOpenChange,
  onSelect,
  value,
  title = "Pick an icon",
  description = "Choose an emoji, or select/upload an image from media."
}: IconPickerModalProps) {
  const [draftIcon, setDraftIcon] = useState<string | null>(null);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const selectedIcon = draftIcon ?? value ?? "";
  const selectedIsImage =
    selectedIcon.startsWith("http://") || selectedIcon.startsWith("https://");

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDraftIcon(null);
          }
          onOpenChange(nextOpen);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-8 gap-1.5">
              {DEFAULT_EMOJI_CHOICES.map((emoji) => (
                <Button
                  key={emoji}
                  type="button"
                  variant={selectedIcon === emoji ? "default" : "outline"}
                  size="sm"
                  className="h-9 px-0 text-lg"
                  onClick={() => setDraftIcon(emoji)}
                  aria-label={`Select emoji ${emoji}`}
                >
                  {emoji}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setIsMediaPickerOpen(true)}
              >
                <ImagePlus className="size-4" />
                Media / Upload
              </Button>
              {selectedIcon ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-zinc-500 hover:text-red-600"
                  onClick={() => setDraftIcon("")}
                >
                  <X className="size-4" />
                  Clear
                </Button>
              ) : null}
            </div>

            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-2">
              <p className="mb-1 text-xs text-zinc-600">Selected Icon</p>
              {selectedIcon ? (
                selectedIsImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedIcon}
                    alt="Selected icon"
                    className="h-12 w-12 rounded-md border border-zinc-200 object-cover"
                  />
                ) : (
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-md border border-zinc-200 bg-white text-2xl">
                    {selectedIcon}
                  </div>
                )
              ) : (
                <p className="text-xs text-zinc-500">No icon selected</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onSelect(selectedIcon);
                setDraftIcon(null);
                onOpenChange(false);
              }}
              disabled={!selectedIcon}
            >
              Select
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ImagePickerModal
        open={isMediaPickerOpen}
        onOpenChange={setIsMediaPickerOpen}
        onSelect={(url) => {
          setDraftIcon(url);
          setIsMediaPickerOpen(false);
        }}
      />
    </>
  );
}
