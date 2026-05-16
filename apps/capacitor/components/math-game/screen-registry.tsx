import type { ReactNode } from "react"
import type { GameData, PuzzleTask, PuzzleAnswer, VisualTapContext } from "@/types/game-types"
import type { GameScreen } from "@/components/math-game/game-flow"
import type {
  LearningPathNode,
  LessonForPlay,
  LessonSummary,
  LevelBrowseItem,
  LevelNode,
  PuzzleSetSummary,
} from "@/lib/hybrid/types"
import { getPuzzleTypeMeta } from "@/components/math-game/puzzle-type-meta"
import { getTaskFeedback } from "@/components/math-game/puzzle-task"
import { PersonaSelectScreen } from "@/components/math-game/screens/persona-select-screen"
import { CharacterSelectScreen } from "@/components/math-game/screens/character-select-screen"
import { WelcomeVideoScreen } from "@/components/math-game/screens/welcome-video-screen"
import { LevelMapScreen } from "@/components/math-game/screens/level-map-screen"
import { PuzzleSelectScreen } from "@/components/math-game/screens/puzzle-select-screen"
import { LessonScreen } from "@/components/math-game/screens/lesson-screen"
import { PlayingScreen } from "@/components/math-game/screens/playing-screen"
import { CelebrationScreen } from "@/components/math-game/screens/celebration-screen"
import { GameOverScreen } from "@/components/math-game/screens/game-over-screen"
import { FeedbackOverlay } from "@/components/math-game/screens/feedback-overlay"

export interface ScreenRenderContext {
  gameState: GameScreen
  gameData: GameData
  learningPaths: LearningPathNode[]
  selectedPath: LearningPathNode | null
  availableLevels: LevelNode[]
  selectedLevel: LevelNode | null
  availablePuzzleSetsForCurrentLevel: PuzzleSetSummary[]
  availableLessonsForCurrentLevel: LessonSummary[]
  availableLevelBrowseItems: LevelBrowseItem[]
  selectedPuzzleSet: PuzzleSetSummary | null
  selectedLesson: LessonSummary | null
  selectedLessonDetail: LessonForPlay | null
  learnerCharacterId: "male" | "female" | null
  learnerDisplayName: string
  isPlaying: boolean
  maxQuestions: number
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
  shouldBounceCard: boolean
  shouldShowSpinAnimation: boolean
  shouldShowFlyUpAnimation: boolean
  shouldShowShakeAnimation: boolean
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
  sceneFor: (screen: GameScreen) => string | undefined
  onGoToPathSelect: () => void
  onSaveLearnerProfile: (input: { characterId: "male" | "female"; displayName: string }) => void | Promise<void>
  onCompleteWelcomeVideo: () => void
  onSelectPath: (pathId: string) => void
  onSelectLevel: (levelId: string) => void
  onSelectPuzzleSet: (puzzleSetId: string) => void
  onSelectLesson: (lessonId: string) => void
  onBackToLevelSelect: () => void
  onBackToPuzzleSelect: () => void
  onBackFromLesson: () => void
  onCompleteLesson: () => void
  onCompleteLessonAndContinue: () => void
  onAnswer: (answer: PuzzleAnswer) => void
  onVisualItemPress: (context: VisualTapContext) => void
  onOpenSettings: () => void
  onNextQuestion: () => void
  onPlayAgain: () => void
}

export interface ScreenRegistryEntry {
  id: GameScreen
  label: string
  render: (ctx: ScreenRenderContext) => ReactNode
}

function resolvePersonaId(pathName: string | undefined) {
  return pathName?.toLowerCase().includes("little") ? "little-explorers" : "super-learners"
}

function renderPlayingState(ctx: ScreenRenderContext) {
  return (
    <PlayingScreen
      isPlaying={ctx.isPlaying}
      selectedLevelLabel={ctx.selectedLevel?.name ?? "Level"}
      selectedPuzzleSetTitle={ctx.selectedPuzzleSet?.title ?? "Practice set"}
      selectedPuzzleTypeLabel={getPuzzleTypeMeta(ctx.selectedPuzzleSet?.puzzleType).label}
      currentLevelRunPoints={ctx.currentLevelRunPoints}
      levelRunStarsRemaining={ctx.levelRunStarsRemaining}
      maxLevelRunStars={ctx.maxLevelRunStars}
      streak={ctx.streak}
      totalQuestions={ctx.totalQuestions}
      maxQuestions={ctx.maxQuestions}
      task={ctx.task}
      selectedPersona={resolvePersonaId(ctx.selectedPath?.name)}
      showGuidedHint={ctx.showGuidedHint}
      streakMilestoneHit={ctx.streakMilestoneHit}
      questionTimeRemainingSeconds={ctx.questionTimeRemainingSeconds}
      questionTimerLabel={ctx.questionTimerLabel}
      showQuestionTimer={ctx.showQuestionTimer}
      isQuestionTimerWarning={ctx.isQuestionTimerWarning}
      hasQuestionTimerExpired={ctx.hasQuestionTimerExpired}
      objectsAnimating={ctx.objectsAnimating}
      gameState={ctx.gameState}
      selectedAnswer={ctx.selectedAnswer}
      shouldBounceCard={ctx.shouldBounceCard}
      shouldShowSpinAnimation={ctx.shouldShowSpinAnimation}
      shouldShowFlyUpAnimation={ctx.shouldShowFlyUpAnimation}
      shouldShowShakeAnimation={ctx.shouldShowShakeAnimation}
      onBack={ctx.onBackToPuzzleSelect}
      onOpenSettings={ctx.onOpenSettings}
      onAnswer={ctx.onAnswer}
      onVisualItemPress={ctx.onVisualItemPress}
    />
  )
}

export const SCREEN_REGISTRY: Record<GameScreen, ScreenRegistryEntry> = {
  "character-select": {
    id: "character-select",
    label: "Character Select",
    render: (ctx) => (
      <CharacterSelectScreen
        selectedCharacterId={ctx.learnerCharacterId}
        learnerDisplayName={ctx.learnerDisplayName}
        onSave={ctx.onSaveLearnerProfile}
      />
    ),
  },
  "welcome-video": {
    id: "welcome-video",
    label: "Welcome Video",
    render: (ctx) => <WelcomeVideoScreen onComplete={ctx.onCompleteWelcomeVideo} />,
  },
  "persona-select": {
    id: "persona-select",
    label: "Persona Select",
    render: (ctx) => (
      <PersonaSelectScreen
        learningPaths={ctx.learningPaths}
        selectedPathId={ctx.selectedPath?.id ?? null}
        onSelectPath={ctx.onSelectPath}
        sceneImage={ctx.sceneFor("persona-select")}
      />
    ),
  },
  "level-map": {
    id: "level-map",
    label: "Level Map",
    render: (ctx) => (
      <LevelMapScreen
        selectedPathName={ctx.selectedPath?.name ?? "Learning path"}
        availableLevels={ctx.availableLevels}
        startError={ctx.playStartError}
        onSelectLevel={ctx.onSelectLevel}
        onBackToPaths={ctx.onGoToPathSelect}
        sceneImage={ctx.sceneFor("level-map")}
      />
    ),
  },
  "puzzle-select": {
    id: "puzzle-select",
    label: "Puzzle Select",
    render: (ctx) => (
      <PuzzleSelectScreen
        browseItems={ctx.availableLevelBrowseItems}
        selectedPathName={ctx.selectedPath?.name ?? "Learning path"}
        selectedLevel={ctx.selectedLevel}
        startError={ctx.playStartError}
        onSelectPuzzleSet={ctx.onSelectPuzzleSet}
        onSelectLesson={ctx.onSelectLesson}
        onBackToLevels={ctx.onBackToLevelSelect}
        sceneImage={ctx.sceneFor("puzzle-select")}
      />
    ),
  },
  lesson: {
    id: "lesson",
    label: "Lesson",
    render: (ctx) =>
      ctx.selectedLessonDetail ? (
        <LessonScreen
          lesson={ctx.selectedLessonDetail}
          onBack={ctx.onBackFromLesson}
          onCompleteLesson={ctx.onCompleteLesson}
          onCompleteAndContinue={ctx.onCompleteLessonAndContinue}
          sceneImage={ctx.sceneFor("lesson")}
        />
      ) : null,
  },
  playing: {
    id: "playing",
    label: "Playing",
    render: renderPlayingState,
  },
  correct: {
    id: "correct",
    label: "Answer Correct",
    render: renderPlayingState,
  },
  incorrect: {
    id: "incorrect",
    label: "Answer Incorrect",
    render: renderPlayingState,
  },
  "game-over": {
    id: "game-over",
    label: "Game Over",
    render: (ctx) => (
      <GameOverScreen
        levelName={ctx.selectedLevel?.name}
        puzzleSetTitle={ctx.selectedPuzzleSet?.title}
        score={ctx.score}
        maxScore={ctx.maxQuestions}
        starsRemaining={ctx.levelRunStarsRemaining}
        maxStars={ctx.maxLevelRunStars}
        isLittleExplorer={resolvePersonaId(ctx.selectedPath?.name) === "little-explorers"}
        onTryAgain={ctx.onPlayAgain}
        onGoToLevelMap={ctx.onBackToLevelSelect}
      />
    ),
  },
  celebration: {
    id: "celebration",
    label: "Celebration",
    render: (ctx) => (
      <CelebrationScreen
        score={ctx.score}
        maxScore={ctx.maxQuestions}
        levelName={ctx.selectedLevel?.name}
        puzzleSetTitle={ctx.selectedPuzzleSet?.title}
        isLittleExplorer={resolvePersonaId(ctx.selectedPath?.name) === "little-explorers"}
        onPlayAgain={ctx.onPlayAgain}
        onBackToSets={ctx.onBackToPuzzleSelect}
      />
    ),
  },
}

export function renderFeedbackOverlay(ctx: ScreenRenderContext): ReactNode {
  if (!ctx.task) {
    return null
  }

  const feedback = getTaskFeedback(ctx.task)

  return (
    <FeedbackOverlay
      state={ctx.gameState}
      correctLabel={feedback.correctLabel}
      objectType={feedback.objectType}
      hintText={feedback.hintText}
      onComplete={ctx.onNextQuestion}
      gameData={ctx.gameData}
    />
  )
}
