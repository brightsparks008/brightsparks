"use client"

import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { Check, X, Trophy, Sparkles, Play, Home, Compass, Rocket, Lock, Smartphone, RotateCcw } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { useScreenSize } from "@/hooks/use-screen-size"
import { RESPONSIVE_SIZES, LAYOUT_CONFIG, getVisualObjectSize, getMaxVisualObjects } from "@/lib/responsive-utils"
import type { AnswerOption, GameData, GameObject, Grade, Persona } from "@/types/game-types"
import type { TopicId } from "@/types/game-types"

/**
 * Generates level-map node positions and SVG path for any level count,
 * creating an organic winding adventure-map journey feel.
 *
 * Landscape mode: nodes wind left→right in a flowing S-curve with natural
 * Y variation — not a mechanical top/bottom zigzag.
 * Portrait mode: nodes wind top→bottom in alternating columns with S-curves.
 */
export function getLevelMapLayout(levelCount: number, isPortrait: boolean) {
  const n = Math.max(levelCount, 1)
  const stops: Array<{ x: number; y: number }> = []

  if (isPortrait) {
    // Portrait: Wind from top-left to bottom-right in two offset columns,
    // with S-curves snaking between them.
    // Rows of 2 nodes, offset so the path curves naturally.
    const yStart = 14
    const yEnd = 87
    const yStep = n > 1 ? (yEnd - yStart) / (n - 1) : 0

    // X positions: left column is slightly offset for each row pair
    // to avoid a mechanical look
    const xPositions = [22, 72, 28, 68, 18, 76, 25, 70]

    for (let i = 0; i < n; i++) {
      const y = n === 1 ? (yStart + yEnd) / 2 : yStart + i * yStep
      const x = n === 1 ? 48 : (xPositions[i % xPositions.length] ?? 48)
      stops.push({ x, y })
    }
  } else {
    // Landscape: Nodes progress left→right, with Y positions following
    // a sinusoidal wave that creates a flowing winding path.
    // Nodes are NOT evenly spaced in X — they cluster slightly in groups
    // to create natural-looking "sections" of the journey.
    const xStart = 10
    const xEnd = 90
    const xRange = xEnd - xStart

    // Y: flows along a sine wave, centred around midY with amplitude
    const midY = 52
    const amplitude = 22
    // Frequency: complete ~1.5 full waves across the map for a nice S/W feel
    const freq = (1.5 * 2 * Math.PI) / Math.max(n - 1, 1)

    // Phase offsets: first node starts at bottom to give a rising feeling
    const phaseOffset = Math.PI * 0.75

    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1)
      const x = xStart + t * xRange
      // Sine wave Y with slight randomisation per-node for organic feel
      const sineY = midY + amplitude * Math.sin(i * freq + phaseOffset)
      // Small per-node nudge based on index to break symmetry
      const nudge = ((i * 7) % 9) - 4
      const y = Math.min(85, Math.max(18, Math.round(sineY + nudge * 0.4)))
      stops.push({ x: Math.round(x * 10) / 10, y })
    }
  }

  // Build a smooth cubic-bezier path using catmull-rom-inspired tangents.
  // For each segment, the control points are derived from the neighbouring
  // node positions so the path flows through every node smoothly.
  const path = buildSmoothPath(stops)

  return { stops, path }
}

/**
 * Build a smooth SVG cubic-bezier path through all given stop points.
 * Uses catmull-rom → cubic-bezier conversion so the curve passes through
 * every node (not just near them) and the tangents feel organic.
 */
function buildSmoothPath(stops: Array<{ x: number; y: number }>): string {
  if (stops.length === 0) return ""
  if (stops.length === 1) return `M ${stops[0]!.x} ${stops[0]!.y}`
  if (stops.length === 2) {
    return `M ${stops[0]!.x} ${stops[0]!.y} L ${stops[1]!.x} ${stops[1]!.y}`
  }

  // Catmull-rom tension (0 = sharp, 0.5 = classic, lower = tighter turns)
  const alpha = 0.4

  let d = `M ${stops[0]!.x} ${stops[0]!.y}`

  for (let i = 0; i < stops.length - 1; i++) {
    // Look one node behind and one ahead for tangent calculation
    const p0 = stops[Math.max(i - 1, 0)]!
    const p1 = stops[i]!
    const p2 = stops[i + 1]!
    const p3 = stops[Math.min(i + 2, stops.length - 1)]!

    // Catmull-rom → bezier control points
    const cp1x = p1.x + (p2.x - p0.x) * alpha
    const cp1y = p1.y + (p2.y - p0.y) * alpha
    const cp2x = p2.x - (p3.x - p1.x) * alpha
    const cp2y = p2.y - (p3.y - p1.y) * alpha

    d += ` C ${Math.round(cp1x * 10) / 10} ${Math.round(cp1y * 10) / 10}, ${Math.round(cp2x * 10) / 10} ${Math.round(cp2y * 10) / 10}, ${p2.x} ${p2.y}`
  }

  return d
}

/** @deprecated Use getLevelMapLayout instead */
export function getGradeCalibrationStops(levelCount: number, isPortrait: boolean) {
  return getLevelMapLayout(levelCount, isPortrait).stops
}

/** @deprecated Use getLevelMapLayout instead */
export function getGradeCalibrationPath(levelCount: number, isPortrait: boolean) {
  return getLevelMapLayout(levelCount, isPortrait).path
}


export function SceneBackground({
  src,
  overlay = "rgba(0,0,0,0.18)",
  priority = false,
}: {
  src: string
  overlay?: string
  priority?: boolean
}) {
  return (
    <>
      <div className="pointer-events-none absolute inset-0" style={{ zIndex: 0 }}>
        <Image
          src={src}
          alt=""
          fill
          className="object-cover"
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          sizes="100vw"
        />
      </div>
      <div className="pointer-events-none absolute inset-0" style={{ background: overlay, zIndex: 0 }} />
    </>
  )
}

export function GradeProgressPath({ 
  availableGrades,
  selectedPersona 
}: { 
  availableGrades: Grade[]
  selectedPersona?: string
}) {
  const screen = useScreenSize()
  const isPortrait = screen.isPortrait
  const gradeCount = availableGrades.length

  const pathData = getGradeCalibrationPath(gradeCount, isPortrait)
  const stops = getGradeCalibrationStops(gradeCount, isPortrait)

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ zIndex: 10 }}
    >
      <defs>
        <filter id="pathGlow">
          <feGaussianBlur stdDeviation="0.8" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      
      {/* Shadow path */}
      <motion.path
        d={pathData}
        fill="none"
        stroke="rgba(0,0,0,0.35)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: "easeInOut" }}
      />
      
      {/* Main white path */}
      <motion.path
        d={pathData}
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="3 2.2"
        filter="url(#pathGlow)"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 2, ease: "easeInOut", delay: 0.2 }}
      />
      
      {/* Animated step circles */}
      {stops.map((stop, index) => (
        <g key={index}>
          {/* Pulsing outer ring */}
          <motion.circle
            cx={stop.x}
            cy={stop.y}
            r="5.4"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="0.9"
            opacity="0.7"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ 
              scale: [1, 1.3, 1],
              opacity: [0.7, 0.3, 0.7]
            }}
            transition={{ 
              duration: 2,
              repeat: 2,
              delay: 0.5 + index * 0.15
            }}
            style={{ transformOrigin: `${stop.x}% ${stop.y}%` }}
          />
          
          {/* Main circle */}
          <motion.circle
            cx={stop.x}
            cy={stop.y}
            r="2.2"
            fill="white"
            stroke="rgba(0,0,0,0.3)"
            strokeWidth="0.6"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ 
              type: "spring",
              stiffness: 300,
              damping: 15,
              delay: 0.5 + index * 0.15
            }}
            style={{ transformOrigin: `${stop.x}% ${stop.y}%` }}
          />
        </g>
      ))}
    </svg>
  )
}

export function FeedbackConfetti() {
  const shouldReduceMotion = useReducedMotion()
  const screen = useScreenSize()
  const maxCount = screen.isMobile ? 8 : screen.isTablet ? 10 : 12
  const positions = Array.from({ length: maxCount }, (_, i) => 4 + i * (90 / Math.max(maxCount - 1, 1)))

  if (shouldReduceMotion) {
    return null
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {positions.map((left, i) => (
        <motion.div
          key={i}
          className="absolute text-base sm:text-lg"
          initial={{ left: `${left}%`, top: "-8%", opacity: 0, scale: 0.8 }}
          animate={{
            top: "104%",
            opacity: [0, 0.9, 0.8, 0],
            rotate: [0, (i % 2 === 0 ? 1 : -1) * 180],
            scale: [0.8, 1, 0.9],
          }}
          transition={{ duration: 1.55 + (i % 3) * 0.2, delay: i * 0.05, ease: "easeOut" }}
        >
          {["🎊", "🎉", "✨", "⭐", "🌟", "🎈"][i % 6]}
        </motion.div>
      ))}
    </div>
  )
}

// Mascot component with speech bubble and animations
export function Mascot({ 
  message, 
  emotion = "happy",
  size = "medium"
}: { 
  message: string
  emotion?: "happy" | "excited" | "thinking" | "sad"
  size?: "small" | "medium" | "large"
}) {
  const screen = useScreenSize()
  
  const sizeClasses = {
    small: screen.isMobile ? 'w-14 h-14' : screen.isTablet ? 'w-18 h-18' : 'w-20 h-20',
    medium: screen.isMobile ? 'w-20 h-20' : screen.isTablet ? 'w-26 h-26' : 'w-28 h-28',
    large: screen.isMobile ? 'w-24 h-24' : screen.isTablet ? 'w-30 h-30' : 'w-32 h-32'
  }

  const speechBubbleSize = screen.isMobile ? 'max-w-[160px]' : screen.isTablet ? 'max-w-[200px]' : 'max-w-[240px]'
  const textSize = screen.isMobile ? 'text-sm' : 'text-base'

  const emotionAnimations = {
    happy: { rotate: [0, -3, 3, 0], transition: { duration: 2, repeat: 2 } },
    excited: { 
      scale: [1, 1.15, 1], 
      rotate: [0, -8, 8, 0], 
      transition: { duration: 0.6, repeat: 3, repeatDelay: 0.2 } 
    },
    thinking: { rotate: [0, 5, 0], transition: { duration: 1.5, repeat: 2 } },
    sad: { 
      x: [0, -6, 6, 0], 
      transition: { duration: 0.5, repeat: 2, repeatDelay: 0.5 } 
    }
  }

  return (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2">
      {/* Speech bubble */}
      <motion.div
        initial={{ opacity: 0, scale: 0, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        key={message}
        className={cn(
          "relative bg-card border-3 border-border rounded-2xl px-3 py-1.5 sm:px-4 sm:py-2 shadow-lg",
          speechBubbleSize
        )}
      >
        <p className={cn("font-bold text-foreground text-center leading-tight", textSize)}>
          {message}
        </p>
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-card border-r-3 border-b-3 border-border rotate-45" />
      </motion.div>

      {/* Mascot image */}
      <motion.div
        animate={emotionAnimations[emotion]}
        className={cn("relative", sizeClasses[size])}
      >
        <Image
          src="/images/mascot-icon.webp"
          alt="Sparky the lightbulb mascot"
          fill
          className="object-contain drop-shadow-lg"
          loading="lazy"
          sizes="128px"
        />
      </motion.div>
    </div>
  )
}

// Visual objects display for counting/math
export function VisualObjects({ 
  count, 
  emoji, 
  isAnimating,
  sizeVariant = "default",
  shouldSpin = false,
  shouldFlyUp = false,
  shouldShake = false,
  onPress,
}: { 
  count: number
  emoji: string
  isAnimating: boolean
  sizeVariant?: "default" | "compact"
  shouldSpin?: boolean
  shouldFlyUp?: boolean
  shouldShake?: boolean
  onPress?: () => void
}) {
  const screen = useScreenSize()
  const displayCount = getMaxVisualObjects(screen.size, count)
  const emojiSize = sizeVariant === "compact" ? getVisualObjectSize(screen.size, "compact") : getVisualObjectSize(screen.size)
  const showEllipsis = count > displayCount
  const maxWidth = screen.isMobile ? 'max-w-[280px]' : screen.isTablet ? 'max-w-[400px]' : 'max-w-[500px]'

  const content = (
    <div className={cn("flex flex-wrap justify-center items-center relative", RESPONSIVE_SIZES.gap.sm, maxWidth)}>
      {Array.from({ length: displayCount }).map((_, index) => {
        let initial, animate, transition
        
        if (shouldSpin) {
          initial = { scale: 0, rotate: -180, opacity: 0 }
          animate = { 
            scale: isAnimating ? [0, 1.3, 1.1, 1] : 1, 
            rotate: [0, 360, 720],
            opacity: 1
          }
          transition = {
            type: "tween",
            ease: "easeOut",
            delay: index * 0.06,
            duration: 0.8
          }
        } else if (shouldFlyUp) {
          initial = { scale: 1, rotate: 0, y: 0 }
          animate = { 
            scale: [1, 1.3, 1.2, 0.8, 0], 
            rotate: [0, 20, -20, 40, 360],
            y: [-10, -80, -180, -250],
            opacity: [1, 1, 0.8, 0],
          }
          transition = {
            duration: 1.8,
            delay: index * 0.05,
            ease: "easeOut"
          }
        } else if (shouldShake) {
          initial = { scale: 1, rotate: 0 }
          animate = { 
            scale: [1, 0.9, 1.1, 0.9, 1], 
            rotate: [0, -15, 15, -15, 15, -10, 10, 0],
            x: [0, -12, 12, -10, 10, -8, 8, -5, 5, 0],
          }
          transition = {
            duration: 0.7,
            delay: index * 0.04,
            ease: "easeInOut"
          }
        } else {
          // Default animation - dramatic spin in
          initial = { scale: 0, rotate: -180, opacity: 0 }
          animate = { 
            scale: isAnimating ? [0, 1.2, 1] : 1, 
            rotate: [0, 360],
            opacity: 1
          }
          transition = {
            type: "tween",
            ease: "easeOut",
            delay: index * 0.07,
          }
        }
        
        return (
          <motion.div
            key={index}
            initial={initial}
            animate={animate}
            transition={transition as any}
            className={cn(emojiSize, "select-none")}
          >
            {emoji}
          </motion.div>
        )
      })}
      {showEllipsis && (
        <motion.span
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3, delay: displayCount * 0.07 }}
          className={cn(emojiSize, "text-foreground/50")}
        >
          +{count - displayCount}
        </motion.span>
      )}
    </div>
  )

  if (!onPress) {
    return content
  }

  return (
    <button
      type="button"
      onClick={onPress}
      className="w-full rounded-xl text-left"
      aria-label={`Play narration for ${count} ${emoji}`}
    >
      {content}
    </button>
  )
}

export function ScreenFlash({ color, isActive }: { color: string; isActive: boolean }) {
  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.5, 0.3, 0.5, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, times: [0, 0.2, 0.4, 0.6, 1] }}
          className="absolute inset-0 pointer-events-none z-40"
          style={{ backgroundColor: color }}
        />
      )}
    </AnimatePresence>
  )
}

export function FloatingStars({ count = 12 }: { count?: number }) {
  const shouldReduceMotion = useReducedMotion()
  const screen = useScreenSize()
  const maxCount = screen.isMobile ? 6 : screen.isTablet ? 8 : 10
  const effectiveCount = Math.min(count, maxCount)
  const positions = Array.from({ length: effectiveCount }, (_, i) => {
    const base = (i * 137) % 100
    return {
      x: base,
      y: (base * 7) % 100,
      delay: i * 0.1,
      duration: 1.9 + (i % 4) * 0.25
    }
  })

  if (shouldReduceMotion) {
    return null
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {positions.map((pos, i) => (
        <motion.div
          key={i}
          className="absolute text-2xl sm:text-3xl"
          initial={{
            left: `${pos.x}%`,
            top: "110%",
            opacity: 0,
            scale: 0,
          }}
          animate={{
            top: "-16%",
            opacity: [0, 0.9, 0.8, 0],
            scale: [0, 1.15, 1, 0],
            rotate: [0, 180],
          }}
          transition={{
            duration: pos.duration,
            delay: pos.delay,
            ease: "easeOut",
          }}
        >
          {["⭐", "✨", "🌟", "💫", "🌠", "⚡"][i % 6]}
        </motion.div>
      ))}
    </div>
  )
}

export function ScoreDisplay({ score, streak, compact = false }: { score: number; streak: number; compact?: boolean }) {
  const shouldReduceMotion = useReducedMotion()
  return (
    <motion.div className="flex items-center justify-center gap-2" layout>
      <motion.div 
        className="flex items-center gap-2 rounded-xl border border-white/70 bg-white/62 px-3 py-2 text-slate-700 shadow-[0_5px_14px_rgba(15,23,42,0.16)] backdrop-blur-sm"
      >
        <Trophy className={compact ? "h-4 w-4 text-amber-500" : "h-5 w-5 text-amber-500"} />
        <motion.span 
          key={score}
          initial={shouldReduceMotion ? false : { scale: 1.1 }}
          animate={shouldReduceMotion ? {} : { scale: 1 }}
          className={compact ? "text-sm font-black text-slate-900" : "text-base font-black text-slate-900"}
        >
          {score}
        </motion.span>
      </motion.div>

      <AnimatePresence>
        {streak >= 2 && (
          <motion.div 
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-100/90 px-2.5 py-2 text-amber-800 shadow-[0_5px_14px_rgba(217,119,6,0.18)]"
          >
            <Sparkles className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
            <span className={compact ? "text-xs font-black" : "text-sm font-black"}>
              {streak}x
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// Answer button with emoji visual
export function AnswerButton({
  option,
  emoji,
  onClick,
  disabled,
  showResult,
  isSelected,
  hinted = false,
  isNarratedActive = false,
}: {
  option: AnswerOption
  emoji: string
  onClick: () => void
  disabled: boolean
  showResult: boolean
  isSelected: boolean
  hinted?: boolean
  isNarratedActive?: boolean
}) {
  const screen = useScreenSize()

  const getButtonStyle = () => {
    if (showResult && option.isCorrect) {
      return "border-emerald-400 bg-emerald-100 text-emerald-900 shadow-[0_0_0_3px_rgba(52,211,153,0.3)]"
    }
    if (showResult && isSelected && !option.isCorrect) {
      return "border-rose-400 bg-rose-100 text-rose-900"
    }
    return "border-amber-200/70 bg-amber-50/70 text-slate-900 hover:border-amber-300 hover:bg-amber-50/90"
  }

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      whileHover={{ scale: disabled ? 1 : 1.01 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      animate={
        showResult && option.isCorrect
          ? { scale: [1, 1.12, 1] }
          : showResult && isSelected && !option.isCorrect
            ? { x: [0, -10, 10, -8, 8, -4, 4, 0] }
            : !disabled && !showResult && isNarratedActive
              ? {
                  opacity: [1, 0.72, 1],
                  transition: { duration: 0.65, repeat: 3, ease: "easeInOut" },
                }
              : {}
      }
      transition={
        showResult && option.isCorrect
          ? { duration: 0.3, ease: "easeOut" }
          : showResult && isSelected && !option.isCorrect
            ? { duration: 0.4, ease: "easeInOut" }
            : undefined
      }
      className={cn(
        "relative flex flex-col items-center justify-center",
        "rounded-xl border shadow-[0_6px_16px_rgba(15,23,42,0.16)] backdrop-blur-sm transition-colors duration-150",
        "font-semibold",
        "disabled:cursor-not-allowed",
        hinted && "border-amber-300 bg-amber-100/85",
        isNarratedActive && !showResult && "border-indigo-300",
        getButtonStyle()
      )}
      style={{
        width: screen.isLandscape ? "clamp(90px, 16vw, 140px)" : "clamp(124px, 18vw, 176px)",
        height: screen.isLandscape ? "clamp(58px, 13vh, 80px)" : "clamp(84px, 11vh, 112px)",
        gap: "clamp(0.15rem, 0.6vh, 0.4rem)",
      }}
    >
      <span className="flex items-center font-black" style={{ fontSize: 'clamp(1rem, 2.3vh, 1.3rem)', gap: '0.35rem' }}>
        {option.value} <span style={{ fontSize: 'clamp(1.25rem, 2.8vh, 1.65rem)' }}>{emoji}</span>
      </span>
      {showResult && option.isCorrect && (
        <Check className="absolute text-emerald-700" style={{ top: '0.75rem', right: '0.75rem', width: '1rem', height: '1rem' }} strokeWidth={3} />
      )}
      {showResult && isSelected && !option.isCorrect && (
        <X className="absolute text-rose-700" style={{ top: '0.75rem', right: '0.75rem', width: '1rem', height: '1rem' }} strokeWidth={3} />
      )}
    </motion.button>
  )
}

export function GradeCard({ 
  grade, 
  onClick, 
  delay,
  position,
  locked = false,
  compact = false,
}: { 
  grade?: Grade
  onClick: () => void
  delay: number
  position?: { x: number; y: number }
  locked?: boolean
  compact?: boolean
}) {
  const icon = locked ? null : grade?.icon
  const label = locked ? "Locked" : (grade?.label ?? "Grade")
  const circleSize = compact ? 'clamp(4.1rem, 8.5vh, 5.5rem)' : 'clamp(5rem, 10vh, 7rem)'
  const iconSize = compact ? 'clamp(1.6rem, 4vh, 2.2rem)' : 'clamp(2rem, 5vh, 3rem)'
  const lockSize = compact ? 'clamp(1.45rem, 3.5vh, 2rem)' : 'clamp(1.8rem, 4.2vh, 2.5rem)'
  const labelSize = compact ? 'clamp(0.5rem, 1.1vh, 0.7rem)' : 'clamp(0.6rem, 1.35vh, 0.8rem)'

  const buttonContent = (
    <>
      {/* Circular purple badge */}
      <motion.div 
        className="rounded-full bg-gradient-to-br from-purple-600 to-purple-800 border-white shadow-2xl flex items-center justify-center transition-all group-hover:shadow-purple-400/50"
        style={{ width: circleSize, height: circleSize, borderWidth: compact ? '0.4vh' : '0.5vh' }}
        animate={{
          boxShadow: [
            '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            '0 25px 50px -12px rgba(147, 51, 234, 0.5)',
            '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          ]
        }}
        transition={{
          duration: 2,
          repeat: 1,
          delay: delay + 0.5
        }}
      >
        {locked ? (
          <Lock className="text-white drop-shadow-lg" style={{ width: lockSize, height: lockSize }} strokeWidth={2.5} />
        ) : (
          <motion.span 
            style={{ fontSize: iconSize }}
            animate={{
              rotate: [0, -10, 10, 0]
            }}
            transition={{
              duration: 1,
              delay: delay + 0.5
            }}
          >
            {icon}
          </motion.span>
        )}
        <div
          className="absolute rounded-full"
          style={{ bottom: compact ? '0.35vh' : '0.6vh', padding: compact ? '0.3vh 0.95vh' : '0.5vh 1.2vh' }}
        >
          <span className="font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]" style={{ fontSize: labelSize }}>
            {label}
          </span>
        </div>
      </motion.div>
    </>
  )

  if (position) {
    return (
      <motion.button
        initial={{ opacity: 0, scale: 0, y: 20 }}
        animate={{ 
          opacity: 1, 
          scale: 1,
          y: 0
        }}
        transition={{ 
          opacity: { duration: 0.3, delay },
          scale: { type: "spring", stiffness: 200, damping: 15, delay },
          y: { type: "tween", duration: 0.3, delay }
        }}
        whileHover={locked ? {} : { scale: 1.15, y: -12 }}
        whileTap={locked ? {} : { scale: 0.95 }}
        onClick={onClick}
        className="absolute flex flex-col items-center group pointer-events-auto"
        disabled={locked}
        style={{
          left: `${position.x}%`,
          top: `${position.y}%`,
          transform: 'translate(-50%, -50%)'
        }}
      >
        {buttonContent}
      </motion.button>
    )
  }

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 15, delay }}
      whileHover={locked ? {} : { scale: 1.1 }}
      whileTap={locked ? {} : { scale: 0.95 }}
      onClick={onClick}
      disabled={locked}
      className="relative flex flex-col items-center justify-center group"
    >
      {buttonContent}
    </motion.button>
  )
}

export function WorldTile({
  persona,
  onClick,
  delay,
  isPrimary = false,
  compact = false,
}: {
  persona: Persona
  onClick: () => void
  delay: number
  isPrimary?: boolean
  compact?: boolean
}) {
  const isLittleExplorers = persona.id === "little-explorers"
  const personaIcon = isLittleExplorers
    ? <Compass className="w-[70%] h-[70%]" strokeWidth={2.5} />
    : <Rocket className="w-[70%] h-[70%]" strokeWidth={2.5} />
  
  const tileScale = compact ? (isPrimary ? 1 : 0.94) : (isPrimary ? 1.15 : 0.95)
  const tileHeight = compact
    ? (isPrimary ? 'clamp(8.5rem, 16vh, 10.5rem)' : 'clamp(7.25rem, 14vh, 9rem)')
    : (isPrimary ? 'clamp(10rem, 22vh, 14rem)' : 'clamp(8rem, 18vh, 11rem)')
  
  return (
    <motion.button
      initial={{ opacity: 0, y: isPrimary ? 30 : 40, scale: 0.88 }}
      animate={{ 
        opacity: 1, 
        y: 0, 
        scale: tileScale,
      }}
      transition={{ type: "spring", stiffness: 160, damping: 22, delay }}
      whileHover={{ 
        scale: compact ? tileScale + 0.02 : (isPrimary ? 1.18 : 0.98), 
        y: compact ? -2 : (isPrimary ? -8 : -4),
        transition: { duration: 0.3 }
      }}
      whileTap={{ scale: compact ? tileScale - 0.02 : (isPrimary ? 1.12 : 0.93) }}
      onClick={onClick}
      className={cn(
        "relative w-full rounded-3xl text-white text-left overflow-hidden",
        "flex flex-col transition-all duration-300",
        isPrimary ? "shadow-2xl" : "shadow-xl"
      )}
      style={{ 
        padding: compact ? 'clamp(0.9rem, 1.8vh, 1.2rem)' : 'clamp(1.25rem, 2.5vh, 1.75rem)', 
        gap: compact ? 'clamp(0.45rem, 1vh, 0.7rem)' : 'clamp(0.75rem, 1.5vh, 1rem)',
        height: tileHeight,
        border: isPrimary ? (compact ? '0.35vh solid rgba(255,255,255,0.5)' : '0.6vh solid rgba(255,255,255,0.5)') : (compact ? '0.3vh solid rgba(255,255,255,0.3)' : '0.4vh solid rgba(255,255,255,0.3)'),
        boxShadow: isPrimary 
          ? '0 25px 50px -12px rgba(0,0,0,0.35), 0 0 30px rgba(16,185,129,0.4)' 
          : '0 10px 25px -5px rgba(0,0,0,0.25)'
      }}
    >
      {/* Animated gradient background */}
      <div 
        className={cn(
          "absolute inset-0 bg-gradient-to-br",
          persona.color
        )}
        style={{ opacity: isPrimary ? 1 : 0.85 }}
      />

      {/* World elements overlay - static decorative shapes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {isLittleExplorers ? (
          <>
            <div className="absolute text-2xl" style={{ top: '8%', left: '5%', opacity: 0.3 }}>🌳</div>
            <div className="absolute text-xl" style={{ bottom: '12%', left: '8%', opacity: 0.25 }}>🌿</div>
            <div className="absolute text-lg" style={{ top: '15%', right: '8%', opacity: 0.4 }}>✨</div>
            <div className="absolute text-xl" style={{ bottom: '20%', right: '10%', opacity: 0.3 }}>🌸</div>
          </>
        ) : (
          <>
            <div className="absolute text-xl" style={{ top: '10%', left: '8%', opacity: 0.35 }}>⭐</div>
            <div className="absolute text-lg" style={{ top: '25%', right: '12%', opacity: 0.3 }}>✨</div>
            <div className="absolute text-2xl" style={{ bottom: '15%', left: '10%', opacity: 0.25 }}>🌟</div>
          </>
        )}
      </div>

      {/* Glow effect for primary tile */}
      {isPrimary && (
        <div
          className="absolute inset-0 rounded-3xl"
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.15) 0%, transparent 70%)',
            opacity: 0.45,
          }}
        />
      )}

      {/* Content */}
      <div className="relative z-10 flex items-center" style={{ gap: compact ? 'clamp(0.55rem, 1.2vh, 0.8rem)' : 'clamp(0.875rem, 1.75vh, 1.25rem)' }}>
        {/* Icon with soft gradient */}
        <motion.div
          className="inline-flex items-center justify-center rounded-2xl font-black relative overflow-hidden"
          style={{ 
            width: compact ? (isPrimary ? 'clamp(2.4rem, 5vh, 3rem)' : 'clamp(2.2rem, 4.6vh, 2.8rem)') : (isPrimary ? 'clamp(3.5rem, 7vh, 4.5rem)' : 'clamp(3rem, 6vh, 3.75rem)'),
            height: compact ? (isPrimary ? 'clamp(2.4rem, 5vh, 3rem)' : 'clamp(2.2rem, 4.6vh, 2.8rem)') : (isPrimary ? 'clamp(3.5rem, 7vh, 4.5rem)' : 'clamp(3rem, 6vh, 3.75rem)'),
            fontSize: compact ? (isPrimary ? 'clamp(1.1rem, 2.3vh, 1.4rem)' : 'clamp(1rem, 2vh, 1.25rem)') : (isPrimary ? 'clamp(1.75rem, 3.5vh, 2.25rem)' : 'clamp(1.5rem, 3vh, 1.875rem)'),
            background: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.15) 100%)',
            boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.15), 0 4px 12px rgba(0,0,0,0.2)'
          }}
          animate={isPrimary ? {
            rotate: [0, -3, 3, 0],
          } : {}}
          transition={{
            duration: 1,
            repeat: 1,
            ease: "easeInOut"
          }}
        >
          {personaIcon}
        </motion.div>
        
        <div className="flex-1">
          <p 
            className="font-black leading-tight" 
            style={{ 
              fontSize: compact ? (isPrimary ? 'clamp(1rem, 2vh, 1.25rem)' : 'clamp(0.92rem, 1.8vh, 1.15rem)') : (isPrimary ? 'clamp(1.5rem, 3.2vh, 2rem)' : 'clamp(1.25rem, 2.6vh, 1.625rem)'),
              letterSpacing: '-0.02em',
              textShadow: isPrimary ? '0 2px 10px rgba(0,0,0,0.35)' : undefined
            }}
          >
            {persona.label}
          </p>
          <p 
            className="font-semibold mt-0.5" 
            style={{ 
              fontSize: compact ? 'clamp(0.65rem, 1.25vh, 0.8rem)' : (isPrimary ? 'clamp(0.875rem, 1.8vh, 1.125rem)' : 'clamp(0.75rem, 1.6vh, 0.9375rem)'),
              opacity: isPrimary ? 0.95 : 0.85
            }}
          >
            {persona.gradeRange}
          </p>
        </div>
      </div>
      
      <p 
        className="relative z-10 leading-relaxed" 
        style={{ 
          fontSize: compact ? 'clamp(0.62rem, 1.2vh, 0.78rem)' : (isPrimary ? 'clamp(0.875rem, 1.8vh, 1.0625rem)' : 'clamp(0.75rem, 1.6vh, 0.9375rem)'),
          opacity: isPrimary ? 0.95 : 0.85,
          fontWeight: isPrimary ? 600 : 500
        }}
      >
        {persona.description}
      </p>

      {/* Breathing animation for primary tile */}
      <motion.div
        className="absolute inset-0 rounded-3xl pointer-events-none"
        animate={isPrimary ? {
          scale: [1, 1.02, 1],
        } : {}}
        transition={{
          duration: 3,
          repeat: 1,
          ease: "easeInOut"
        }}
        style={{
          background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.1) 0%, transparent 50%)',
        }}
      />
    </motion.button>
  )
}

export function TopicCard({ 
  topic, 
  onClick, 
  delay,
  disabled,
  compact = false,
}: { 
  topic: { id: string; label: string; icon: string; color: string }
  onClick: () => void
  delay: number
  disabled?: boolean
  compact?: boolean
}) {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: disabled ? 0.5 : 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 15, delay }}
      whileHover={{ scale: disabled ? 1 : 1.05 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative flex flex-col items-center rounded-2xl shadow-2xl bg-white border-purple-400 transition-all",
        disabled && "cursor-not-allowed grayscale opacity-50"
      )}
      style={{ width: compact ? 'clamp(6.2rem, 22vw, 7.5rem)' : 'clamp(8rem, 18vw, 10rem)', padding: compact ? 'clamp(0.5rem, 1vh, 0.7rem)' : 'clamp(0.75rem, 1.5vh, 1rem)', gap: compact ? 'clamp(0.35rem, 0.8vh, 0.5rem)' : 'clamp(0.5rem, 1vh, 0.75rem)', borderWidth: compact ? '0.35vh' : '0.5vh' }}
    >
      {/* Topic preview card */}
      <div className={cn(
        "w-full aspect-square rounded-xl flex items-center justify-center bg-gradient-to-br border-white/50",
        topic.color
      )} style={{ borderWidth: '0.3vh' }}>
        <span style={{ fontSize: compact ? 'clamp(1.7rem, 4vh, 2.2rem)' : 'clamp(2.5rem, 6vh, 3.5rem)' }}>{topic.icon}</span>
      </div>
      {/* Topic label */}
      <span className="font-bold text-purple-900" style={{ fontSize: compact ? 'clamp(0.7rem, 1.4vh, 0.8rem)' : 'clamp(0.875rem, 1.8vh, 1rem)' }}>{topic.label}</span>
      {/* Star rating placeholder */}
      <div className="flex" style={{ gap: '0.3vw' }}>
        {[...Array(3)].map((_, i) => (
          <span key={i} className="text-yellow-400" style={{ fontSize: compact ? 'clamp(0.55rem, 1.1vh, 0.7rem)' : 'clamp(0.75rem, 1.5vh, 0.875rem)' }}>⭐</span>
        ))}
      </div>
    </motion.button>
  )
}

export function RotateHint({
  visible,
}: {
  visible: boolean
}) {
  if (!visible) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[90] flex flex-col items-center justify-center bg-[#081539] text-white"
    >
      <div className="flex flex-col items-center gap-5 px-6 text-center">
        <div className="relative flex h-14 w-24 items-center justify-center rounded-xl border-2 border-white/80 bg-[#1b1d4a]">
          <Smartphone className="h-6 w-6 text-white/90" />
          <motion.div
            className="absolute -right-2 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-white/70"
            animate={{ opacity: [0.35, 1, 0.35] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <p className="text-base font-semibold">Rotate your device for better experience.</p>

        <div className="flex items-center gap-2 text-xs font-medium text-white/70">
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Unlock screen rotation if needed.</span>
        </div>
      </div>
    </motion.div>
  )
}

