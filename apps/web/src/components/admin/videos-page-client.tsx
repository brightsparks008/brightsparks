"use client";

import { useEffect, useState } from "react";
import {
  CldUploadWidget,
  CldVideoPlayer,
  type CloudinaryUploadWidgetError,
  type CloudinaryUploadWidgetInfo
} from "next-cloudinary";
import "next-cloudinary/dist/cld-video-player.css";
import { Loader2, Video, Trash2, UploadCloud, Copy, Check } from "lucide-react";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getVideos, deleteVideo } from "@/app/actions/cloudinary";
import { getCloudinaryUploadErrorMessage, VIDEO_MAX_BYTES } from "@/lib/upload-policy";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

const CLOUDINARY_VIDEO_UPLOAD_FORMATS = ["mp4", "mov", "webm", "m4v"];

type CloudinaryVideo = {
  public_id: string;
  created_at: string;
  url: string;
  format: string;
  duration: number;
  bytes: number;
};

export function VideosPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Video Library"
          subtitle="Upload and manage videos using Cloudinary."
        >
          <VideosLibraryContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function VideosLibraryContent() {
  const [videos, setVideos] = useState<CloudinaryVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadId] = useState(() => Date.now().toString());
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleCopyUrl = async (video: CloudinaryVideo) => {
    try {
      if (!video.url) {
        console.error("No URL available for this video");
        return;
      }
      await navigator.clipboard.writeText(video.url);
      setCopiedId(video.public_id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy URL:", err);
    }
  };

  const fetchVideos = async () => {
    setLoading(true);
    const result = await getVideos();
    if (result.success && result.videos) {
      setVideos(result.videos);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchVideos();
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const result = await deleteVideo(deleteTarget);
    if (result.success) {
      setVideos((prev) => prev.filter((v) => v.public_id !== deleteTarget));
    } else {
      console.error("Failed to delete video:", result.error);
    }
    setIsDeleting(false);
    setDeleteTarget(null);
  };

  if (loading) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex items-center gap-2 text-sm text-zinc-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading video library…
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex justify-end">
        <CldUploadWidget
          signatureEndpoint="/api/cloudinary/sign"
          options={{
            sources: ["local", "url", "camera"],
            multiple: true,
            maxFiles: 5,
            resourceType: "video",
            clientAllowedFormats: CLOUDINARY_VIDEO_UPLOAD_FORMATS,
            maxVideoFileSize: VIDEO_MAX_BYTES
          }}
          onError={(error: CloudinaryUploadWidgetError) => {
            setUploadError(getCloudinaryUploadErrorMessage(error, VIDEO_MAX_BYTES));
          }}
          onSuccess={(result) => {
            setUploadError(null);
            console.log("Upload Success:", result.info);
            // Append the video immediately to the state because Cloudinary's search API has a slight delay
            if (result.info && typeof result.info !== "string") {
              const info = result.info as CloudinaryUploadWidgetInfo;
              const duration = typeof info.duration === "number" ? info.duration : 0;
              const bytes = typeof info.bytes === "number" ? info.bytes : 0;
              const format = typeof info.format === "string" ? info.format : "mp4";
              const newVideo: CloudinaryVideo = {
                public_id: info.public_id,
                created_at: info.created_at,
                url: info.secure_url,
                format,
                duration,
                bytes
              };
              setVideos((prev) => [newVideo, ...prev]);
            } else {
              // Fallback
              void fetchVideos();
            }
          }}
        >
          {({ open }) => (
            <Button onClick={() => open()} className="gap-2">
              <UploadCloud className="h-4 w-4" />
              Upload Videos
            </Button>
          )}
        </CldUploadWidget>
      </div>
      {uploadError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {uploadError}
        </div>
      ) : null}

      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        {videos.length === 0 ? (
          <div className="grid min-h-[320px] place-items-center p-8">
            <div className="text-center space-y-3">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100">
                <Video className="h-7 w-7 text-indigo-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-700">No videos uploaded yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Click Upload Videos to add media to your library.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {videos.map((video) => (
              <Card
                key={video.public_id}
                className="group relative overflow-hidden border border-zinc-200 transition-shadow hover:shadow-md"
              >
                <div className="aspect-video bg-black overflow-hidden relative">
                  <CldVideoPlayer
                    key={`${video.public_id}-${loadId}`}
                    id={`vid-${video.public_id.replace(/[^a-zA-Z0-9]/g, "-")}-${loadId}`}
                    width="1920"
                    height="1080"
                    src={video.public_id}
                    colors={{ accent: "#ff0000", base: "#ffffff", text: "#ffffff" }}
                    className="w-full h-full object-contain"
                  />
                </div>
                <CardContent className="p-3 space-y-1.5 bg-zinc-50">
                  <p
                    className="truncate text-xs font-semibold text-zinc-800"
                    title={video.public_id}
                  >
                    {video.public_id.split("/").pop()}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    Uploaded: {new Date(video.created_at).toLocaleDateString()}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    Duration: {video.duration ? Math.round(video.duration) + "s" : "N/A"} | Format:{" "}
                    {video.format.toUpperCase()}
                  </p>
                </CardContent>

                <div className="absolute top-2 right-2 flex gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-8 w-8 shadow-sm backdrop-blur-md opacity-90 hover:opacity-100"
                    onClick={() => void handleCopyUrl(video)}
                    title="Copy Public URL"
                  >
                    {copiedId === video.public_id ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="destructive"
                    className="h-8 w-8 shadow-sm backdrop-blur-md opacity-90 hover:opacity-100"
                    onClick={() => setDeleteTarget(video.public_id)}
                    title="Delete Video"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete video?</DialogTitle>
            <DialogDescription>
              This will permanently delete the video from Cloudinary. This action cannot be undone.
              Are you sure?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
