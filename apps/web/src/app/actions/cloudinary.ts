"use server";

import { v2 as cloudinary } from "cloudinary";

const CLOUDINARY_VIDEO_FORMATS = ["mp4", "mov", "webm", "m4v", "avi", "mpeg", "mpg", "ogv"];

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "",
  api_key: process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY || "",
  api_secret: process.env.CLOUDINARY_URL?.split(":")[2]?.split("@")[0] || "" // Extract secret from URL if needed, or simply let the SDK pick it up from CLOUDINARY_URL
});

type CloudinaryVideoResource = {
  public_id: string;
  created_at: string;
  secure_url: string;
  format: string;
  duration?: number;
  bytes?: number;
};

export async function getVideos() {
  try {
    const result = await cloudinary.search
      .expression(
        `resource_type:video AND (${CLOUDINARY_VIDEO_FORMATS.map((format) => `format:${format}`).join(" OR ")})`
      )
      .sort_by("created_at", "desc")
      .max_results(50)
      .execute();

    // Return serializeable data
    return {
      success: true,
      videos: (result.resources as CloudinaryVideoResource[]).map((resource) => ({
        public_id: resource.public_id,
        created_at: resource.created_at,
        url: resource.secure_url,
        format: resource.format,
        duration: resource.duration ?? 0,
        bytes: resource.bytes ?? 0
      }))
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching videos from Cloudinary:", error);
    return { success: false, error: message };
  }
}

export async function deleteVideo(publicId: string) {
  try {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
    return { success: result.result === "ok", result };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`Error deleting video ${publicId}:`, error);
    return { success: false, error: message };
  }
}
