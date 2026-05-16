import { v2 as cloudinary } from "cloudinary";

const VALID_RESOURCE_TYPES = new Set(["image", "video", "raw", "auto"]);
const MAX_SIGNABLE_PARAM_COUNT = 30;
const MAX_PARAM_VALUE_LENGTH = 1000;

function getCloudinarySecret(): string {
  if (process.env.CLOUDINARY_API_SECRET) {
    return process.env.CLOUDINARY_API_SECRET;
  }
  return process.env.CLOUDINARY_URL?.split(":")[2]?.split("@")[0] || "";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const paramsToSign = (body as { paramsToSign?: unknown }).paramsToSign;
  if (!paramsToSign || typeof paramsToSign !== "object" || Array.isArray(paramsToSign)) {
    return Response.json({ error: "`paramsToSign` must be an object." }, { status: 400 });
  }

  const entries = Object.entries(paramsToSign);
  if (entries.length === 0 || entries.length > MAX_SIGNABLE_PARAM_COUNT) {
    return Response.json({ error: "Invalid number of params to sign." }, { status: 400 });
  }

  const sanitizedParams: Record<string, string | number | boolean> = {};
  for (const [key, value] of entries) {
    if (!/^[a-z0-9_]+$/i.test(key)) {
      return Response.json({ error: `Invalid param key: ${key}` }, { status: 400 });
    }
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      return Response.json({ error: `Invalid value type for param: ${key}` }, { status: 400 });
    }
    if (typeof value === "string" && value.length > MAX_PARAM_VALUE_LENGTH) {
      return Response.json({ error: `Param value too long: ${key}` }, { status: 400 });
    }
    sanitizedParams[key] = typeof value === "string" ? value.trim() : value;
  }

  const rawTimestamp = sanitizedParams.timestamp;
  const timestamp =
    typeof rawTimestamp === "number"
      ? rawTimestamp
      : typeof rawTimestamp === "string"
        ? Number(rawTimestamp)
        : NaN;
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return Response.json({ error: "Missing or invalid timestamp." }, { status: 400 });
  }

  const resourceType = sanitizedParams.resource_type;
  if (typeof resourceType === "string" && !VALID_RESOURCE_TYPES.has(resourceType)) {
    return Response.json({ error: "Invalid resource_type." }, { status: 400 });
  }

  const cloudinarySecret = getCloudinarySecret();
  if (!cloudinarySecret) {
    return Response.json({ error: "Cloudinary secret is not configured." }, { status: 500 });
  }

  const signature = cloudinary.utils.api_sign_request(
    sanitizedParams,
    cloudinarySecret
  );

  return Response.json({ signature });
}
