"use client";

import { useState } from "react";
import { Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MobilePreviewPanelProps = {
  children: React.ReactNode;
  className?: string;
};

const DEVICE_WIDTH = 375;
const DEVICE_HEIGHT = 812;
const SCALE = 0.55;

export function MobilePreviewPanel({ children, className }: MobilePreviewPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className={cn("gap-1.5", className)}
      >
        <Smartphone className="h-4 w-4" />
        {isOpen ? "Hide" : "Mobile"} Preview
      </Button>

      {isOpen && (
        <div className="fixed right-4 bottom-4 z-40">
          <div className="relative">
            {/* Close button */}
            <Button
              size="icon"
              variant="secondary"
              className="absolute -top-3 -right-3 h-7 w-7 rounded-full shadow-md z-50"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>

            {/* Device frame */}
            <div
              className="rounded-[40px] border-[3px] border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden"
              style={{
                width: DEVICE_WIDTH * SCALE + 32,
                height: DEVICE_HEIGHT * SCALE + 32,
                padding: 16
              }}
            >
              {/* Notch */}
              <div className="mx-auto mb-1 h-[14px] w-[80px] rounded-b-xl bg-zinc-800" />

              {/* Viewport */}
              <div
                className="origin-top-left overflow-auto rounded-lg bg-white"
                style={{
                  width: DEVICE_WIDTH,
                  height: DEVICE_HEIGHT - 40,
                  transform: `scale(${SCALE})`,
                  transformOrigin: "top left"
                }}
              >
                {children}
              </div>
            </div>

            {/* Label */}
            <p className="mt-2 text-center text-[10px] font-mono text-zinc-400 uppercase tracking-wider">
              {DEVICE_WIDTH}×{DEVICE_HEIGHT} — Mobile Preview
            </p>
          </div>
        </div>
      )}
    </>
  );
}
