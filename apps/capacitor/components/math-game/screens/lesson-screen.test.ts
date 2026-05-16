import type { LessonForPlay } from "@/lib/hybrid/types"
import { getInitialStep, getNextStep } from "@/components/math-game/screens/lesson-screen"

function createLesson(overrides?: Partial<LessonForPlay>): LessonForPlay {
  return {
    id: "lesson_1",
    title: "Counting Lesson",
    subject: "MATH",
    difficulty: "EASY",
    gradeLevel: "1",
    updatedAt: 100,
    level: {
      id: "level_1",
      name: "Level 1",
      levelOrder: 1,
      legacyGradeLevel: "1",
    },
    topic: {
      id: "topic_1",
      name: "Counting",
      subject: "MATH",
      color: "#ffffff",
      icon: "star",
    },
    content: {
      videoUrl: "/videos/test.mp4",
      conceptTitle: "Count up",
      conceptBody: "Count objects",
      examples: [
        {
          id: "ex_1",
          prompt: "2 + 2",
          steps: ["Count first group", "Count second group"],
          answer: "4",
        },
      ],
      practiceQuestions: [
        {
          id: "q_1",
          prompt: "How many stars?",
          choices: [
            { id: "c1", text: "2", isCorrect: false },
            { id: "c2", text: "3", isCorrect: true },
          ],
        },
      ],
    },
    questionCount: 1,
    exampleCount: 1,
    hasVideo: true,
    bestStatus: null,
    bestStatusOrNotStarted: "not_started",
    starCount: 0,
    attemptCount: 0,
    lastCompletedAt: null,
    isCompleted: false,
    isInProgress: false,
    ...overrides,
  }
}

describe("lesson-screen flow state machine", () => {
  test("required video stage starts first when lesson has video", () => {
    expect(getInitialStep(createLesson())).toBe("required_video")
  })

  test("no-video lesson starts at optional stage", () => {
    const lessonWithoutVideo = createLesson({
      hasVideo: false,
      content: {
        videoUrl: null,
        conceptTitle: "Count",
        conceptBody: "Body",
        examples: [{ id: "ex_1", prompt: "1 + 1", steps: ["1", "2"], answer: "2" }],
        practiceQuestions: [],
      },
    })
    expect(getInitialStep(lessonWithoutVideo)).toBe("optional_example")
  })

  test("required video continues to lesson details when examples or questions exist", () => {
    const lesson = createLesson()
    expect(getNextStep("required_video", lesson)).toBe("optional_example")
  })

  test("required video completes when no follow-up details exist", () => {
    const lesson = createLesson({
      content: {
        videoUrl: "/videos/test.mp4",
        conceptTitle: "",
        conceptBody: "",
        examples: [],
        practiceQuestions: [],
      },
      questionCount: 0,
      exampleCount: 0,
    })
    expect(getNextStep("required_video", lesson)).toBe("done")
  })

  test("optional example goes directly to done (question preview step removed)", () => {
    const lesson = createLesson()
    expect(getNextStep("optional_example", lesson)).toBe("done")
  })

  test("lesson with only practice questions shows the question card (no examples)", () => {
    const lesson = createLesson({
      hasVideo: false,
      content: {
        videoUrl: null,
        conceptTitle: "Count",
        conceptBody: "Body",
        examples: [],
        practiceQuestions: [{ id: "q_1", prompt: "One?", choices: [] }],
      },
    })
    expect(getInitialStep(lesson)).toBe("optional_example")
  })

})
