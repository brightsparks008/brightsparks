// Type definitions for BrightSparks Math Game
// These types match the data structures in components/math-game.tsx

import type { HybridPuzzleType } from "@/lib/hybrid/types"

/**
 * Visual representation for counting/math objects
 */
export interface GameObject {
  emoji: string
  singular: string
  plural: string
}

/**
 * Topic identifiers for math activities
 */
export type TopicId =
  | "counting"
  | "addition"
  | "subtraction"
  | "which-has-more"
  | "tap-the-number"
  | "finish-the-pattern"

/**
 * Grade/difficulty level configuration
 */
export interface Grade {
  id: string
  label: string
  icon: string
  color: string
  bgColor: string
  description: string
  maxNumber: number
  topics: readonly TopicId[]
}

/**
 * Persona configuration for different learning paths
 */
export interface Persona {
  id: string
  label: string
  gradeRange: string
  description: string
  icon: string
  color: string
  gradeIds: readonly string[]
}

/**
 * Message categories for mascot dialogue
 */
export type MessageCategory = 
  | "welcome"
  | "personaSelect"
  | "gradeCalibration"
  | "topicSelect"
  | "encouragement"
  | "correct"
  | "incorrect"
  | "celebration"

/**
 * Mascot messages organized by category
 */
export interface MascotMessages {
  welcome: string[]
  personaSelect: string[]
  gradeCalibration: string[]
  topicSelect: string[]
  encouragement: string[]
  correct: string[]
  incorrect: string[]
  celebration: string[]
}

/**
 * Game state identifiers
 */
export type GameState =
  | "character-select"
  | "welcome-video"
  | "persona-select"
  | "level-map"
  | "puzzle-select"
  | "lesson"
  | "playing"
  | "correct"
  | "incorrect"
  | "game-over"
  | "celebration"

/**
 * Scene configuration for background imagery
 */
export interface SceneConfig {
  state: GameState
  imagePath: string
  fallbackGradient: string
}

/**
 * Complete game data structure containing all configuration
 */
export interface GameData {
  objects: GameObject[]
  grades: Grade[]
  personas: Persona[]
  mascotMessages: MascotMessages
  scenes: SceneConfig[]
}

/**
 * Question structure for gameplay
 */
export interface Question {
  visualLeft: number
  visualRight?: number
  operator?: string
  correctAnswer: number
  wrongAnswer: number
  answerOptions: number[]
  promptText: string
  hintText?: string
  questionStyle: "visual-equation" | "which-has-more" | "tap-the-number" | "finish-the-pattern"
  targetNumber?: number
  patternSequence?: number[]
  objectType: GameObject
  topic: TopicId
}

/**
 * Answer option for question responses
 */
export interface AnswerOption {
  value: number
  isCorrect: boolean
}

export type PuzzleAnswer =
  | {
      kind: "number"
      value: number
    }
  | {
      kind: "choice"
      value: string
    }
  | {
      kind: "text"
      value: string
    }

export type NarrationCountMode = "auto" | "fixed" | "none"

export interface VisualNarrationConfig {
  narrationToken?: string
  narrationCountMode?: NarrationCountMode
  narrationFixedCount?: number
  narrationClipByKey?: Record<string, string>
}

export interface VisualTapContext {
  target: "prompt" | "visual" | "left" | "right" | "choice"
  count?: number
  choiceId?: string
}

interface PuzzleTaskBase {
  id: string
  type: HybridPuzzleType
  promptText: string
  hintText?: string
  objectType: GameObject
  supportsNarration: boolean
  supportsGuidedHint: boolean
  visualNarration?: VisualNarrationConfig
}

export interface ImageMultiChoiceTask extends PuzzleTaskBase {
  type: "image-multichoice"
  label: string
  imageUrl: string
  choices: Array<{
    id: string
    text: string
  }>
  correctChoiceId: string
}

export interface ImageCounterTask extends PuzzleTaskBase {
  type: "image-counter"
  imageLabel: string
  targetCount: number
  answerOptions: number[]
  correctAnswer: number
}

export interface ImageArithmeticTask extends PuzzleTaskBase {
  type: "image-arithmetic"
  imageLabel: string
  leftCount: number
  rightCount: number
  operation: "add" | "subtract" | "multiply" | "divide" | "greater-than" | "less-than"
  choices: Array<{
    id: string
    text: string
  }>
  correctChoiceId: string
}

export interface PatternPuzzleTask extends PuzzleTaskBase {
  type: "pattern-puzzle"
  sequence: string[]
  missingIndex: number
  choices: string[]
  correctChoice: string
}

export type MemoryMatchCardContent =
  | { mode: "text"; value: string }
  | { mode: "image"; value: string }
  | { mode: "emoji"; value: string }

export interface MemoryMatchTask extends PuzzleTaskBase {
  type: "memory-match"
  pairs: Array<{
    id: string
    left: MemoryMatchCardContent
    right: MemoryMatchCardContent
    leftLabel: string
    rightLabel: string
  }>
  targetPairId: string
  leftPrompt: string
  rightOptions: Array<{
    id: string
    label: string
  }>
  correctChoiceId: string
}

export interface WordPairMatchingTask extends PuzzleTaskBase {
  type: "word-pair-matching"
  targetPairId: string
  leftPrompt: string
  rightOptions: Array<{
    id: string
    text: string
  }>
  correctChoiceId: string
}

export interface WordScrambleTask extends PuzzleTaskBase {
  type: "word-scramble"
  scrambledWord: string
  answerOptions: string[]
  correctAnswer: string
}

export interface WordSearchTask extends PuzzleTaskBase {
  type: "word-search"
  words: string[]
  gridSize: number
  gridRows: string[]
  answerOptions: string[]
  correctAnswer: string
}

export interface WordToPictureMatchingTask extends PuzzleTaskBase {
  type: "word-to-picture-matching"
  targetWord: string
  pairs?: Array<{
    id: string
    word: string
    imageUrl: string
  }>
  choices: Array<{
    id: string
    imageUrl: string
  }>
  correctChoiceId: string
}

export interface PictureToPictureMatchingTask extends PuzzleTaskBase {
  type: "picture-to-picture-matching"
  pairs: Array<{
    id: string
    sourceImageUrl: string
    targetImageUrl: string
  }>
  sourceImageUrl: string
  choices: Array<{
    id: string
    imageUrl: string
  }>
  correctChoiceId: string
}

export type ConcretePuzzleTask =
  | ImageMultiChoiceTask
  | ImageCounterTask
  | ImageArithmeticTask
  | PatternPuzzleTask
  | MemoryMatchTask
  | WordPairMatchingTask
  | WordScrambleTask
  | WordSearchTask
  | WordToPictureMatchingTask
  | PictureToPictureMatchingTask

export interface MixedPuzzleTask extends PuzzleTaskBase {
  type: "mixed"
  resolvedType: Exclude<HybridPuzzleType, "mixed">
  resolvedTask: ConcretePuzzleTask
  resolutionPolicy: "item-type" | "set-type" | "inferred-data"
}

export type PuzzleTask = ConcretePuzzleTask | MixedPuzzleTask

export type {
  LearningPathNode,
  LevelNode,
  TopicSummary,
  PuzzleSetSummary,
  ProgressEvent,
  ContentRepository,
  ProgressSyncQueue,
  SyncStatusSnapshot,
} from "@/lib/hybrid/types"
