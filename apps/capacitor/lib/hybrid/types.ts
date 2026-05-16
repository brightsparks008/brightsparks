export interface PuzzleSetSummary {
  id: string
  title: string
  description: string | null
  subject: "MATH" | "VALUES"
  difficulty: "EASY" | "MEDIUM" | "HARD"
  gradeLevel: string
  puzzleType: HybridPuzzleType
  setOrder: number
  isCompleted?: boolean
  isInProgress?: boolean
  isUnlocked?: boolean
  starCount?: number
  puzzleCount?: number
  pointsBankTotal?: number
  updatedAt: number
}

export interface TopicSummary {
  id: string
  name: string
  subject: "MATH" | "VALUES"
  color: string
  icon: string
  topicOrder: number | null
  progress: {
    starsEarned: number
    isCompleted: boolean
    isUnlocked: boolean
    lastPlayedAt: number | null
  } | null
  puzzleSets: PuzzleSetSummary[]
  isLocked?: boolean
}

export interface LevelNode {
  id: string
  name: string
  levelOrder: number
  legacyGradeLevel: string
  mapIcon: string | null
  isLocked: boolean
  isCompleted?: boolean
  progress?: {
    bestStarsEarned: number
    lastStarsEarned: number
  } | null
  topics: TopicSummary[]
}

export interface LearningPathNode {
  id: string
  name: string
  description: string | null
  icon: string
  sceneImageUrl?: string | null
  displayOrder: number
  progress: {
    currentLevelId: string
    isActive: boolean
    startedAt: number
  } | null
  isSelected: boolean
  levels: LevelNode[]
}

export type HybridPuzzleType =
  | "image-multichoice"
  | "memory-match"
  | "pattern-puzzle"
  | "word-pair-matching"
  | "word-scramble"
  | "word-search"
  | "word-to-picture-matching"
  | "image-counter"
  | "picture-to-picture-matching"
  | "image-arithmetic"
  | "mixed"

export interface PuzzleForPlay {
  id: string
  order: number
  points: number
  timeLimit: number | null
  type: HybridPuzzleType
  data: Record<string, unknown>
}

export interface PuzzleSetForPlay {
  id: string
  title: string
  description: string | null
  subject: "MATH" | "VALUES"
  difficulty: "EASY" | "MEDIUM" | "HARD"
  gradeLevel: string
  puzzleType: HybridPuzzleType
  setOrder: number
  totalTimeLimit: number | null
  level: {
    id: string
    name: string
    levelOrder: number
    legacyGradeLevel: string
    bestStarsEarned?: number
    lastStarsEarned?: number
  }
  puzzles: PuzzleForPlay[]
  pointsBankTotal?: number
  earnedPuzzleIds?: string[]
}

export type LessonStatusOrNotStarted = "not_started" | "read_only" | "some_correct" | "all_correct"

export interface LessonSummary {
  id: string
  title: string
  subject: "MATH" | "VALUES"
  difficulty: "EASY" | "MEDIUM" | "HARD"
  gradeLevel: string
  lessonOrder: number
  hasVideo: boolean
  conceptTitle: string
  conceptBodyPreview: string
  exampleCount: number
  questionCount: number
  bestStatus: Exclude<LessonStatusOrNotStarted, "not_started"> | null
  bestStatusOrNotStarted: LessonStatusOrNotStarted
  starCount: number
  attemptCount: number
  lastCompletedAt: number | null
  isCompleted: boolean
  isInProgress: boolean
  nudge: string
  updatedAt: number
}

export interface LessonForPlay {
  id: string
  title: string
  subject: "MATH" | "VALUES"
  difficulty: "EASY" | "MEDIUM" | "HARD"
  gradeLevel: string
  updatedAt: number
  level: {
    id: string
    name: string
    levelOrder: number
    legacyGradeLevel: string
  } | null
  topic: {
    id: string
    name: string
    subject: "MATH" | "VALUES"
    color: string
    icon: string
  }
  content: {
    videoUrl: string | null
    conceptTitle: string
    conceptBody: string
    examples: Array<{ id: string; prompt: string; steps: string[]; answer: string }>
    practiceQuestions: Array<{
      id: string
      prompt: string
      choices: Array<{ id: string; text: string; isCorrect: boolean }>
    }>
  }
  questionCount: number
  exampleCount: number
  hasVideo: boolean
  bestStatus: Exclude<LessonStatusOrNotStarted, "not_started"> | null
  bestStatusOrNotStarted: LessonStatusOrNotStarted
  starCount: number
  attemptCount: number
  lastCompletedAt: number | null
  isCompleted: boolean
  isInProgress: boolean
}

export type LevelBrowseItem =
  | {
      kind: "lesson"
      lesson: LessonSummary
    }
  | {
      kind: "puzzle_set"
      puzzleSet: PuzzleSetSummary
    }

export type ProgressEventType =
  | "topic_started"
  | "topic_attempted"
  | "topic_completed"
  | "lesson_started"
  | "lesson_completed"
  | "puzzle_set_started"
  | "puzzle_set_completed"
  | "level_completed"
  | "puzzle_points_earned"

export interface ProgressEvent {
  id: string
  deviceId: string
  idempotencyKey: string
  type: ProgressEventType
  payload: {
    topicId?: string
    lessonId?: string
    puzzleSetId?: string
    levelId?: string
    puzzleId?: string
    points?: number
    starsEarned?: number
  }
  occurredAt: number
  retryCount: number
  status: "pending" | "retrying" | "dead_letter" | "sent"
  nextRetryAt: number
  lastError: string | null
}

export interface SyncStatusSnapshot {
  isInitialSyncing: boolean
  lastContentSyncAt: number | null
  hasCachedContent: boolean
  pendingOutboxCount: number
  isOffline: boolean
  isMergingAccountProgress: boolean
  lastMergeAt: number | null
  lastMergeError: string | null
  isMergeDeferred: boolean
}

export interface ClientAuthSessionState {
  isAuthenticated: boolean
  isAuthLoading: boolean
  authToken: string | null
}

export interface AccountMergeSummary {
  mergedPaths: number
  mergedTopics: number
  mergedPuzzleSets: number
  skipped: number
  errors: number
  deduplicated: boolean
}

export interface ShopItem {
  id: string
  name: string
  image: string
  points: number
}

export interface LearnerStoreState {
  pointsEarnedTotal: number
  pointsSpentTotal: number
  pointsBalance: number
  ownedItemIds: string[]
  shopItems: ShopItem[]
}

export type LearnerCharacterId = "male" | "female"

export interface LearnerProfile {
  characterId: LearnerCharacterId | null
  displayName: string | null
}

export interface ContentRepository {
  bootstrapGuest(): Promise<{ deviceId: string }>
  syncContent(): Promise<void>
  getLearnerProfile(): Promise<LearnerProfile>
  saveLearnerProfile(input: LearnerProfile): Promise<LearnerProfile>
  listLearningPaths(): Promise<LearningPathNode[]>
  getLearningPath(pathId: string): Promise<LearningPathNode | null>
  listLessonsForLevel(levelId: string): Promise<LessonSummary[]>
  getLessonForPlay(lessonId: string): Promise<LessonForPlay | null>
  listPuzzleSetsForLevel(levelId: string): Promise<PuzzleSetSummary[]>
  getNextPuzzleSetForLevel(levelId: string): Promise<PuzzleSetForPlay | null>
  getPuzzleSetForPlay(puzzleSetId: string): Promise<PuzzleSetForPlay | null>
  setSelectedLearningPath(pathId: string): Promise<void>
  setAuthSession(session: ClientAuthSessionState): Promise<void>
  retryAccountProgressMerge(): Promise<void>
  resetProgressForDevelopment(): Promise<void>
  getSyncStatus(): Promise<SyncStatusSnapshot>
  getLearnerStoreState(): Promise<LearnerStoreState>
  purchaseLearnerShopItem(shopItemId: string): Promise<LearnerStoreState>
}

export interface ProgressSyncQueue {
  enqueueProgressEvent(event: Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError">): Promise<void>
  flushOutbox(now?: number): Promise<{ sentCount: number; pendingCount: number; deadLetterCount: number }>
  getPendingEvents(limit?: number): Promise<ProgressEvent[]>
  getPendingCount(): Promise<number>
}
