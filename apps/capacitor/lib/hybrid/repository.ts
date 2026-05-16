import { ConvexHybridGateway } from "@/lib/hybrid/convex-gateway"
import { HybridPersistence } from "@/lib/hybrid/persistence"
import type {
  ClientAuthSessionState,
  ContentRepository,
  LearnerProfile,
  LearnerStoreState,
  LessonForPlay,
  LessonSummary,
  LearningPathNode,
  ProgressEvent,
  ProgressSyncQueue,
  PuzzleSetForPlay,
  PuzzleSetSummary,
  SyncStatusSnapshot,
  TopicSummary,
} from "@/lib/hybrid/types"

export const HYBRID_GUEST_DEVICE_ID_KEY = "brightsparks_guest_device_id_v1"

function createRandomId(prefix: string) {
  const randomPart = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now()}_${randomPart}`
}

function getOrCreateDeviceId() {
  if (typeof window === "undefined") return createRandomId("guest")

  const existing = window.localStorage.getItem(HYBRID_GUEST_DEVICE_ID_KEY)
  if (existing?.trim()) return existing
  const created = createRandomId("guest")
  window.localStorage.setItem(HYBRID_GUEST_DEVICE_ID_KEY, created)
  return created
}

export class HybridContentRepository implements ContentRepository, ProgressSyncQueue {
  private readonly gateway = new ConvexHybridGateway()
  private readonly persistence = new HybridPersistence()
  private deviceId = getOrCreateDeviceId()
  private isInitialSyncing = false
  private isOffline = false
  private authSession: ClientAuthSessionState = {
    isAuthenticated: false,
    isAuthLoading: false,
    authToken: null,
  }
  private isMergingAccountProgress = false
  private lastMergeAt: number | null = null
  private lastMergeError: string | null = null
  private isMergeDeferred = false

  async bootstrapGuest() {
    await this.persistence.initialize()
    await this.gateway.bootstrapGuestDevice(this.deviceId)
    return { deviceId: this.deviceId }
  }

  async syncContent() {
    await this.persistence.initialize()
    this.isInitialSyncing = true
    try {
      const paths = await this.gateway.listLearningPaths(this.deviceId)
      await this.persistence.replaceLearningPaths(paths)
      await this.persistence.upsertSyncState("learning_paths", Date.now(), null)
      this.isOffline = false
    } catch (error) {
      this.isOffline = true
      throw error
    } finally {
      this.isInitialSyncing = false
    }
  }

  async listLearningPaths() {
    await this.persistence.initialize()
    return this.persistence.readLearningPaths()
  }

  async getLearningPath(pathId: string) {
    const learningPaths = await this.listLearningPaths()
    return learningPaths.find((path) => path.id === pathId) ?? null
  }

  async listLessonsForLevel(levelId: string): Promise<LessonSummary[]> {
    await this.persistence.initialize()
    try {
      const lessons = await this.gateway.listLessonsForLevel(levelId, this.deviceId)
      this.isOffline = false
      return lessons
    } catch {
      this.isOffline = true
      return []
    }
  }

  async getLessonForPlay(lessonId: string): Promise<LessonForPlay | null> {
    await this.persistence.initialize()
    try {
      const lesson = await this.gateway.getLessonForPlay(lessonId, this.deviceId)
      this.isOffline = false
      return lesson
    } catch {
      this.isOffline = true
      return null
    }
  }

  async listPuzzleSetsForLevel(levelId: string): Promise<PuzzleSetSummary[]> {
    await this.persistence.initialize()
    try {
      const puzzleSets = await this.gateway.listPuzzleSetsForLevel(levelId, this.deviceId)
      this.isOffline = false
      return puzzleSets
    } catch {
      this.isOffline = true
      return []
    }
  }

  async getPuzzleSetForPlay(puzzleSetId: string): Promise<PuzzleSetForPlay | null> {
    await this.persistence.initialize()
    try {
      const puzzleSet = await this.gateway.getPuzzleSetForPlay(puzzleSetId, this.deviceId)
      this.isOffline = false
      return puzzleSet
    } catch {
      this.isOffline = true
      return null
    }
  }

  async getNextPuzzleSetForLevel(levelId: string): Promise<PuzzleSetForPlay | null> {
    await this.persistence.initialize()
    try {
      const puzzleSet = await this.gateway.getNextPuzzleSetForLevel(levelId, this.deviceId)
      this.isOffline = false
      return puzzleSet
    } catch {
      this.isOffline = true
      return null
    }
  }

  async setSelectedLearningPath(pathId: string) {
    await this.persistence.initialize()
    await this.gateway.setSelectedLearningPath(pathId, this.deviceId)
    const paths = await this.persistence.readLearningPaths()
    const nextPaths = paths.map((path) => ({
      ...path,
      isSelected: path.id === pathId,
    }))
    await this.persistence.replaceLearningPaths(nextPaths)
  }

  async setAuthSession(session: ClientAuthSessionState) {
    await this.persistence.initialize()
    const nextToken = session.authToken?.trim() || null
    const prevToken = this.authSession.authToken
    const wasAuthenticated = this.authSession.isAuthenticated && Boolean(prevToken)

    this.authSession = {
      isAuthenticated: session.isAuthenticated,
      isAuthLoading: session.isAuthLoading,
      authToken: nextToken,
    }

    const tokenChanged = prevToken !== nextToken
    const shouldTreatAsSignedIn = session.isAuthenticated && Boolean(nextToken)
    if (!shouldTreatAsSignedIn) {
      this.gateway.setAuthToken(null)
      this.isMergeDeferred = false
      this.isMergingAccountProgress = false
      this.lastMergeError = null
      if (wasAuthenticated || prevToken) {
        await this.startFreshGuestSession()
      }
      return
    }

    if (!wasAuthenticated || tokenChanged) {
      try {
        await this.flushOutbox()
      } catch {
        // Keep transition non-blocking and continue into signed-in mode.
      }
    }

    this.gateway.setAuthToken(nextToken)

    if (!wasAuthenticated || tokenChanged || this.isMergeDeferred) {
      await this.ensureAccountProgressMerged()
    }
  }

  async retryAccountProgressMerge() {
    if (!this.authSession.isAuthenticated || !this.authSession.authToken) {
      return
    }
    await this.ensureAccountProgressMerged({ force: true })
  }

  async getLearnerProfile(): Promise<LearnerProfile> {
    await this.persistence.initialize()
    try {
      const profile = await this.gateway.getLearnerProfile(this.deviceId)
      this.isOffline = false
      return profile
    } catch {
      this.isOffline = true
      return {
        displayName: null,
        characterId: null,
      }
    }
  }

  async saveLearnerProfile(input: LearnerProfile): Promise<LearnerProfile> {
    await this.persistence.initialize()
    const normalizedDisplayName = input.displayName?.trim() || null
    const normalizedCharacterId = input.characterId ?? null
    try {
      const profile = await this.gateway.updateLearnerProfile({
        deviceId: this.deviceId,
        ...(normalizedDisplayName
          ? { displayName: normalizedDisplayName }
          : { clearDisplayName: true }),
        ...(normalizedCharacterId
          ? { characterId: normalizedCharacterId }
          : { clearCharacterId: true }),
      })
      this.isOffline = false
      return profile
    } catch {
      this.isOffline = true
      return {
        displayName: normalizedDisplayName,
        characterId: normalizedCharacterId,
      }
    }
  }

  async resetProgressForDevelopment() {
    await this.persistence.initialize()
    const currentDeviceId = this.deviceId
    this.gateway.setAuthToken(this.authSession.authToken?.trim() || null)
    await this.gateway.resetLearnerProgressForDevelopment(currentDeviceId)
    await this.persistence.clearAllData()

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(HYBRID_GUEST_DEVICE_ID_KEY)
    }
    this.deviceId = getOrCreateDeviceId()

    this.lastMergeAt = null
    this.lastMergeError = null
    this.isMergeDeferred = false
    this.isMergingAccountProgress = false
    this.isOffline = false

    await this.gateway.bootstrapGuestDevice(this.deviceId)
    await this.syncContent()
  }

  async startFreshGuestSession() {
    await this.persistence.clearAllData()

    if (typeof window !== "undefined") {
      window.localStorage.removeItem(HYBRID_GUEST_DEVICE_ID_KEY)
    }

    this.deviceId = getOrCreateDeviceId()
    this.lastMergeAt = null
    this.lastMergeError = null
    this.isMergeDeferred = false
    this.isMergingAccountProgress = false
    this.isOffline = false

    await this.gateway.bootstrapGuestDevice(this.deviceId)
    await this.syncContent()
  }

  async enqueueProgressEvent(event: Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError">) {
    await this.persistence.enqueueOutbox(event)
    await this.applyOptimisticProgressEvent(event)
  }

  async getPendingEvents(limit = 100) {
    const events = await this.persistence.listOutbox(limit)
    return events.filter((event) => event.status !== "dead_letter")
  }

  async getPendingCount() {
    const counts = await this.persistence.getOutboxCounts()
    return counts.pending
  }

  async flushOutbox(now = Date.now()) {
    const ready = await this.persistence.listReadyOutbox(now)
    let sentCount = 0
    for (const event of ready) {
      try {
        await this.gateway.submitProgressEvent(event)
        await this.persistence.markOutboxSent(event.id)
        sentCount += 1
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown sync error"
        await this.persistence.markOutboxRetry(event.id, message, now)
      }
    }
    const counts = await this.persistence.getOutboxCounts()
    return {
      sentCount,
      pendingCount: counts.pending,
      deadLetterCount: counts.deadLetter,
    }
  }

  async getSyncStatus(): Promise<SyncStatusSnapshot> {
    const [syncState, learningPaths, pendingCount] = await Promise.all([
      this.persistence.getSyncState("learning_paths"),
      this.persistence.readLearningPaths(),
      this.getPendingCount(),
    ])

    return {
      isInitialSyncing: this.isInitialSyncing,
      lastContentSyncAt: syncState.lastSyncedAt,
      hasCachedContent: learningPaths.length > 0,
      pendingOutboxCount: pendingCount,
      isOffline: this.isOffline,
      isMergingAccountProgress: this.isMergingAccountProgress,
      lastMergeAt: this.lastMergeAt,
      lastMergeError: this.lastMergeError,
      isMergeDeferred: this.isMergeDeferred,
    }
  }

  async getLearnerStoreState(): Promise<LearnerStoreState> {
    await this.persistence.initialize()
    try {
      const state = await this.gateway.getLearnerStoreState(this.deviceId)
      this.isOffline = false
      return state
    } catch {
      this.isOffline = true
      return {
        pointsEarnedTotal: 0,
        pointsSpentTotal: 0,
        pointsBalance: 0,
        ownedItemIds: [],
        shopItems: [],
      }
    }
  }

  async purchaseLearnerShopItem(shopItemId: string): Promise<LearnerStoreState> {
    await this.persistence.initialize()
    const partial = await this.gateway.purchaseLearnerShopItem(shopItemId, this.deviceId)
    const fullState = await this.gateway.getLearnerStoreState(this.deviceId)
    this.isOffline = false
    return {
      ...fullState,
      pointsEarnedTotal: partial.pointsEarnedTotal,
      pointsSpentTotal: partial.pointsSpentTotal,
      pointsBalance: partial.pointsBalance,
    }
  }

  createProgressEvent(
    type: ProgressEvent["type"],
    payload: ProgressEvent["payload"],
    occurredAt = Date.now()
  ): Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError"> {
    const id = createRandomId("event")
    return {
      id,
      deviceId: this.deviceId,
      idempotencyKey: `${this.deviceId}:${id}`,
      type,
      payload,
      occurredAt,
    }
  }

  private async applyOptimisticProgressEvent(
    event: Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError">
  ) {
    if (
      event.type !== "puzzle_set_started" &&
      event.type !== "puzzle_set_completed" &&
      event.type !== "level_completed"
    ) {
      return
    }

    const currentPaths = await this.persistence.readLearningPaths()
    if (currentPaths.length === 0) {
      return
    }

    const nextPaths = applyOptimisticProgressToLearningPaths(currentPaths, event)
    if (nextPaths !== currentPaths) {
      await this.persistence.replaceLearningPaths(nextPaths)
    }
  }

  private async ensureAccountProgressMerged(options?: { force?: boolean }) {
    if (!this.authSession.isAuthenticated || !this.authSession.authToken) {
      return
    }
    if (this.isMergingAccountProgress) {
      return
    }
    if (!options?.force && this.lastMergeAt && !this.isMergeDeferred) {
      return
    }

    this.isMergingAccountProgress = true
    this.lastMergeError = null

    try {
      await this.flushOutbox()
      await this.gateway.mergeGuestProgressIntoCurrentUser(this.deviceId)
      await this.syncContent()
      await this.flushOutbox()
      this.lastMergeAt = Date.now()
      this.isMergeDeferred = false
      this.lastMergeError = null
    } catch (error) {
      this.isMergeDeferred = true
      this.isOffline = true
      this.lastMergeError =
        error instanceof Error ? error.message : "Unable to merge account progress right now."
    } finally {
      this.isMergingAccountProgress = false
    }
  }
}

let singleton: HybridContentRepository | null = null

export function getHybridRepository() {
  if (!singleton) {
    singleton = new HybridContentRepository()
  }
  return singleton
}

export function flattenTopicsByGrade(paths: LearningPathNode[]) {
  const byGrade = new Map<string, TopicSummary[]>()
  for (const path of paths) {
    for (const level of path.levels) {
      const current = byGrade.get(level.legacyGradeLevel) ?? []
      current.push(...level.topics)
      byGrade.set(level.legacyGradeLevel, current)
    }
  }
  return byGrade
}

export function applyOptimisticProgressToLearningPaths(
  paths: LearningPathNode[],
  event: Omit<ProgressEvent, "status" | "retryCount" | "nextRetryAt" | "lastError">
): LearningPathNode[] {
  const puzzleSetId = event.payload.puzzleSetId
  const levelId = event.payload.levelId
  const starsEarned = typeof event.payload.starsEarned === "number" ? Math.max(0, Math.min(5, Math.round(event.payload.starsEarned))) : 0
  if (
    ((event.type === "puzzle_set_started" || event.type === "puzzle_set_completed") && !puzzleSetId) ||
    (event.type === "level_completed" && !levelId) ||
    (event.type !== "puzzle_set_started" && event.type !== "puzzle_set_completed" && event.type !== "level_completed")
  ) {
    return paths
  }

  let anyPathChanged = false

  const nextPaths = paths.map((path) => {
    let pathChanged = false
    const nextLevels = path.levels.map((level) => {
      if (event.type === "level_completed" && level.id === levelId) {
        pathChanged = true
        return {
          ...level,
          progress: {
            bestStarsEarned: Math.max(level.progress?.bestStarsEarned ?? 0, starsEarned),
            lastStarsEarned: starsEarned,
          },
        }
      }

      let levelChanged = false

      const nextTopics = level.topics.map((topic) => {
        let topicChanged = false
        const nextPuzzleSets = topic.puzzleSets.map((set) => {
          if (set.id !== puzzleSetId) {
            return set
          }

          topicChanged = true
          levelChanged = true
          pathChanged = true

          if (event.type === "puzzle_set_started") {
            return {
              ...set,
              isInProgress: set.isCompleted ? false : true,
            }
          }

          return {
            ...set,
            isCompleted: true,
            isInProgress: false,
          }
        })

        if (!topicChanged) {
          return topic
        }

        return {
          ...topic,
          puzzleSets: nextPuzzleSets,
        }
      })

      if (!levelChanged) {
        return level
      }

      return {
        ...level,
        topics: nextTopics,
      }
    })

    if (
      event.type === "level_completed" &&
      starsEarned >= 3 &&
      levelId
    ) {
      const currentLevelIndex = nextLevels.findIndex((level) => level.id === levelId)
      if (currentLevelIndex >= 0 && currentLevelIndex < nextLevels.length - 1) {
        const nextIndex = currentLevelIndex + 1
        const nextLevel = nextLevels[nextIndex]
        if (nextLevel && nextLevel.isLocked) {
          nextLevels[nextIndex] = {
            ...nextLevel,
            isLocked: false,
          }
          pathChanged = true
        }
      }
    }

    if (!pathChanged) {
      return path
    }

    anyPathChanged = true
    return {
      ...path,
      levels: nextLevels,
    }
  })

  return anyPathChanged ? nextPaths : paths
}
