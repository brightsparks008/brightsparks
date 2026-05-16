"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import Image from "next/image"
import { SceneBackground, RotateHint } from "@/components/math-game/shared-ui"
import { useMathGameController } from "@/components/math-game/use-math-game-controller"
import { DevScreenChip } from "@/components/math-game/debug-screen-chip"
import { SCREEN_REGISTRY, renderFeedbackOverlay, type ScreenRenderContext } from "@/components/math-game/screen-registry"
import { useScreenSize } from "@/hooks/use-screen-size"
import { useSound } from "@/hooks/use-sound"
import { SettingsModal } from "@/components/math-game/settings-modal"
import { BrightStoreModal } from "@/components/math-game/bright-store-modal"
import type { GameScreen } from "@/components/math-game/game-flow"
import { GameOverScreen } from "@/components/math-game/screens/game-over-screen"

const TEXT_ENTRY_INPUT_TYPES = new Set([
  "text",
  "email",
  "password",
  "search",
  "tel",
  "url",
  "number",
  "date",
  "datetime-local",
  "month",
  "time",
  "week",
])

function isTextEntryInput(element: HTMLInputElement): boolean {
  return TEXT_ENTRY_INPUT_TYPES.has((element.type || "text").toLowerCase())
}

function isDisabledElement(element: Element): boolean {
  if (element.getAttribute("aria-disabled") === "true") {
    return true
  }

  if (
    (element instanceof HTMLButtonElement ||
      element instanceof HTMLInputElement ||
      element instanceof HTMLSelectElement ||
      element instanceof HTMLOptionElement) &&
    element.disabled
  ) {
    return true
  }

  return false
}

function shouldPlayGlobalClickSound(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false
  }

  const interactiveElement = target.closest(
    "button,a,[role='button'],input,select,summary,[data-click-sound='true']",
  )

  if (!interactiveElement) {
    return false
  }

  if (interactiveElement instanceof HTMLTextAreaElement) {
    return false
  }

  if (interactiveElement instanceof HTMLInputElement && isTextEntryInput(interactiveElement)) {
    return false
  }

  if (interactiveElement instanceof HTMLAnchorElement && !interactiveElement.hasAttribute("href")) {
    return false
  }

  if (isDisabledElement(interactiveElement)) {
    return false
  }

  return true
}

function GameLoadingScreen() {
  return (
    <div
      className="relative flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden"
      style={{ background: "linear-gradient(180deg, #1dd3d3 0%, #0ea5a5 100%)" }}
    >
      {/* Background decorative circles */}
      <div className="pointer-events-none absolute inset-0">
        <motion.div
          className="absolute left-[10%] top-[20%] h-32 w-32 rounded-full bg-white/10"
          animate={{ y: [0, -15, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute right-[15%] top-[60%] h-20 w-20 rounded-full bg-white/8"
          animate={{ y: [0, 12, 0], scale: [1, 0.9, 1] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        />
        <motion.div
          className="absolute left-[60%] top-[15%] h-16 w-16 rounded-full bg-white/6"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        />
      </div>

      {/* Mascot */}
      <motion.div
        initial={{ scale: 0, rotate: -15 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 14 }}
        className="relative z-10"
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="relative h-28 w-28 sm:h-36 sm:w-36"
        >
          <Image
            src="/images/mascot-icon.webp"
            alt="Sparky"
            fill
            className="object-contain drop-shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
            sizes="144px"
            priority
          />
        </motion.div>
      </motion.div>

      {/* Text */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="z-10 mt-4 text-center"
      >
        <h1 className="text-2xl font-black text-white drop-shadow-md sm:text-3xl">
          BrightSparks
        </h1>
        <motion.p
          className="mt-1 text-sm font-bold text-white/80"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          Getting ready to play...
        </motion.p>
      </motion.div>

      {/* Loading dots */}
      <div className="z-10 mt-6 flex items-center gap-2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-3 w-3 rounded-full bg-white"
            animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 }}
          />
        ))}
      </div>
    </div>
  )
}

export default function MathGame() {
  const controller = useMathGameController()
  const { playClickSound } = useSound()
  const screen = useScreenSize()
  const showRotateHint = screen.isMobile && screen.isPortrait
  const bagButtonRef = useRef<HTMLButtonElement>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [pendingWelcomeVideoAdvance, setPendingWelcomeVideoAdvance] = useState(false)

  useEffect(() => {
    if (controller.isDataLoaded) {
      controller.startBackgroundMusic()
    }
  }, [controller.isDataLoaded])

  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      if (shouldPlayGlobalClickSound(event.target)) {
        playClickSound()
      }
    }

    document.addEventListener("click", handleGlobalClick, true)
    return () => document.removeEventListener("click", handleGlobalClick, true)
  }, [playClickSound])

  if (
    !controller.isDataLoaded ||
    !controller.gameData ||
    (!controller.isHybridReady && !controller.syncStatus.hasCachedContent)
  ) {
    return <GameLoadingScreen />
  }

  const gameData = controller.gameData
  const shouldForceGameOver =
    controller.levelRunStarsRemaining <= 0 &&
    Boolean(controller.task || controller.selectedPuzzleSet || controller.selectedPuzzleSetDetail)
  const effectiveGameState: GameScreen = shouldForceGameOver ? "game-over" : controller.gameState
  const isPathSelectScreen = effectiveGameState === "level-map"

  const ctx: ScreenRenderContext = {
    gameState: effectiveGameState,
    gameData,
    learningPaths: controller.learningPaths,
    selectedPath: controller.selectedPath,
    availableLevels: controller.availableLevels,
    selectedLevel: controller.selectedLevel,
    availablePuzzleSetsForCurrentLevel: controller.availablePuzzleSetsForCurrentLevel,
    availableLessonsForCurrentLevel: controller.availableLessonsForCurrentLevel,
    availableLevelBrowseItems: controller.availableLevelBrowseItems,
    selectedPuzzleSet: controller.selectedPuzzleSet,
    selectedLesson: controller.selectedLesson,
    selectedLessonDetail: controller.selectedLessonDetail,
    learnerCharacterId: controller.learnerCharacterId,
    learnerDisplayName: controller.learnerDisplayName,
    isPlaying: controller.isPlaying,
    maxQuestions: controller.maxQuestions,
    score: controller.score,
    pointsBankTotal: controller.pointsBankTotal,
    currentLevelRunPoints: controller.currentLevelRunPoints,
    levelRunStarsRemaining: controller.levelRunStarsRemaining,
    maxLevelRunStars: controller.maxLevelRunStars,
    streak: controller.streak,
    totalQuestions: controller.totalQuestions,
    task: controller.task,
    mascotMessage: controller.mascotMessage,
    objectsAnimating: controller.objectsAnimating,
    selectedAnswer: controller.selectedAnswer,
    shouldBounceCard: controller.shouldBounceCard,
    shouldShowSpinAnimation: controller.shouldShowSpinAnimation,
    shouldShowFlyUpAnimation: controller.shouldShowFlyUpAnimation,
    shouldShowShakeAnimation: controller.shouldShowShakeAnimation,
    showGuidedHint: controller.showGuidedHint,
    incorrectAttemptsForCurrentTask: controller.incorrectAttemptsForCurrentTask,
    streakMilestoneHit: controller.streakMilestoneHit,
    showCountdown: controller.showCountdown,
    questionTimeRemainingSeconds: controller.questionTimeRemainingSeconds,
    questionTimerLabel: controller.questionTimerLabel,
    showQuestionTimer: controller.showQuestionTimer,
    isQuestionTimerWarning: controller.isQuestionTimerWarning,
    hasQuestionTimerExpired: controller.hasQuestionTimerExpired,
    playStartError: controller.playStartError,
    sceneFor: controller.sceneFor,
    onGoToPathSelect: controller.goToPathSelect,
    onSaveLearnerProfile: controller.saveLearnerProfile,
    onCompleteWelcomeVideo: () => {
      setPendingWelcomeVideoAdvance(true)
      setIsSettingsOpen(true)
    },
    onSelectPath: controller.selectPath,
    onSelectLevel: controller.selectLevel,
    onSelectPuzzleSet: controller.selectPuzzleSet,
    onSelectLesson: controller.selectLesson,
    onBackToLevelSelect: controller.goBackToLevelSelect,
    onBackToPuzzleSelect: controller.goBackToPuzzleSelect,
    onBackFromLesson: controller.goBackFromLesson,
    onCompleteLesson: controller.completeLesson,
    onCompleteLessonAndContinue: controller.completeLessonAndContinue,
    onAnswer: controller.handleAnswer,
    onVisualItemPress: controller.playVisualNarration,
    onOpenSettings: () => setIsSettingsOpen(true),
    onNextQuestion: controller.nextQuestion,
    onPlayAgain: controller.playAgain,
  }

  const activeScreen = SCREEN_REGISTRY[effectiveGameState] ?? SCREEN_REGISTRY["level-map"]
  const gameplayScene = controller.sceneFor(effectiveGameState)
  const screenContent =
    effectiveGameState === "game-over" ? (
      <GameOverScreen
        levelName={controller.selectedLevel?.name}
        puzzleSetTitle={controller.selectedPuzzleSet?.title}
        onTryAgain={controller.playAgain}
        onGoToLevelMap={controller.goBackToLevelSelect}
      />
    ) : (
      activeScreen.render(ctx)
    )

  return (
    <div className="relative flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#1dd3d3]">
      {controller.isPlaying && gameplayScene && (
        <SceneBackground src={gameplayScene} overlay="rgba(15,23,42,0.08)" />
      )}

      <SettingsModal
        learnerCharacterId={controller.learnerCharacterId}
        learnerDisplayName={controller.learnerDisplayName}
        syncStatus={controller.syncStatus}
        onSaveLearnerProfile={controller.saveLearnerProfile}
        onRetryMerge={controller.retryAccountProgressMerge}
        onResetProgress={controller.resetProgressForDevelopment}
        open={isSettingsOpen}
        onOpenChange={(open) => {
          setIsSettingsOpen(open)
          if (!open && pendingWelcomeVideoAdvance) {
            setPendingWelcomeVideoAdvance(false)
            controller.completeWelcomeVideo()
          }
        }}
        showTrigger={isPathSelectScreen}
        showAccountControls={isPathSelectScreen}
      />

      <BrightStoreModal
        isOpen={controller.isStoreOpen}
        isShopOpen={controller.isShopOpen}
        storeState={controller.storeState}
        isLoading={controller.isStoreLoading}
        storeError={controller.storeError}
        isPurchasing={controller.isPurchasing}
        bagButtonRef={bagButtonRef}
        onClose={controller.closeStore}
        onOpenShop={controller.openShop}
        onCloseShop={controller.closeShop}
        onPurchase={controller.purchaseItem}
      />

      <DevScreenChip screen={effectiveGameState} task={controller.task} />

      {(controller.syncStatus.isInitialSyncing ||
        controller.syncStatus.isOffline ||
        controller.syncStatus.pendingOutboxCount > 0) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-3 left-3 z-40 flex items-center gap-1.5 rounded-full border border-white/50 bg-white/25 px-2.5 py-1 backdrop-blur-sm"
        >
          {controller.syncStatus.isInitialSyncing ? (
            <>
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="text-[10px] font-black text-white"
              >
                SYNC
              </motion.span>
              <span className="text-[10px] font-bold text-white">Syncing</span>
            </>
          ) : controller.syncStatus.isOffline ? (
            <>
              <span className="text-[10px] font-black text-white">NET</span>
              <span className="text-[10px] font-bold text-white">Offline</span>
            </>
          ) : (
            <>
              <motion.span
                animate={{ y: [0, -2, 0] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="text-[10px] font-black text-white"
              >
                SAVE
              </motion.span>
              <span className="text-[10px] font-bold text-white">Saving</span>
            </>
          )}
        </motion.div>
      )}

      <RotateHint visible={showRotateHint} />

      <AnimatePresence mode="wait">
        <div key={activeScreen.id} className="relative min-h-0 flex-1">
          {screenContent}
        </div>
      </AnimatePresence>

      {renderFeedbackOverlay(ctx)}

      <AnimatePresence>{controller.showCountdown && controller.task?.type !== "memory-match" && <ReadySetGoOverlay />}</AnimatePresence>
    </div>
  )
}

function ReadySetGoOverlay() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 600)
    const t2 = setTimeout(() => setStep(2), 1200)
    const t3 = setTimeout(() => setStep(3), 1800)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [])

  const items = [
    { text: "3", color: "text-amber-400" },
    { text: "2", color: "text-orange-400" },
    { text: "1", color: "text-rose-400" },
    { text: "GO!", color: "text-emerald-400" },
  ]

  const current = items[step]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm"
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={step}
          initial={{ scale: 0, opacity: 0, rotate: -15 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 2, opacity: 0 }}
          transition={{ type: "spring", stiffness: 350, damping: 18 }}
          className="flex flex-col items-center"
        >
          <span
            className={`mt-1 text-[clamp(4rem,12vh,8rem)] font-black ${current.color} drop-shadow-[0_4px_12px_rgba(0,0,0,0.4)]`}
          >
            {current.text}
          </span>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}
