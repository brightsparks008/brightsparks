"use client";

import { useCallback, useRef, useState } from "react";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  ImagePlus,
  Loader2,
  Play,
  Search,
  Tag,
  Trash2,
  Upload,
  WandSparkles,
  X
} from "lucide-react";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  buildImageSourceTooLargeMessage,
  formatBytes,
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

type MigrationFailure = {
  filename: string;
  reason: string;
};

type MigrationProgressState = {
  total: number;
  processed: number;
  optimized: number;
  uploaded: number;
  mediaUpdated: number;
  referenceUpdates: number;
  deletedOriginalCount: number;
  committedBatches: number;
};

export function MediaPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Media Library"
          subtitle="Upload and manage images for puzzle editors."
        >
          <MediaLibraryContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function MediaLibraryContent() {
  const [search, setSearch] = useState("");
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    filename: string;
  } | null>(null);
  const [tagEditTarget, setTagEditTarget] = useState<{
    id: string;
    tags: string[];
  } | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [dryRunToken, setDryRunToken] = useState(0);
  const [isMigrationRunning, setIsMigrationRunning] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<MigrationProgressState | null>(null);
  const [migrationFailures, setMigrationFailures] = useState<MigrationFailure[]>([]);
  const [migrationStatusMessage, setMigrationStatusMessage] = useState<string | null>(null);
  const [migrationErrorMessage, setMigrationErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const media = useQuery(api.media.listMedia, {
    ...(search ? { search } : {})
  });
  const uploadLockState = useQuery(api.media.getImageUploadLockState, {});
  const dryRun = useQuery(
    api.media.getImageOptimizationDryRun,
    dryRunToken === 0 ? "skip" : { runToken: dryRunToken }
  );

  const generateUploadUrl = useMutation(api.media.generateUploadUrl);
  const saveMedia = useMutation(api.media.saveMedia);
  const deleteMedia = useMutation(api.media.deleteMedia);
  const updateMediaTags = useMutation(api.media.updateMediaTags);
  const startImageOptimizationMigration = useMutation(api.media.startImageOptimizationMigration);
  const heartbeatImageOptimizationMigration = useMutation(api.media.heartbeatImageOptimizationMigration);
  const finishImageOptimizationMigration = useMutation(api.media.finishImageOptimizationMigration);
  const generateMigrationUploadUrl = useMutation(api.media.generateMigrationUploadUrl);
  const resolveMigrationStorageAsset = useMutation(api.media.resolveMigrationStorageAsset);
  const applyImageOptimizationBatch = useMutation(api.media.applyImageOptimizationBatch);

  const uploadsLocked = Boolean(uploadLockState?.isLocked);
  const dryRunLoading = dryRunToken !== 0 && dryRun === undefined;
  const lockWarning =
    uploadLockState?.isLocked && uploadLockState.isOwnedByCurrentAdmin
      ? "Image uploads are locked while your migration is running."
      : uploadLockState?.isLocked
        ? `Image uploads are locked while ${
            uploadLockState.ownerEmail ? `${uploadLockState.ownerEmail}'s` : "another admin's"
          } migration is running.`
        : null;

  const handleUpload = useCallback(
    async (files: FileList | File[]) => {
      if (uploadProgress !== null) return;
      if (uploadsLocked) {
        setUploadErrors(["Image uploads are temporarily locked while migration is running."]);
        return;
      }

      const fileArray = Array.from(files);
      if (fileArray.length === 0) return;

      setUploadSuccessMessage(null);

      const validationErrors: string[] = [];
      const validFiles: File[] = [];

      for (const file of fileArray) {
        if (!isImageMimeType(file.type)) {
          validationErrors.push(`${file.name} is not a supported image file.`);
          continue;
        }
        if (file.size > IMAGE_SOURCE_MAX_BYTES) {
          validationErrors.push(buildImageSourceTooLargeMessage(file.name, file.size));
          continue;
        }
        validFiles.push(file);
      }

      setUploadErrors(validationErrors);
      setUploadProgress(0);

      if (validFiles.length === 0) {
        setUploadProgress(null);
        return;
      }

      const runtimeErrors: string[] = [];
      let successfulUploads = 0;
      for (let index = 0; index < validFiles.length; index += 1) {
        const file = validFiles[index]!;
        setUploadProgress(Math.round((index / validFiles.length) * 100));

        try {
          const optimized = await optimizeImageForMobile(file);
          const uploadUrl = await generateUploadUrl();

          const uploadResult = await fetch(uploadUrl, {
            method: "POST",
            headers: { "Content-Type": optimized.mimeType },
            body: optimized.file
          });

          if (!uploadResult.ok) {
            throw new Error(`Upload failed: ${uploadResult.statusText}`);
          }

          const payload = (await uploadResult.json()) as { storageId: string };

          await saveMedia({
            storageId: payload.storageId as never,
            filename: optimized.filename,
            mimeType: optimized.mimeType,
            tags: []
          });
          successfulUploads += 1;
        } catch (error) {
          console.error("Upload failed for", file.name, error);
          runtimeErrors.push(toUploadErrorMessage(file, error));
        }

        setUploadProgress(Math.round(((index + 1) / validFiles.length) * 100));
      }

      const combinedErrors = [...validationErrors, ...runtimeErrors];
      setUploadErrors(combinedErrors);

      if (successfulUploads > 0) {
        const fileWord = successfulUploads === 1 ? "image" : "images";
        setUploadSuccessMessage(
          combinedErrors.length > 0
            ? `Uploaded ${successfulUploads} ${fileWord}. Some files could not be uploaded.`
            : `Uploaded ${successfulUploads} ${fileWord} successfully.`
        );
      }

      setTimeout(() => setUploadProgress(null), 800);
    },
    [generateUploadUrl, saveMedia, uploadProgress, uploadsLocked]
  );

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (event.target.files) {
        handleUpload(event.target.files);
        event.target.value = "";
      }
    },
    [handleUpload]
  );

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      if (uploadsLocked) {
        setUploadErrors(["Image uploads are temporarily locked while migration is running."]);
        return;
      }
      if (event.dataTransfer.files.length > 0) {
        handleUpload(event.dataTransfer.files);
      }
    },
    [handleUpload, uploadsLocked]
  );

  const handleDragOver = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      if (!uploadsLocked) {
        setIsDragging(true);
      }
    },
    [uploadsLocked]
  );

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleRunDryRun = useCallback(() => {
    if (isMigrationRunning) {
      return;
    }
    setMigrationStatusMessage(null);
    setMigrationErrorMessage(null);
    setMigrationFailures([]);
    setDryRunToken(Date.now());
  }, [isMigrationRunning]);

  const handleApplyMigration = useCallback(async () => {
    if (!dryRun || dryRun.candidateCount === 0 || isMigrationRunning) {
      return;
    }
    if (uploadsLocked) {
      setMigrationErrorMessage("Image uploads are locked. Wait for the active migration to finish.");
      return;
    }

    setIsMigrationRunning(true);
    setMigrationFailures([]);
    setMigrationStatusMessage(null);
    setMigrationErrorMessage(null);

    const progress: MigrationProgressState = {
      total: dryRun.candidates.length,
      processed: 0,
      optimized: 0,
      uploaded: 0,
      mediaUpdated: 0,
      referenceUpdates: 0,
      deletedOriginalCount: 0,
      committedBatches: 0
    };
    setMigrationProgress({ ...progress });

    const failures: MigrationFailure[] = [];
    let lockId: string | null = null;

    try {
      const lock = await startImageOptimizationMigration();
      lockId = lock.lockId as string;

      const candidates = dryRun.candidates;
      const batchSize = 20;

      for (let offset = 0; offset < candidates.length; offset += batchSize) {
        const batch = candidates.slice(offset, offset + batchSize);
        const commitItems: Array<{
          mediaId: string;
          filename: string;
          oldStorageId: string;
          oldUrl: string;
          newStorageId: string;
          newUrl: string;
          newMimeType: string;
          newSizeBytes: number;
        }> = [];

        await heartbeatImageOptimizationMigration({ lockId: lockId as never });

        for (const candidate of batch) {
          try {
            const sourceResponse = await fetch(candidate.url);
            if (!sourceResponse.ok) {
              throw new Error(`Failed to download source (${sourceResponse.status}).`);
            }
            const sourceBlob = await sourceResponse.blob();
            const sourceFile = new File([sourceBlob], candidate.filename, {
              type: sourceBlob.type || candidate.mimeType
            });

            const optimized = await optimizeImageForMobile(sourceFile, {
              enforceSourceMaxBytes: false
            });
            progress.optimized += 1;

            const uploadUrl = await generateMigrationUploadUrl({ lockId: lockId as never });
            const uploadResponse = await fetch(uploadUrl, {
              method: "POST",
              headers: { "Content-Type": optimized.mimeType },
              body: optimized.file
            });
            if (!uploadResponse.ok) {
              throw new Error(`Failed to upload optimized image (${uploadResponse.status}).`);
            }

            const uploadPayload = (await uploadResponse.json()) as { storageId: string };
            const resolved = await resolveMigrationStorageAsset({
              lockId: lockId as never,
              storageId: uploadPayload.storageId as never
            });

            progress.uploaded += 1;
            commitItems.push({
              mediaId: candidate.mediaId,
              filename: candidate.filename,
              oldStorageId: candidate.storageId,
              oldUrl: candidate.url,
              newStorageId: uploadPayload.storageId,
              newUrl: resolved.url,
              newMimeType: optimized.mimeType,
              newSizeBytes: resolved.sizeBytes ?? optimized.optimizedBytes
            });
          } catch (error) {
            failures.push({
              filename: candidate.filename,
              reason: toMigrationFailureReason(candidate.filename, error)
            });
            setMigrationFailures([...failures]);
          } finally {
            progress.processed += 1;
            setMigrationProgress({ ...progress });
          }
        }

        if (commitItems.length > 0) {
          const applyResult = await applyImageOptimizationBatch({
            lockId: lockId as never,
            items: commitItems.map((item) => ({
              mediaId: item.mediaId as never,
              filename: item.filename,
              oldStorageId: item.oldStorageId as never,
              oldUrl: item.oldUrl,
              newStorageId: item.newStorageId as never,
              newUrl: item.newUrl,
              newMimeType: item.newMimeType,
              newSizeBytes: item.newSizeBytes
            }))
          });

          progress.committedBatches += 1;
          progress.mediaUpdated += applyResult.mediaUpdatedCount;
          progress.referenceUpdates += applyResult.totalReferenceUpdates;
          progress.deletedOriginalCount += applyResult.deletedOriginalCount;
          setMigrationProgress({ ...progress });

          for (const failedEntry of applyResult.failedEntries) {
            failures.push({
              filename: failedEntry.filename,
              reason: failedEntry.reason
            });
          }
          for (const deleteFailure of applyResult.deleteFailures) {
            failures.push({
              filename: deleteFailure.filename,
              reason: deleteFailure.reason
            });
          }
          setMigrationFailures([...failures]);
        }

        await heartbeatImageOptimizationMigration({ lockId: lockId as never });
      }

      if (failures.length > 0) {
        setMigrationStatusMessage(
          `Migration completed with ${failures.length} failed file${failures.length === 1 ? "" : "s"}.`
        );
      } else {
        setMigrationStatusMessage(
          `Migration completed successfully. Optimized ${progress.mediaUpdated} image${
            progress.mediaUpdated === 1 ? "" : "s"
          }.`
        );
      }
    } catch (error) {
      console.error("Migration failed:", error);
      setMigrationErrorMessage(
        error instanceof Error
          ? error.message
          : "Migration failed due to an unexpected error. Please retry."
      );
    } finally {
      if (lockId) {
        try {
          await finishImageOptimizationMigration({ lockId: lockId as never });
        } catch (finishError) {
          console.error("Failed to release migration lock:", finishError);
          setMigrationErrorMessage((previous) =>
            previous
              ? `${previous} Could not release migration lock automatically.`
              : "Could not release migration lock automatically."
          );
        }
      }
      setIsMigrationRunning(false);
    }
  }, [
    applyImageOptimizationBatch,
    dryRun,
    finishImageOptimizationMigration,
    generateMigrationUploadUrl,
    heartbeatImageOptimizationMigration,
    isMigrationRunning,
    resolveMigrationStorageAsset,
    startImageOptimizationMigration,
    uploadsLocked
  ]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteMedia({ mediaId: deleteTarget.id as never });
    } catch (error) {
      console.error("Delete failed:", error);
    }
    setDeleteTarget(null);
  }, [deleteTarget, deleteMedia]);

  const handleAddTag = useCallback(() => {
    if (!tagEditTarget || !tagInput.trim()) return;
    const newTag = tagInput.trim().toLowerCase();
    if (!tagEditTarget.tags.includes(newTag)) {
      const updatedTags = [...tagEditTarget.tags, newTag];
      setTagEditTarget({ ...tagEditTarget, tags: updatedTags });
    }
    setTagInput("");
  }, [tagEditTarget, tagInput]);

  const handleRemoveTag = useCallback(
    (tagToRemove: string) => {
      if (!tagEditTarget) return;
      const updatedTags = tagEditTarget.tags.filter((t) => t !== tagToRemove);
      setTagEditTarget({ ...tagEditTarget, tags: updatedTags });
    },
    [tagEditTarget]
  );

  const handleSaveTags = useCallback(async () => {
    if (!tagEditTarget) return;
    try {
      await updateMediaTags({
        mediaId: tagEditTarget.id as never,
        tags: tagEditTarget.tags
      });
    } catch (error) {
      console.error("Tag update failed:", error);
    }
    setTagEditTarget(null);
    setTagInput("");
  }, [tagEditTarget, updateMediaTags]);

  if (media === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex items-center gap-2 text-sm text-zinc-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading media library...
        </div>
      </div>
    );
  }

  const migrationProgressPercent =
    migrationProgress && migrationProgress.total > 0
      ? Math.round((migrationProgress.processed / migrationProgress.total) * 100)
      : 0;

      const isDevMode = process.env.NODE_ENV === "development";

  return (
    <section className="space-y-4">
      {isDevMode ? (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="space-y-4 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">Mobile Optimization Migration</h3>
                <p className="mt-1 text-xs text-zinc-700">
                  Dry run current media usage, then apply aggressive mobile optimization to all image
                  assets and remap topic/puzzle references.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRunDryRun}
                disabled={dryRunLoading || isMigrationRunning}
                className="gap-1.5"
              >
                {dryRunLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <WandSparkles className="h-4 w-4" />
                )}
                Run Dry Run
              </Button>
            </div>

            {dryRunLoading ? (
              <div className="flex items-center gap-2 text-xs text-zinc-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Calculating dry run...
              </div>
            ) : null}

            {dryRun ? (
              <div className="grid gap-2 text-xs text-zinc-700 sm:grid-cols-2 lg:grid-cols-4">
                <StatPill label="Candidates" value={dryRun.candidateCount.toString()} />
                <StatPill label="Media URLs" value={dryRun.mediaLibraryUrlCount.toString()} />
                <StatPill label="Topic refs" value={dryRun.topicIconReferenceCount.toString()} />
                <StatPill label="Puzzle refs" value={dryRun.totalPuzzleReferenceCount.toString()} />
                <StatPill
                  label="Total refs"
                  value={dryRun.totalReferenceCount.toString()}
                  className="sm:col-span-2 lg:col-span-4"
                />
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={handleApplyMigration}
                disabled={
                  isMigrationRunning ||
                  uploadsLocked ||
                  !dryRun ||
                  dryRunLoading ||
                  dryRun.candidateCount === 0
                }
                className="gap-1.5"
              >
                {isMigrationRunning ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <WandSparkles className="h-4 w-4" />
                )}
                Apply Migration
              </Button>
              {dryRun ? (
                <p className="text-xs text-zinc-600">
                  Last dry run: {formatDateTime(dryRun.generatedAt)}.
                </p>
              ) : null}
            </div>

            {migrationProgress ? (
              <div className="space-y-2 rounded-md border border-zinc-200 bg-white p-3">
                <div className="flex items-center justify-between text-xs text-zinc-700">
                  <span>
                    Processed {migrationProgress.processed}/{migrationProgress.total}
                  </span>
                  <span>{migrationProgressPercent}%</span>
                </div>
                <Progress value={migrationProgressPercent} className="h-2" />
                <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-600 md:grid-cols-4">
                  <span>Optimized: {migrationProgress.optimized}</span>
                  <span>Uploaded: {migrationProgress.uploaded}</span>
                  <span>Media updated: {migrationProgress.mediaUpdated}</span>
                  <span>References remapped: {migrationProgress.referenceUpdates}</span>
                  <span>Originals deleted: {migrationProgress.deletedOriginalCount}</span>
                  <span>Batches committed: {migrationProgress.committedBatches}</span>
                </div>
              </div>
            ) : null}

            {migrationStatusMessage ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {migrationStatusMessage}
              </div>
            ) : null}
            {migrationErrorMessage ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {migrationErrorMessage}
              </div>
            ) : null}
            {migrationFailures.length > 0 ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                <p className="font-medium">Failure report ({migrationFailures.length})</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {migrationFailures.map((failure, index) => (
                    <li key={`${failure.filename}-${failure.reason}-${index}`}>
                      <span className="font-medium">{failure.filename}</span>: {failure.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            placeholder="Search by filename or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        <Button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadProgress !== null || uploadsLocked}
          className="gap-2"
        >
          {uploadProgress !== null ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
          Upload Images
        </Button>
      </div>
      {lockWarning ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{lockWarning}</p>
          </div>
        </div>
      ) : null}
      {uploadErrors.length > 0 ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <p className="font-medium">Some files were skipped.</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {uploadErrors.map((error, index) => (
              <li key={`${error}-${index}`}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {uploadSuccessMessage ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          <p className="font-medium">{uploadSuccessMessage}</p>
        </div>
      ) : null}

      {/* Upload progress */}
      {uploadProgress !== null && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Uploading optimized images...</span>
          </div>
          <Progress value={uploadProgress} className="h-2" />
          <p className="text-xs text-zinc-500">Uploading... {uploadProgress}%</p>
        </div>
      )}

      {/* Drop zone + Grid */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          isDragging ? "border-blue-400 bg-blue-50/60" : "border-zinc-200 bg-transparent"
        } ${uploadsLocked ? "opacity-70" : ""}`}
      >
        {media.length === 0 ? (
          <div className="grid min-h-[320px] place-items-center p-8">
            <div className="text-center space-y-3">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-cyan-100">
                <Upload className="h-7 w-7 text-zinc-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-700">No media uploaded yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Drag and drop images here, or click Upload Images
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {media.map((item) => (
              <Card
                key={item._id}
                className="group relative overflow-hidden border border-zinc-200 transition-shadow hover:shadow-md"
              >
                <div className="aspect-square overflow-hidden bg-zinc-100">
                  <img
                    src={item.url}
                    alt={item.filename}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <CardContent className="p-2 space-y-1.5">
                  <p className="truncate text-xs font-medium text-zinc-700" title={item.filename}>
                    {item.filename}
                  </p>
                  <p className="text-[10px] text-zinc-400">{formatDate(item.uploadedAt)}</p>
                  {typeof item.sizeBytes === "number" ? (
                    <p className="text-[10px] text-zinc-400">{formatBytes(item.sizeBytes)}</p>
                  ) : null}
                  {(item.tags ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {(item.tags ?? []).slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[9px] h-4 px-1">
                          {tag}
                        </Badge>
                      ))}
                      {(item.tags ?? []).length > 3 && (
                        <Badge variant="outline" className="text-[9px] h-4 px-1">
                          +{(item.tags ?? []).length - 3}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
                {/* Hover overlay actions */}
                <div className="absolute inset-x-0 top-0 flex justify-end gap-1 p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-7 w-7 bg-white/90 backdrop-blur-sm shadow-sm"
                    onClick={() =>
                      setTagEditTarget({
                        id: item._id,
                        tags: [...(item.tags ?? [])]
                      })
                    }
                    title="Edit tags"
                  >
                    <Tag className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="destructive"
                    className="h-7 w-7 shadow-sm"
                    onClick={() =>
                      setDeleteTarget({
                        id: item._id,
                        filename: item.filename
                      })
                    }
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete media?</DialogTitle>
            <DialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-zinc-700">{deleteTarget?.filename}</span> from
              storage. Any puzzle editors using this image will need updating.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tag editor dialog */}
      <Dialog
        open={tagEditTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setTagEditTarget(null);
            setTagInput("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Tags</DialogTitle>
            <DialogDescription>
              Add or remove tags to organize your media library.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Add a tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
              />
              <Button size="sm" onClick={handleAddTag} disabled={!tagInput.trim()}>
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[32px]">
              {tagEditTarget?.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-zinc-300/50"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              {tagEditTarget?.tags.length === 0 && (
                <p className="text-xs text-zinc-400 italic">No tags yet</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setTagEditTarget(null);
                setTagInput("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveTags}>Save Tags</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function StatPill({
  label,
  value,
  className
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={`rounded-md border border-zinc-200 bg-white px-3 py-2 ${className ?? ""}`}>
      <p className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="text-sm font-semibold text-zinc-800">{value}</p>
    </div>
  );
}

function toUploadErrorMessage(file: File, error: unknown): string {
  if (error instanceof ImageOptimizationError) {
    return error.message;
  }
  if (error instanceof Error) {
    const normalized = error.message.toLowerCase();
    if (normalized.includes("locked")) {
      return "Image uploads are temporarily locked while migration is running.";
    }
  }
  return `Failed to upload ${file.name}. Please try again.`;
}

function toMigrationFailureReason(filename: string, error: unknown): string {
  if (error instanceof ImageOptimizationError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return `Failed to migrate ${filename}.`;
}

