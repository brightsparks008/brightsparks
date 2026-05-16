import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

const subject = v.union(v.literal("MATH"), v.literal("VALUES"));
const difficulty = v.union(v.literal("EASY"), v.literal("MEDIUM"), v.literal("HARD"));
const contentGradeLevel = v.union(
  v.literal("K"),
  v.literal("1"),
  v.literal("2"),
  v.literal("3"),
  v.literal("4"),
  v.literal("5"),
  v.literal("6")
);
const studentGradeLevel = v.union(contentGradeLevel, v.literal("ALL"));
const supportedPuzzleType = v.union(
  v.literal("image-multichoice"),
  v.literal("memory-match"),
  v.literal("pattern-puzzle"),
  v.literal("word-pair-matching"),
  v.literal("word-scramble"),
  v.literal("word-search"),
  v.literal("word-to-picture-matching"),
  v.literal("picture-to-picture-matching"),
  v.literal("image-counter"),
  v.literal("image-arithmetic")
);
const attemptPuzzleType = v.union(supportedPuzzleType, v.literal("mixed"));
const completedReason = v.union(
  v.literal("completed"),
  v.literal("out_of_lives"),
  v.literal("abandoned")
);
const performanceTier = v.union(v.literal("great"), v.literal("good"), v.literal("practice"));
const progressState = v.union(v.literal("in_progress"), v.literal("completed"));
const lessonAttemptStatus = v.union(
  v.literal("read_only"),
  v.literal("some_correct"),
  v.literal("all_correct")
);
const mergeStatus = v.union(v.literal("completed"), v.literal("failed"));
const learnerCharacterId = v.union(v.literal("male"), v.literal("female"));

const schema = {
  ...authTables,
  admins: defineTable({
    userId: v.id("users"),
    email: v.string(),
    createdAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_email", ["email"]),
  topics: defineTable({
    name: v.string(),
    subject,
    color: v.string(),
    icon: v.string(),
    levelId: v.optional(v.id("levels")),
    topicOrder: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_subject", ["subject"])
    .index("by_name", ["name"])
    .index("by_levelId", ["levelId"]),
  shopItems: defineTable({
    name: v.string(),
    image: v.string(),
    points: v.number(),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_name", ["name"])
    .index("by_points", ["points"]),
  userOwnedShopItems: defineTable({
    userId: v.id("users"),
    shopItemId: v.id("shopItems"),
    purchasedAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_userId_shopItemId", ["userId", "shopItemId"]),
  guestOwnedShopItems: defineTable({
    deviceId: v.string(),
    shopItemId: v.id("shopItems"),
    purchasedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_shopItemId", ["deviceId", "shopItemId"]),
  userPointSpendTransactions: defineTable({
    userId: v.id("users"),
    shopItemId: v.id("shopItems"),
    pointsSpent: v.number(),
    createdAt: v.number()
  }).index("by_userId", ["userId"]),
  guestPointSpendTransactions: defineTable({
    deviceId: v.string(),
    shopItemId: v.id("shopItems"),
    pointsSpent: v.number(),
    createdAt: v.number()
  }).index("by_deviceId", ["deviceId"]),
  puzzleSets: defineTable({
    levelId: v.id("levels"),
    subject,
    setOrder: v.number(),
    topicId: v.optional(v.id("topics")),
    title: v.string(),
    description: v.optional(v.string()),
    puzzleType: v.optional(supportedPuzzleType),
    difficulty,
    gradeLevel: contentGradeLevel,
    totalTimeLimit: v.optional(v.number()),
    isPublished: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_levelId", ["levelId"])
    .index("by_levelId_setOrder", ["levelId", "setOrder"])
    .index("by_subject", ["subject"])
    .index("by_isPublished", ["isPublished"])
    .index("by_difficulty", ["difficulty"])
    .index("by_gradeLevel", ["gradeLevel"]),
  lessons: defineTable({
    topicId: v.id("topics"),
    levelId: v.optional(v.id("levels")),
    title: v.string(),
    difficulty,
    gradeLevel: contentGradeLevel,
    isPublished: v.boolean(),
    content: v.object({
      videoUrl: v.optional(v.string()),
      conceptTitle: v.string(),
      conceptBody: v.string(),
      examples: v.array(
        v.object({
          id: v.string(),
          prompt: v.string(),
          visual: v.optional(v.string()),
          steps: v.array(v.string()),
          answer: v.string()
        })
      ),
      practiceQuestions: v.array(
        v.object({
          id: v.string(),
          prompt: v.string(),
          visual: v.optional(v.string()),
          choices: v.array(
            v.object({
              id: v.string(),
              text: v.string(),
              isCorrect: v.boolean()
            })
          )
        })
      )
    }),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_topicId", ["topicId"])
    .index("by_levelId", ["levelId"])
    .index("by_isPublished", ["isPublished"])
    .index("by_difficulty", ["difficulty"])
    .index("by_gradeLevel", ["gradeLevel"]),
  learningPaths: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.string(),
    sceneImageUrl: v.optional(v.string()),
    displayOrder: v.number(),
    isActive: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_displayOrder", ["displayOrder"])
    .index("by_name", ["name"]),
  levels: defineTable({
    pathId: v.id("learningPaths"),
    name: v.string(),
    levelOrder: v.number(),
    legacyGradeLevel: contentGradeLevel,
    mapIcon: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_pathId", ["pathId"])
    .index("by_pathId_levelOrder", ["pathId", "levelOrder"])
    .index("by_legacyGradeLevel", ["legacyGradeLevel"]),
  userPathProgress: defineTable({
    userId: v.id("users"),
    pathId: v.id("learningPaths"),
    currentLevelId: v.id("levels"),
    isActive: v.boolean(),
    startedAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_userId_pathId", ["userId", "pathId"])
    .index("by_pathId", ["pathId"]),
  userTopicProgress: defineTable({
    userId: v.id("users"),
    topicId: v.id("topics"),
    starsEarned: v.number(),
    isUnlocked: v.boolean(),
    isCompleted: v.boolean(),
    lastPlayedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_topicId", ["topicId"])
    .index("by_userId_topicId", ["userId", "topicId"]),
  puzzles: defineTable({
    puzzleSetId: v.id("puzzleSets"),
    type: v.string(),
    order: v.number(),
    data: v.any(),
    timeLimit: v.optional(v.number()),
    points: v.number(),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_puzzleSetId", ["puzzleSetId"]),
  media: defineTable({
    storageId: v.id("_storage"),
    url: v.string(),
    mimeType: v.string(),
    filename: v.string(),
    tags: v.optional(v.array(v.string())),
    sizeBytes: v.optional(v.number()),
    uploadedAt: v.number()
  })
    .index("by_uploadedAt", ["uploadedAt"])
    .index("by_mimeType", ["mimeType"]),
  mediaUploadLocks: defineTable({
    scope: v.string(),
    ownerUserId: v.id("users"),
    expiresAt: v.number(),
    startedAt: v.number(),
    updatedAt: v.number()
  }).index("by_scope", ["scope"]),
  studentProfiles: defineTable({
    userId: v.id("users"),
    gradeLevel: studentGradeLevel,
    selectedLearningPathId: v.optional(v.id("learningPaths")),
    displayName: v.optional(v.string()),
    characterId: v.optional(learnerCharacterId),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_userId", ["userId"]),
  guestDeviceProfiles: defineTable({
    deviceId: v.string(),
    gradeLevel: studentGradeLevel,
    selectedLearningPathId: v.optional(v.id("learningPaths")),
    displayName: v.optional(v.string()),
    characterId: v.optional(learnerCharacterId),
    createdAt: v.number(),
    updatedAt: v.number()
  }).index("by_deviceId", ["deviceId"]),
  guestPathProgress: defineTable({
    deviceId: v.string(),
    pathId: v.id("learningPaths"),
    currentLevelId: v.id("levels"),
    isActive: v.boolean(),
    startedAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_pathId", ["deviceId", "pathId"]),
  guestTopicProgress: defineTable({
    deviceId: v.string(),
    topicId: v.id("topics"),
    starsEarned: v.number(),
    isUnlocked: v.boolean(),
    isCompleted: v.boolean(),
    lastPlayedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_topicId", ["deviceId", "topicId"]),
  guestProgressEvents: defineTable({
    deviceId: v.string(),
    idempotencyKey: v.string(),
    eventType: v.string(),
    payload: v.any(),
    createdAt: v.number(),
    processedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_idempotencyKey", ["deviceId", "idempotencyKey"]),
  guestPuzzleSetProgress: defineTable({
    deviceId: v.string(),
    puzzleSetId: v.id("puzzleSets"),
    state: progressState,
    bestScore: v.number(),
    bestPerformanceTier: v.optional(performanceTier),
    starCount: v.number(),
    attemptCount: v.number(),
    lastStartedAt: v.number(),
    lastCompletedAt: v.optional(v.number()),
    updatedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_puzzleSetId", ["deviceId", "puzzleSetId"]),
  guestLevelProgress: defineTable({
    deviceId: v.string(),
    levelId: v.id("levels"),
    bestStarsEarned: v.number(),
    lastStarsEarned: v.number(),
    lastCompletedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_levelId", ["deviceId", "levelId"]),
  guestPuzzlePointEarnings: defineTable({
    deviceId: v.string(),
    puzzleId: v.id("puzzles"),
    points: v.number(),
    createdAt: v.number(),
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_puzzleId", ["deviceId", "puzzleId"]),
  guestProgressMigrations: defineTable({
    deviceId: v.string(),
    userId: v.id("users"),
    status: mergeStatus,
    mergedPathCount: v.number(),
    mergedTopicCount: v.number(),
    mergedPuzzleSetCount: v.number(),
    skippedCount: v.number(),
    errorCount: v.number(),
    lastError: v.optional(v.string()),
    lastAttemptAt: v.number(),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_userId", ["userId"])
    .index("by_deviceId_userId", ["deviceId", "userId"]),
  studentProgressSnapshots: defineTable({
    userId: v.id("users"),
    starsTotal: v.number(),
    fireTotal: v.number(),
    weeklyStreakCount: v.number(),
    completedLessonCount: v.number(),
    completedPuzzleSetCount: v.number(),
    inProgressLessonCount: v.number(),
    inProgressPuzzleSetCount: v.number(),
    completedContentCount: v.number(),
    totalContentCount: v.number(),
    overallProgressPercent: v.number(),
    updatedAt: v.number()
  }).index("by_userId", ["userId"]),
  lessonProgress: defineTable({
    userId: v.id("users"),
    lessonId: v.id("lessons"),
    topicId: v.id("topics"),
    state: progressState,
    bestStatus: v.optional(lessonAttemptStatus),
    bestCorrectAnswers: v.number(),
    bestTotalQuestions: v.number(),
    starCount: v.number(),
    attemptCount: v.number(),
    lastStartedAt: v.number(),
    lastCompletedAt: v.optional(v.number()),
    updatedAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_userId_lessonId", ["userId", "lessonId"])
    .index("by_userId_topicId", ["userId", "topicId"]),
  guestLessonProgress: defineTable({
    deviceId: v.string(),
    lessonId: v.id("lessons"),
    topicId: v.id("topics"),
    state: progressState,
    bestStatus: v.optional(lessonAttemptStatus),
    bestCorrectAnswers: v.number(),
    bestTotalQuestions: v.number(),
    starCount: v.number(),
    attemptCount: v.number(),
    lastStartedAt: v.number(),
    lastCompletedAt: v.optional(v.number()),
    updatedAt: v.number()
  })
    .index("by_deviceId", ["deviceId"])
    .index("by_deviceId_lessonId", ["deviceId", "lessonId"])
    .index("by_deviceId_topicId", ["deviceId", "topicId"]),
  puzzleSetProgress: defineTable({
    userId: v.id("users"),
    puzzleSetId: v.id("puzzleSets"),
    state: progressState,
    bestScore: v.number(),
    bestPerformanceTier: v.optional(performanceTier),
    starCount: v.number(),
    attemptCount: v.number(),
    lastStartedAt: v.number(),
    lastCompletedAt: v.optional(v.number()),
    updatedAt: v.number()
  })
    .index("by_userId", ["userId"])
    .index("by_userId_puzzleSetId", ["userId", "puzzleSetId"]),
  levelProgress: defineTable({
    userId: v.id("users"),
    levelId: v.id("levels"),
    bestStarsEarned: v.number(),
    lastStarsEarned: v.number(),
    lastCompletedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_levelId", ["userId", "levelId"]),
  puzzlePointEarnings: defineTable({
    userId: v.id("users"),
    puzzleId: v.id("puzzles"),
    points: v.number(),
    createdAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_puzzleId", ["userId", "puzzleId"]),
  attempts: defineTable({
    userId: v.id("users"),
    puzzleSetId: v.id("puzzleSets"),
    puzzleType: attemptPuzzleType,
    startedAt: v.number(),
    completedAt: v.number(),
    totalQuestions: v.number(),
    correctAnswers: v.number(),
    score: v.number(),
    durationMs: v.number(),
    answers: v.array(
      v.object({
        puzzleId: v.id("puzzles"),
        selectedChoiceId: v.string(),
        isCorrect: v.boolean()
      })
    ),
    maxLives: v.optional(v.number()),
    remainingLives: v.optional(v.number()),
    completedReason: v.optional(completedReason),
    performanceTier: v.optional(performanceTier),
    questionResults: v.optional(
      v.array(
        v.object({
          puzzleId: v.id("puzzles"),
          puzzleType: supportedPuzzleType,
          isCorrect: v.boolean(),
          responseKey: v.optional(v.string())
        })
      )
    )
  })
    .index("by_userId", ["userId"])
    .index("by_puzzleSetId", ["puzzleSetId"])
    .index("by_userId_puzzleSetId", ["userId", "puzzleSetId"]),
  lessonAttempts: defineTable({
    userId: v.id("users"),
    lessonId: v.id("lessons"),
    topicId: v.id("topics"),
    startedAt: v.number(),
    completedAt: v.number(),
    conceptViewMs: v.number(),
    questionResults: v.array(
      v.object({
        questionId: v.string(),
        isCorrect: v.boolean()
      })
    ),
    totalQuestionsAtAttempt: v.number(),
    correctAnswers: v.number(),
    status: lessonAttemptStatus
  })
    .index("by_userId", ["userId"])
    .index("by_lessonId", ["lessonId"])
    .index("by_userId_lessonId", ["userId", "lessonId"])
    .index("by_userId_topicId", ["userId", "topicId"])
};

export default defineSchema(schema);
