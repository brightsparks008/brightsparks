"use client";

import { useEffect, useState } from "react";
import {
  CldUploadWidget,
  CldVideoPlayer,
  type CloudinaryUploadWidgetError,
  type CloudinaryUploadWidgetInfo
} from "next-cloudinary";
import "next-cloudinary/dist/cld-video-player.css";
import { Loader2, Video, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getVideos } from "@/app/actions/cloudinary";
import { getCloudinaryUploadErrorMessage, VIDEO_MAX_BYTES } from "@/lib/upload-policy";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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

interface AdminVideoSelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (url: string) => void;
}

export function AdminVideoSelectorModal({
  open,
  onOpenChange,
  onSelect
}: AdminVideoSelectorModalProps) {
  const [videos, setVideos] = useState<CloudinaryVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fetchVideos = async () => {
    setLoading(true);
    const result = await getVideos();
    if (result.success && result.videos) {
      setVideos(result.videos);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void fetchVideos();
    }
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          setUploadError(null);
        }
        onOpenChange(isOpen);
      }}
    >
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>Select Video</DialogTitle>
              <DialogDescription>
                Choose an existing video or upload a new one to embed.
              </DialogDescription>
            </div>
            <CldUploadWidget
              signatureEndpoint="/api/cloudinary/sign"
              options={{
                sources: ["local", "url", "camera"],
                multiple: false,
                maxFiles: 1,
                resourceType: "video",
                clientAllowedFormats: CLOUDINARY_VIDEO_UPLOAD_FORMATS,
                maxVideoFileSize: VIDEO_MAX_BYTES
              }}
              onError={(error: CloudinaryUploadWidgetError) => {
                setUploadError(getCloudinaryUploadErrorMessage(error, VIDEO_MAX_BYTES));
              }}
              onSuccess={(result) => {
                setUploadError(null);
                if (result.info && typeof result.info !== "string") {
                  const info = result.info as CloudinaryUploadWidgetInfo;
                  onSelect(info.secure_url);
                  onOpenChange(false);
                } else {
                  void fetchVideos();
                }
              }}
            >
              {({ open }) => (
                <Button onClick={() => open()} className="gap-2 shrink-0">
                  <UploadCloud className="h-4 w-4" />
                  Upload New Video
                </Button>
              )}
            </CldUploadWidget>
          </div>
          {uploadError ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {uploadError}
            </div>
          ) : null}
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-1 py-4">
          {loading ? (
            <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
              <div className="flex items-center gap-2 text-sm text-zinc-600">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading video library…
              </div>
            </div>
          ) : videos.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-4">
              <div className="grid min-h-[320px] place-items-center p-8">
                <div className="text-center space-y-3">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100">
                    <Video className="h-7 w-7 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-700">No videos uploaded yet</p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Click Upload New Video to add media to your library.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 bg-zinc-50 p-4 rounded-xl border border-zinc-200">
              {videos.map((video) => (
                <Card
                  key={video.public_id}
                  className="group relative overflow-hidden border border-zinc-200 transition-all hover:border-indigo-500 hover:shadow-md cursor-pointer flex flex-col"
                  onClick={() => {
                    onSelect(video.url);
                    onOpenChange(false);
                  }}
                >
                  <div
                    className="aspect-video bg-black overflow-hidden relative"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <CldVideoPlayer
                      key={video.public_id}
                      id={`mod-vid-${video.public_id.replace(/[^a-zA-Z0-9]/g, "-")}`}
                      width="1920"
                      height="1080"
                      src={video.public_id}
                      colors={{ accent: "#ff0000", base: "#ffffff", text: "#ffffff" }}
                      className="w-full h-full object-contain"
                    />
                    <div
                      className="absolute inset-0 z-10 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(video.url);
                        onOpenChange(false);
                      }}
                    />
                  </div>
                  <CardContent className="p-3 space-y-1.5 bg-zinc-50 flex-1 flex flex-col justify-end">
                    <p
                      className="truncate text-xs font-semibold text-zinc-800"
                      title={video.public_id}
                    >
                      {video.public_id.split("/").pop()}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      Duration: {video.duration ? Math.round(video.duration) + "s" : "N/A"}
                    </p>
                  </CardContent>

                  {/* Selection Overlay */}
                  <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
