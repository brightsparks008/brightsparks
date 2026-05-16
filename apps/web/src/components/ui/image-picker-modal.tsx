"use client";

import { useCallback, useRef, useState } from "react";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { Check, ImagePlus, Loader2, Search, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildImageSourceTooLargeMessage,
  IMAGE_SOURCE_MAX_BYTES,
  isImageMimeType
} from "@/lib/upload-policy";
import { ImageOptimizationError, optimizeImageForMobile } from "@/lib/image-optimizer";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type ImagePickerModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (url: string, storageId: string) => void;
};

export function ImagePickerModal({ open, onOpenChange, onSelect }: ImagePickerModalProps) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<{
    url: string;
    storageId: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const media = useQuery(api.media.listMedia, open ? { ...(search ? { search } : {}) } : "skip");
  const uploadLockState = useQuery(api.media.getImageUploadLockState, open ? {} : "skip");
  const generateUploadUrl = useMutation(api.media.generateUploadUrl);
  const saveMedia = useMutation(api.media.saveMedia);
  const uploadsLocked = Boolean(uploadLockState?.isLocked);
  const uploadLockMessage =
    uploadLockState?.isLocked && uploadLockState.isOwnedByCurrentAdmin
      ? "Image uploads are locked while your migration is running."
      : uploadLockState?.isLocked
        ? `Image uploads are locked while ${
            uploadLockState.ownerEmail ? `${uploadLockState.ownerEmail}'s` : "another admin's"
          } migration is running.`
        : null;

  const handleQuickUpload = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      event.target.value = "";

      if (uploadsLocked) {
        setUploadError("Image uploads are temporarily locked while migration is running.");
        return;
      }

      if (!isImageMimeType(file.type)) {
        setUploadError(`${file.name} is not a supported image file.`);
        return;
      }

      if (file.size > IMAGE_SOURCE_MAX_BYTES) {
        setUploadError(buildImageSourceTooLargeMessage(file.name, file.size));
        return;
      }

      setUploadError(null);
      setUploading(true);
      try {
        const optimized = await optimizeImageForMobile(file);
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": optimized.mimeType },
          body: optimized.file
        });
        if (!result.ok) throw new Error("Upload failed");
        const { storageId } = await result.json();
        const { url } = await saveMedia({
          storageId,
          filename: optimized.filename,
          mimeType: optimized.mimeType,
          tags: []
        });
        setSelected({ url, storageId });
      } catch (error) {
        console.error("Quick upload failed:", error);
        if (error instanceof ImageOptimizationError) {
          setUploadError(error.message);
        } else if (error instanceof Error) {
          const normalized = error.message.toLowerCase();
          if (normalized.includes("locked")) {
            setUploadError("Image uploads are temporarily locked while migration is running.");
          } else {
            setUploadError(`Failed to upload ${file.name}. Please try again.`);
          }
        } else {
          setUploadError(`Failed to upload ${file.name}. Please try again.`);
        }
      }
      setUploading(false);
    },
    [generateUploadUrl, saveMedia, uploadsLocked]
  );

  const handleConfirm = useCallback(() => {
    if (selected) {
      onSelect(selected.url, selected.storageId);
      setSelected(null);
      setSearch("");
      onOpenChange(false);
    }
  }, [selected, onSelect, onOpenChange]);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setSelected(null);
          setSearch("");
          setUploadError(null);
        }
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Select Image</DialogTitle>
          <DialogDescription>
            Choose an image from your media library or upload a new one.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              placeholder="Search media..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleQuickUpload}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || uploadsLocked}
            className="gap-1.5 shrink-0"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Upload
          </Button>
        </div>
        {uploadLockMessage ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {uploadLockMessage}
          </div>
        ) : null}
        {uploadError ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {uploadError}
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto min-h-0 mt-2">
          {media === undefined ? (
            <div className="grid min-h-[200px] place-items-center">
              <div className="flex items-center gap-2 text-sm text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading...
              </div>
            </div>
          ) : media.length === 0 ? (
            <div className="grid min-h-[200px] place-items-center">
              <div className="text-center space-y-2">
                <ImagePlus className="h-8 w-8 mx-auto text-zinc-300" />
                <p className="text-sm text-zinc-500">No images found</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {media.map((item) => {
                const isSelected = selected?.storageId === item.storageId;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() =>
                      setSelected({
                        url: item.url,
                        storageId: item.storageId
                      })
                    }
                    className={`relative aspect-square overflow-hidden rounded-lg border-2 transition-all ${
                      isSelected
                        ? "border-blue-500 ring-2 ring-blue-200"
                        : "border-zinc-200 hover:border-zinc-300"
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.filename}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center bg-blue-500/20">
                        <div className="rounded-full bg-blue-500 p-1">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      </div>
                    )}
                    <p className="absolute bottom-0 inset-x-0 truncate bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                      {item.filename}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!selected}>
            Select
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
