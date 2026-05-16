export const IMAGE_SOURCE_MAX_BYTES = 1 * 1024 * 1024;
export const IMAGE_OUTPUT_MAX_BYTES = 1 * 1024 * 1024;
export const IMAGE_MAX_DIMENSION = 1024;
export const IMAGE_JPEG_QUALITY_STEPS = [0.65, 0.58, 0.5, 0.42] as const;
export const VIDEO_MAX_BYTES = 100 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${kilobytes.toFixed(1)} KB`;
  const megabytes = kilobytes / 1024;
  if (megabytes < 1024) return `${megabytes.toFixed(1)} MB`;
  const gigabytes = megabytes / 1024;
  return `${gigabytes.toFixed(1)} GB`;
}

export function buildFileTooLargeMessage(filename: string, size: number, maxBytes: number): string {
  return `${filename} is ${formatBytes(size)}. Max allowed is ${formatBytes(maxBytes)}.`;
}

export function buildImageSourceTooLargeMessage(filename: string, size: number): string {
  return `${filename} is ${formatBytes(size)}. Source image must be ${formatBytes(IMAGE_SOURCE_MAX_BYTES)} or smaller.`;
}

export function buildImageOutputTooLargeMessage(filename: string, size: number): string {
  return `${filename} optimized to ${formatBytes(size)}, which is still above the ${formatBytes(IMAGE_OUTPUT_MAX_BYTES)} limit.`;
}

export function isImageMimeType(mimeType: string): boolean {
  return mimeType.startsWith("image/");
}

export function getCloudinaryUploadErrorMessage(error: unknown, maxBytes: number): string {
  const fallback = `Upload failed. Max allowed is ${formatBytes(maxBytes)}.`;

  if (typeof error === "string") {
    const normalized = error.toLowerCase();
    if (normalized.includes("size") || normalized.includes("file")) {
      return `Video is too large. Max allowed is ${formatBytes(maxBytes)}.`;
    }
    return error || fallback;
  }

  if (!error || typeof error !== "object") {
    return fallback;
  }

  const errorRecord = error as { status?: unknown; statusText?: unknown };
  const statusText = typeof errorRecord.statusText === "string" ? errorRecord.statusText : "";
  const status = typeof errorRecord.status === "string" ? errorRecord.status : "";
  const combined = `${statusText} ${status}`.trim().toLowerCase();

  if (
    combined.includes("size") ||
    combined.includes("file") ||
    combined.includes("max") ||
    combined.includes("limit")
  ) {
    return `Video is too large. Max allowed is ${formatBytes(maxBytes)}.`;
  }

  if (statusText) {
    return `Upload failed: ${statusText}`;
  }

  if (status) {
    return `Upload failed: ${status}`;
  }

  return fallback;
}
