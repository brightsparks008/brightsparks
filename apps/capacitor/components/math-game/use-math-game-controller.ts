"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { useSound } from "@/hooks/use-sound"
import { loadGameData, getRandomMessage as getRandomMessageFromData } from "@/lib/game-data-loader"
import type { GameData, PuzzleAnswer, PuzzleTask, VisualTapContext } from "@/types/game-types"
import type {
  LearnerCharacterId,
  LearnerStoreState,
  LearningPathNode,
  LessonForPlay,
  LessonSummary,
  LevelBrowseItem,
  LevelNode,
  PuzzleSetForPlay,
  PuzzleSetSummary,
} from "@/lib/hybrid/types"
import worldConfig from "@/public/data/world-config.json"
import { useHybridSync } from "@/lib/hybrid/use-hybrid-sync"
import { canTransition, isGameplayScreen, type GameScreen } from "@/components/math-game/game-flow"
import { isTaskAnswerCorrect, mapPuzzleToTask } from "@/components/math-game/puzzle-task"

interface UseMathGameControllerReturn {
  isDataLoaded: boolean
  isHybridReady: boolean
  gameData: GameData | null
  learningPaths: LearningPathNode[]
  selectedPath: LearningPathNode | null
  availableLevels: LevelNode[]
  selectedLevel: LevelNode | null
  availablePuzzleSetsForCurrentLevel: PuzzleSetSummary[]
  availableLessonsForCurrentLevel: LessonSummary[]
  availableLevelBrowseItems: LevelBrowseItem[]
  selectedPuzzleSet: PuzzleSetSummary | null
  selectedPuzzleSetDetail: PuzzleSetForPlay | null
  selectedLesson: LessonSummary | null
  selectedLessonDetail: LessonForPlay | null
  learnerCharacterId: LearnerCharacterId | null
  learnerDisplayName: string
  maxQuestions: number
  gameState: GameScreen
  isPlaying: boolean
  score: number
  pointsBankTotal: number
  currentLevelRunPoints: number
  levelRunStarsRemaining: number
  maxLevelRunStars: number
  streak: number
  totalQuestions: number
  task: PuzzleTask | null
  mascotMessage: string
  objectsAnimating: boolean
  selectedAnswer: PuzzleAnswer | null
  shouldShowSpinAnimation: boolean
  shouldShowFlyUpAnimation: boolean
  shouldShowShakeAnimation: boolean
  shouldBounceCard: boolean
  showGuidedHint: boolean
  incorrectAttemptsForCurrentTask: number
  streakMilestoneHit: number | null
  showCountdown: boolean
  questionTimeRemainingSeconds: number | null
  questionTimerLabel: string | null
  showQuestionTimer: boolean
  isQuestionTimerWarning: boolean
  hasQuestionTimerExpired: boolean
  playStartError: string | null
  syncStatus: {
    isInitialSyncing: boolean
    isOffline: boolean
    hasCachedContent: boolean
    pendingOutboxCount: number
    isMergingAccountProgress: boolean
    lastMergeError: string | null
    isMergeDeferred: boolean
  }
  isStoreOpen: boolean
  isShopOpen: boolean
  storeState: LearnerStoreState | null
  isStoreLoading: boolean
  storeError: string | null
  isPurchasing: boolean
  openStore: () => void
  closeStore: () => void
  openShop: () => void
  closeShop: () => void
  purchaseItem: (shopItemId: string) => Promise<void>
  refreshStoreState: () => Promise<void>
  retryAccountProgressMerge: () => Promise<void>
  saveLearnerProfile: (input: { characterId: LearnerCharacterId; displayName: string }) => Promise<void>
  completeWelcomeVideo: () => void
  resetProgressForDevelopment: () => Promise<void>
  sceneFor: (screen: GameScreen) => string | undefined
  goToPathSelect: () => void
  selectPath: (pathId: string) => void
  selectLevel: (levelId: string) => void
  selectPuzzleSet: (puzzleSetId: string) => void
  selectLesson: (lessonId: string) => void
  goBackToLevelSelect: () => void
  goBackToPuzzleSelect: () => void
  goBackFromLesson: () => void
  completeLesson: () => void
  completeLessonAndContinue: () => void
  handleAnswer: (answer: PuzzleAnswer) => void
  playVisualNarration: (context: VisualTapContext) => void
  nextQuestion: () => void
  playAgain: () => void
  startBackgroundMusic: () => void
  stopBackgroundMusic: () => void
}

const QUESTION_TIMER_WARNING_THRESHOLD_SECONDS = 5
const DONE_MIN_STARS_FOR_REPLAY_UNLOCK = 4
const LEARNER_ONBOARDING_COMPLETED_KEY = "brightsparks_learner_onboarding_completed_v1"
const LEARNER_CHARACTER_ID_KEY = "brightsparks_learner_character_id_v1"
const LEARNER_DISPLAY_NAME_KEY = "brightsparks_learner_display_name_v1"
const LEARNER_SELECTED_PATH_ID_KEY = "brightsparks_selected_learning_path_id_v1"
const LEARNER_WELCOME_VIDEO_SEEN_KEY = "brightsparks_welcome_video_seen_v1"
const DEFAULT_LEARNER_NAME = "learner"

export function normalizeLearnerDisplayName(name: string | null | undefined): string {
  const trimmed = name?.trim()
  return trimmed ? trimmed : DEFAULT_LEARNER_NAME
}

function normalizeLearnerCharacterId(value: string | null | undefined): LearnerCharacterId | null {
  return value === "male" || value === "female" ? value : null
}

export function getInitialGameScreenForLaunch(input: {
  hasCompletedOnboarding: boolean
  learnerCharacterId: LearnerCharacterId | null
  hasSeenWelcomeVideo: boolean
}): GameScreen {
  if (!input.learnerCharacterId) {
    return "character-select"
  }
  if (input.hasCompletedOnboarding) {
    return "level-map"
  }
  return input.hasSeenWelcomeVideo ? "persona-select" : "welcome-video"
}

function resolveHasCompletedOnboarding(): boolean {
  if (typeof window === "undefined") {
    return true
  }
  return window.localStorage.getItem(LEARNER_ONBOARDING_COMPLETED_KEY) === "1"
}

function markLearnerOnboardingCompleted() {
  if (typeof window === "undefined") {
    return
  }
  window.localStorage.setItem(LEARNER_ONBOARDING_COMPLETED_KEY, "1")
}

function resolveStoredLearnerCharacterId(): LearnerCharacterId | null {
  if (typeof window === "undefined") {
    return null
  }
  return normalizeLearnerCharacterId(window.localStorage.getItem(LEARNER_CHARACTER_ID_KEY))
}

function resolveStoredLearnerDisplayName(): string {
  if (typeof window === "undefined") {
    return DEFAULT_LEARNER_NAME
  }
  return normalizeLearnerDisplayName(window.localStorage.getItem(LEARNER_DISPLAY_NAME_KEY))
}

function resolveHasSeenWelcomeVideo(): boolean {
  if (typeof window === "undefined") {
    return true
  }
  return window.localStorage.getItem(LEARNER_WELCOME_VIDEO_SEEN_KEY) === "1"
}

function markWelcomeVideoSeen() {
  if (typeof window === "undefined") {
    return
  }
  window.localStorage.setItem(LEARNER_WELCOME_VIDEO_SEEN_KEY, "1")
}

function resolveStoredSelectedPathId(): string | null {
  if (typeof window === "undefined") {
    return null
  }
  const value = window.localStorage.getItem(LEARNER_SELECTED_PATH_ID_KEY)?.trim()
  return value ? value : null
}

function persistSelectedPathIdLocally(pathId: string) {
  if (typeof window === "undefined") {
    return
  }
  window.localStorage.setItem(LEARNER_SELECTED_PATH_ID_KEY, pathId)
}

function clearSelectedPathIdLocally() {
  if (typeof window === "undefined") {
    return
  }
  window.localStorage.removeItem(LEARNER_SELECTED_PATH_ID_KEY)
}

export function resolvePreferredLearningPath(
  paths: readonly LearningPathNode[],
  storedPathId: string | null | undefined,
): LearningPathNode | null {
  const selectedByFlag = paths.find((path) => path.isSelected) ?? null
  if (selectedByFlag) {
    return selectedByFlag
  }

  const normalizedStoredPathId = storedPathId?.trim()
  if (normalizedStoredPathId) {
    const selectedByStoredId = paths.find((path) => path.id === normalizedStoredPathId) ?? null
    if (selectedByStoredId) {
      return selectedByStoredId
    }
  }

  return paths[0] ?? null
}

export function resolvePreferredLevelForPath(
  levels: readonly LevelNode[],
  selectedLevelId: string | null | undefined,
): LevelNode | null {
  const normalizedSelectedLevelId = selectedLevelId?.trim()
  if (normalizedSelectedLevelId) {
    const selectedLevel = levels.find((level) => level.id === normalizedSelectedLevelId) ?? null
    if (selectedLevel) {
      return selectedLevel
    }
  }

  return levels.find((level) => !level.isLocked) ?? levels[0] ?? null
}

function persistLearnerProfileLocally(input: {
  characterId: LearnerCharacterId
  displayName: string
}) {
  if (typeof window === "undefined") {
    return
  }
  window.localStorage.setItem(LEARNER_CHARACTER_ID_KEY, input.characterId)
  window.localStorage.setItem(LEARNER_DISPLAY_NAME_KEY, normalizeLearnerDisplayName(input.displayName))
}

function preloadImage(src?: string) {
  if (!src || typeof window === "undefined") {
    return
  }
  const img = new window.Image()
  img.src = src
}

function getPathIdentifier(pathName: string | undefined | null): string {
  if (!pathName) return "little-explorers-math"
  return pathName.toLowerCase().replace(/\s+/g, "-")
}

function resolveConfiguredSceneImage(screen: GameScreen, selectedPathName: string | null): string | undefined {
  const scenes = worldConfig.screenScenes as Record<string, string>
  const identifier = getPathIdentifier(selectedPathName)

  switch (screen) {
    case "character-select":
      return scenes["persona-select"]
    case "welcome-video":
      return scenes["persona-select"]
    case "persona-select":
      return scenes[`level-map-${identifier}`]
    case "level-map":
      return scenes[`playing-${identifier}`]
    case "puzzle-select":
    case "lesson":
      return scenes[`playing-${identifier}`]
    case "playing":
    case "correct":
    case "incorrect":
    case "game-over":
      return scenes[`playing-${identifier}`]
    case "celebration":
      return scenes[`level-map-${identifier}`]
    default:
      return undefined
  }
}

export function resolveSelectedPathSceneImage(path: LearningPathNode | null | undefined): string | undefined {
  const sceneImageUrl = path?.sceneImageUrl?.trim()
  return sceneImageUrl ? sceneImageUrl : undefined
}

export function resolveSceneForScreen(screen: GameScreen, selectedPath: LearningPathNode | null): string | undefined {
  const scenes = worldConfig.screenScenes as Record<string, string>
  const selectedPathSceneImage = resolveSelectedPathSceneImage(selectedPath)
  const configuredSceneImage = resolveConfiguredSceneImage(screen, selectedPath?.name ?? null)

  if (screen === "character-select") return scenes["character-select"] ?? "/scenes/world-scene.webp"
  if (screen === "welcome-video") return scenes["character-select"] ?? "/scenes/world-scene.webp"
  if (screen === "persona-select") return scenes["persona-select"] ?? "/scenes/scene 1.webp"
  if (screen === "level-map" || screen === "celebration") {
    return selectedPathSceneImage ?? configuredSceneImage ?? "/scenes/scene 1.webp"
  }
  if (screen === "puzzle-select") return scenes["puzzle-select"]
  if (screen === "lesson") return scenes["puzzle-select"]
  if (screen === "playing" || screen === "correct" || screen === "incorrect" || screen === "game-over") {
    return configuredSceneImage ?? selectedPathSceneImage ?? "/scenes/scene 1.webp"
  }
  return scenes[screen]
}

export function composeLevelBrowseItems(
  lessons: readonly LessonSummary[],
  puzzleSets: readonly PuzzleSetSummary[],
): LevelBrowseItem[] {
  const lessonItems = lessons.map((lesson) => ({ kind: "lesson", lesson }) as const)
  const puzzleItems = puzzleSets.map((puzzleSet) => ({ kind: "puzzle_set", puzzleSet }) as const)
  return [...lessonItems, ...puzzleItems]
}

export function applyOptimisticLessonCompletionToSummary(
  lesson: LessonSummary,
  completedAt: number,
): LessonSummary {
  const bestStatusOrNotStarted =
    lesson.bestStatusOrNotStarted === "not_started" ? "read_only" : lesson.bestStatusOrNotStarted
  return {
    ...lesson,
    isCompleted: true,
    isInProgress: false,
    lastCompletedAt: completedAt,
    bestStatusOrNotStarted,
    bestStatus: bestStatusOrNotStarted === "not_started" ? null : bestStatusOrNotStarted,
    starCount: Math.max(lesson.starCount, 1),
    nudge: "Great job! Review anytime",
  }
}

export function applyOptimisticLessonCompletionToDetail(
  lesson: LessonForPlay,
  completedAt: number,
): LessonForPlay {
  const bestStatusOrNotStarted =
    lesson.bestStatusOrNotStarted === "not_started" ? "read_only" : lesson.bestStatusOrNotStarted
  return {
    ...lesson,
    isCompleted: true,
    isInProgress: false,
    lastCompletedAt: completedAt,
    bestStatusOrNotStarted,
    bestStatus: bestStatusOrNotStarted === "not_started" ? null : bestStatusOrNotStarted,
    starCount: Math.max(lesson.starCount, 1),
  }
}

export function getAssistLevelForPersona(personaId: string, wrongAttempts: number): 0 | 1 | 2 {
  if (personaId !== "little-explorers") {
    return 0
  }

  if (wrongAttempts >= 3) {
    return 2
  }

  if (wrongAttempts >= 2) {
    return 1
  }

  return 0
}

function sortPuzzleSetsInOrder(puzzleSets: readonly PuzzleSetSummary[]): PuzzleSetSummary[] {
  return puzzleSets
    .slice()
    .sort((left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt)
}

function normalizePuzzleTimeLimitSeconds(timeLimit: number | null | undefined): number | null {
  if (typeof timeLimit !== "number" || !Number.isFinite(timeLimit)) {
    return null
  }

  const normalized = Math.floor(timeLimit)
  if (normalized <= 0) {
    return null
  }

  return normalized
}

export function getQuestionTimeLimitForPuzzle(
  selectedPuzzleSetDetail: PuzzleSetForPlay | null,
  currentPuzzleIndex: number,
): number | null {
  const puzzle = selectedPuzzleSetDetail?.puzzles[currentPuzzleIndex]
  return normalizePuzzleTimeLimitSeconds(puzzle?.timeLimit)
}

export function formatSecondsAsClock(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

export function shouldUseQuestionTimerWarning(
  remainingSeconds: number,
  thresholdSeconds = QUESTION_TIMER_WARNING_THRESHOLD_SECONDS,
): boolean {
  return remainingSeconds > 0 && remainingSeconds <= thresholdSeconds
}

export function shouldShowGameOverForZeroStars(
  starsRemaining: number,
  currentScreen: GameScreen,
): boolean {
  return (
    starsRemaining <= 0 &&
    (currentScreen === "playing" || currentScreen === "correct" || currentScreen === "incorrect")
  )
}

export function computeNextQuestionTimerTick(input: {
  gameState: GameScreen
  hasActiveTask: boolean
  remainingSeconds: number | null
  hasExpired: boolean
}): {
  nextRemainingSeconds: number | null
  shouldExpireNow: boolean
} {
  const { gameState, hasActiveTask, remainingSeconds, hasExpired } = input

  if (gameState !== "playing" || !hasActiveTask || hasExpired || remainingSeconds === null) {
    return {
      nextRemainingSeconds: remainingSeconds,
      shouldExpireNow: false,
    }
  }

  if (remainingSeconds <= 0) {
    return {
      nextRemainingSeconds: 0,
      shouldExpireNow: false,
    }
  }

  const nextRemainingSeconds = Math.max(remainingSeconds - 1, 0)
  return {
    nextRemainingSeconds,
    shouldExpireNow: nextRemainingSeconds === 0,
  }
}

export function getAutoStartPuzzleSetForLevelTap(
  puzzleSets: readonly PuzzleSetSummary[],
): PuzzleSetSummary | null {
  const ordered = decoratePuzzleSetsWithUnlockState(puzzleSets)
  return ordered.find((set) => !set.isCompleted) ?? ordered[0] ?? null
}

export function getAutoStartLessonForLevelTap(
  lessons: readonly LessonSummary[],
): LessonSummary | null {
  const ordered = lessons
    .slice()
    .sort((left, right) => left.lessonOrder - right.lessonOrder || left.updatedAt - right.updatedAt)
  return ordered[0] ?? null
}

export function getFirstPuzzleSetForLessonCompletion(
  puzzleSets: readonly PuzzleSetSummary[],
): PuzzleSetSummary | null {
  const ordered = decoratePuzzleSetsWithUnlockState(puzzleSets)
  return ordered.find((set) => set.isUnlocked !== false) ?? null
}

export function getResumePuzzleIndexForSet(detail: PuzzleSetForPlay): number {
  if (detail.puzzles.length === 0) {
    return 0
  }

  const earnedPuzzleIds = new Set(detail.earnedPuzzleIds ?? [])
  const firstIncompleteIndex = detail.puzzles.findIndex((puzzle) => !earnedPuzzleIds.has(puzzle.id))
  return firstIncompleteIndex === -1 ? 0 : firstIncompleteIndex
}

function getAutoStartCandidatesForLevelTap(
  puzzleSets: readonly PuzzleSetSummary[],
): PuzzleSetSummary[] {
  const unlockedSets = puzzleSets.filter((set) => set.isUnlocked !== false)
  if (unlockedSets.length === 0) {
    return []
  }

  const incomplete = unlockedSets.filter((set) => !set.isCompleted)
  if (incomplete.length > 0) {
    const completed = unlockedSets.filter((set) => set.isCompleted)
    return [...incomplete, ...completed]
  }

  return unlockedSets
}

export function isLevelFullyCompleted(
  level: LevelNode,
  puzzleSetOverrides?: readonly PuzzleSetSummary[],
): boolean {
  const levelPuzzleSets =
    puzzleSetOverrides && puzzleSetOverrides.length > 0
      ? puzzleSetOverrides
      : level.topics.flatMap((topic) => topic.puzzleSets)

  if (levelPuzzleSets.length === 0) {
    return false
  }

  return levelPuzzleSets.every((set) => set.isCompleted === true)
}

export function decoratePuzzleSetsWithUnlockState(
  puzzleSets: readonly PuzzleSetSummary[],
  options?: { unlockAll?: boolean },
): PuzzleSetSummary[] {
  const ordered = sortPuzzleSetsInOrder(puzzleSets)
  if (options?.unlockAll) {
    return ordered.map((set) => ({
      ...set,
      isUnlocked: true,
    }))
  }
  const firstIncompleteIndex = ordered.findIndex((set) => !set.isCompleted)

  return ordered.map((set, index) => ({
    ...set,
    isUnlocked: set.isUnlocked === true || firstIncompleteIndex === -1 || index <= firstIncompleteIndex,
  }))
}

export function shouldUnlockAllPuzzleSetsForReplay(level: LevelNode | null | undefined): boolean {
  if (!level) {
    return false
  }
  const bestStarsEarned = level.progress?.bestStarsEarned ?? 0
  const lastStarsEarned = level.progress?.lastStarsEarned ?? 0
  if (level.isCompleted === true) {
    return true
  }
  if (bestStarsEarned >= DONE_MIN_STARS_FOR_REPLAY_UNLOCK || lastStarsEarned >= DONE_MIN_STARS_FOR_REPLAY_UNLOCK) {
    return true
  }
  // Fallback for older/stale level completion flags: any prior star result means replay mode.
  return bestStarsEarned > 0 || lastStarsEarned > 0
}

export function getNextPuzzleSetAfterCompletion(input: {
  puzzleSets: readonly PuzzleSetSummary[]
  currentPuzzleSetId: string
  isReplayMode: boolean
}): PuzzleSetSummary | null {
  const currentIndex = input.puzzleSets.findIndex((set) => set.id === input.currentPuzzleSetId)
  if (currentIndex === -1) {
    return null
  }

  const remainingSets = input.puzzleSets.slice(currentIndex + 1).filter((set) => set.isUnlocked !== false)
  if (input.isReplayMode) {
    return remainingSets[0] ?? null
  }

  return remainingSets.find((set) => !set.isCompleted) ?? null
}

function isPlayablePuzzleSetDetail(detail: PuzzleSetForPlay | null): detail is PuzzleSetForPlay {
  return Boolean(detail && detail.puzzles.length > 0)
}

function toNarrationKeys(context: VisualTapContext): string[] {
  if (context.choiceId) {
    if (context.target === "choice") {
      return [`choice:${context.choiceId}`, context.target]
    }
    return [`choice:${context.choiceId}`, `${context.target}:${context.choiceId}`, context.target]
  }
  return [context.target]
}

function normalizeNarrationClipPath(path: string): string {
  const trimmed = path.trim()
  if (!trimmed) {
    return ""
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    return trimmed
  }
  if (trimmed.startsWith("/")) {
    return trimmed
  }
  return `/${trimmed}`
}

function computeFallbackCount(task: PuzzleTask, context: VisualTapContext): number | null {
  const effectiveTask = task.type === "mixed" ? task.resolvedTask : task
  const configuredMode = effectiveTask.visualNarration?.narrationCountMode ?? "auto"
  const fixedCount = effectiveTask.visualNarration?.narrationFixedCount

  if (configuredMode === "none") {
    return null
  }

  if (configuredMode === "fixed") {
    return typeof fixedCount === "number" && Number.isInteger(fixedCount) && fixedCount > 0
      ? fixedCount
      : null
  }

  if (typeof context.count === "number" && Number.isInteger(context.count) && context.count > 0) {
    return context.count
  }

  if (effectiveTask.type === "image-counter") {
    return effectiveTask.targetCount
  }
  if (effectiveTask.type === "image-arithmetic") {
    if (context.target === "left") return effectiveTask.leftCount
    if (context.target === "right") return effectiveTask.rightCount
    return effectiveTask.leftCount
  }
  if (effectiveTask.type === "image-multichoice") {
    return 1
  }
  if (effectiveTask.type === "word-to-picture-matching") {
    return 1
  }
  if (effectiveTask.type === "picture-to-picture-matching") {
    return 1
  }
  return null
}

export function resolveVisualNarrationClipPath(task: PuzzleTask | null, context: VisualTapContext): string | null {
  if (!task) return null

  const effectiveTask = task.type === "mixed" ? task.resolvedTask : task
  if (
    effectiveTask.type !== "image-counter" &&
    effectiveTask.type !== "image-arithmetic" &&
    effectiveTask.type !== "image-multichoice" &&
    effectiveTask.type !== "word-to-picture-matching" &&
    effectiveTask.type !== "picture-to-picture-matching"
  ) {
    return null
  }

  const config = effectiveTask.visualNarration
  const keys = toNarrationKeys(context)
  for (const key of keys) {
    const fromMap = config?.narrationClipByKey?.[key]
    if (typeof fromMap === "string" && fromMap.trim().length > 0) {
      return normalizeNarrationClipPath(fromMap)
    }
  }

  const token = config?.narrationToken?.trim().toUpperCase()
  const count = computeFallbackCount(task, context)
  if (!token || !count) {
    return null
  }

  return `/sounds-no-video/NARRATION/${token}/${count} ${token}.mp4`
}

export function useMathGameController(): UseMathGameControllerReturn {
  const {
    repository,
    status: hybridStatus,
    isReady: isHybridReady,
    sessionRevision,
    retryAccountProgressMerge,
    resetProgressForDevelopment: resetProgressFromRepository,
  } = useHybridSync()
  const gameDataRef = useRef<GameData | null>(null)
  const [isDataLoaded, setIsDataLoaded] = useState(false)
  const [task, setTask] = useState<PuzzleTask | null>(null)
  const [score, setScore] = useState(0)
  const [pointsBankTotal, setPointsBankTotal] = useState(0)
  const [currentLevelRunPoints, setCurrentLevelRunPoints] = useState(0)
  const [levelRunStarsRemaining, setLevelRunStarsRemaining] = useState(5)
  const [streak, setStreak] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [learnerCharacterId, setLearnerCharacterId] = useState<LearnerCharacterId | null>(() =>
    resolveStoredLearnerCharacterId(),
  )
  const [learnerDisplayName, setLearnerDisplayName] = useState<string>(() =>
    resolveStoredLearnerDisplayName(),
  )
  const [gameState, setGameState] = useState<GameScreen>(() =>
    getInitialGameScreenForLaunch({
      hasCompletedOnboarding: resolveHasCompletedOnboarding(),
      learnerCharacterId: resolveStoredLearnerCharacterId(),
      hasSeenWelcomeVideo: resolveHasSeenWelcomeVideo(),
    }),
  )
  const [learningPaths, setLearningPaths] = useState<LearningPathNode[]>([])
  const [selectedPathId, setSelectedPathId] = useState<string | null>(null)
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null)
  const [lessonsForLevel, setLessonsForLevel] = useState<LessonSummary[]>([])
  const [puzzleSetsForLevel, setPuzzleSetsForLevel] = useState<PuzzleSetSummary[]>([])
  const [selectedLesson, setSelectedLesson] = useState<LessonSummary | null>(null)
  const [selectedLessonDetail, setSelectedLessonDetail] = useState<LessonForPlay | null>(null)
  const [selectedPuzzleSet, setSelectedPuzzleSet] = useState<PuzzleSetSummary | null>(null)
  const [selectedPuzzleSetDetail, setSelectedPuzzleSetDetail] = useState<PuzzleSetForPlay | null>(null)
  const [currentPuzzleIndex, setCurrentPuzzleIndex] = useState(0)
  const [objectsAnimating, setObjectsAnimating] = useState(true)
  const [mascotMessage, setMascotMessage] = useState("")
  const [selectedAnswer, setSelectedAnswer] = useState<PuzzleAnswer | null>(null)
  const [shouldShowSpinAnimation, setShouldShowSpinAnimation] = useState(false)
  const [shouldShowFlyUpAnimation, setShouldShowFlyUpAnimation] = useState(false)
  const [shouldShowShakeAnimation, setShouldShowShakeAnimation] = useState(false)
  const [shouldBounceCard, setShouldBounceCard] = useState(false)
  const [hasStartedInteraction, setHasStartedInteraction] = useState(false)
  const [lastAnswerWasCorrect, setLastAnswerWasCorrect] = useState(true)
  const [incorrectAttemptsForCurrentTask, setIncorrectAttemptsForCurrentTask] = useState(0)
  const [showGuidedHint, setShowGuidedHint] = useState(false)
  const [playStartError, setPlayStartError] = useState<string | null>(null)
  const {
    playSuccessSound, playErrorSound, playClickSound, playStreakSound, playCelebrationSound,
    playCorrectVoice, playIncorrectVoice, playStreakVoice, playCelebrationVoice,
    playPlayAgainVoice, playHintVoice, playClip, startBackgroundMusic, stopBackgroundMusic,
  } = useSound()
  const [streakMilestoneHit, setStreakMilestoneHit] = useState<number | null>(null)
  const [showCountdown, setShowCountdown] = useState(false)
  const [questionTimeRemainingSeconds, setQuestionTimeRemainingSeconds] = useState<number | null>(null)
  const [hasQuestionTimerExpired, setHasQuestionTimerExpired] = useState(false)
  const completedLessonEventIdsRef = useRef<Set<string>>(new Set())
  const hasTriggeredTimeoutForCurrentPuzzleRef = useRef(false)
  const earnedPuzzleIdsRef = useRef<Set<string>>(new Set())
  const pendingProgressEnqueueRef = useRef<Set<Promise<unknown>>>(new Set())
  const [isStoreOpen, setIsStoreOpen] = useState(false)
  const [isShopOpen, setIsShopOpen] = useState(false)
  const [storeState, setStoreState] = useState<LearnerStoreState | null>(null)
  const [isStoreLoading, setIsStoreLoading] = useState(false)
  const [storeError, setStoreError] = useState<string | null>(null)
  const [isPurchasing, setIsPurchasing] = useState(false)

  const gameData = gameDataRef.current

  useEffect(() => {
    try {
      gameDataRef.current = loadGameData()
      setIsDataLoaded(true)
    } catch (error) {
      console.error("Failed to load game data:", error)
    }
  }, [])

  const selectedPath = useMemo(
    () => learningPaths.find((path) => path.id === selectedPathId) ?? null,
    [learningPaths, selectedPathId]
  )
  const availableLevels = useMemo(() => selectedPath?.levels ?? [], [selectedPath])
  const selectedLevel = useMemo(
    () => availableLevels.find((level) => level.id === selectedLevelId) ?? null,
    [availableLevels, selectedLevelId]
  )
  const shouldUnlockAllPuzzleSets = useMemo(
    () => shouldUnlockAllPuzzleSetsForReplay(selectedLevel),
    [selectedLevel],
  )
  const selectedPersonaId = selectedPath?.name.toLowerCase().includes("little") ? "little-explorers" : "super-learners"
  const levelBrowseItems = useMemo(
    () =>
      composeLevelBrowseItems(
        lessonsForLevel,
        puzzleSetsForLevel,
      ),
    [lessonsForLevel, puzzleSetsForLevel],
  )
  const maxQuestions = Math.max(selectedPuzzleSetDetail?.puzzles.length ?? 0, 1)
  const currentPuzzleTimeLimitSeconds = useMemo(
    () => getQuestionTimeLimitForPuzzle(selectedPuzzleSetDetail, currentPuzzleIndex),
    [selectedPuzzleSetDetail, currentPuzzleIndex],
  )
  const currentPuzzle = useMemo(
    () => selectedPuzzleSetDetail?.puzzles[currentPuzzleIndex] ?? null,
    [selectedPuzzleSetDetail, currentPuzzleIndex],
  )
  const currentPuzzleId = currentPuzzle?.id ?? null
  const currentPuzzlePoints = Math.max(0, currentPuzzle?.points ?? 0)

  const transitionTo = useCallback((next: GameScreen) => {
    setGameState((current) => {
      if (!canTransition(current, next)) return current
      const enteringGameplay = isGameplayScreen(next) && !isGameplayScreen(current)
      if (enteringGameplay) startBackgroundMusic()
      return next
    })
  }, [startBackgroundMusic, stopBackgroundMusic])

  const enqueueProgressEvent = useCallback(
    (event: Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError">) => {
      const pending = repository
        .enqueueProgressEvent(event)
        .catch(() => {
          // Keep learner flow non-blocking when local queue writes fail.
        })
        .finally(() => {
          pendingProgressEnqueueRef.current.delete(pending)
        })

      pendingProgressEnqueueRef.current.add(pending)
      return pending
    },
    [repository],
  )

  const flushPendingProgressEnqueues = useCallback(async () => {
    const pending = Array.from(pendingProgressEnqueueRef.current)
    if (pending.length === 0) {
      return
    }
    await Promise.allSettled(pending)
  }, [])

  const sceneFor = useCallback(
    (screen: GameScreen): string | undefined => {
      return resolveSceneForScreen(screen, selectedPath)
    },
    [selectedPath],
  )

  useEffect(() => {
    if (!hasStartedInteraction) return
    const preload = () => {
      const nextScreen = gameState === "persona-select" || gameState === "celebration" ? "level-map" : gameState
      preloadImage(resolveSceneForScreen(nextScreen, selectedPath))
    }
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(preload)
      return () => window.cancelIdleCallback(idleId)
    }
    const timeoutId = globalThis.setTimeout(preload, 0)
    return () => globalThis.clearTimeout(timeoutId)
  }, [gameState, hasStartedInteraction, selectedPath])

  const resetRoundVisualState = useCallback(() => {
    setSelectedAnswer(null)
    setShouldBounceCard(false)
    setShouldShowSpinAnimation(false)
    setShouldShowFlyUpAnimation(false)
    setShouldShowShakeAnimation(false)
  }, [])

  const triggerIncorrectAnswerFeedback = useCallback((options?: { resetTimeoutGuard?: boolean }) => {
    const shouldResetTimeoutGuard = options?.resetTimeoutGuard !== false
    const nextStarsRemaining = Math.max(0, levelRunStarsRemaining - 1)
    setLevelRunStarsRemaining(nextStarsRemaining)
    setLastAnswerWasCorrect(false)
    playErrorSound()
    playIncorrectVoice()
    setStreak(0)
    setIncorrectAttemptsForCurrentTask((prev) => {
      const nextValue = prev + 1
      if (nextValue >= 1) {
        setShowGuidedHint(true)
      }
      return nextValue
    })
    if (nextStarsRemaining <= 0) {
      transitionTo("game-over")
      setQuestionTimeRemainingSeconds(currentPuzzleTimeLimitSeconds)
      setHasQuestionTimerExpired(false)
      if (shouldResetTimeoutGuard) {
        hasTriggeredTimeoutForCurrentPuzzleRef.current = false
      }
      return
    }

    transitionTo("incorrect")
    setShouldShowShakeAnimation(true)

    window.setTimeout(() => {
      setShouldShowShakeAnimation(false)
    }, 800)
    setQuestionTimeRemainingSeconds(currentPuzzleTimeLimitSeconds)
    setHasQuestionTimerExpired(false)
    if (shouldResetTimeoutGuard) {
      hasTriggeredTimeoutForCurrentPuzzleRef.current = false
    }
  }, [currentPuzzleTimeLimitSeconds, levelRunStarsRemaining, playErrorSound, playIncorrectVoice, transitionTo])

  const handlePlayStartFailure = useCallback(
    (message: string) => {
      setTask(null)
      setSelectedPuzzleSetDetail(null)
      setSelectedPuzzleSet(null)
      setCurrentPuzzleIndex(0)
      setQuestionTimeRemainingSeconds(null)
      setHasQuestionTimerExpired(false)
      hasTriggeredTimeoutForCurrentPuzzleRef.current = false
      earnedPuzzleIdsRef.current = new Set()
      setIncorrectAttemptsForCurrentTask(0)
      setShowGuidedHint(false)
      setLastAnswerWasCorrect(true)
      setPlayStartError(message)
      resetRoundVisualState()
      transitionTo("level-map")
    },
    [resetRoundVisualState, transitionTo],
  )

  const saveLearnerProfile = useCallback(
    async (input: { characterId: LearnerCharacterId; displayName: string }) => {
      setHasStartedInteraction(true)
      setPlayStartError(null)
      const normalizedDisplayName = normalizeLearnerDisplayName(input.displayName)
      setLearnerCharacterId(input.characterId)
      setLearnerDisplayName(normalizedDisplayName)
      persistLearnerProfileLocally({
        characterId: input.characterId,
        displayName: normalizedDisplayName,
      })
      try {
        await repository.saveLearnerProfile({
          characterId: input.characterId,
          displayName: normalizedDisplayName,
        })
      } catch {
        // Continue with local profile when network sync is unavailable.
      }
      transitionTo(resolveHasSeenWelcomeVideo() ? "persona-select" : "welcome-video")
    },
    [repository, transitionTo],
  )

  const completeWelcomeVideo = useCallback(() => {
    setHasStartedInteraction(true)
    markWelcomeVideoSeen()
    transitionTo("persona-select")
  }, [transitionTo])

  const goToPathSelect = useCallback(() => {
    setHasStartedInteraction(true)
    playClickSound()
    setPlayStartError(null)
    transitionTo("persona-select")
  }, [playClickSound, transitionTo])

  const selectPath = useCallback(
    async (pathId: string) => {
      setHasStartedInteraction(true)
      playClickSound()
      setPlayStartError(null)
      markLearnerOnboardingCompleted()
      setSelectedPathId(pathId)
      persistSelectedPathIdLocally(pathId)
      setLessonsForLevel([])
      setPuzzleSetsForLevel([])
      setSelectedLesson(null)
      setSelectedLessonDetail(null)
      setSelectedPuzzleSet(null)
      setSelectedPuzzleSetDetail(null)
      setTask(null)
      setLearningPaths((paths) =>
        paths.map((path) => ({
          ...path,
          isSelected: path.id === pathId,
        }))
      )
      const selected = learningPaths.find((path) => path.id === pathId) ?? null
      const activeLevel = selected?.levels.find((level) => !level.isLocked) ?? selected?.levels[0] ?? null
      if (activeLevel) {
        setSelectedLevelId(activeLevel.id)
      }
      try {
        await repository.setSelectedLearningPath(pathId)
      } catch {
        // Offline mode still allows local selection state changes.
      }
      transitionTo("level-map")
    },
    [learningPaths, playClickSound, repository, transitionTo],
  )

  const startPuzzleSetById = useCallback(
    async (
      puzzleSetId: string,
      sourcePuzzleSets: readonly PuzzleSetSummary[],
      options?: { playClick?: boolean; suppressFailure?: boolean },
    ) => {
      if (!gameData) return false
      if (options?.playClick !== false) {
        playClickSound()
      }

      setPlayStartError(null)
      const orderedSets = decoratePuzzleSetsWithUnlockState(sourcePuzzleSets, {
        unlockAll: shouldUnlockAllPuzzleSets,
      })
      const selected = orderedSets.find((set) => set.id === puzzleSetId) ?? null
      if (!selected || selected.isUnlocked === false) {
        return false
      }

      setPuzzleSetsForLevel(orderedSets)
      setSelectedPuzzleSet(selected)

      const detail = await repository.getPuzzleSetForPlay(puzzleSetId)
      if (!isPlayablePuzzleSetDetail(detail)) {
        if (!options?.suppressFailure) {
          handlePlayStartFailure("That set is not ready for play yet. Please choose another set.")
        }
        return false
      }

      const startPuzzleIndex = getResumePuzzleIndexForSet(detail)

      let firstTask: PuzzleTask
      try {
        firstTask = mapPuzzleToTask(detail, startPuzzleIndex, gameData)
      } catch (error) {
        console.error("Failed to map first puzzle task", error)
        if (!options?.suppressFailure) {
          handlePlayStartFailure("We could not load this set right now. Please choose another set.")
        }
        return false
      }

      setSelectedPuzzleSetDetail(detail)
      earnedPuzzleIdsRef.current = new Set(detail.earnedPuzzleIds ?? [])
      setPointsBankTotal((previous) => Math.max(previous, detail.pointsBankTotal ?? 0))
      setCurrentPuzzleIndex(startPuzzleIndex)
      setTask(firstTask)
      setScore(0)
      setStreak(0)
      setTotalQuestions(startPuzzleIndex)
      setCurrentLevelRunPoints(0)
      setIncorrectAttemptsForCurrentTask(0)
      setShowGuidedHint(false)
      setLastAnswerWasCorrect(true)
      transitionTo("playing")
      setShowCountdown(true)
      window.setTimeout(() => setShowCountdown(false), 2200)
      setObjectsAnimating(true)
      setMascotMessage(getRandomMessageFromData(gameData, "encouragement"))
      resetRoundVisualState()
      void enqueueProgressEvent(
        repository.createProgressEvent("puzzle_set_started", {
          puzzleSetId,
        }),
      )
      return true
    },
    [
      enqueueProgressEvent,
      gameData,
      handlePlayStartFailure,
      playClickSound,
      repository,
      resetRoundVisualState,
      shouldUnlockAllPuzzleSets,
      transitionTo,
    ],
  )

  const selectLevel = useCallback(
    async (levelId: string) => {
      setHasStartedInteraction(true)
      playClickSound()
      setPlayStartError(null)
      setSelectedLevelId(levelId)
      setLevelRunStarsRemaining(5)
      setCurrentLevelRunPoints(0)
      setLessonsForLevel([])
      setPuzzleSetsForLevel([])
      setSelectedLesson(null)
      setSelectedLessonDetail(null)
      setSelectedPuzzleSet(null)
      setSelectedPuzzleSetDetail(null)
      setTask(null)
      if (!gameData) {
        transitionTo("level-map")
        return
      }
      const [levelLessons, levelPuzzleSets] = await Promise.all([
        repository.listLessonsForLevel(levelId),
        repository.listPuzzleSetsForLevel(levelId),
      ])
      setLessonsForLevel(levelLessons)
      const levelForSelection = availableLevels.find((level) => level.id === levelId) ?? null
      const isReplayModeForSelection = shouldUnlockAllPuzzleSetsForReplay(levelForSelection)
      const orderedSets = decoratePuzzleSetsWithUnlockState(levelPuzzleSets, {
        unlockAll: isReplayModeForSelection,
      })
      setPuzzleSetsForLevel(orderedSets)
      const autoLesson = getAutoStartLessonForLevelTap(levelLessons)
      if (!autoLesson) {
        const autoPuzzleSet = getAutoStartPuzzleSetForLevelTap(orderedSets)
        if (autoPuzzleSet) {
          const didStart = await startPuzzleSetById(autoPuzzleSet.id, orderedSets, {
            playClick: false,
            suppressFailure: true,
          })
          if (didStart) {
            return
          }
        }
        transitionTo("puzzle-select")
        return
      }

      const detail = await repository.getLessonForPlay(autoLesson.id)
      if (!detail) {
        transitionTo("puzzle-select")
        return
      }

      setSelectedLesson(autoLesson)
      setSelectedLessonDetail(detail)
      setLessonsForLevel((currentLessons) =>
        currentLessons.map((item) =>
          item.id === autoLesson.id
            ? {
                ...item,
                isInProgress: true,
              }
            : item,
        ),
      )
      transitionTo("lesson")
      void enqueueProgressEvent(
        repository.createProgressEvent("lesson_started", {
          lessonId: autoLesson.id,
        }),
      )
    },
    [availableLevels, enqueueProgressEvent, gameData, playClickSound, repository, startPuzzleSetById, transitionTo],
  )

  const selectPuzzleSet = useCallback(
    async (puzzleSetId: string) => {
      setHasStartedInteraction(true)
      setPlayStartError(null)
      await startPuzzleSetById(puzzleSetId, puzzleSetsForLevel)
    },
    [puzzleSetsForLevel, startPuzzleSetById],
  )

  const selectLesson = useCallback(
    async (lessonId: string) => {
      setHasStartedInteraction(true)
      playClickSound()
      setPlayStartError(null)
      const lesson = lessonsForLevel.find((item) => item.id === lessonId) ?? null
      if (!lesson) {
        return
      }

      const detail = await repository.getLessonForPlay(lessonId)
      if (!detail) {
        setPlayStartError("That lesson is not ready yet. Please choose another card.")
        return
      }

      setSelectedLesson(lesson)
      setSelectedLessonDetail(detail)
      if (!lesson.isCompleted) {
        setLessonsForLevel((currentLessons) =>
          currentLessons.map((item) =>
            item.id === lessonId
              ? {
                  ...item,
                  isInProgress: true,
                }
              : item,
          ),
        )
      }
      transitionTo("lesson")
      void enqueueProgressEvent(
        repository.createProgressEvent("lesson_started", {
          lessonId,
        }),
      )
    },
    [enqueueProgressEvent, lessonsForLevel, playClickSound, repository, transitionTo],
  )

  const completeLesson = useCallback(() => {
    if (!selectedLessonDetail) {
      return
    }

    const lessonId = selectedLessonDetail.id
    if (selectedLessonDetail.isCompleted || selectedLesson?.isCompleted) {
      return
    }
    if (completedLessonEventIdsRef.current.has(lessonId)) {
      return
    }

    completedLessonEventIdsRef.current.add(lessonId)
    const completedAt = Date.now()

    setLessonsForLevel((currentLessons) =>
      currentLessons.map((lesson) =>
        lesson.id === lessonId ? applyOptimisticLessonCompletionToSummary(lesson, completedAt) : lesson,
      ),
    )
    setSelectedLesson((currentLesson) =>
      currentLesson && currentLesson.id === lessonId
        ? applyOptimisticLessonCompletionToSummary(currentLesson, completedAt)
        : currentLesson,
    )
    setSelectedLessonDetail((currentDetail) =>
      currentDetail && currentDetail.id === lessonId
        ? applyOptimisticLessonCompletionToDetail(currentDetail, completedAt)
        : currentDetail,
    )

    void enqueueProgressEvent(
      repository.createProgressEvent(
        "lesson_completed",
        {
          lessonId,
        },
        completedAt,
      ),
    )
  }, [enqueueProgressEvent, repository, selectedLesson, selectedLessonDetail])

  const goBackToLevelSelect = useCallback(() => {
    setHasStartedInteraction(true)
    playClickSound()
    setPlayStartError(null)
    setSelectedLesson(null)
    setSelectedLessonDetail(null)
    setSelectedPuzzleSet(null)
    setSelectedPuzzleSetDetail(null)
    setTask(null)
    setCurrentPuzzleIndex(0)
    transitionTo("level-map")
  }, [playClickSound, transitionTo])

  const goBackToPuzzleSelect = useCallback(() => {
    setHasStartedInteraction(true)
    playClickSound()
    setPlayStartError(null)
    setSelectedLesson(null)
    setSelectedLessonDetail(null)
    setSelectedPuzzleSet(null)
    setSelectedPuzzleSetDetail(null)
    setTask(null)
    setCurrentPuzzleIndex(0)
    transitionTo("puzzle-select")
    setIncorrectAttemptsForCurrentTask(0)
    setShowGuidedHint(false)
    setLastAnswerWasCorrect(true)
    resetRoundVisualState()
  }, [playClickSound, resetRoundVisualState, transitionTo])

  const goBackFromLesson = useCallback(() => {
    setHasStartedInteraction(true)
    playClickSound()
    setSelectedLesson(null)
    setSelectedLessonDetail(null)
    transitionTo("puzzle-select")
  }, [playClickSound, transitionTo])

  const completeLessonAndContinue = useCallback(() => {
    setHasStartedInteraction(true)
    setPlayStartError(null)
    const firstPuzzleSet = getFirstPuzzleSetForLessonCompletion(puzzleSetsForLevel)
    setSelectedLesson(null)
    setSelectedLessonDetail(null)
    if (!firstPuzzleSet) {
      transitionTo("puzzle-select")
      return
    }
    void startPuzzleSetById(firstPuzzleSet.id, puzzleSetsForLevel, { playClick: false })
  }, [puzzleSetsForLevel, startPuzzleSetById, transitionTo])

  const returnToLevelMapAfterRunEnd = useCallback(() => {
    setPlayStartError(null)
    setSelectedPuzzleSet(null)
    setSelectedPuzzleSetDetail(null)
    setCurrentPuzzleIndex(0)
    setTask(null)
    setIncorrectAttemptsForCurrentTask(0)
    setShowGuidedHint(false)
    setLastAnswerWasCorrect(true)
    resetRoundVisualState()
    transitionTo("level-map")
    void (async () => {
      await flushPendingProgressEnqueues()
      try {
        await repository.flushOutbox()
      } catch {
        // Keep progressing in cached mode if progress sync is temporarily unavailable.
      }
      try {
        await repository.syncContent()
      } catch {
        // Stay in cached mode when offline.
      }
      const remotePaths = await repository.listLearningPaths()
      setLearningPaths(remotePaths)
    })()
  }, [flushPendingProgressEnqueues, repository, resetRoundVisualState, transitionTo])

  const nextQuestion = useCallback(() => {
    if (!gameData || !task) return
    if (levelRunStarsRemaining <= 0) {
      transitionTo("game-over")
      return
    }
    if (!lastAnswerWasCorrect) {
      resetRoundVisualState()
      setHasQuestionTimerExpired(false)
      hasTriggeredTimeoutForCurrentPuzzleRef.current = false
      transitionTo("playing")
      setObjectsAnimating(true)
      return
    }

    if (totalQuestions >= maxQuestions) {
      if (selectedPuzzleSet) {
        const optimisticSets = decoratePuzzleSetsWithUnlockState(
          puzzleSetsForLevel.map((set) =>
            set.id === selectedPuzzleSet.id ? { ...set, isCompleted: true, isInProgress: false } : set,
          ),
          {
            unlockAll: shouldUnlockAllPuzzleSets,
          },
        )
        setPuzzleSetsForLevel(optimisticSets)

        const nextSet = getNextPuzzleSetAfterCompletion({
          puzzleSets: optimisticSets,
          currentPuzzleSetId: selectedPuzzleSet.id,
          isReplayMode: shouldUnlockAllPuzzleSets,
        })

        if (nextSet) {
          void startPuzzleSetById(nextSet.id, optimisticSets, { playClick: false })
          return
        }

        const levelCompleted = optimisticSets.length > 0 && optimisticSets.every((set) => set.isCompleted === true)
        if (levelCompleted && selectedPathId && selectedLevelId) {
          setLearningPaths((paths) =>
            paths.map((path) => {
              if (path.id !== selectedPathId) {
                return path
              }

              const levelIndex = path.levels.findIndex((level) => level.id === selectedLevelId)
              if (levelIndex === -1) {
                return path
              }

              return {
                ...path,
                levels: path.levels.map((level, index) => {
                  if (index === levelIndex) {
                    return {
                      ...level,
                      isCompleted: true,
                      progress: {
                        bestStarsEarned: Math.max(level.progress?.bestStarsEarned ?? 0, levelRunStarsRemaining),
                        lastStarsEarned: levelRunStarsRemaining,
                      },
                    }
                  }
                  if (index === levelIndex + 1 && levelRunStarsRemaining >= 3) {
                    return { ...level, isLocked: false }
                  }
                  return level
                }),
              }
            }),
          )
          void enqueueProgressEvent(
            repository.createProgressEvent("level_completed", {
              levelId: selectedLevelId,
              starsEarned: levelRunStarsRemaining,
            }),
          )
        }
      }

      returnToLevelMapAfterRunEnd()
      return
    }

    const nextIndex = currentPuzzleIndex + 1
    if (!selectedPuzzleSetDetail || nextIndex >= selectedPuzzleSetDetail.puzzles.length) {
      setTask(null)
      handlePlayStartFailure("This set ended unexpectedly. Please choose a set to continue.")
      return
    }

    try {
      const nextTask = mapPuzzleToTask(selectedPuzzleSetDetail, nextIndex, gameData)
      setCurrentPuzzleIndex(nextIndex)
      setTask(nextTask)
      resetRoundVisualState()
      setObjectsAnimating(true)
      setIncorrectAttemptsForCurrentTask(0)
      setShowGuidedHint(false)
      setQuestionTimeRemainingSeconds(getQuestionTimeLimitForPuzzle(selectedPuzzleSetDetail, nextIndex))
      setHasQuestionTimerExpired(false)
      hasTriggeredTimeoutForCurrentPuzzleRef.current = false
      transitionTo("playing")
    } catch (error) {
      console.error("Failed to map next puzzle task", error)
      handlePlayStartFailure("We could not continue this set. Please choose another set.")
    }
  }, [
    currentPuzzleIndex,
    gameData,
    handlePlayStartFailure,
    lastAnswerWasCorrect,
    maxQuestions,
    resetRoundVisualState,
    shouldUnlockAllPuzzleSets,
    selectedPuzzleSet,
    selectedPuzzleSetDetail,
    puzzleSetsForLevel,
    repository,
    enqueueProgressEvent,
    returnToLevelMapAfterRunEnd,
    startPuzzleSetById,
    task,
    totalQuestions,
    transitionTo,
    levelRunStarsRemaining,
    selectedLevelId,
    selectedPathId,
  ])

  useEffect(() => {
    if (!shouldShowGameOverForZeroStars(levelRunStarsRemaining, gameState)) {
      return
    }

    transitionTo("game-over")
  }, [gameState, levelRunStarsRemaining, transitionTo])

  useEffect(() => {
    setQuestionTimeRemainingSeconds(currentPuzzleTimeLimitSeconds)
    setHasQuestionTimerExpired(false)
    hasTriggeredTimeoutForCurrentPuzzleRef.current = false
  }, [currentPuzzleTimeLimitSeconds, selectedPuzzleSetDetail?.id, currentPuzzleIndex])

  useEffect(() => {
    const shouldRunTimer =
      gameState === "playing" &&
      Boolean(task) &&
      currentPuzzleTimeLimitSeconds !== null &&
      !hasQuestionTimerExpired

    if (!shouldRunTimer) {
      return
    }

    const intervalId = window.setInterval(() => {
      setQuestionTimeRemainingSeconds((previousRemainingSeconds) => {
        const tick = computeNextQuestionTimerTick({
          gameState,
          hasActiveTask: Boolean(task),
          remainingSeconds: previousRemainingSeconds,
          hasExpired: hasTriggeredTimeoutForCurrentPuzzleRef.current,
        })
        return tick.nextRemainingSeconds
      })
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [currentPuzzleTimeLimitSeconds, gameState, hasQuestionTimerExpired, task])

  useEffect(() => {
    if (gameState !== "playing" || !task || questionTimeRemainingSeconds !== 0) {
      return
    }

    if (hasTriggeredTimeoutForCurrentPuzzleRef.current) {
      return
    }

    hasTriggeredTimeoutForCurrentPuzzleRef.current = true
    setHasQuestionTimerExpired(true)
    triggerIncorrectAnswerFeedback({ resetTimeoutGuard: false })
  }, [gameState, questionTimeRemainingSeconds, task, triggerIncorrectAnswerFeedback])

  const handleAnswer = useCallback(
    (answer: PuzzleAnswer) => {
      setHasStartedInteraction(true)
      if (gameState !== "playing" || !task || !gameData) return

      setSelectedAnswer(answer)
      const answerIsCorrect = isTaskAnswerCorrect(task, answer)

      if (answerIsCorrect) {
        setLastAnswerWasCorrect(true)
        setTotalQuestions((prev) => prev + 1)
        playSuccessSound()
        setScore((prev) => prev + currentPuzzlePoints)
        const nextStreak = streak + 1
        setStreak(nextStreak)
        if (nextStreak === 3 || nextStreak === 5 || nextStreak === 10) {
          playStreakSound()
          playStreakVoice()
          setStreakMilestoneHit(nextStreak)
          window.setTimeout(() => setStreakMilestoneHit(null), 1800)
        } else {
          playCorrectVoice()
        }
        setIncorrectAttemptsForCurrentTask(0)
        setShowGuidedHint(false)
        if (currentPuzzleId && !earnedPuzzleIdsRef.current.has(currentPuzzleId) && currentPuzzlePoints > 0) {
          earnedPuzzleIdsRef.current.add(currentPuzzleId)
          setCurrentLevelRunPoints((previous) => previous + currentPuzzlePoints)
          setPointsBankTotal((previous) => previous + currentPuzzlePoints)
          void enqueueProgressEvent(
            repository.createProgressEvent("puzzle_points_earned", {
              puzzleId: currentPuzzleId,
              points: currentPuzzlePoints,
            }),
          )
        }
        transitionTo("correct")
        setShouldShowSpinAnimation(true)
        setShouldShowFlyUpAnimation(true)
        setShouldBounceCard(true)
        window.setTimeout(() => {
          setShouldShowSpinAnimation(false)
          setShouldShowFlyUpAnimation(false)
          setShouldBounceCard(false)
        }, 1200)
        if (selectedPuzzleSet && totalQuestions + 1 >= maxQuestions) {
          setSelectedPuzzleSet((current) =>
            current ? { ...current, isCompleted: true, isInProgress: false } : current,
          )
          setPuzzleSetsForLevel((currentSets) =>
            currentSets.map((set) =>
              set.id === selectedPuzzleSet.id ? { ...set, isCompleted: true, isInProgress: false } : set,
            ),
          )
          void enqueueProgressEvent(
            repository.createProgressEvent("puzzle_set_completed", {
              puzzleSetId: selectedPuzzleSet.id,
              starsEarned: levelRunStarsRemaining,
            }),
          )
        }
        return
      }

      triggerIncorrectAnswerFeedback()
    },
    [
      currentPuzzleId,
      currentPuzzlePoints,
      enqueueProgressEvent,
      gameData,
      gameState,
      levelRunStarsRemaining,
      maxQuestions,
      playStreakSound,
      playStreakVoice,
      playSuccessSound,
      playCorrectVoice,
      repository,
      selectedPuzzleSet,
      streak,
      task,
      totalQuestions,
      transitionTo,
      triggerIncorrectAnswerFeedback,
    ],
  )

  const playAgain = useCallback(() => {
    setHasStartedInteraction(true)
    playClickSound()
    playPlayAgainVoice()
    setLevelRunStarsRemaining(5)
    setCurrentLevelRunPoints(0)
    if (selectedPuzzleSet) {
      void selectPuzzleSet(selectedPuzzleSet.id)
    }
  }, [playClickSound, playPlayAgainVoice, selectPuzzleSet, selectedPuzzleSet])

  const resetProgressForDevelopment = useCallback(async () => {
    await resetProgressFromRepository()

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LEARNER_CHARACTER_ID_KEY)
      window.localStorage.removeItem(LEARNER_DISPLAY_NAME_KEY)
      window.localStorage.removeItem(LEARNER_ONBOARDING_COMPLETED_KEY)
      window.localStorage.removeItem(LEARNER_WELCOME_VIDEO_SEEN_KEY)
      clearSelectedPathIdLocally()
    }
    setLearnerCharacterId(null)
    setLearnerDisplayName(DEFAULT_LEARNER_NAME)

    const remotePaths = await repository.listLearningPaths()
    setLearningPaths(remotePaths)

    const selected = resolvePreferredLearningPath(remotePaths, resolveStoredSelectedPathId())
    setSelectedPathId(selected?.id ?? null)
    if (selected?.id) {
      persistSelectedPathIdLocally(selected.id)
    }
    const activeLevel = selected?.levels.find((level) => !level.isLocked) ?? selected?.levels[0] ?? null
    setSelectedLevelId(activeLevel?.id ?? null)

    setLessonsForLevel([])
    setPuzzleSetsForLevel([])
    setSelectedLesson(null)
    setSelectedLessonDetail(null)
    setSelectedPuzzleSet(null)
    setSelectedPuzzleSetDetail(null)
    setCurrentPuzzleIndex(0)
    setTask(null)
    setScore(0)
    setPointsBankTotal(0)
    setCurrentLevelRunPoints(0)
    setLevelRunStarsRemaining(5)
    setStreak(0)
    setTotalQuestions(0)
    setPlayStartError(null)
    setQuestionTimeRemainingSeconds(null)
    setHasQuestionTimerExpired(false)
    hasTriggeredTimeoutForCurrentPuzzleRef.current = false
    earnedPuzzleIdsRef.current = new Set()
    setIncorrectAttemptsForCurrentTask(0)
    setShowGuidedHint(false)
    setLastAnswerWasCorrect(true)
    resetRoundVisualState()
    setGameState("character-select")
  }, [repository, resetProgressFromRepository, resetRoundVisualState])

  const refreshStoreState = useCallback(async () => {
    if (!repository) return
    setIsStoreLoading(true)
    setStoreError(null)
    try {
      const state = await repository.getLearnerStoreState()
      setStoreState(state)
    } catch {
      setStoreError("Could not load your store. Try again.")
    } finally {
      setIsStoreLoading(false)
    }
  }, [repository])

  const openStore = useCallback(() => {
    setIsStoreOpen(true)
    setIsShopOpen(false)
    void refreshStoreState()
  }, [refreshStoreState])

  const closeStore = useCallback(() => {
    setIsStoreOpen(false)
    setIsShopOpen(false)
  }, [])

  const openShop = useCallback(() => {
    setIsShopOpen(true)
    if (!storeState) {
      void refreshStoreState()
    }
  }, [storeState, refreshStoreState])

  const closeShop = useCallback(() => {
    setIsShopOpen(false)
  }, [])

  const purchaseItem = useCallback(async (shopItemId: string) => {
    if (!repository || isPurchasing) return
    setIsPurchasing(true)
    setStoreError(null)
    try {
      const updated = await repository.purchaseLearnerShopItem(shopItemId)
      setStoreState(updated)
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Purchase failed."
      if (msg.includes("already_owned")) {
        setStoreError("You already own this item.")
      } else if (msg.includes("insufficient_balance")) {
        setStoreError("Not enough points for this item.")
      } else if (msg.includes("offline") || msg.includes("network")) {
        setStoreError("You're offline. Connect to purchase.")
      } else {
        setStoreError("Purchase failed. Try again.")
      }
    } finally {
      setIsPurchasing(false)
    }
  }, [repository, isPurchasing])

  const playVisualNarration = useCallback((context: VisualTapContext) => {
    const clipPath = resolveVisualNarrationClipPath(task, context)
    if (!clipPath) {
      return
    }
    playClip(clipPath, { interrupt: true })
  }, [playClip, task])

  const isPlaying = isGameplayScreen(gameState)
  const showQuestionTimer = currentPuzzleTimeLimitSeconds !== null
  const questionTimerLabel =
    questionTimeRemainingSeconds !== null ? formatSecondsAsClock(questionTimeRemainingSeconds) : null
  const isQuestionTimerWarning =
    questionTimeRemainingSeconds !== null && shouldUseQuestionTimerWarning(questionTimeRemainingSeconds)

  useEffect(() => {
    if (!isHybridReady || !gameData) return
    let cancelled = false
    const load = async () => {
      const [remotePaths, remoteProfile] = await Promise.all([
        repository.listLearningPaths(),
        repository.getLearnerProfile(),
      ])
      if (cancelled) return

      const normalizedRemoteCharacterId = normalizeLearnerCharacterId(remoteProfile.characterId)
      const normalizedRemoteDisplayName = normalizeLearnerDisplayName(
        remoteProfile.displayName ?? learnerDisplayName,
      )
      if (normalizedRemoteCharacterId) {
        setLearnerCharacterId(normalizedRemoteCharacterId)
        setLearnerDisplayName(normalizedRemoteDisplayName)
        persistLearnerProfileLocally({
          characterId: normalizedRemoteCharacterId,
          displayName: normalizedRemoteDisplayName,
        })
        if (gameState === "character-select") {
          if (resolveHasSeenWelcomeVideo()) {
            setGameState("persona-select")
          } else {
            transitionTo("welcome-video")
          }
        }
      }

      setLearningPaths(remotePaths)
      const selected = resolvePreferredLearningPath(remotePaths, resolveStoredSelectedPathId())
      if (!selected) return
      setSelectedPathId(selected.id)
      persistSelectedPathIdLocally(selected.id)
      const activeLevel = resolvePreferredLevelForPath(selected.levels, selectedLevelId)
      if (!activeLevel) return
      setSelectedLevelId((currentLevelId) => (currentLevelId === activeLevel.id ? currentLevelId : activeLevel.id))
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [gameState, gameData, isHybridReady, learnerDisplayName, repository, selectedLevelId, sessionRevision, transitionTo])

  return {
    isDataLoaded,
    isHybridReady,
    gameData,
    learningPaths,
    selectedPath,
    availableLevels,
    selectedLevel,
    availableLessonsForCurrentLevel: lessonsForLevel,
    availableLevelBrowseItems: levelBrowseItems,
    availablePuzzleSetsForCurrentLevel: puzzleSetsForLevel,
    selectedLesson,
    selectedLessonDetail,
    selectedPuzzleSet,
    selectedPuzzleSetDetail,
    learnerCharacterId,
    learnerDisplayName,
    maxQuestions,
    gameState,
    isPlaying,
    score,
    pointsBankTotal,
    currentLevelRunPoints,
    levelRunStarsRemaining,
    maxLevelRunStars: 5,
    streak,
    totalQuestions,
    task,
    mascotMessage,
    objectsAnimating,
    selectedAnswer,
    shouldShowSpinAnimation,
    shouldShowFlyUpAnimation,
    shouldShowShakeAnimation,
    shouldBounceCard,
    showGuidedHint,
    incorrectAttemptsForCurrentTask,
    streakMilestoneHit,
    showCountdown,
    questionTimeRemainingSeconds,
    questionTimerLabel,
    showQuestionTimer,
    isQuestionTimerWarning,
    hasQuestionTimerExpired,
    playStartError,
    syncStatus: {
      isInitialSyncing: hybridStatus.isInitialSyncing,
      isOffline: hybridStatus.isOffline,
      hasCachedContent: hybridStatus.hasCachedContent,
      pendingOutboxCount: hybridStatus.pendingOutboxCount,
      isMergingAccountProgress: hybridStatus.isMergingAccountProgress,
      lastMergeError: hybridStatus.lastMergeError,
      isMergeDeferred: hybridStatus.isMergeDeferred,
    },
    isStoreOpen,
    isShopOpen,
    storeState,
    isStoreLoading,
    storeError,
    isPurchasing,
    openStore,
    closeStore,
    openShop,
    closeShop,
    purchaseItem,
    refreshStoreState,
    retryAccountProgressMerge,
    saveLearnerProfile,
    completeWelcomeVideo,
    resetProgressForDevelopment,
    sceneFor,
    goToPathSelect,
    selectPath,
    selectLevel,
    selectPuzzleSet,
    selectLesson,
    goBackToLevelSelect,
    goBackToPuzzleSelect,
    goBackFromLesson,
    completeLesson,
    completeLessonAndContinue,
    handleAnswer,
    playVisualNarration,
    nextQuestion,
    playAgain,
    startBackgroundMusic,
    stopBackgroundMusic,
  }
}

export type { UseMathGameControllerReturn }
