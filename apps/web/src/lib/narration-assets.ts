import { mkdir, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export type NarrationClipOption = {
  path: string;
  label: string;
  token: string;
  filename: string;
  origin: "token" | "upload";
};

const NARRATION_UPLOAD_DIRNAME = "_uploads";
const ALLOWED_AUDIO_EXTENSIONS = new Set([".mp3", ".mp4", ".m4a", ".wav", ".ogg"]);
const DEFAULT_NARRATION_TOKENS = ["APPLE", "BANANA", "CAT", "DOG", "FISH", "STAR", "STRAWBERRY"] as const;
const DEFAULT_NARRATION_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function getNarrationRootCandidates(cwd = process.cwd()): string[] {
  return [
    path.resolve(cwd, "apps/capacitor/public/sounds-no-video/NARRATION"),
    path.resolve(cwd, "../capacitor/public/sounds-no-video/NARRATION"),
    path.resolve(cwd, "public/sounds-no-video/NARRATION"),
  ];
}

export async function findExistingNarrationRoot(): Promise<string | null> {
  for (const candidate of getNarrationRootCandidates()) {
    try {
      const entries = await readdir(candidate, { withFileTypes: true });
      if (entries.some((entry) => entry.isDirectory() || entry.isFile())) {
        return candidate;
      }
    } catch {
      // Keep searching candidates.
    }
  }
  return null;
}

export async function resolveWritableNarrationRoot(): Promise<string> {
  const existingRoot = await findExistingNarrationRoot();
  if (existingRoot) {
    return existingRoot;
  }

  const fallback = path.join(os.tmpdir(), "brightsparks", "narration", "NARRATION");
  if (!fallback) {
    throw new Error("No narration root candidates configured.");
  }
  await mkdir(fallback, { recursive: true });
  return fallback;
}

export function getDefaultNarrationTokens(): string[] {
  return [...DEFAULT_NARRATION_TOKENS];
}

export function buildDefaultNarrationClipOptions(): NarrationClipOption[] {
  const clips: NarrationClipOption[] = [];
  for (const token of DEFAULT_NARRATION_TOKENS) {
    for (const count of DEFAULT_NARRATION_COUNTS) {
      const filename = `${count} ${token}.mp4`;
      clips.push({
        path: `/sounds-no-video/NARRATION/${token}/${filename}`,
        label: `${token} / ${filename}`,
        token,
        filename,
        origin: "token",
      });
    }
  }
  return clips;
}

export function toPublicNarrationPath(narrationRoot: string, absoluteFilePath: string): string {
  const relativePath = path.relative(narrationRoot, absoluteFilePath).replace(/\\/g, "/");
  return `/sounds-no-video/NARRATION/${relativePath}`;
}

export async function listNarrationTokens(narrationRoot: string): Promise<string[]> {
  const entries = await readdir(narrationRoot, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && entry.name !== NARRATION_UPLOAD_DIRNAME)
    .map((entry) => entry.name.trim().toUpperCase())
    .filter((value) => value.length > 0)
    .sort((left, right) => left.localeCompare(right));
}

export async function ensureNarrationUploadsDirectory(narrationRoot: string): Promise<string> {
  const uploadDirectory = path.join(narrationRoot, NARRATION_UPLOAD_DIRNAME);
  await mkdir(uploadDirectory, { recursive: true });
  return uploadDirectory;
}

export async function listNarrationClipOptions(narrationRoot: string): Promise<NarrationClipOption[]> {
  const entries = await readdir(narrationRoot, { withFileTypes: true });
  const clips: NarrationClipOption[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const token = entry.name.trim();
    if (!token) {
      continue;
    }

    const tokenDir = path.join(narrationRoot, entry.name);
    const tokenEntries = await readdir(tokenDir, { withFileTypes: true });

    for (const tokenEntry of tokenEntries) {
      if (!tokenEntry.isFile()) {
        continue;
      }

      const extension = path.extname(tokenEntry.name).toLowerCase();
      if (!ALLOWED_AUDIO_EXTENSIONS.has(extension)) {
        continue;
      }

      const absoluteFilePath = path.join(tokenDir, tokenEntry.name);
      const clipPath = toPublicNarrationPath(narrationRoot, absoluteFilePath);
      const isUpload = token === NARRATION_UPLOAD_DIRNAME;
      const labelPrefix = isUpload ? "Uploaded" : token.toUpperCase();

      clips.push({
        path: clipPath,
        label: `${labelPrefix} / ${tokenEntry.name}`,
        token: token.toUpperCase(),
        filename: tokenEntry.name,
        origin: isUpload ? "upload" : "token",
      });
    }
  }

  return clips.sort((left, right) => {
    if (left.origin !== right.origin) {
      return left.origin === "upload" ? -1 : 1;
    }
    return left.label.localeCompare(right.label);
  });
}
