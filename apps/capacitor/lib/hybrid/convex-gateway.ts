import { ConvexHttpClient } from "convex/browser"
import type {
  AccountMergeSummary,
  LearnerStoreState,
  LessonForPlay,
  LessonSummary,
  LearnerProfile,
  LearningPathNode,
  ProgressEvent,
  PuzzleSetForPlay,
  PuzzleSetSummary,
} from "@/lib/hybrid/types"

const VALID_PUZZLE_TYPES = new Set([
  "image-multichoice",
  "memory-match",
  "pattern-puzzle",
  "word-pair-matching",
  "word-scramble",
  "word-search",
  "word-to-picture-matching",
  "image-counter",
  "picture-to-picture-matching",
  "image-arithmetic",
  "mixed",
])

function getConvexUrl() {
  const value = process.env.NEXT_PUBLIC_CONVEX_URL?.trim()
  if (!value) {
    throw new Error("NEXT_PUBLIC_CONVEX_URL is not configured for capacitor app.")
  }
  return value
}

export class ConvexHybridGateway {
  private readonly client = new ConvexHttpClient(getConvexUrl())
  private authToken: string | null = null

  setAuthToken(authToken: string | null) {
    if (authToken && authToken.trim().length > 0) {
      this.client.setAuth(authToken)
      this.authToken = authToken
      return
    }
    this.client.clearAuth()
    this.authToken = null
  }

  getAuthToken() {
    return this.authToken
  }

  async bootstrapGuestDevice(deviceId: string) {
    const client = this.client as any
    const response = await client.mutation("students:bootstrapGuestDeviceProfile", { deviceId })
    return {
      deviceId: response.deviceId,
      displayName: response.displayName ?? null,
      characterId: mapLearnerCharacterId(response.characterId),
    }
  }

  async getLearnerProfile(deviceId: string): Promise<LearnerProfile> {
    const client = this.client as any
    const response = await client.query("students:getLearnerProfile", { deviceId })
    return {
      displayName: asNullableString(response?.displayName),
      characterId: mapLearnerCharacterId(response?.characterId),
    }
  }

  async updateLearnerProfile(
    input: {
      deviceId: string
      displayName?: string
      clearDisplayName?: boolean
      characterId?: "male" | "female"
      clearCharacterId?: boolean
    },
  ): Promise<LearnerProfile> {
    const client = this.client as any
    const response = await client.mutation("students:updateLearnerProfile", input)
    return {
      displayName: asNullableString(response?.displayName),
      characterId: mapLearnerCharacterId(response?.characterId),
    }
  }

  async listLearningPaths(deviceId: string): Promise<LearningPathNode[]> {
    const client = this.client as any
    const response = await client.query("mobileContent:listLearnerLearningPaths", {
      deviceId,
    })
    return mapLearningPathsResponse(response)
  }

  async listPuzzleSetsForLevel(levelId: string, deviceId: string): Promise<PuzzleSetSummary[]> {
    const client = this.client as any
    try {
      const response = await client.query("mobileContent:listLearnerPuzzleSetsForLevel", {
        deviceId,
        levelId,
      })
      return mapPuzzleSetSummaries(response)
    } catch (error) {
      if (!isMissingFunctionError(error, "mobileContent:listLearnerPuzzleSetsForLevel")) {
        throw error
      }

      const topics = (await client.query("mobileContent:listLearnerTopicsForLevel", {
        deviceId,
        levelId,
      })) as Array<{ _id: string }>

      const setsByTopic = await Promise.all(
        topics.map((topic) =>
          client.query("mobileContent:listLearnerPuzzleSetsForTopicLevel", {
            deviceId,
            levelId,
            topicId: topic._id,
          })
        )
      )

      const dedupedById = new Map<string, any>()
      for (const set of setsByTopic.flatMap((items) => items as Array<any>)) {
        if (!dedupedById.has(set._id)) {
          dedupedById.set(set._id, set)
        }
      }

      return mapPuzzleSetSummaries([...dedupedById.values()]).sort(
        (left, right) => left.setOrder - right.setOrder || left.updatedAt - right.updatedAt
      )
    }
  }

  async listLessonsForLevel(levelId: string, deviceId: string): Promise<LessonSummary[]> {
    const client = this.client as any
    const response = await client.query("mobileContent:listLearnerLessonsForLevel", {
      deviceId,
      levelId,
    })
    return mapLessonSummaries(response)
  }

  async getLessonForPlay(lessonId: string, deviceId: string): Promise<LessonForPlay | null> {
    const client = this.client as any
    const response = await client.query("mobileContent:getLearnerLessonForPlay", {
      deviceId,
      lessonId,
    })
    if (!response) return null
    return mapLessonForPlayResponse(response)
  }

  async getPuzzleSetForPlay(puzzleSetId: string, deviceId: string): Promise<PuzzleSetForPlay | null> {
    const client = this.client as any
    const response = await client.query("mobileContent:getLearnerPuzzleSetForPlay", {
      deviceId,
      puzzleSetId,
    })
    if (!response) return null

    return mapPuzzleSetForPlayResponse(response)
  }

  async getNextPuzzleSetForLevel(levelId: string, deviceId: string): Promise<PuzzleSetForPlay | null> {
    const client = this.client as any
    try {
      const response = await client.query("mobileContent:getLearnerNextPuzzleSetForLevel", {
        deviceId,
        levelId,
      })
      if (!response) return null

      return mapPuzzleSetForPlayResponse(response)
    } catch (error) {
      if (!isMissingFunctionError(error, "mobileContent:getLearnerNextPuzzleSetForLevel")) {
        throw error
      }

      const puzzleSets = await this.listPuzzleSetsForLevel(levelId, deviceId)
      const nextSet = puzzleSets.find((set) => !set.isCompleted)
      if (!nextSet) return null

      return this.getPuzzleSetForPlay(nextSet.id, deviceId)
    }
  }

  async setSelectedLearningPath(pathId: string, deviceId: string) {
    const client = this.client as any
    await client.mutation("students:setLearnerSelectedPath", {
      deviceId,
      pathId,
    })
  }

  async submitProgressEvent(event: ProgressEvent) {
    const client = this.client as any
    await client.mutation("guestProgress:submitGuestProgressEvent", {
      deviceId: event.deviceId,
      idempotencyKey: event.idempotencyKey,
      eventType: event.type,
      occurredAt: event.occurredAt,
      payload: event.payload,
    })
  }

  async getLearnerStoreState(deviceId: string): Promise<LearnerStoreState> {
    const client = this.client as any
    const response = await client.query("mobileStore:getLearnerStoreState", { deviceId })
    return mapStoreStateResponse(response)
  }

  async purchaseLearnerShopItem(shopItemId: string, deviceId: string): Promise<LearnerStoreState> {
    const client = this.client as any
    const response = await client.mutation("mobileStore:purchaseLearnerShopItem", {
      deviceId,
      shopItemId,
    })
    return mapPurchaseResponse(response)
  }

  async mergeGuestProgressIntoCurrentUser(deviceId: string): Promise<AccountMergeSummary> {
    const client = this.client as any
    const response = await client.mutation("students:mergeGuestProgressIntoCurrentUser", {
      deviceId,
    })
    return {
      mergedPaths: response.mergedPaths ?? 0,
      mergedTopics: response.mergedTopics ?? 0,
      mergedPuzzleSets: response.mergedPuzzleSets ?? 0,
      skipped: response.skipped ?? 0,
      errors: response.errors ?? 0,
      deduplicated: response.deduplicated ?? false,
    }
  }

  async resetLearnerProgressForDevelopment(deviceId: string) {
    const client = this.client as any
    return await client.mutation("students:resetLearnerProgressForDevelopment", {
      deviceId,
    })
  }
}

export function mapLearningPathsResponse(
  response: Awaited<ReturnType<ConvexHttpClient["query"]>>
): LearningPathNode[] {
  return (response as Array<any>).map((path) => ({
      id: path._id,
      name: path.name,
      description: path.description,
      icon: path.icon,
      sceneImageUrl: asNullableString(path.sceneImageUrl),
      displayOrder: path.displayOrder,
      progress: path.progress
        ? {
            currentLevelId: path.progress.currentLevelId,
            isActive: path.progress.isActive,
            startedAt: path.progress.startedAt,
          }
        : null,
      levels: path.levels.map((level: any) => ({
        id: level._id,
        name: level.name,
        levelOrder: level.levelOrder,
        legacyGradeLevel: level.legacyGradeLevel,
        mapIcon: level.mapIcon,
        isLocked: level.isLocked ?? false,
        isCompleted: level.isCompleted ?? false,
        progress: level.progress
          ? {
              bestStarsEarned: level.progress.bestStarsEarned ?? 0,
              lastStarsEarned: level.progress.lastStarsEarned ?? 0,
            }
          : null,
        topics: level.topics.map((topic: any) => ({
          id: topic._id,
          name: topic.name,
          subject: topic.subject,
          color: topic.color,
          icon: topic.icon,
          topicOrder: topic.topicOrder,
          isLocked: topic.isLocked ?? false,
          progress: topic.progress,
          puzzleSets: topic.puzzleSets.map((set: any) => ({
            id: set._id,
            title: set.title,
            description: set.description,
            subject: set.subject,
            difficulty: set.difficulty,
            gradeLevel: set.gradeLevel,
            puzzleType: set.puzzleType ?? "mixed",
            setOrder: set.setOrder ?? 0,
            isCompleted: set.isCompleted ?? false,
            isInProgress: set.isInProgress ?? false,
            puzzleCount: set.puzzleCount ?? 0,
            pointsBankTotal: set.pointsBankTotal ?? 0,
            updatedAt: set.updatedAt,
          })),
        })),
      })),
      isSelected: path.isSelected ?? false,
    }))
}

export function mapPuzzleSetForPlayResponse(response: unknown): PuzzleSetForPlay {
  const payload = asRecord(response, "Puzzle set payload")
  const level = mapLevelPayload(payload)
  const puzzles = mapPuzzlePayloads(payload.puzzles)

  return {
    id: asString(payload._id, "Puzzle set id"),
    title: asString(payload.title, "Puzzle set title"),
    description: asNullableString(payload.description),
    subject: payload.subject === "VALUES" ? "VALUES" : "MATH",
    difficulty: mapDifficulty(payload.difficulty),
    gradeLevel: asString(payload.gradeLevel, "Puzzle set grade level"),
    puzzleType: mapPuzzleType(payload.puzzleType),
    setOrder: asNumberOrDefault(payload.setOrder, 0),
    totalTimeLimit: asNullableNumber(payload.totalTimeLimit),
    level,
    puzzles,
    pointsBankTotal: asNumberOrDefault(payload.pointsBankTotal, 0),
    earnedPuzzleIds: Array.isArray(payload.earnedPuzzleIds)
      ? payload.earnedPuzzleIds.filter((id) => typeof id === "string")
      : [],
  }
}

function mapLevelPayload(payload: Record<string, unknown>): PuzzleSetForPlay["level"] {
  const levelCandidate = isRecord(payload.level)
    ? payload.level
    : isRecord(payload.topic)
      ? (isRecord(payload.topic.level) ? payload.topic.level : payload.topic)
      : null

  if (!levelCandidate) {
    throw new Error("Puzzle set payload is missing level/topic context.")
  }

  return {
    id: asString(levelCandidate._id ?? levelCandidate.id, "Level id"),
    name: asString(levelCandidate.name, "Level name"),
    levelOrder: asNumberOrDefault(levelCandidate.levelOrder ?? levelCandidate.topicOrder, 0),
    legacyGradeLevel: asStringOrDefault(levelCandidate.legacyGradeLevel ?? levelCandidate.gradeLevel, "K"),
    bestStarsEarned: asNumberOrDefault(levelCandidate.bestStarsEarned, 0),
    lastStarsEarned: asNumberOrDefault(levelCandidate.lastStarsEarned, 0),
  }
}

function mapPuzzlePayloads(raw: unknown): PuzzleSetForPlay["puzzles"] {
  if (!Array.isArray(raw)) {
    throw new Error("Puzzle set payload contains invalid puzzles list.")
  }

  return raw.map((entry, index) => {
    const puzzle = asRecord(entry, `Puzzle entry ${index + 1}`)
    return {
      id: asString(puzzle._id ?? puzzle.id, `Puzzle ${index + 1} id`),
      order: asNumberOrDefault(puzzle.order, index),
      points: asNumberOrDefault(puzzle.points, 0),
      timeLimit: asNullableNumber(puzzle.timeLimit),
      type: mapPuzzleType(puzzle.type),
      data: isRecord(puzzle.data) ? puzzle.data : {},
    }
  })
}

function mapPuzzleType(value: unknown): PuzzleSetForPlay["puzzleType"] {
  if (typeof value === "string" && VALID_PUZZLE_TYPES.has(value)) {
    return value as PuzzleSetForPlay["puzzleType"]
  }
  if (value == null) {
    return "mixed"
  }
  throw new Error(`Unsupported puzzle type received: ${String(value)}`)
}

function mapLessonStatus(value: unknown): LessonSummary["bestStatusOrNotStarted"] {
  if (value === "read_only" || value === "some_correct" || value === "all_correct") {
    return value
  }
  return "not_started"
}

function mapLessonSummaries(response: unknown): LessonSummary[] {
  if (!Array.isArray(response)) {
    return []
  }
  return response.map((entry, index) => {
    const lesson = asRecord(entry, `Lesson entry ${index + 1}`)
    const bestStatusOrNotStarted = mapLessonStatus(lesson.bestStatusOrNotStarted)
    const bestStatus = bestStatusOrNotStarted === "not_started" ? null : bestStatusOrNotStarted
    const questionCount = asNumberOrDefault(lesson.questionCount, 0)
    const starCount = asNumberOrDefault(lesson.starCount, 0)
    return {
      id: asString(lesson._id ?? lesson.id, "Lesson id"),
      title: asString(lesson.title, "Lesson title"),
      subject: lesson.subject === "VALUES" ? "VALUES" : "MATH",
      difficulty: mapDifficulty(lesson.difficulty),
      gradeLevel: asString(lesson.gradeLevel, "Lesson grade level"),
      lessonOrder: asNumberOrDefault(lesson.lessonOrder, index + 1),
      hasVideo: lesson.hasVideo === true,
      conceptTitle: asStringOrDefault(lesson.conceptTitle, ""),
      conceptBodyPreview: asStringOrDefault(lesson.conceptBodyPreview, ""),
      exampleCount: asNumberOrDefault(lesson.exampleCount, 0),
      questionCount,
      bestStatus,
      bestStatusOrNotStarted,
      starCount,
      attemptCount: asNumberOrDefault(lesson.attemptCount, 0),
      lastCompletedAt: asNullableNumber(lesson.lastCompletedAt),
      isCompleted: lesson.isCompleted === true,
      isInProgress: lesson.isInProgress === true,
      nudge: asStringOrDefault(lesson.nudge, questionCount > 0 ? "Start this lesson" : "Open lesson"),
      updatedAt: asNumberOrDefault(lesson.updatedAt, 0),
    }
  })
}

function mapLessonForPlayResponse(response: unknown): LessonForPlay {
  const lesson = asRecord(response, "Lesson payload")
  const topicRaw = asRecord(lesson.topic, "Lesson topic")
  const levelRaw = isRecord(lesson.level) ? lesson.level : null
  const bestStatusOrNotStarted = mapLessonStatus(lesson.bestStatusOrNotStarted)
  const bestStatus = bestStatusOrNotStarted === "not_started" ? null : bestStatusOrNotStarted
  const contentRaw = asRecord(lesson.content, "Lesson content")
  const examplesRaw = Array.isArray(contentRaw.examples) ? contentRaw.examples : []
  const questionsRaw = Array.isArray(contentRaw.practiceQuestions) ? contentRaw.practiceQuestions : []

  return {
    id: asString(lesson._id ?? lesson.id, "Lesson id"),
    title: asString(lesson.title, "Lesson title"),
    subject: lesson.subject === "VALUES" ? "VALUES" : "MATH",
    difficulty: mapDifficulty(lesson.difficulty),
    gradeLevel: asString(lesson.gradeLevel, "Lesson grade level"),
    updatedAt: asNumberOrDefault(lesson.updatedAt, 0),
    level: levelRaw
      ? {
          id: asString(levelRaw._id ?? levelRaw.id, "Lesson level id"),
          name: asString(levelRaw.name, "Lesson level name"),
          levelOrder: asNumberOrDefault(levelRaw.levelOrder, 0),
          legacyGradeLevel: asStringOrDefault(levelRaw.legacyGradeLevel, "K"),
        }
      : null,
    topic: {
      id: asString(topicRaw._id ?? topicRaw.id, "Lesson topic id"),
      name: asString(topicRaw.name, "Lesson topic name"),
      subject: topicRaw.subject === "VALUES" ? "VALUES" : "MATH",
      color: asStringOrDefault(topicRaw.color, ""),
      icon: asStringOrDefault(topicRaw.icon, ""),
    },
    content: {
      videoUrl: asNullableString(contentRaw.videoUrl),
      conceptTitle: asStringOrDefault(contentRaw.conceptTitle, ""),
      conceptBody: asStringOrDefault(contentRaw.conceptBody, ""),
      examples: examplesRaw
        .map((entry, index) => {
          if (!isRecord(entry)) return null
          const stepsRaw = Array.isArray(entry.steps) ? entry.steps : []
          return {
            id: asStringOrDefault(entry.id, `example-${index + 1}`),
            prompt: asStringOrDefault(entry.prompt, ""),
            steps: stepsRaw.filter((step): step is string => typeof step === "string"),
            answer: asStringOrDefault(entry.answer, ""),
          }
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
      practiceQuestions: questionsRaw
        .map((entry, index) => {
          if (!isRecord(entry)) return null
          const choicesRaw = Array.isArray(entry.choices) ? entry.choices : []
          return {
            id: asStringOrDefault(entry.id, `question-${index + 1}`),
            prompt: asStringOrDefault(entry.prompt, ""),
            choices: choicesRaw
              .map((choice, choiceIndex) => {
                if (!isRecord(choice)) return null
                return {
                  id: asStringOrDefault(choice.id, `choice-${choiceIndex + 1}`),
                  text: asStringOrDefault(choice.text, ""),
                  isCorrect: choice.isCorrect === true,
                }
              })
              .filter((choice): choice is NonNullable<typeof choice> => choice !== null),
          }
        })
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
    },
    questionCount: asNumberOrDefault(lesson.questionCount, questionsRaw.length),
    exampleCount: asNumberOrDefault(lesson.exampleCount, examplesRaw.length),
    hasVideo: lesson.hasVideo === true,
    bestStatus,
    bestStatusOrNotStarted,
    starCount: asNumberOrDefault(lesson.starCount, 0),
    attemptCount: asNumberOrDefault(lesson.attemptCount, 0),
    lastCompletedAt: asNullableNumber(lesson.lastCompletedAt),
    isCompleted: lesson.isCompleted === true,
    isInProgress: lesson.isInProgress === true,
  }
}

function mapDifficulty(value: unknown): PuzzleSetForPlay["difficulty"] {
  if (value === "MEDIUM" || value === "HARD") {
    return value
  }
  return "EASY"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object.`)
  }
  return value
}

function asString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} is missing or invalid.`)
  }
  return value
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function asStringOrDefault(value: unknown, fallback: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback
  }
  return value
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function mapLearnerCharacterId(value: unknown): "male" | "female" | null {
  return value === "male" || value === "female" ? value : null
}

function asNumberOrDefault(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function mapPuzzleSetSummaries(response: unknown): PuzzleSetSummary[] {
  return (response as Array<any>).map((set) => ({
    id: set._id,
    title: set.title,
    description: set.description ?? null,
    subject: set.subject === "VALUES" ? "VALUES" : "MATH",
    difficulty: set.difficulty,
    gradeLevel: set.gradeLevel,
    puzzleType: set.puzzleType ?? "mixed",
    setOrder: set.setOrder ?? 0,
    isCompleted: set.isCompleted ?? false,
    isInProgress: set.isInProgress ?? false,
    isUnlocked: set.isUnlocked ?? true,
    starCount: set.starCount ?? 0,
    puzzleCount: set.puzzleCount ?? 0,
    pointsBankTotal: set.pointsBankTotal ?? 0,
    updatedAt: set.updatedAt,
  }))
}

export function mapStoreStateResponse(response: unknown): LearnerStoreState {
  const payload = asRecord(response, "Store state payload")
  const shopItemsRaw = Array.isArray(payload.shopItems) ? payload.shopItems : []
  const ownedItemIdsRaw = Array.isArray(payload.ownedItemIds) ? payload.ownedItemIds : []

  return {
    pointsEarnedTotal: asNumberOrDefault(payload.pointsEarnedTotal, 0),
    pointsSpentTotal: asNumberOrDefault(payload.pointsSpentTotal, 0),
    pointsBalance: asNumberOrDefault(payload.pointsBalance, 0),
    ownedItemIds: ownedItemIdsRaw.filter((id): id is string => typeof id === "string"),
    shopItems: shopItemsRaw
      .map((entry, index) => {
        if (!isRecord(entry)) return null
        return {
          id: asString(entry._id ?? entry.id, `Shop item ${index + 1} id`),
          name: asStringOrDefault(entry.name, ""),
          image: asStringOrDefault(entry.image, ""),
          points: asNumberOrDefault(entry.points, 0),
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
  }
}

function mapPurchaseResponse(response: unknown): LearnerStoreState {
  const payload = asRecord(response, "Purchase response payload")
  const earned = asNumberOrDefault(payload.pointsEarnedTotal, 0)
  const spent = asNumberOrDefault(payload.pointsSpentTotal, 0)
  const balance = asNumberOrDefault(payload.pointsBalance, Math.max(0, earned - spent))
  const purchasedId = typeof payload.purchasedShopItemId === "string" ? payload.purchasedShopItemId : null

  return {
    pointsEarnedTotal: earned,
    pointsSpentTotal: spent,
    pointsBalance: balance,
    ownedItemIds: purchasedId ? [purchasedId] : [],
    shopItems: [],
  }
}

function isMissingFunctionError(error: unknown, functionName: string): boolean {
  if (!(error instanceof Error)) {
    return false
  }
  return error.message.includes("Could not find") && error.message.includes(functionName)
}
