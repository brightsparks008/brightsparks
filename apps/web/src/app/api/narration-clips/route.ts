import { randomUUID } from "node:crypto";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import {
  buildDefaultNarrationClipOptions,
  findExistingNarrationRoot,
  listNarrationClipOptions,
} from "@/lib/narration-assets";
import { buildFileTooLargeMessage } from "@/lib/upload-policy";

const NARRATION_MP3_MAX_BYTES = 15 * 1024 * 1024;

export const runtime = "nodejs";

export async function GET() {
  const narrationRoot = await findExistingNarrationRoot();
  const localClips = narrationRoot ? await listNarrationClipOptions(narrationRoot) : buildDefaultNarrationClipOptions();
  const cloudinaryClips = await listCloudinaryNarrationUploads();
  const indexed = new Map<string, (typeof localClips)[number]>();
  for (const clip of [...cloudinaryClips, ...localClips]) {
    indexed.set(clip.path, clip);
  }
  return NextResponse.json({ clips: [...indexed.values()] });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = (form as unknown as { get(name: string): FormDataEntryValue | null }).get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Upload requires a file field named 'file'." }, { status: 400 });
  }

  const normalizedName = file.name.trim();
  const extension = path.extname(normalizedName).toLowerCase();
  if (extension !== ".mp3") {
    return NextResponse.json({ error: "Only .mp3 narration files are supported." }, { status: 400 });
  }

  if (file.size <= 0) {
    return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
  }

  if (file.size > NARRATION_MP3_MAX_BYTES) {
    return NextResponse.json(
      { error: buildFileTooLargeMessage(normalizedName, file.size, NARRATION_MP3_MAX_BYTES) },
      { status: 400 },
    );
  }

  const sanitizedBaseName = toSafeFilename(path.basename(normalizedName, extension));
  const finalId = `${sanitizedBaseName}-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const bytes = await file.arrayBuffer();
  try {
    const clip = await uploadNarrationToCloudinary({
      bytes: Buffer.from(bytes),
      publicId: finalId,
      filenameBase: sanitizedBaseName,
    });
    return NextResponse.json({
      clip,
    });
  } catch (error) {
    const message = error instanceof Error && error.message.trim()
      ? error.message.trim()
      : "Failed to upload narration clip to Cloudinary.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const publicId = isRecord(payload) && typeof payload.publicId === "string"
    ? payload.publicId.trim()
    : "";

  if (!publicId) {
    return NextResponse.json({ error: "Missing required field: publicId." }, { status: 400 });
  }

  if (!publicId.startsWith("sounds-no-video/NARRATION/_uploads/")) {
    return NextResponse.json({ error: "Only uploaded narration clips can be deleted." }, { status: 400 });
  }

  if (!configureCloudinaryIfPossible()) {
    return NextResponse.json({ error: "Cloudinary is not configured for narration uploads." }, { status: 500 });
  }

  try {
    const uploadMetadata = await getCloudinaryUploadMetadata(publicId);
    if (uploadMetadata === "missing") {
      return NextResponse.json({
        deleted: false,
        missing: true,
      });
    }
    if (!isMp3UploadFormat(uploadMetadata.format)) {
      return NextResponse.json({ error: "Only uploaded .mp3 narration clips can be deleted." }, { status: 400 });
    }

    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "video",
      type: "upload",
      invalidate: true,
    });

    if (result.result !== "ok" && result.result !== "not found") {
      return NextResponse.json({ error: "Failed to delete narration clip." }, { status: 500 });
    }

    return NextResponse.json({
      deleted: result.result === "ok",
      missing: result.result === "not found",
    });
  } catch (error) {
    const message = error instanceof Error && error.message.trim()
      ? error.message.trim()
      : "Failed to delete narration clip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function toSafeFilename(input: string): string {
  const normalized = input
    .toLowerCase()
    .replace(/[^a-z0-9-_ ]+/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return normalized.length > 0 ? normalized : "narration";
}

type CloudinaryNarrationClip = {
  path: string;
  label: string;
  token: string;
  filename: string;
  origin: "upload";
  publicId: string;
};

function getCloudinaryConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret =
    process.env.CLOUDINARY_API_SECRET?.trim() ?? process.env.CLOUDINARY_URL?.split(":")[2]?.split("@")[0] ?? "";
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }
  return { cloudName, apiKey, apiSecret };
}

function configureCloudinaryIfPossible(): boolean {
  const config = getCloudinaryConfig();
  if (!config) {
    return false;
  }
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
  });
  return true;
}

type CloudinaryUploadMetadata =
  | "missing"
  | {
      format: string;
    };

async function getCloudinaryUploadMetadata(publicId: string): Promise<CloudinaryUploadMetadata> {
  try {
    const resource = await cloudinary.api.resource(publicId, {
      resource_type: "video",
      type: "upload",
    });
    return {
      format: typeof resource.format === "string" ? resource.format.trim().toLowerCase() : "",
    };
  } catch (error) {
    if (isCloudinaryNotFoundError(error)) {
      return "missing";
    }
    throw error;
  }
}

function isMp3UploadFormat(format: string): boolean {
  return format === "mp3";
}

function isCloudinaryNotFoundError(
  error: unknown,
): error is { http_code?: number; error?: { message?: string } } {
  if (!error || typeof error !== "object") {
    return false;
  }
  const maybeError = error as { http_code?: unknown; error?: { message?: unknown } };
  if (maybeError.http_code === 404) {
    return true;
  }
  const message = typeof maybeError.error?.message === "string" ? maybeError.error.message.toLowerCase() : "";
  return message.includes("not found");
}

async function listCloudinaryNarrationUploads(): Promise<CloudinaryNarrationClip[]> {
  if (!configureCloudinaryIfPossible()) {
    return [];
  }

  try {
    const result = await cloudinary.api.resources({
      type: "upload",
      resource_type: "video",
      prefix: "sounds-no-video/NARRATION/_uploads/",
      max_results: 100,
      direction: -1,
    });

    const resources = Array.isArray(result.resources) ? result.resources : [];
    return resources
      .map((resource: {
        secure_url?: unknown;
        format?: unknown;
        original_filename?: unknown;
        public_id?: unknown;
      }) => {
        const secureUrl = typeof resource.secure_url === "string" ? resource.secure_url.trim() : "";
        if (!secureUrl) {
          return null;
        }
        const format = typeof resource.format === "string" ? resource.format.trim() : "";
        const originalFilename =
          typeof resource.original_filename === "string" ? resource.original_filename.trim() : "";
        const publicId = typeof resource.public_id === "string" ? resource.public_id.trim() : "";
        const tail = publicId.split("/").pop() ?? "narration";
        const filename = originalFilename
          ? `${originalFilename}${format ? `.${format}` : ""}`
          : `${tail}${format ? `.${format}` : ""}`;
        return {
          path: secureUrl,
          label: `Uploaded / ${filename}`,
          token: "_UPLOADS",
          filename,
          origin: "upload" as const,
          publicId,
        };
      })
      .filter((clip: CloudinaryNarrationClip | null): clip is CloudinaryNarrationClip => clip !== null);
  } catch {
    return [];
  }
}

async function uploadNarrationToCloudinary(input: {
  bytes: Buffer;
  publicId: string;
  filenameBase: string;
}): Promise<CloudinaryNarrationClip> {
  if (!configureCloudinaryIfPossible()) {
    throw new Error("Cloudinary is not configured for narration uploads.");
  }

  const uploadResult = await new Promise<{
    secure_url: string;
    format?: string;
  }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: "video",
        folder: "sounds-no-video/NARRATION/_uploads",
        public_id: input.publicId,
        use_filename: false,
        unique_filename: false,
        overwrite: false,
        format: "mp3",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result?.secure_url) {
          reject(new Error("Cloudinary upload did not return a secure URL."));
          return;
        }
        resolve({
          secure_url: result.secure_url,
          format: result.format,
        });
      },
    );

    stream.end(input.bytes);
  });

  const extension = uploadResult.format?.trim() || "mp3";
  const filename = `${input.filenameBase}.${extension}`;

  return {
    path: uploadResult.secure_url,
    label: `Uploaded / ${filename}`,
    token: "_UPLOADS",
    filename,
    origin: "upload",
    publicId: `sounds-no-video/NARRATION/_uploads/${input.publicId}`,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
