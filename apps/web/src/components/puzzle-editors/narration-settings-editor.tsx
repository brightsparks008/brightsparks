"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Loader2, Pause, Play, Trash2, Upload } from "lucide-react";
import { AdminDeleteConfirmationDialog } from "@/components/admin/admin-delete-confirmation-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { NarrationCountMode, VisualNarrationConfig } from "@/types/puzzle";
import { buildFileTooLargeMessage } from "@/lib/upload-policy";
import { EditorCard, addButtonClass } from "./editor-shell";

type NarrationSettingsEditorProps<T extends VisualNarrationConfig> = {
  value: T;
  onChange: (next: T) => void;
  disabled?: boolean;
  defaultAutoCount: number;
  extraClipKeys?: ReadonlyArray<{
    key: string;
    label: string;
  }>;
};

type NarrationClipOption = {
  path: string;
  label: string;
  token: string;
  filename: string;
  origin: "token" | "upload";
  publicId?: string;
};

const CORE_KEYS = ["prompt", "visual", "left", "right"] as const;
type CoreClipKey = (typeof CORE_KEYS)[number];
const NARRATION_MP3_MAX_BYTES = 15 * 1024 * 1024;

export function NarrationSettingsEditor<T extends VisualNarrationConfig>({
  value,
  onChange,
  disabled = false,
  defaultAutoCount,
  extraClipKeys = [],
}: NarrationSettingsEditorProps<T>) {
  const [availableTokens, setAvailableTokens] = useState<string[]>([]);
  const [availableClips, setAvailableClips] = useState<NarrationClipOption[]>([]);
  const [clipOptionsError, setClipOptionsError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeletingClip, setIsDeletingClip] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteClipTarget, setDeleteClipTarget] = useState<NarrationClipOption | null>(null);
  const [lastEditedClipKey, setLastEditedClipKey] = useState<string>("prompt");
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewClipPath, setPreviewClipPath] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const mode: NarrationCountMode = value.narrationCountMode ?? "auto";
  const clipMap = useMemo(() => parseClipMapStructured(value.narrationClipByKey), [value.narrationClipByKey]);
  const normalizedExtraClipKeys = useMemo(
    () =>
      extraClipKeys
        .map((item) => ({
          key: item.key.trim(),
          label: item.label.trim() || item.key.trim(),
        }))
        .filter((item) => item.key.length > 0 && !isCoreClipKey(item.key)),
    [extraClipKeys],
  );
  const narrationToken = (value.narrationToken ?? "").trim().toUpperCase();
  const tokenPreview = (value.narrationToken?.trim() || "{TOKEN}").toUpperCase();
  const countPreview = mode === "fixed" ? value.narrationFixedCount ?? "{COUNT}" : mode === "none" ? "1" : defaultAutoCount;
  const fallbackPreviewPath = `/sounds-no-video/NARRATION/${tokenPreview}/${countPreview} ${tokenPreview}.mp4`;

  const tokenOptions = useMemo(() => {
    const next = new Set(availableTokens);
    if (narrationToken) {
      next.add(narrationToken);
    }
    return [...next].sort((left, right) => left.localeCompare(right));
  }, [availableTokens, narrationToken]);

  const clipOptions = useMemo(() => {
    const indexed = new Map<string, NarrationClipOption>();
    for (const clip of availableClips) {
      indexed.set(clip.path, clip);
    }
    for (const valuePath of [...Object.values(clipMap.core), ...Object.values(clipMap.preserved)]) {
      const normalized = valuePath.trim();
      if (!normalized || indexed.has(normalized)) {
        continue;
      }
      indexed.set(normalized, {
        path: normalized,
        label: `Existing / ${normalized}`,
        token: "EXISTING",
        filename: normalized.split("/").pop() ?? normalized,
        origin: "token",
      });
    }
    return [...indexed.values()].sort((left, right) => left.label.localeCompare(right.label));
  }, [availableClips, clipMap.core, clipMap.preserved]);

  const loadTokens = useCallback(async () => {
    try {
      const response = await fetch("/api/narration-tokens", { cache: "no-store" });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { tokens?: unknown };
      if (!Array.isArray(payload.tokens)) {
        return;
      }
      const cleaned = payload.tokens
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim().toUpperCase())
        .filter((item) => item.length > 0);
      setAvailableTokens(cleaned);
    } catch {
      // Keep editor usable even if token loading fails.
    }
  }, []);

  const loadClips = useCallback(async () => {
    try {
      setClipOptionsError(null);
      const response = await fetch("/api/narration-clips", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Failed to load narration clips.");
      }
      const payload = (await response.json()) as { clips?: unknown };
      if (!Array.isArray(payload.clips)) {
        setAvailableClips([]);
        return;
      }
      const clips = payload.clips
        .filter(
          (item): item is NarrationClipOption =>
            isRecord(item) &&
            typeof item.path === "string" &&
            typeof item.label === "string" &&
            typeof item.token === "string" &&
            typeof item.filename === "string" &&
            (item.origin === "token" ||
              (item.origin === "upload" &&
                (typeof item.publicId === "string" || typeof item.publicId === "undefined"))),
        )
        .map((item) => {
          const normalized = {
            ...item,
            path: item.path.trim(),
            label: item.label.trim(),
            token: item.token.trim(),
            filename: item.filename.trim(),
          };
          const normalizedPublicId = typeof item.publicId === "string" ? item.publicId.trim() : "";
          return normalizedPublicId
            ? {
                ...normalized,
                publicId: normalizedPublicId,
              }
            : normalized;
        })
        .filter((item) => item.path.length > 0);
      setAvailableClips(clips);
    } catch {
      setClipOptionsError("Could not load narration clips.");
      setAvailableClips([]);
    }
  }, []);

  useEffect(() => {
    void loadTokens();
    void loadClips();
  }, [loadTokens, loadClips]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const updateClipMap = useCallback(
    (next: ClipMapStructuredState) => {
      onChange({ ...value, narrationClipByKey: composeClipMap(next) } as T);
    },
    [onChange, value],
  );

  const updateClipKey = useCallback(
    (key: string, path: string) => {
      const normalizedKey = key.trim();
      if (!normalizedKey) {
        return;
      }
      setLastEditedClipKey(normalizedKey);
      const normalizedPath = path.trim();
      if (isCoreClipKey(normalizedKey)) {
        updateClipMap({
          ...clipMap,
          core: {
            ...clipMap.core,
            [normalizedKey]: normalizedPath,
          },
        });
        return;
      }
      const nextPreserved = { ...clipMap.preserved };
      if (normalizedPath) {
        nextPreserved[normalizedKey] = normalizedPath;
      } else {
        delete nextPreserved[normalizedKey];
      }
      updateClipMap({
        ...clipMap,
        preserved: nextPreserved,
      });
    },
    [clipMap, updateClipMap],
  );

  const handleUploadSelection = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) {
        return;
      }

      if (file.size > NARRATION_MP3_MAX_BYTES) {
        setUploadError(buildFileTooLargeMessage(file.name, file.size, NARRATION_MP3_MAX_BYTES));
        return;
      }

      if (!file.name.toLowerCase().endsWith(".mp3")) {
        setUploadError("Only .mp3 narration files are supported.");
        return;
      }

      setIsUploading(true);
      setUploadError(null);

      try {
        const body = new FormData();
        body.append("file", file);
        const response = await fetch("/api/narration-clips", {
          method: "POST",
          body,
        });
        const payload = (await response.json()) as {
          error?: string;
          clip?: { path?: string };
        };

        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to upload narration clip.");
        }

        await loadClips();
        const uploadedPath = payload.clip?.path?.trim();
        if (uploadedPath && lastEditedClipKey.trim()) {
          updateClipKey(lastEditedClipKey, uploadedPath);
        }
      } catch (error) {
        if (error instanceof Error && error.message.trim()) {
          setUploadError(error.message.trim());
        } else {
          setUploadError("Failed to upload narration clip.");
        }
      } finally {
        setIsUploading(false);
      }
    },
    [lastEditedClipKey, loadClips, updateClipKey],
  );

  const stopPreview = useCallback(() => {
    if (!previewAudioRef.current) {
      return;
    }
    previewAudioRef.current.pause();
    previewAudioRef.current.currentTime = 0;
    previewAudioRef.current = null;
    setIsPreviewPlaying(false);
    setPreviewClipPath(null);
  }, []);

  const handlePreviewByPath = useCallback(
    async (targetPathRaw: string) => {
      const targetPath = targetPathRaw.trim();
      if (!targetPath) {
        setPreviewError("Select or upload a clip first.");
        return;
      }

      if (previewAudioRef.current && previewClipPath === targetPath && isPreviewPlaying) {
        stopPreview();
        return;
      }

      try {
        setPreviewError(null);
        stopPreview();

        const audio = new Audio(targetPath);
        audio.preload = "auto";
        audio.onended = () => {
          setIsPreviewPlaying(false);
          setPreviewClipPath(null);
          previewAudioRef.current = null;
        };
        audio.onerror = () => {
          setIsPreviewPlaying(false);
          setPreviewClipPath(null);
          previewAudioRef.current = null;
          setPreviewError("Could not play this clip.");
        };
        previewAudioRef.current = audio;
        setPreviewClipPath(targetPath);
        setIsPreviewPlaying(true);
        await audio.play();
      } catch {
        stopPreview();
        setPreviewError("Could not play this clip.");
      }
    },
    [isPreviewPlaying, previewClipPath, stopPreview],
  );

  const findClipByPath = useCallback(
    (path: string): NarrationClipOption | null => {
      const normalizedPath = path.trim();
      if (!normalizedPath) {
        return null;
      }
      return clipOptions.find((option) => option.path === normalizedPath) ?? null;
    },
    [clipOptions],
  );

  const handleDeleteUploadedClip = useCallback(
    async (clip: NarrationClipOption) => {
      const clipPath = clip.path.trim();
      const clipPublicId = clip.publicId?.trim() ?? "";
      if (!clipPublicId) {
        setUploadError("This upload cannot be deleted because it has no Cloudinary id.");
        return;
      }

      setIsDeletingClip(true);
      setUploadError(null);
      try {
        const response = await fetch("/api/narration-clips", {
          method: "DELETE",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({ publicId: clipPublicId }),
        });
        const payload = (await response.json()) as { error?: string };
        if (!response.ok) {
          throw new Error(payload.error ?? "Failed to delete narration clip.");
        }

        if (previewClipPath === clipPath) {
          stopPreview();
        }

        const nextCore = emptyCoreClipState();
        for (const key of CORE_KEYS) {
          const currentPath = clipMap.core[key].trim();
          nextCore[key] = currentPath === clipPath ? "" : currentPath;
        }

        const nextPreserved: Record<string, string> = {};
        for (const [key, value] of Object.entries(clipMap.preserved)) {
          const currentPath = value.trim();
          if (currentPath && currentPath !== clipPath) {
            nextPreserved[key] = currentPath;
          }
        }

        updateClipMap({
          core: nextCore,
          preserved: nextPreserved,
        });

        await loadClips();
        setDeleteClipTarget(null);
      } catch (error) {
        if (error instanceof Error && error.message.trim()) {
          setUploadError(error.message.trim());
        } else {
          setUploadError("Failed to delete narration clip.");
        }
      } finally {
        setIsDeletingClip(false);
      }
    },
    [clipMap.core, clipMap.preserved, loadClips, previewClipPath, stopPreview, updateClipMap],
  );

  return (
    <EditorCard className="space-y-4">
      <div>
        <h5 className="text-sm font-semibold text-zinc-900">Tap Narration (Optional)</h5>
        <p className="text-xs text-zinc-500">
          Pick clips from the library for core tap keys. Explicit key mapping wins over token + count fallback.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="narration-token">Narration Token</Label>
          <select
            id="narration-token"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
            value={narrationToken}
            onChange={(event) =>
              onChange({ ...value, narrationToken: event.target.value || undefined } as T)
            }
            disabled={disabled}
          >
            <option value="">Select narration token</option>
            {tokenOptions.map((token) => (
              <option key={token} value={token}>
                {token}
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-500">
            Uses the narration library from <code>/sounds-no-video/NARRATION</code> (or default token clips when unavailable).
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="narration-count-mode">Count Mode</Label>
          <select
            id="narration-count-mode"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
            value={mode}
            onChange={(event) => {
              const nextMode = event.target.value as NarrationCountMode;
              onChange({
                ...value,
                narrationCountMode: nextMode,
                narrationFixedCount: nextMode === "fixed" ? value.narrationFixedCount ?? 1 : undefined,
              } as T);
            }}
            disabled={disabled}
          >
            <option value="auto">Auto from tap quantity</option>
            <option value="fixed">Fixed count override</option>
            <option value="none">No count-based fallback</option>
          </select>
        </div>
      </div>

      {mode === "fixed" ? (
        <div className="space-y-2">
          <Label htmlFor="narration-fixed-count">Fixed Count</Label>
          <Input
            id="narration-fixed-count"
            type="number"
            min={1}
            max={50}
            step={1}
            value={value.narrationFixedCount ?? 1}
            onChange={(event) =>
              onChange({
                ...value,
                narrationFixedCount: Math.max(1, parseInt(event.target.value, 10) || 1),
              } as T)
            }
            disabled={disabled}
          />
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h6 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Core Tap Keys</h6>
            <p className="text-xs text-zinc-500">Select clips for prompt, visual, left, and right taps.</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={uploadInputRef}
              type="file"
              accept=".mp3,audio/mpeg"
              className="hidden"
              onChange={handleUploadSelection}
              disabled={disabled || isUploading}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || isUploading}
              className={addButtonClass("gap-1.5")}
              onClick={() => uploadInputRef.current?.click()}
            >
              {isUploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              Upload MP3
            </Button>
          </div>
        </div>

        {clipOptionsError ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {clipOptionsError}
          </p>
        ) : null}

        {uploadError ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{uploadError}</p>
        ) : null}

        {previewError ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{previewError}</p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          {CORE_KEYS.map((coreKey) => {
            const selectedClip = findClipByPath(clipMap.core[coreKey]);
            const canDeleteSelectedClip = isDeletableUploadedClip(selectedClip);
            return (
              <div className="space-y-1.5" key={coreKey}>
                <Label htmlFor={`narration-core-${coreKey}`} className="capitalize">
                  {coreKey}
                </Label>
                <div className="flex items-center gap-2">
                  <select
                    id={`narration-core-${coreKey}`}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                    value={clipMap.core[coreKey]}
                    onFocus={() => setLastEditedClipKey(coreKey)}
                    onChange={(event) => updateClipKey(coreKey, event.target.value)}
                    disabled={disabled}
                  >
                    <option value="">None</option>
                    {clipOptions.map((option) => (
                      <option key={`${coreKey}-${option.path}`} value={option.path}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    className={addButtonClass()}
                    aria-label={`Preview ${coreKey} clip`}
                    disabled={disabled || !clipMap.core[coreKey].trim()}
                    onClick={() => void handlePreviewByPath(clipMap.core[coreKey])}
                  >
                    {isPreviewPlaying && previewClipPath === clipMap.core[coreKey].trim() ? (
                      <Pause className="size-4" />
                    ) : (
                      <Play className="size-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className={addButtonClass("text-red-600 hover:text-red-700")}
                    aria-label={`Delete uploaded ${coreKey} clip`}
                    disabled={disabled || isDeletingClip || !canDeleteSelectedClip}
                    onClick={() => {
                      if (!canDeleteSelectedClip || !selectedClip) {
                        return;
                      }
                      setDeleteClipTarget(selectedClip);
                    }}
                  >
                    {isDeletingClip ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {normalizedExtraClipKeys.length > 0 ? (
        <div className="space-y-3">
          <div>
            <h6 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Pair Tap Keys</h6>
            <p className="text-xs text-zinc-500">Assign a specific clip for each pair tap.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {normalizedExtraClipKeys.map((item) => (
              <div className="space-y-1.5" key={item.key}>
                <Label htmlFor={`narration-extra-${toSafeId(item.key)}`}>{item.label}</Label>
                <select
                  id={`narration-extra-${toSafeId(item.key)}`}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                  value={clipMap.preserved[item.key] ?? ""}
                  onFocus={() => setLastEditedClipKey(item.key)}
                  onChange={(event) => updateClipKey(item.key, event.target.value)}
                  disabled={disabled}
                >
                  <option value="">None</option>
                  {clipOptions.map((option) => (
                    <option key={`${item.key}-${option.path}`} value={option.path}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
        <span className="font-semibold">Fallback preview:</span> {fallbackPreviewPath}
      </div>
      <AdminDeleteConfirmationDialog
        open={deleteClipTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteClipTarget(null);
        }}
        title="Delete uploaded narration clip?"
        description={
          <>
            Delete <span className="font-medium text-zinc-700">{deleteClipTarget?.filename}</span> from the
            upload library and remove it from any keys in this puzzle draft.
          </>
        }
        isDeleting={isDeletingClip}
        onConfirm={() => {
          if (deleteClipTarget) {
            void handleDeleteUploadedClip(deleteClipTarget);
          }
        }}
      />
    </EditorCard>
  );
}

type ClipMapStructuredState = {
  core: Record<CoreClipKey, string>;
  preserved: Record<string, string>;
};

function emptyCoreClipState(): Record<CoreClipKey, string> {
  return {
    prompt: "",
    visual: "",
    left: "",
    right: "",
  };
}

function parseClipMapStructured(map: Record<string, string> | undefined): ClipMapStructuredState {
  const next: ClipMapStructuredState = {
    core: emptyCoreClipState(),
    preserved: {},
  };

  if (!map) {
    return next;
  }

  for (const [rawKey, rawValue] of Object.entries(map)) {
    const key = rawKey.trim();
    const value = rawValue.trim();
    if (!key || !value) {
      continue;
    }

    if (isCoreClipKey(key)) {
      next.core[key] = value;
      continue;
    }

    next.preserved[key] = value;
  }

  return next;
}

function composeClipMap(state: ClipMapStructuredState): Record<string, string> | undefined {
  const entries: Array<[string, string]> = [];

  for (const [key, value] of Object.entries(state.preserved)) {
    const normalizedKey = key.trim();
    const normalizedValue = value.trim();
    if (!normalizedKey || !normalizedValue || isCoreClipKey(normalizedKey)) {
      continue;
    }
    entries.push([normalizedKey, normalizedValue]);
  }

  for (const key of CORE_KEYS) {
    const value = state.core[key].trim();
    if (value) {
      entries.push([key, value]);
    }
  }

  if (entries.length === 0) {
    return undefined;
  }

  return Object.fromEntries(entries);
}

function isCoreClipKey(key: string): key is CoreClipKey {
  return CORE_KEYS.includes(key as CoreClipKey);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isDeletableUploadedClip(clip: NarrationClipOption | null): clip is NarrationClipOption & { publicId: string } {
  if (!clip || clip.origin !== "upload") {
    return false;
  }
  const publicId = clip.publicId?.trim();
  if (!publicId) {
    return false;
  }
  return clip.filename.trim().toLowerCase().endsWith(".mp3");
}

function toSafeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-");
}
