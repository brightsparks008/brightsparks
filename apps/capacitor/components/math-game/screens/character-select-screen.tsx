"use client"

import { useMemo, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import Image from "next/image"
import { SceneBackground } from "@/components/math-game/shared-ui"

type CharacterId = "male" | "female"
type SetupPhase = "character" | "name"

const CHARACTER_OPTIONS: Array<{
  id: CharacterId
  label: string
  imageSrc: string
}> = [
    { id: "female", label: "Girl", imageSrc: "/images/female.png" },
    { id: "male", label: "Boy", imageSrc: "/images/male.png" },
  ]

export function CharacterSelectScreen({
  selectedCharacterId,
  learnerDisplayName,
  onSave,
}: {
  selectedCharacterId: CharacterId | null
  learnerDisplayName: string
  onSave: (input: { characterId: CharacterId; displayName: string }) => void | Promise<void>
}) {
  const [activeCharacterId, setActiveCharacterId] = useState<CharacterId | null>(selectedCharacterId)
  const [phase, setPhase] = useState<SetupPhase>(selectedCharacterId ? "name" : "character")
  const [nameInput, setNameInput] = useState(learnerDisplayName === "learner" ? "" : learnerDisplayName)
  const [isSaving, setIsSaving] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  const selectedCharacter = useMemo(
    () => CHARACTER_OPTIONS.find((option) => option.id === activeCharacterId) ?? null,
    [activeCharacterId],
  )

  const isPrimaryDisabled = !activeCharacterId || isSaving
  const helperName = useMemo(() => {
    const trimmed = nameInput.trim()
    return trimmed || "learner"
  }, [nameInput])

  const handlePrimaryAction = async () => {
    if (!activeCharacterId || isSaving) return

    if (phase === "character") {
      setPhase("name")
      return
    }

    setIsSaving(true)
    try {
      await onSave({ characterId: activeCharacterId, displayName: helperName })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="absolute inset-0 z-20 overflow-hidden"
    >
      <SceneBackground src="/scenes/world-scene.webp" overlay="rgba(0,0,0,0.08)" />

      <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.18),transparent_42%),linear-gradient(to_bottom,rgba(15,23,42,0.08),rgba(15,23,42,0.28))]" />

      <div className="relative z-30 flex flex-col items-center px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <motion.h1
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="text-center font-extrabold leading-tight tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
          style={{
            fontSize: "clamp(1.5rem, 5vw, 2.25rem)",
            color: "#FFBE00",
            WebkitTextStroke: "1.5px #c47a00",
            textShadow: "0 3px 6px rgba(0,0,0,0.5)",
          }}
        >
          {phase === "character" ? "Choose Character" : "Name"}
        </motion.h1>
      </div>

      {phase === "name" ? (
        <motion.div
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="absolute inset-x-0 z-30 px-4"
          style={{ top: "max(5.5rem, calc(env(safe-area-inset-top) + 4rem))" }}
        >
          <div className="mx-auto w-full max-w-md">
            <div className="relative">
              <input
                id="learner-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Name"
                autoFocus
                className="w-full rounded-lg border-2 border-amber-400/70 bg-sky-100/90 px-4 py-2.5 text-center text-base font-semibold text-slate-700 outline-none placeholder:text-slate-400 focus:border-amber-500 focus:bg-white/95"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.2)" }}
                maxLength={40}
              />
            </div>

            <button
              type="button"
              onClick={() => setPhase("character")}
              className="mt-2 rounded-md border border-white/80 bg-white/85 px-3 py-1 text-xs font-bold text-slate-700 shadow-sm"
            >
              Change character
            </button>
          </div>
        </motion.div>
      ) : null}

      {phase === "name" && selectedCharacter ? (
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-20 flex w-[44%] items-center justify-center sm:w-[42%]"
          style={{ paddingTop: "5.5rem", transform: "translateX(1rem)" }}
        >
          <motion.div
            animate={shouldReduceMotion ? { y: 0 } : { y: [0, -8, 0] }}
            transition={
              shouldReduceMotion
                ? { duration: 0.2 }
                : { repeat: Infinity, duration: 2, ease: "easeInOut" }
            }
            className="relative"
            style={{ width: "min(46vw, 18rem)", aspectRatio: "0.65 / 1" }}
          >
            <Image
              src={selectedCharacter.imageSrc}
              alt={selectedCharacter.label}
              fill
              className="object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.35)]"
              sizes="(max-width: 480px) 46vw, 320px"
              priority
            />
          </motion.div>
        </div>
      ) : null}

      {phase === "character" ? (
        <div
          className="pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4"
          style={{
            top: "clamp(7.5rem, 24vh, 11rem)",
            bottom: "calc(env(safe-area-inset-bottom, 0px) + 6.25rem)",
          }}
        >
          <div className="flex h-full items-center justify-center gap-4 sm:gap-8">
            {CHARACTER_OPTIONS.map((option, i) => {
              const isSelected = option.id === activeCharacterId
              return (
                <motion.button
                  key={option.id}
                  type="button"
                  onClick={() => setActiveCharacterId(option.id)}
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    delay: 0.15 + i * 0.1,
                    duration: 0.45,
                    type: "spring",
                    stiffness: 200,
                    damping: 18,
                  }}
                  whileTap={{ scale: 0.96 }}
                  className="pointer-events-auto relative flex flex-col items-center focus:outline-none"
                  style={{ width: "min(43vw, 16.5rem)" }}
                >
                  <AnimatePresence>
                    {isSelected ? (
                      <motion.div
                        key="glow"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="absolute inset-x-0 bottom-0 rounded-full"
                        style={{
                          height: "85%",
                          background:
                            "radial-gradient(ellipse at bottom, rgba(255,190,0,0.35) 0%, transparent 70%)",
                          filter: "blur(8px)",
                        }}
                      />
                    ) : null}
                  </AnimatePresence>

                  <motion.div
                    animate={isSelected ? { scale: 1.1 } : { scale: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 20 }}
                    style={{ width: "100%", transformOrigin: "bottom center" }}
                  >
                    <motion.div
                      animate={isSelected && !shouldReduceMotion ? { y: -8 } : { y: 0 }}
                      transition={
                        isSelected && !shouldReduceMotion
                          ? {
                            repeat: Infinity,
                            repeatType: "mirror",
                            duration: 1.4,
                            ease: "easeInOut",
                          }
                          : { duration: 0.4, ease: "easeOut" }
                      }
                      className="relative"
                      style={{ width: "100%", aspectRatio: "0.65 / 1" }}
                    >
                      <Image
                        src={option.imageSrc}
                        alt={option.label}
                        fill
                        className="object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.35)]"
                        sizes="(max-width: 480px) 44vw, 320px"
                        priority
                      />
                    </motion.div>
                  </motion.div>
                </motion.button>
              )
            })}
          </div>
        </div>
      ) : null}

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.4 }}
        className="absolute bottom-0 left-0 right-0 z-30 flex justify-center px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <button
          type="button"
          onClick={() => void handlePrimaryAction()}
          disabled={isPrimaryDisabled}
          className="w-full max-w-xs rounded-xl py-3.5 text-base font-extrabold tracking-wide text-white transition-all active:scale-95 disabled:cursor-not-allowed"
          style={{
            background: isPrimaryDisabled
              ? "linear-gradient(180deg, #94a3b8, #64748b)"
              : "linear-gradient(180deg, #4ade80, #16a34a)",
            boxShadow: isPrimaryDisabled
              ? "none"
              : "0 4px 0 #15803d, 0 6px 12px rgba(0,0,0,0.3)",
            textShadow: "0 1px 2px rgba(0,0,0,0.3)",
          }}
        >
          {isSaving ? "Saving..." : phase === "character" ? "Continue" : "Let's Go!"}
        </button>
      </motion.div>
    </motion.div>
  )
}
