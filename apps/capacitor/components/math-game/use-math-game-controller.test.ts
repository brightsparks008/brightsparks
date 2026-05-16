import type { LearningPathNode, LevelNode, PuzzleSetSummary } from "@/lib/hybrid/types"
import {
  computeNextQuestionTimerTick,
  formatSecondsAsClock,
  getQuestionTimeLimitForPuzzle,
  applyOptimisticLessonCompletionToDetail,
  applyOptimisticLessonCompletionToSummary,
  composeLevelBrowseItems,
  decoratePuzzleSetsWithUnlockState,
  getAssistLevelForPersona,
  getAutoStartPuzzleSetForLevelTap,
  getAutoStartLessonForLevelTap,
  getFirstPuzzleSetForLessonCompletion,
  getNextPuzzleSetAfterCompletion,
  getResumePuzzleIndexForSet,
  getInitialGameScreenForLaunch,
  isLevelFullyCompleted,
  normalizeLearnerDisplayName,
  resolvePreferredLevelForPath,
  resolvePreferredLearningPath,
  resolveSceneForScreen,
  resolveVisualNarrationClipPath,
  shouldUnlockAllPuzzleSetsForReplay,
  shouldShowGameOverForZeroStars,
  shouldUseQuestionTimerWarning,
} from "./use-math-game-controller"
import type { PuzzleTask } from "@/types/game-types"
import type { LessonForPlay, LessonSummary } from "@/lib/hybrid/types"

describe("use-math-game-controller helpers", () => {
  test("starts fresh install users at character-select screen until character is chosen", () => {
    expect(
      getInitialGameScreenForLaunch({ hasCompletedOnboarding: false, learnerCharacterId: null, hasSeenWelcomeVideo: false }),
    ).toBe("character-select")
    expect(
      getInitialGameScreenForLaunch({ hasCompletedOnboarding: true, learnerCharacterId: null, hasSeenWelcomeVideo: true }),
    ).toBe("character-select")
  })

  test("starts returning users at welcome video, onboarding, or level-map once character exists", () => {
    expect(
      getInitialGameScreenForLaunch({
        hasCompletedOnboarding: false,
        learnerCharacterId: "male",
        hasSeenWelcomeVideo: false,
      }),
    ).toBe("welcome-video")
    expect(
      getInitialGameScreenForLaunch({
        hasCompletedOnboarding: false,
        learnerCharacterId: "male",
        hasSeenWelcomeVideo: true,
      }),
    ).toBe("persona-select")
    expect(
      getInitialGameScreenForLaunch({
        hasCompletedOnboarding: true,
        learnerCharacterId: "female",
        hasSeenWelcomeVideo: false,
      }),
    ).toBe("level-map")
  })

  test("normalizes empty learner names to learner", () => {
    expect(normalizeLearnerDisplayName("")).toBe("learner")
    expect(normalizeLearnerDisplayName("   ")).toBe("learner")
    expect(normalizeLearnerDisplayName(null)).toBe("learner")
    expect(normalizeLearnerDisplayName("Nia")).toBe("Nia")
  })

  test("prefers server selected path over locally stored path", () => {
    const paths = [
      { id: "little", isSelected: false },
      { id: "super", isSelected: true },
    ] as LearningPathNode[]
    expect(resolvePreferredLearningPath(paths, "little")?.id).toBe("super")
  })

  test("falls back to locally stored path when server has no selected marker", () => {
    const paths = [
      { id: "little", isSelected: false },
      { id: "super", isSelected: false },
    ] as LearningPathNode[]
    expect(resolvePreferredLearningPath(paths, "super")?.id).toBe("super")
  })

  test("falls back to first path when neither server nor local selection exists", () => {
    const paths = [
      { id: "little", isSelected: false },
      { id: "super", isSelected: false },
    ] as LearningPathNode[]
    expect(resolvePreferredLearningPath(paths, null)?.id).toBe("little")
    expect(resolvePreferredLearningPath([], null)).toBeNull()
  })

  test("uses the selected path scene image on the level map", () => {
    const path = {
      id: "little",
      name: "Little Explorers",
      sceneImageUrl: "/scenes/selected-path.webp",
    } as LearningPathNode

    expect(resolveSceneForScreen("level-map", path)).toBe("/scenes/selected-path.webp")
    expect(resolveSceneForScreen("celebration", path)).toBe("/scenes/selected-path.webp")
  })

  test("keeps configured gameplay scenes ahead of selected path fallback", () => {
    const path = {
      id: "little",
      name: "Little Explorers Math",
      sceneImageUrl: "/scenes/selected-path.webp",
    } as LearningPathNode

    expect(resolveSceneForScreen("playing", path)).toBe("/scenes/scene 1.webp")
  })

  test("keeps currently selected level when it still exists in the selected path", () => {
    const levels: LevelNode[] = [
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
        isLocked: false,
        topics: [],
      },
    ]

    expect(resolvePreferredLevelForPath(levels, "level_2")?.id).toBe("level_2")
  })

  test("falls back to first unlocked level when selected level is missing", () => {
    const levels: LevelNode[] = [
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
        isLocked: false,
        topics: [],
      },
    ]

    expect(resolvePreferredLevelForPath(levels, "missing")?.id).toBe("level_1")
  })

  test("returns no assist for non little explorers persona", () => {
    expect(getAssistLevelForPersona("super-learners", 5)).toBe(0)
  })

  test("returns progressive assist levels for little explorers", () => {
    expect(getAssistLevelForPersona("little-explorers", 0)).toBe(0)
    expect(getAssistLevelForPersona("little-explorers", 1)).toBe(0)
    expect(getAssistLevelForPersona("little-explorers", 2)).toBe(1)
    expect(getAssistLevelForPersona("little-explorers", 3)).toBe(2)
    expect(getAssistLevelForPersona("little-explorers", 5)).toBe(2)
  })

  test("decorates puzzle sets with sequential unlocks based on set order", () => {
    const sets = decoratePuzzleSetsWithUnlockState([
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: false,
        updatedAt: 200,
      },
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        updatedAt: 100,
      },
      {
        id: "set_3",
        title: "Set 3",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 3,
        isCompleted: false,
        updatedAt: 300,
      },
    ])

    expect(sets.map((set) => set.id)).toEqual(["set_1", "set_2", "set_3"])
    expect(sets.map((set) => set.isUnlocked)).toEqual([true, true, false])
  })

  test("unlocks all puzzle sets when replay unlock is forced", () => {
    const sets = decoratePuzzleSetsWithUnlockState(
      [
        {
          id: "set_1",
          title: "Set 1",
          description: null,
          subject: "MATH",
          difficulty: "EASY",
          gradeLevel: "1",
          puzzleType: "image-counter",
          setOrder: 1,
          isCompleted: true,
          updatedAt: 100,
        },
        {
          id: "set_2",
          title: "Set 2",
          description: null,
          subject: "MATH",
          difficulty: "EASY",
          gradeLevel: "1",
          puzzleType: "image-counter",
          setOrder: 2,
          isCompleted: false,
          updatedAt: 200,
        },
        {
          id: "set_3",
          title: "Set 3",
          description: null,
          subject: "MATH",
          difficulty: "EASY",
          gradeLevel: "1",
          puzzleType: "image-counter",
          setOrder: 3,
          isCompleted: false,
          updatedAt: 300,
        },
      ],
      { unlockAll: true },
    )

    expect(sets.map((set) => set.isUnlocked)).toEqual([true, true, true])
  })

  test("replay mode advances through already completed puzzle sets", () => {
    const sets: PuzzleSetSummary[] = [
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        isUnlocked: true,
        updatedAt: 100,
      },
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: true,
        isUnlocked: true,
        updatedAt: 200,
      },
      {
        id: "set_3",
        title: "Set 3",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 3,
        isCompleted: true,
        isUnlocked: true,
        updatedAt: 300,
      },
    ]

    expect(
      getNextPuzzleSetAfterCompletion({
        puzzleSets: sets,
        currentPuzzleSetId: "set_1",
        isReplayMode: true,
      })?.id,
    ).toBe("set_2")
  })

  test("first-time progression still skips completed sets and picks next incomplete set", () => {
    const sets: PuzzleSetSummary[] = [
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        isUnlocked: true,
        updatedAt: 100,
      },
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: true,
        isUnlocked: true,
        updatedAt: 200,
      },
      {
        id: "set_3",
        title: "Set 3",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 3,
        isCompleted: false,
        isUnlocked: true,
        updatedAt: 300,
      },
    ]

    expect(
      getNextPuzzleSetAfterCompletion({
        puzzleSets: sets,
        currentPuzzleSetId: "set_1",
        isReplayMode: false,
      })?.id,
    ).toBe("set_3")
  })

  test("does not re-lock puzzle sets that backend already unlocked for replay", () => {
    const sets = decoratePuzzleSetsWithUnlockState([
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        isUnlocked: true,
        updatedAt: 100,
      },
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: false,
        isUnlocked: true,
        updatedAt: 200,
      },
      {
        id: "set_3",
        title: "Set 3",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 3,
        isCompleted: false,
        isUnlocked: true,
        updatedAt: 300,
      },
    ])

    expect(sets.map((set) => set.isUnlocked)).toEqual([true, true, true])
  })

  test("treats completed level and any prior-star level as replay unlocked", () => {
    expect(
      shouldUnlockAllPuzzleSetsForReplay({
        id: "level_1",
        name: "Level 1",
        levelOrder: 1,
        legacyGradeLevel: "1",
        mapIcon: null,
        isLocked: false,
        isCompleted: true,
        topics: [],
      }),
    ).toBe(true)

    expect(
      shouldUnlockAllPuzzleSetsForReplay({
        id: "level_2",
        name: "Level 2",
        levelOrder: 2,
        legacyGradeLevel: "1",
        mapIcon: null,
        isLocked: false,
        isCompleted: false,
        progress: { bestStarsEarned: 4, lastStarsEarned: 4 },
        topics: [],
      }),
    ).toBe(true)

    expect(
      shouldUnlockAllPuzzleSetsForReplay({
        id: "level_3",
        name: "Level 3",
        levelOrder: 3,
        legacyGradeLevel: "1",
        mapIcon: null,
        isLocked: false,
        isCompleted: false,
        progress: { bestStarsEarned: 3, lastStarsEarned: 3 },
        topics: [],
      }),
    ).toBe(true)
  })

  test("keeps first-time level progression locked when no stars exist yet", () => {
    expect(
      shouldUnlockAllPuzzleSetsForReplay({
        id: "level_4",
        name: "Level 4",
        levelOrder: 4,
        legacyGradeLevel: "1",
        mapIcon: null,
        isLocked: false,
        isCompleted: false,
        progress: { bestStarsEarned: 0, lastStarsEarned: 0 },
        topics: [],
      }),
    ).toBe(false)
  })

  test("auto-start selects first incomplete set after sorting", () => {
    const next = getAutoStartPuzzleSetForLevelTap([
      {
        id: "set_3",
        title: "Set 3",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 3,
        isCompleted: false,
        updatedAt: 300,
      },
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        updatedAt: 100,
      },
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: false,
        updatedAt: 200,
      },
    ])

    expect(next?.id).toBe("set_2")
  })

  test("auto-start falls back to set 1 when all sets are completed", () => {
    const next = getAutoStartPuzzleSetForLevelTap([
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: true,
        updatedAt: 200,
      },
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        updatedAt: 100,
      },
    ])

    expect(next?.id).toBe("set_1")
  })

  test("returns null when a level has no puzzle sets", () => {
    expect(getAutoStartPuzzleSetForLevelTap([])).toBeNull()
  })

  test("auto-start lesson restarts from first lesson by lesson order", () => {
    const lesson = getAutoStartLessonForLevelTap([
      {
        id: "lesson_2",
        title: "Lesson 2",
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        lessonOrder: 2,
        hasVideo: false,
        conceptTitle: "Two",
        conceptBodyPreview: "Two",
        exampleCount: 1,
        questionCount: 1,
        bestStatus: null,
        bestStatusOrNotStarted: "not_started",
        starCount: 0,
        attemptCount: 0,
        lastCompletedAt: null,
        isCompleted: false,
        isInProgress: false,
        nudge: "Start this lesson",
        updatedAt: 2,
      },
      {
        id: "lesson_1",
        title: "Lesson 1",
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        lessonOrder: 1,
        hasVideo: false,
        conceptTitle: "One",
        conceptBodyPreview: "One",
        exampleCount: 1,
        questionCount: 1,
        bestStatus: "read_only",
        bestStatusOrNotStarted: "read_only",
        starCount: 1,
        attemptCount: 1,
        lastCompletedAt: 1234,
        isCompleted: true,
        isInProgress: false,
        nudge: "Great job! Review anytime",
        updatedAt: 1,
      },
    ])

    expect(lesson?.id).toBe("lesson_1")
  })

  test("auto-start lesson still returns first lesson when all lessons completed", () => {
    const lesson = getAutoStartLessonForLevelTap([
      {
        id: "lesson_1",
        title: "Lesson 1",
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        lessonOrder: 1,
        hasVideo: false,
        conceptTitle: "One",
        conceptBodyPreview: "One",
        exampleCount: 1,
        questionCount: 1,
        bestStatus: "read_only",
        bestStatusOrNotStarted: "read_only",
        starCount: 1,
        attemptCount: 1,
        lastCompletedAt: 1234,
        isCompleted: true,
        isInProgress: false,
        nudge: "Great job! Review anytime",
        updatedAt: 1,
      },
    ])

    expect(lesson?.id).toBe("lesson_1")
  })

  test("lesson completion picks first unlocked set for retry-from-start continue flow", () => {
    const next = getFirstPuzzleSetForLessonCompletion([
      {
        id: "set_2",
        title: "Set 2",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 2,
        isCompleted: false,
        updatedAt: 200,
      },
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: true,
        updatedAt: 100,
      },
    ])

    expect(next?.id).toBe("set_1")
  })

  test("resume index picks first puzzle not yet earned", () => {
    const resumeIndex = getResumePuzzleIndexForSet({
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
        { id: "p1", order: 1, points: 10, timeLimit: null, type: "image-counter", data: {} },
        { id: "p2", order: 2, points: 10, timeLimit: null, type: "image-counter", data: {} },
      ],
      earnedPuzzleIds: ["p1"],
    })

    expect(resumeIndex).toBe(1)
  })

  test("resume index falls back to first puzzle when all are earned", () => {
    const resumeIndex = getResumePuzzleIndexForSet({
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
        { id: "p1", order: 1, points: 10, timeLimit: null, type: "image-counter", data: {} },
        { id: "p2", order: 2, points: 10, timeLimit: null, type: "image-counter", data: {} },
      ],
      earnedPuzzleIds: ["p1", "p2"],
    })

    expect(resumeIndex).toBe(0)
  })

  test("builds lessons-first browse list when lessons exist", () => {
    const lessons: LessonSummary[] = [
      {
        id: "lesson_1",
        title: "Lesson 1",
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        lessonOrder: 1,
        hasVideo: false,
        conceptTitle: "Count",
        conceptBodyPreview: "Preview",
        exampleCount: 1,
        questionCount: 2,
        bestStatus: null,
        bestStatusOrNotStarted: "not_started",
        starCount: 0,
        attemptCount: 0,
        lastCompletedAt: null,
        isCompleted: false,
        isInProgress: false,
        nudge: "Start this lesson",
        updatedAt: 1,
      },
    ]
    const puzzleSets = [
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
        updatedAt: 10,
      },
    ]

    const mixed = composeLevelBrowseItems(lessons, puzzleSets)
    expect(mixed.map((item) => item.kind)).toEqual(["lesson", "puzzle_set"])
    expect(mixed[0]).toMatchObject({ kind: "lesson", lesson: { id: "lesson_1" } })
  })

  test("keeps puzzle-only browse list when no lessons exist", () => {
    const puzzleSets = [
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
        updatedAt: 10,
      },
    ]

    const mixed = composeLevelBrowseItems([], puzzleSets)
    expect(mixed).toEqual([
      {
        kind: "puzzle_set",
        puzzleSet: puzzleSets[0],
      },
    ])
  })

  test("builds lessons and puzzle sets for replay browse lists", () => {
    const lessons: LessonSummary[] = [
      {
        id: "lesson_1",
        title: "Lesson 1",
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        lessonOrder: 1,
        hasVideo: false,
        conceptTitle: "Count",
        conceptBodyPreview: "Preview",
        exampleCount: 1,
        questionCount: 2,
        bestStatus: "read_only",
        bestStatusOrNotStarted: "read_only",
        starCount: 1,
        attemptCount: 1,
        lastCompletedAt: 123,
        isCompleted: true,
        isInProgress: false,
        nudge: "Great job! Review anytime",
        updatedAt: 1,
      },
    ]
    const puzzleSets = [
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH" as const,
        difficulty: "EASY" as const,
        gradeLevel: "1",
        puzzleType: "image-counter" as const,
        setOrder: 1,
        isCompleted: true,
        updatedAt: 10,
      },
    ]

    const mixed = composeLevelBrowseItems(lessons, puzzleSets)

    expect(mixed.map((item) => item.kind)).toEqual(["lesson", "puzzle_set"])
    expect(mixed[0]).toMatchObject({ kind: "lesson", lesson: { id: "lesson_1", isCompleted: true } })
  })

  test("shows lessons for Kinder Math levels instead of path-gating them", () => {
    const lessons: LessonSummary[] = [
      {
        id: "lesson_kinder_1",
        title: "Put two groups together",
        subject: "MATH",
        difficulty: "HARD",
        gradeLevel: "K",
        lessonOrder: 1,
        hasVideo: false,
        conceptTitle: "Add with pictures",
        conceptBodyPreview: "Put groups together.",
        exampleCount: 1,
        questionCount: 0,
        bestStatus: null,
        bestStatusOrNotStarted: "not_started",
        starCount: 0,
        attemptCount: 0,
        lastCompletedAt: null,
        isCompleted: false,
        isInProgress: false,
        nudge: "Start this lesson",
        updatedAt: 1,
      },
    ]
    const puzzleSets: PuzzleSetSummary[] = [
      {
        id: "set_kinder_1",
        title: "Apple count warm-up",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "K",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: false,
        updatedAt: 10,
      },
    ]

    const mixed = composeLevelBrowseItems(lessons, puzzleSets)

    expect(mixed.map((item) => item.kind)).toEqual(["lesson", "puzzle_set"])
    expect(mixed[0]).toMatchObject({
      kind: "lesson",
      lesson: { id: "lesson_kinder_1", title: "Put two groups together" },
    })
  })

  test("applies optimistic lesson completion to summary", () => {
    const summary: LessonSummary = {
      id: "lesson_1",
      title: "Lesson 1",
      subject: "MATH",
      difficulty: "EASY",
      gradeLevel: "1",
      lessonOrder: 1,
      hasVideo: true,
      conceptTitle: "Concept",
      conceptBodyPreview: "Preview",
      exampleCount: 1,
      questionCount: 1,
      bestStatus: null,
      bestStatusOrNotStarted: "not_started",
      starCount: 0,
      attemptCount: 0,
      lastCompletedAt: null,
      isCompleted: false,
      isInProgress: true,
      nudge: "Continue this lesson",
      updatedAt: 10,
    }

    const next = applyOptimisticLessonCompletionToSummary(summary, 12345)
    expect(next.isCompleted).toBe(true)
    expect(next.isInProgress).toBe(false)
    expect(next.lastCompletedAt).toBe(12345)
    expect(next.bestStatusOrNotStarted).toBe("read_only")
    expect(next.bestStatus).toBe("read_only")
  })

  test("applies optimistic lesson completion to detail", () => {
    const detail: LessonForPlay = {
      id: "lesson_1",
      title: "Lesson 1",
      subject: "MATH",
      difficulty: "EASY",
      gradeLevel: "1",
      updatedAt: 10,
      level: {
        id: "level_1",
        name: "Level 1",
        levelOrder: 1,
        legacyGradeLevel: "1",
      },
      topic: {
        id: "topic_1",
        name: "Topic 1",
        subject: "MATH",
        color: "#fff",
        icon: "star",
      },
      content: {
        videoUrl: "/video.mp4",
        conceptTitle: "Concept",
        conceptBody: "Body",
        examples: [],
        practiceQuestions: [],
      },
      questionCount: 0,
      exampleCount: 0,
      hasVideo: true,
      bestStatus: null,
      bestStatusOrNotStarted: "not_started",
      starCount: 0,
      attemptCount: 0,
      lastCompletedAt: null,
      isCompleted: false,
      isInProgress: true,
    }

    const next = applyOptimisticLessonCompletionToDetail(detail, 98765)
    expect(next.isCompleted).toBe(true)
    expect(next.isInProgress).toBe(false)
    expect(next.lastCompletedAt).toBe(98765)
    expect(next.bestStatusOrNotStarted).toBe("read_only")
    expect(next.bestStatus).toBe("read_only")
  })

  test("derives completed level state from all puzzle sets", () => {
    const level: LevelNode = {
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
          subject: "MATH",
          color: "#fff",
          icon: "star",
          topicOrder: 1,
          progress: null,
          puzzleSets: [
            {
              id: "set_1",
              title: "Set 1",
              description: null,
              subject: "MATH",
              difficulty: "EASY",
              gradeLevel: "1",
              puzzleType: "image-counter",
              setOrder: 1,
              isCompleted: true,
              updatedAt: 1,
            },
          ],
          isLocked: false,
        },
      ],
    }

    expect(isLevelFullyCompleted(level)).toBe(true)

    const overrides: PuzzleSetSummary[] = [
      {
        id: "set_1",
        title: "Set 1",
        description: null,
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        puzzleType: "image-counter",
        setOrder: 1,
        isCompleted: false,
        updatedAt: 10,
      },
    ]

    expect(isLevelFullyCompleted(level, overrides)).toBe(false)
  })

  test("narration resolver prioritizes explicit clip map over fallback", () => {
    const task: PuzzleTask = {
      id: "p1",
      type: "image-counter",
      promptText: "Count",
      objectType: { emoji: "🍎", singular: "apple", plural: "apples" },
      supportsNarration: true,
      supportsGuidedHint: true,
      imageLabel: "🍎",
      targetCount: 2,
      answerOptions: [2, 1],
      correctAnswer: 2,
      visualNarration: {
        narrationToken: "APPLE",
        narrationCountMode: "auto",
        narrationClipByKey: {
          visual: "/sounds-no-video/NARRATION/CUSTOM/custom.mp4",
        },
      },
    }

    expect(resolveVisualNarrationClipPath(task, { target: "visual", count: 2 })).toBe(
      "/sounds-no-video/NARRATION/CUSTOM/custom.mp4",
    )
  })

  test("narration resolver builds token/count fallback path", () => {
    const task: PuzzleTask = {
      id: "p2",
      type: "image-multichoice",
      promptText: "Pick one",
      objectType: { emoji: "🍌", singular: "banana", plural: "bananas" },
      supportsNarration: true,
      supportsGuidedHint: true,
      label: "Banana",
      imageUrl: "🍌",
      choices: [{ id: "a", text: "A" }, { id: "b", text: "B" }],
      correctChoiceId: "a",
      visualNarration: {
        narrationToken: "banana",
        narrationCountMode: "auto",
      },
    }

    expect(resolveVisualNarrationClipPath(task, { target: "prompt", count: 1 })).toBe(
      "/sounds-no-video/NARRATION/BANANA/1 BANANA.mp4",
    )
  })

  test("narration resolver uses tapped arithmetic group count in auto mode", () => {
    const task: PuzzleTask = {
      id: "p3",
      type: "image-arithmetic",
      promptText: "Solve",
      objectType: { emoji: "⭐", singular: "star", plural: "stars" },
      supportsNarration: true,
      supportsGuidedHint: true,
      imageLabel: "⭐",
      leftCount: 4,
      rightCount: 2,
      operation: "add",
      choices: [{ id: "a", text: "6" }, { id: "b", text: "7" }],
      correctChoiceId: "a",
      visualNarration: {
        narrationToken: "STAR",
        narrationCountMode: "auto",
      },
    }

    expect(resolveVisualNarrationClipPath(task, { target: "left" })).toBe(
      "/sounds-no-video/NARRATION/STAR/4 STAR.mp4",
    )
    expect(resolveVisualNarrationClipPath(task, { target: "right" })).toBe(
      "/sounds-no-video/NARRATION/STAR/2 STAR.mp4",
    )
  })

  test("narration resolver returns null when no metadata and no fallback token", () => {
    const task: PuzzleTask = {
      id: "p4",
      type: "image-counter",
      promptText: "Count",
      objectType: { emoji: "🐟", singular: "fish", plural: "fish" },
      supportsNarration: true,
      supportsGuidedHint: true,
      imageLabel: "🐟",
      targetCount: 3,
      answerOptions: [3, 2],
      correctAnswer: 3,
    }

    expect(resolveVisualNarrationClipPath(task, { target: "visual", count: 3 })).toBeNull()
  })

  test("narration resolver supports picture-to-picture fallback on image tap", () => {
    const task: PuzzleTask = {
      id: "p5",
      type: "picture-to-picture-matching",
      promptText: "Match the same picture",
      objectType: { emoji: "ðŸŽ", singular: "apple", plural: "apples" },
      supportsNarration: true,
      supportsGuidedHint: false,
      sourceImageUrl: "https://example.com/source.png",
      choices: [
        { id: "a", imageUrl: "https://example.com/a.png" },
        { id: "b", imageUrl: "https://example.com/b.png" },
      ],
      correctChoiceId: "a",
      visualNarration: {
        narrationToken: "APPLE",
        narrationCountMode: "auto",
      },
    }

    expect(resolveVisualNarrationClipPath(task, { target: "visual" })).toBe(
      "/sounds-no-video/NARRATION/APPLE/1 APPLE.mp4",
    )
  })

  test("narration resolver uses per-item clip mapping for picture-to-picture source tap", () => {
    const task: PuzzleTask = {
      id: "p5-source",
      type: "picture-to-picture-matching",
      promptText: "Match the same picture",
      objectType: { emoji: "🍎", singular: "apple", plural: "apples" },
      supportsNarration: true,
      supportsGuidedHint: false,
      sourceImageUrl: "https://example.com/source.png",
      choices: [
        { id: "apple", imageUrl: "https://example.com/apple.png" },
        { id: "banana", imageUrl: "https://example.com/banana.png" },
      ],
      correctChoiceId: "apple",
      visualNarration: {
        narrationToken: "APPLE",
        narrationCountMode: "auto",
        narrationClipByKey: {
          "choice:apple": "/sounds-no-video/NARRATION/APPLE/1 APPLE.mp4",
          "choice:banana": "/sounds-no-video/NARRATION/BANANA/1 BANANA.mp4",
        },
      },
    }

    expect(resolveVisualNarrationClipPath(task, { target: "visual", choiceId: "banana" })).toBe(
      "/sounds-no-video/NARRATION/BANANA/1 BANANA.mp4",
    )
  })

  test("narration resolver supports word-to-picture choice tap fallback", () => {
    const task: PuzzleTask = {
      id: "p6",
      type: "word-to-picture-matching",
      promptText: "Pick the picture for star",
      objectType: { emoji: "⭐", singular: "star", plural: "stars" },
      supportsNarration: true,
      supportsGuidedHint: false,
      targetWord: "star",
      choices: [
        { id: "a", imageUrl: "https://example.com/a.png" },
        { id: "b", imageUrl: "https://example.com/b.png" },
      ],
      correctChoiceId: "a",
      visualNarration: {
        narrationToken: "STAR",
        narrationCountMode: "auto",
      },
    }

    expect(resolveVisualNarrationClipPath(task, { target: "choice", choiceId: "a" })).toBe(
      "/sounds-no-video/NARRATION/STAR/1 STAR.mp4",
    )
  })

  test("reads per-question timer from current puzzle only", () => {
    const puzzleSet = {
      id: "set_1",
      title: "Set 1",
      description: null,
      subject: "MATH" as const,
      difficulty: "EASY" as const,
      gradeLevel: "1",
      puzzleType: "image-counter" as const,
      setOrder: 1,
      totalTimeLimit: 300,
      level: {
        id: "level_1",
        name: "Level 1",
        levelOrder: 1,
        legacyGradeLevel: "1",
      },
      puzzles: [
        { id: "p1", order: 0, points: 10, timeLimit: 12, type: "image-counter" as const, data: {} },
        { id: "p2", order: 1, points: 10, timeLimit: null, type: "image-counter" as const, data: {} },
      ],
    }

    expect(getQuestionTimeLimitForPuzzle(puzzleSet, 0)).toBe(12)
    expect(getQuestionTimeLimitForPuzzle(puzzleSet, 1)).toBeNull()
    expect(getQuestionTimeLimitForPuzzle(puzzleSet, 9)).toBeNull()
  })

  test("formats timer as mm:ss", () => {
    expect(formatSecondsAsClock(0)).toBe("00:00")
    expect(formatSecondsAsClock(9)).toBe("00:09")
    expect(formatSecondsAsClock(125)).toBe("02:05")
  })

  test("marks low-time warning only near zero", () => {
    expect(shouldUseQuestionTimerWarning(6)).toBe(false)
    expect(shouldUseQuestionTimerWarning(5)).toBe(true)
    expect(shouldUseQuestionTimerWarning(1)).toBe(true)
    expect(shouldUseQuestionTimerWarning(0)).toBe(false)
  })

  test("timer tick runs only during active playing state", () => {
    expect(
      computeNextQuestionTimerTick({
        gameState: "playing",
        hasActiveTask: true,
        remainingSeconds: 3,
        hasExpired: false,
      }),
    ).toEqual({ nextRemainingSeconds: 2, shouldExpireNow: false })

    expect(
      computeNextQuestionTimerTick({
        gameState: "correct",
        hasActiveTask: true,
        remainingSeconds: 3,
        hasExpired: false,
      }),
    ).toEqual({ nextRemainingSeconds: 3, shouldExpireNow: false })

    expect(
      computeNextQuestionTimerTick({
        gameState: "playing",
        hasActiveTask: false,
        remainingSeconds: 3,
        hasExpired: false,
      }),
    ).toEqual({ nextRemainingSeconds: 3, shouldExpireNow: false })
  })

  test("timer tick expires exactly at zero and never retriggers while expired", () => {
    expect(
      computeNextQuestionTimerTick({
        gameState: "playing",
        hasActiveTask: true,
        remainingSeconds: 1,
        hasExpired: false,
      }),
    ).toEqual({ nextRemainingSeconds: 0, shouldExpireNow: true })

    expect(
      computeNextQuestionTimerTick({
        gameState: "playing",
        hasActiveTask: true,
        remainingSeconds: 0,
        hasExpired: true,
      }),
    ).toEqual({ nextRemainingSeconds: 0, shouldExpireNow: false })
  })

  test("shows game-over only when stars are depleted during active gameplay rounds", () => {
    expect(shouldShowGameOverForZeroStars(0, "playing")).toBe(true)
    expect(shouldShowGameOverForZeroStars(0, "incorrect")).toBe(true)
    expect(shouldShowGameOverForZeroStars(0, "correct")).toBe(true)
    expect(shouldShowGameOverForZeroStars(1, "playing")).toBe(false)
    expect(shouldShowGameOverForZeroStars(0, "level-map")).toBe(false)
    expect(shouldShowGameOverForZeroStars(0, "game-over")).toBe(false)
  })
})
