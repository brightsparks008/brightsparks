"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Check, RefreshCcw, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { getRandomMessage as getRandomMessageFromData } from "@/lib/game-data-loader"
import type { GameData, GameObject } from "@/types/game-types"
import type { GameScreen } from "@/components/math-game/game-flow"
import { ScreenFlash, FloatingStars, FeedbackConfetti, Mascot } from "@/components/math-game/shared-ui"

export function FeedbackOverlay({
  state,
  correctLabel,
  objectType,
  hintText,
  onComplete,
  gameData,
}: {
  state: GameScreen
  correctLabel: string
  objectType?: GameObject
  hintText?: string
  onComplete: () => void
  gameData: GameData
}) {
  const [message, setMessage] = useState("")
  const isCompletingRef = useRef(false)

  const completeOverlay = useCallback(() => {
    if (isCompletingRef.current) return
    isCompletingRef.current = true
    onComplete()
  }, [onComplete])

  useEffect(() => {
    if (state === "correct") {
      setMessage(getRandomMessageFromData(gameData, "correct"))
    } else if (state === "incorrect") {
      setMessage(getRandomMessageFromData(gameData, "incorrect"))
    }
  }, [state, gameData])

  useEffect(() => {
    isCompletingRef.current = false
  }, [state])

  useEffect(() => {
    if (state === "correct" || state === "incorrect") {
      const timer = setTimeout(completeOverlay, state === "correct" ? 1600 : 1400)
      return () => clearTimeout(timer)
    }
  }, [state, completeOverlay])

  return (
    <AnimatePresence>
      {(state === "correct" || state === "incorrect") && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={completeOverlay}
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center z-10 cursor-pointer",
            state === "correct"
              ? "bg-emerald-950/50 backdrop-blur-sm"
              : "bg-amber-950/40 backdrop-blur-sm",
          )}
        >
          <ScreenFlash
            color={state === "correct" ? "rgba(34, 197, 94, 0.35)" : "rgba(245, 158, 11, 0.2)"}
            isActive={state === "correct" || state === "incorrect"}
          />

          {state === "correct" && (
            <>
              <FloatingStars count={8} />
              <FeedbackConfetti />
            </>
          )}

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="flex flex-col items-center"
          >
            <Mascot
              message={message}
              emotion={state === "correct" ? "excited" : "sad"}
              size="medium"
            />

            {state === "incorrect" && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.15 }}
                className="mt-3 max-w-xs rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-50 to-orange-50 px-5 py-3 shadow-[0_8px_24px_rgba(217,119,6,0.2)]"
              >
                <p className="text-center text-base font-black text-amber-900 sm:text-lg">
                  Almost! Try again 💪
                </p>
                <p className="mt-1 text-center text-sm font-semibold text-amber-700">
                  {hintText ?? (
                    objectType
                      ? `Look for ${correctLabel} ${correctLabel === "1" ? objectType.singular : objectType.plural}.`
                      : `Look for ${correctLabel}.`
                  )}
                </p>
              </motion.div>
            )}

            {state === "correct" ? (
              <motion.button
                type="button"
                aria-label="Continue to next question"
                onClick={(event) => {
                  event.stopPropagation()
                  completeOverlay()
                }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 250, damping: 14, delay: 0.2 }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                className="mt-4 flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-green-500 px-6 py-4 text-white shadow-[0_10px_30px_rgba(16,185,129,0.4)] sm:px-8 sm:py-5"
              >
                <Check className="h-8 w-8 sm:h-10 sm:w-10" strokeWidth={3} />
                <ArrowRight className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />
              </motion.button>
            ) : (
              <motion.button
                type="button"
                aria-label="Try again"
                onClick={(event) => {
                  event.stopPropagation()
                  completeOverlay()
                }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 250, damping: 14, delay: 0.2 }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                className="mt-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 p-4 text-white shadow-[0_10px_30px_rgba(245,158,11,0.35)] sm:p-5"
              >
                <RefreshCcw className="h-9 w-9 sm:h-11 sm:w-11" strokeWidth={2.5} />
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
