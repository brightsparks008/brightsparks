"use client"

import type { SyntheticEvent } from "react"
import { motion } from "framer-motion"

export function WelcomeVideoScreen({
  onComplete,
}: {
  onComplete: () => void
}) {
  const handleComplete = () => onComplete()
  const handleVideoError = (event: SyntheticEvent<HTMLVideoElement>) => {
    const root = event.currentTarget.closest("[data-welcome-video-root]")
    const videoLayer = root?.querySelector<HTMLElement>("[data-welcome-video-layer]")
    const fallbackLayer = root?.querySelector<HTMLElement>("[data-welcome-video-fallback]")
    if (videoLayer) {
      videoLayer.style.display = "none"
    }
    if (fallbackLayer) {
      fallbackLayer.style.display = "flex"
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-20 overflow-hidden bg-black"
      data-welcome-video-root
    >
      <div data-welcome-video-layer className="absolute inset-0">
        <video
          data-testid="welcome-video-player"
          className="h-full w-full object-cover"
          autoPlay
          playsInline
          controls={false}
          disablePictureInPicture
          controlsList="nodownload noplaybackrate noremoteplayback"
          onEnded={handleComplete}
          onError={handleVideoError}
        >
          <source src="/videos/welcome-video.mp4" />
        </video>

        <button
          type="button"
          onClick={handleComplete}
          className="absolute bottom-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))] right-4 z-30 rounded-md border border-white/70 bg-black/55 px-4 py-2 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(0,0,0,0.25)] backdrop-blur-[2px]"
        >
          Skip
        </button>
      </div>

      <div
        data-welcome-video-fallback
        className="hidden h-full w-full items-center justify-center px-6"
      >
        <div className="w-full max-w-sm rounded-lg border border-white/20 bg-black/70 p-5 text-center">
          <p className="text-sm font-medium text-white/90">Welcome video could not load.</p>
          <button
            type="button"
            onClick={handleComplete}
            className="mt-4 rounded-md border border-white/70 bg-white/10 px-4 py-2 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(0,0,0,0.2)]"
          >
            Continue
          </button>
        </div>
      </div>
    </motion.div>
  )
}
