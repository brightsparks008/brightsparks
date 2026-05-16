import type { GameState } from "@/types/game-types"

export type GameScreen = GameState
export type GradeId = string
export type PersonaId = string

export const SCREEN_LABELS: Record<GameScreen, string> = {
  "character-select": "Character Select",
  "welcome-video": "Welcome Video",
  "persona-select": "Persona Select",
  "level-map": "Level Map",
  "puzzle-select": "Puzzle Select",
  lesson: "Lesson",
  playing: "Playing",
  correct: "Answer Correct",
  incorrect: "Answer Incorrect",
  "game-over": "Game Over",
  celebration: "Celebration",
}

export const GAMEPLAY_SCREENS: readonly GameScreen[] = ["playing", "correct", "incorrect"]

const ALLOWED_TRANSITIONS: Record<GameScreen, readonly GameScreen[]> = {
  "character-select": ["welcome-video"],
  "welcome-video": ["persona-select"],
  "persona-select": ["level-map"],
  "level-map": ["persona-select", "puzzle-select", "lesson", "playing"],
  "puzzle-select": ["level-map", "lesson", "playing"],
  lesson: ["puzzle-select", "playing"],
  playing: ["level-map", "puzzle-select", "correct", "incorrect", "game-over", "celebration"],
  correct: ["playing", "game-over", "celebration", "puzzle-select", "level-map"],
  incorrect: ["playing", "game-over", "celebration", "puzzle-select", "level-map"],
  "game-over": ["playing", "puzzle-select", "level-map"],
  celebration: ["playing", "puzzle-select", "level-map"],
}

export function canTransition(from: GameScreen, to: GameScreen): boolean {
  return from === to || ALLOWED_TRANSITIONS[from].includes(to)
}

export function getScreenLabel(screen: GameScreen): string {
  return SCREEN_LABELS[screen]
}

export function isGameplayScreen(screen: GameScreen): boolean {
  return GAMEPLAY_SCREENS.includes(screen)
}
