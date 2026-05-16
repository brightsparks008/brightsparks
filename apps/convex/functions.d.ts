import type { FunctionReference } from "convex/server";

export declare const healthGetStatus: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    source: string;
    status: string;
    timestamp: number;
  }
>;

export declare const authIsAuthenticated: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  boolean
>;

export type ContentGradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6";
export type GradeLevel = ContentGradeLevel | "ALL";
export type Subject = "MATH" | "VALUES";
export type SupportedPuzzleType =
  | "image-multichoice"
  | "memory-match"
  | "pattern-puzzle"
  | "word-pair-matching"
  | "word-scramble"
  | "word-search"
  | "word-to-picture-matching"
  | "image-counter"
  | "picture-to-picture-matching"
  | "image-arithmetic";
export type PerformanceTier = "great" | "good" | "practice";
export type LessonAttemptStatus = "read_only" | "some_correct" | "all_correct";
export type LessonStatusOrNotStarted = LessonAttemptStatus | "not_started";

export declare const studentsGetCurrentStudentProfile: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    _id: string;
    userId: string;
    gradeLevel: GradeLevel;
    displayName?: string;
    createdAt: number;
    updatedAt: number;
  } | null
>;

export declare const studentsGetCurrentAuthAccountSummary: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    userId: string;
    name: string | null;
    email: string | null;
    avatarUrl: string | null;
    displayName: string | null;
  } | null
>;

export declare const studentsUpsertCurrentStudentProfile: FunctionReference<
  "mutation",
  "public",
  {
    gradeLevel: GradeLevel;
    displayName?: string;
    clearDisplayName?: boolean;
  },
  { profileId: string }
>;

export declare const studentsBootstrapGuestDeviceProfile: FunctionReference<
  "mutation",
  "public",
  {
    deviceId: string;
    gradeLevel?: GradeLevel;
    displayName?: string;
  },
  {
    profileId: string;
    deviceId: string;
    gradeLevel: GradeLevel;
    displayName: string | null;
  }
>;

export declare const studentsSetLearnerSelectedPath: FunctionReference<
  "mutation",
  "public",
  {
    pathId: string;
    deviceId?: string;
  },
  {
    mode: "signed_in" | "guest";
    selectedLearningPathId: string;
  }
>;

export declare const studentsMergeGuestProgressIntoCurrentUser: FunctionReference<
  "mutation",
  "public",
  {
    deviceId: string;
  },
  {
    mergedPaths: number;
    mergedTopics: number;
    mergedPuzzleSets: number;
    skipped: number;
    errors: number;
    deduplicated: boolean;
  }
>;

export declare const mobileContentListSubjects: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  Array<{
    id: Subject;
    label: string;
  }>
>;

export declare const mobileContentListLearnerLearningPaths: FunctionReference<
  "query",
  "public",
  {
    deviceId?: string;
  },
  unknown
>;

export declare const mobileContentListLearnerTopicsForLevel: FunctionReference<
  "query",
  "public",
  {
    levelId: string;
    deviceId?: string;
  },
  unknown
>;

export declare const mobileContentListLearnerPuzzleSetsForTopicLevel: FunctionReference<
  "query",
  "public",
  {
    topicId: string;
    levelId: string;
    deviceId?: string;
  },
  unknown
>;

export declare const mobileContentGetLearnerPuzzleSetForPlay: FunctionReference<
  "query",
  "public",
  {
    puzzleSetId: string;
    deviceId?: string;
  },
  unknown
>;

export declare const mobileContentListLearningPathsForStudent: FunctionReference<
  "query",
  "public",
  {
    deviceId?: string;
  },
  Array<{
    _id: string;
    name: string;
    description: string | null;
    icon: string;
    displayOrder: number;
    progress: {
      currentLevelId: string;
      isActive: boolean;
      startedAt: number;
    } | null;
    levels: Array<{
      _id: string;
      name: string;
      levelOrder: number;
      legacyGradeLevel: ContentGradeLevel;
      mapIcon: string | null;
      topics: Array<{
        _id: string;
        name: string;
        subject: Subject;
        color: string;
        icon: string;
        topicOrder: number | null;
        progress: {
          starsEarned: number;
          isCompleted: boolean;
          isUnlocked: boolean;
          lastPlayedAt: number | null;
        } | null;
        puzzleSets: Array<{
          _id: string;
          title: string;
          description: string | null;
          difficulty: "EASY" | "MEDIUM" | "HARD";
          gradeLevel: ContentGradeLevel;
          puzzleType: SupportedPuzzleType | "mixed";
          updatedAt: number;
        }>;
      }>;
    }>;
  }>
>;

export declare const mobileContentListTopicsForStudent: FunctionReference<
  "query",
  "public",
  {
    subject: Subject;
  },
  Array<{
    _id: string;
    name: string;
    color: string;
    icon: string;
    subject: Subject;
    puzzleCountByGrade: Record<GradeLevel, number>;
    lessonCount: number;
    completedLessons: number;
    completedPuzzleSetCount: number;
    puzzleSetCount: number;
  }>
>;

export declare const mobileContentListPublishedPuzzleSetsForStudent: FunctionReference<
  "query",
  "public",
  {
    subject: Subject;
    topicId: string;
  },
  Array<{
    _id: string;
    title: string;
    description: string | null;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    gradeLevel: ContentGradeLevel;
    totalTimeLimit: number | null;
    puzzleCount: number;
    puzzleType: SupportedPuzzleType | "mixed";
    isCompleted: boolean;
    isInProgress: boolean;
    attemptCount: number;
    bestScore: number | null;
    bestPerformanceTier: PerformanceTier | null;
    lastCompletedAt: number | null;
  }>
>;

export type MobileImageChoice = {
  id: string;
  text: string;
};

export type MobileImagePuzzle = {
  _id: string;
  order: number;
  points: number;
  timeLimit: number | null;
  type: "image-multichoice";
  data: {
    question: string;
    label: string;
    imageUrl: string;
    correctChoiceId: string;
    choices: MobileImageChoice[];
  };
};

export type MobilePatternPuzzle = {
  _id: string;
  order: number;
  points: number;
  timeLimit: number | null;
  type: "pattern-puzzle";
  data: {
    sequence: string[];
    missingIndex: number;
    choices: string[];
    correctChoice: string;
  };
};

export type MobileNonImagePuzzle = {
  _id: string;
  order: number;
  points: number;
  timeLimit: number | null;
  type: Exclude<SupportedPuzzleType, "image-multichoice" | "pattern-puzzle">;
  data: Record<string, unknown>;
};

export type MobilePuzzle = MobileImagePuzzle | MobilePatternPuzzle | MobileNonImagePuzzle;

export declare const mobileContentGetPublishedPuzzleSetForPlay: FunctionReference<
  "query",
  "public",
  {
    puzzleSetId: string;
  },
  {
    _id: string;
    title: string;
    description: string | null;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    gradeLevel: ContentGradeLevel;
    totalTimeLimit: number | null;
    topic: {
      _id: string;
      name: string;
      subject: Subject;
      color: string;
      icon: string;
    };
    puzzles: MobilePuzzle[];
    bestRun: {
      answeredQuestions: number;
      totalQuestions: number;
      correctAnswers: number;
      wrongAnswers: number;
      maxLives: number;
      remainingLives: number;
      accuracy: number;
      durationMs: number;
      completedAt: number;
      completedReason: "completed" | "out_of_lives" | "abandoned";
      performanceTier: PerformanceTier;
    } | null;
  } | null
>;

export declare const mobileContentListPublishedLessonsForStudent: FunctionReference<
  "query",
  "public",
  {
    subject: Subject;
    topicId: string;
  },
  Array<{
    _id: string;
    topicId: string;
    title: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    gradeLevel: ContentGradeLevel;
    updatedAt: number;
    hasVideo: boolean;
    conceptTitle: string;
    conceptBodyPreview: string;
    exampleCount: number;
    questionCount: number;
    bestStatus: LessonAttemptStatus | null;
    bestStatusOrNotStarted: LessonStatusOrNotStarted;
    starCount: number;
    attemptCount: number;
    lastCompletedAt: number | null;
    nudge: string;
  }>
>;

export declare const mobileContentGetPublishedLessonForStudent: FunctionReference<
  "query",
  "public",
  {
    lessonId: string;
  },
  {
    _id: string;
    topicId: string;
    title: string;
    difficulty: "EASY" | "MEDIUM" | "HARD";
    gradeLevel: ContentGradeLevel;
    updatedAt: number;
    topic: {
      _id: string;
      name: string;
      subject: Subject;
      color: string;
      icon: string;
    };
    content: {
      videoUrl: string | null;
      conceptTitle: string;
      conceptBody: string;
      examples: Array<{
        id: string;
        prompt: string;
        steps: string[];
        answer: string;
      }>;
      practiceQuestions: Array<{
        id: string;
        prompt: string;
        choices: Array<{
          id: string;
          text: string;
          isCorrect: boolean;
        }>;
      }>;
    };
    questionCount: number;
    exampleCount: number;
    hasVideo: boolean;
  } | null
>;

export declare const mobileContentGetLessonReminderSummary: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    unfinishedCount: number;
    nextLesson: {
      lessonId: string;
      topicId: string;
      lessonTitle: string;
      topicName: string;
      subject: Subject;
      status: LessonStatusOrNotStarted;
    } | null;
  }
>;

export declare const mobileContentGetInProgressContentForStudent: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    totalWaiting: number;
    nextItem:
      | {
          kind: "lesson";
          id: string;
          title: string;
          topicId: string;
          topicName: string;
          subject: Subject;
          gradeLevel: ContentGradeLevel;
          lastActivityAt: number;
          status: "read_only" | "some_correct";
        }
      | {
          kind: "puzzle_set";
          id: string;
          title: string;
          topicId: string;
          topicName: string;
          subject: Subject;
          gradeLevel: ContentGradeLevel;
          lastActivityAt: number;
        }
      | null;
    lessons: Array<{
      kind: "lesson";
      id: string;
      title: string;
      topicId: string;
      topicName: string;
      subject: Subject;
      gradeLevel: ContentGradeLevel;
      lastStartedAt: number;
    }>;
    puzzleSets: Array<{
      kind: "puzzle_set";
      id: string;
      title: string;
      topicId: string;
      topicName: string;
      subject: Subject;
      gradeLevel: ContentGradeLevel;
      lastStartedAt: number;
    }>;
    reviewPuzzleSets: Array<{
      kind: "puzzle_set";
      id: string;
      title: string;
      topicId: string;
      topicName: string;
      subject: Subject;
      gradeLevel: ContentGradeLevel;
      bestPerformanceTier: "good" | "practice";
      bestScore: number;
      lastCompletedAt: number;
    }>;
  }
>;

export declare const mobileContentGetStudentProgressSummary: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    learnerName: string | null;
    activeGrade: GradeLevel;
    starsTotal: number;
    fireTotal: number;
    overallStarsTotal: number;
    overallFireTotal: number;
    overallWeeklyStreakCount: number;
    overallWeeklyActivity: Array<{
      key: string;
      label: string;
      isActive: boolean;
      isToday: boolean;
    }>;
    fireBreakdown: {
      weeklyStreakDays: number;
      completedLessons: number;
      completedPuzzleSets: number;
    };
    weeklyStreakCount: number;
    weeklyActivity: Array<{
      key: string;
      label: string;
      isActive: boolean;
      isToday: boolean;
    }>;
    completedLessonCount: number;
    completedPuzzleSetCount: number;
    inProgressLessonCount: number;
    inProgressPuzzleSetCount: number;
    overallProgressPercent: number;
    totalContentCount: number;
    completedContentCount: number;
    motivationState: "celebrating" | "active" | "nudge" | "resting";
    subjectSummaries: Array<{
      id: Subject;
      label: string;
      lessonTotal: number;
      lessonCompleted: number;
      puzzleSetTotal: number;
      puzzleSetCompleted: number;
      totalCount: number;
      completedCount: number;
      progressPercent: number;
    }>;
  }
>;

export declare const attemptsSubmitImageMultiChoiceAttempt: FunctionReference<
  "mutation",
  "public",
  {
    puzzleSetId: string;
    startedAt: number;
    completedAt: number;
    durationMs: number;
    answers: Array<{
      puzzleId: string;
      selectedChoiceId: string;
    }>;
  },
  {
    attemptId: string;
    totalQuestions: number;
    correctAnswers: number;
    score: number;
    durationMs: number;
  }
>;

export declare const attemptsSubmitPuzzleSetAttempt: FunctionReference<
  "mutation",
  "public",
  {
    puzzleSetId: string;
    startedAt: number;
    completedAt: number;
    durationMs: number;
    maxLives: number;
    remainingLives: number;
    completedReason: "completed" | "out_of_lives" | "abandoned";
    performanceTier: PerformanceTier;
    questionResults: Array<{
      puzzleId: string;
      puzzleType: SupportedPuzzleType;
      isCorrect: boolean;
      responseKey?: string;
    }>;
  },
  {
    attemptId: string;
    totalQuestions: number;
    correctAnswers: number;
    score: number;
    durationMs: number;
    accuracy: number;
    remainingLives: number;
    completedReason: "completed" | "out_of_lives" | "abandoned";
    performanceTier: PerformanceTier;
  }
>;

export declare const attemptsGetAttemptDetail: FunctionReference<
  "query",
  "public",
  { attemptId: string },
  {
    _id: string;
    userId: string;
    puzzleSetId: string;
    puzzleType: SupportedPuzzleType | "mixed";
    startedAt: number;
    completedAt: number;
    totalQuestions: number;
    correctAnswers: number;
    score: number;
    durationMs: number;
    maxLives: number;
    remainingLives: number;
    completedReason: "completed" | "out_of_lives" | "abandoned";
    performanceTier: PerformanceTier;
    answers: Array<{
      puzzleId: string;
      selectedChoiceId: string;
      isCorrect: boolean;
    }>;
    questionResults: Array<{
      puzzleId: string;
      puzzleType: SupportedPuzzleType;
      isCorrect: boolean;
      responseKey?: string;
    }>;
  } | null
>;

export declare const lessonAttemptsSubmitLessonAttempt: FunctionReference<
  "mutation",
  "public",
  {
    lessonId: string;
    startedAt: number;
    completedAt: number;
    conceptViewMs: number;
    questionResults: Array<{
      questionId: string;
      isCorrect: boolean;
    }>;
  },
  {
    attemptId: string;
    status: LessonAttemptStatus;
    correctAnswers: number;
    totalQuestionsAtAttempt: number;
  }
>;

export declare const mobileContentGetOverallStatsByGradeForStudent: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  {
    learnerName: string | null;
    activeGrade: GradeLevel;
    overall: {
      lessons: {
        totalCount: number;
        newCount: number;
        inProgressCount: number;
        completedCount: number;
        progressPercent: number;
      };
      puzzleSets: {
        totalCount: number;
        newCount: number;
        inProgressCount: number;
        completedCount: number;
        progressPercent: number;
      };
      content: {
        totalCount: number;
        newCount: number;
        inProgressCount: number;
        completedCount: number;
        progressPercent: number;
      };
    };
    byGrade: Array<{
      gradeLevel: ContentGradeLevel;
      lessons: {
        totalCount: number;
        newCount: number;
        inProgressCount: number;
        completedCount: number;
        progressPercent: number;
      };
      puzzleSets: {
        totalCount: number;
        newCount: number;
        inProgressCount: number;
        completedCount: number;
        progressPercent: number;
      };
      content: {
        totalCount: number;
        newCount: number;
        inProgressCount: number;
        completedCount: number;
        progressPercent: number;
      };
    }>;
  }
>;

export declare const progressMarkLessonStartedForStudent: FunctionReference<
  "mutation",
  "public",
  {
    lessonId: string;
  },
  {
    ok: true;
  }
>;

export declare const progressMarkPuzzleSetStartedForStudent: FunctionReference<
  "mutation",
  "public",
  {
    puzzleSetId: string;
  },
  {
    ok: true;
  }
>;

export declare const progressPathsGetPathProgressForCurrentUser: FunctionReference<
  "query",
  "public",
  Record<string, never>,
  unknown
>;

export declare const progressPathsUpdateCurrentUserTopicProgress: FunctionReference<
  "mutation",
  "public",
  {
    topicId: string;
    starsEarned: number;
    lastPlayedAt?: number;
  },
  {
    topicId: string;
    starsEarned: number;
    isCompleted: boolean;
    isUnlocked: boolean;
  }
>;

export declare const guestProgressSubmitGuestProgressEvent: FunctionReference<
  "mutation",
  "public",
  {
    deviceId: string;
    idempotencyKey: string;
    eventType:
      | "topic_started"
      | "topic_attempted"
      | "topic_completed"
      | "lesson_started"
      | "lesson_completed"
      | "puzzle_set_started"
      | "puzzle_set_completed";
    occurredAt: number;
    payload: {
      topicId?: string;
      starsEarned?: number;
      lessonId?: string;
      puzzleSetId?: string;
    };
  },
  {
    accepted: true;
    deduplicated: boolean;
    eventId: string;
  }
>;
