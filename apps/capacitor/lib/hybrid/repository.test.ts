import { applyOptimisticProgressToLearningPaths, HybridContentRepository } from "@/lib/hybrid/repository"

describe("HybridContentRepository", () => {
  it("creates progress events with stable ids", () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud"
    const repository = new HybridContentRepository()
    const event = repository.createProgressEvent("topic_started", { topicId: "topic_1" }, 123)

    expect(event.id).toContain("event_")
    expect(event.idempotencyKey).toContain(event.id)
    expect(event.occurredAt).toBe(123)
    expect(event.type).toBe("topic_started")
  })

  it("loads next puzzle set for a level via single repository call", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud"
    const repository = new HybridContentRepository() as any
    const fakeSet = {
      id: "set_1",
      title: "Set 1",
      description: null,
      subject: "MATH",
      difficulty: "EASY",
      gradeLevel: "1",
      puzzleType: "image-counter",
      setOrder: 1,
      totalTimeLimit: null,
      level: {
        id: "level_1",
        name: "Level 1",
        levelOrder: 1,
        legacyGradeLevel: "1",
      },
      puzzles: [
        {
          id: "p1",
          order: 0,
          points: 10,
          timeLimit: null,
          type: "image-counter",
          data: {},
        },
      ],
    }

    repository.persistence = {
      initialize: jest.fn().mockResolvedValue(undefined),
    }
    repository.gateway = {
      getNextPuzzleSetForLevel: jest.fn().mockResolvedValue(fakeSet),
    }

    const result = await repository.getNextPuzzleSetForLevel("level_1")

    expect(repository.gateway.getNextPuzzleSetForLevel).toHaveBeenCalledTimes(1)
    expect(repository.gateway.getNextPuzzleSetForLevel).toHaveBeenCalledWith("level_1", repository.deviceId)
    expect(result?.id).toBe("set_1")
  })

  it("optimistically marks a completed set without unlocking next level yet", () => {
    const paths = [
      {
        id: "path_1",
        name: "Path 1",
        description: null,
        icon: "star",
        displayOrder: 1,
        progress: null,
        isSelected: true,
        levels: [
          {
            id: "level_1",
            name: "Level 1",
            levelOrder: 1,
            legacyGradeLevel: "1",
            mapIcon: null,
            isLocked: false,
            topics: [
              {
                id: "topic_1",
                name: "Topic 1",
                subject: "MATH" as const,
                color: "#fff",
                icon: "book",
                topicOrder: 1,
                progress: null,
                puzzleSets: [
                  {
                    id: "set_1",
                    title: "Set 1",
                    description: null,
                    subject: "MATH" as const,
                    difficulty: "EASY" as const,
                    gradeLevel: "1",
                    puzzleType: "image-counter" as const,
                    setOrder: 1,
                    isCompleted: false,
                    isInProgress: true,
                    isUnlocked: true,
                    puzzleCount: 3,
                    updatedAt: 1,
                  },
                ],
                isLocked: false,
              },
            ],
          },
          {
            id: "level_2",
            name: "Level 2",
            levelOrder: 2,
            legacyGradeLevel: "1",
            mapIcon: null,
            isLocked: true,
            topics: [],
          },
        ],
      },
    ]

    const next = applyOptimisticProgressToLearningPaths(paths, {
      id: "event_1",
      deviceId: "guest_1",
      idempotencyKey: "guest_1:event_1",
      type: "puzzle_set_completed",
      payload: { puzzleSetId: "set_1" },
      occurredAt: 100,
    })

    expect(next[0].levels[0].topics[0].puzzleSets[0].isCompleted).toBe(true)
    expect(next[0].levels[0].topics[0].puzzleSets[0].isInProgress).toBe(false)
    expect(next[0].levels[1].isLocked).toBe(true)
  })

  it("unlocks next level only when level completion has at least 3 stars", () => {
    const paths = [
      {
        id: "path_1",
        name: "Path 1",
        description: null,
        icon: "star",
        displayOrder: 1,
        progress: null,
        isSelected: true,
        levels: [
          {
            id: "level_1",
            name: "Level 1",
            levelOrder: 1,
            legacyGradeLevel: "1",
            mapIcon: null,
            isLocked: false,
            topics: [],
          },
          {
            id: "level_2",
            name: "Level 2",
            levelOrder: 2,
            legacyGradeLevel: "1",
            mapIcon: null,
            isLocked: true,
            topics: [],
          },
        ],
      },
    ]

    const lowStars = applyOptimisticProgressToLearningPaths(paths, {
      id: "event_low",
      deviceId: "guest_1",
      idempotencyKey: "guest_1:event_low",
      type: "level_completed",
      payload: { levelId: "level_1", starsEarned: 2 },
      occurredAt: 100,
    })
    expect(lowStars[0].levels[1].isLocked).toBe(true)
    expect(lowStars[0].levels[0].progress?.lastStarsEarned).toBe(2)

    const unlock = applyOptimisticProgressToLearningPaths(paths, {
      id: "event_unlock",
      deviceId: "guest_1",
      idempotencyKey: "guest_1:event_unlock",
      type: "level_completed",
      payload: { levelId: "level_1", starsEarned: 3 },
      occurredAt: 200,
    })
    expect(unlock[0].levels[1].isLocked).toBe(false)
    expect(unlock[0].levels[0].progress?.bestStarsEarned).toBe(3)
  })

  it("flushes and merges guest progress on sign in", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud"
    const repository = new HybridContentRepository() as any
    const flushOutbox = jest.fn().mockResolvedValue({
      sentCount: 0,
      pendingCount: 0,
      deadLetterCount: 0,
    })
    const syncContent = jest.fn().mockResolvedValue(undefined)
    const setAuthToken = jest.fn()
    const mergeGuestProgressIntoCurrentUser = jest.fn().mockResolvedValue({
      mergedPaths: 1,
      mergedTopics: 2,
      mergedPuzzleSets: 3,
      skipped: 0,
      errors: 0,
      deduplicated: false,
    })

    repository.persistence = {
      initialize: jest.fn().mockResolvedValue(undefined),
    }
    repository.flushOutbox = flushOutbox
    repository.syncContent = syncContent
    repository.gateway = {
      setAuthToken,
      mergeGuestProgressIntoCurrentUser,
    }

    await repository.setAuthSession({
      isAuthenticated: true,
      isAuthLoading: false,
      authToken: "token_123",
    })

    expect(flushOutbox).toHaveBeenCalledTimes(3)
    expect(setAuthToken).toHaveBeenCalledWith("token_123")
    expect(mergeGuestProgressIntoCurrentUser).toHaveBeenCalledWith(repository.deviceId)
    expect(syncContent).toHaveBeenCalledTimes(1)
  })

  it("does not duplicate merge calls after a successful session merge", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud"
    const repository = new HybridContentRepository() as any
    const mergeGuestProgressIntoCurrentUser = jest.fn().mockResolvedValue({
      mergedPaths: 0,
      mergedTopics: 0,
      mergedPuzzleSets: 0,
      skipped: 0,
      errors: 0,
      deduplicated: true,
    })

    repository.persistence = {
      initialize: jest.fn().mockResolvedValue(undefined),
      getSyncState: jest.fn().mockResolvedValue({ lastSyncedAt: null, checksum: null }),
      readLearningPaths: jest.fn().mockResolvedValue([]),
      getOutboxCounts: jest.fn().mockResolvedValue({ pending: 0, deadLetter: 0 }),
    }
    repository.flushOutbox = jest.fn().mockResolvedValue({
      sentCount: 0,
      pendingCount: 0,
      deadLetterCount: 0,
    })
    repository.syncContent = jest.fn().mockResolvedValue(undefined)
    repository.gateway = {
      setAuthToken: jest.fn(),
      mergeGuestProgressIntoCurrentUser,
      listLearningPaths: jest.fn().mockResolvedValue([]),
    }

    await repository.setAuthSession({
      isAuthenticated: true,
      isAuthLoading: false,
      authToken: "token_abc",
    })

    await repository.setAuthSession({
      isAuthenticated: true,
      isAuthLoading: false,
      authToken: "token_abc",
    })

    expect(mergeGuestProgressIntoCurrentUser).toHaveBeenCalledTimes(1)
  })

  it("clears cached account progress and rotates guest device id on sign out", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud"
    const repository = new HybridContentRepository() as any
    const initialDeviceId = repository.deviceId

    const clearAllData = jest.fn().mockResolvedValue(undefined)
    const bootstrapGuestDevice = jest.fn().mockResolvedValue(undefined)
    const syncContent = jest.fn().mockResolvedValue(undefined)

    repository.persistence = {
      initialize: jest.fn().mockResolvedValue(undefined),
      clearAllData,
    }
    repository.gateway = {
      setAuthToken: jest.fn(),
      bootstrapGuestDevice,
    }
    repository.syncContent = syncContent
    repository.authSession = {
      isAuthenticated: true,
      isAuthLoading: false,
      authToken: "token_123",
    }

    await repository.setAuthSession({
      isAuthenticated: false,
      isAuthLoading: false,
      authToken: null,
    })

    expect(repository.gateway.setAuthToken).toHaveBeenCalledWith(null)
    expect(clearAllData).toHaveBeenCalledTimes(1)
    expect(repository.deviceId).not.toBe(initialDeviceId)
    expect(bootstrapGuestDevice).toHaveBeenCalledWith(repository.deviceId)
    expect(syncContent).toHaveBeenCalledTimes(1)
  })

  it("resets cached progress and rotates guest device id for development", async () => {
    process.env.NEXT_PUBLIC_CONVEX_URL = "https://example.convex.cloud"
    const repository = new HybridContentRepository() as any

    const initialDeviceId = repository.deviceId
    const initialize = jest.fn().mockResolvedValue(undefined)
    const clearAllData = jest.fn().mockResolvedValue(undefined)
    const setAuthToken = jest.fn()
    const resetLearnerProgressForDevelopment = jest.fn().mockResolvedValue(undefined)
    const bootstrapGuestDevice = jest.fn().mockResolvedValue(undefined)
    const syncContent = jest.fn().mockResolvedValue(undefined)

    repository.persistence = {
      initialize,
      clearAllData,
    }
    repository.gateway = {
      setAuthToken,
      resetLearnerProgressForDevelopment,
      bootstrapGuestDevice,
    }
    repository.syncContent = syncContent

    await repository.resetProgressForDevelopment()

    expect(initialize).toHaveBeenCalledTimes(1)
    expect(resetLearnerProgressForDevelopment).toHaveBeenCalledWith(initialDeviceId)
    expect(clearAllData).toHaveBeenCalledTimes(1)
    expect(repository.deviceId).not.toBe(initialDeviceId)
    expect(bootstrapGuestDevice).toHaveBeenCalledWith(repository.deviceId)
    expect(syncContent).toHaveBeenCalledTimes(1)
  })
})
