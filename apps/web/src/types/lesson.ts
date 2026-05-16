export const LESSON_DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export const LESSON_GRADE_LEVELS = ["K", "1", "2", "3", "4", "5", "6"] as const;

export type LessonDifficulty = (typeof LESSON_DIFFICULTIES)[number];
export type LessonGradeLevel = (typeof LESSON_GRADE_LEVELS)[number];

export type WorkedExample = {
  id: string;
  prompt: string;
  visual?: string;
  steps: string[];
  answer: string;
};

export type PracticeChoice = {
  id: string;
  text: string;
  isCorrect: boolean;
};

export type PracticeQuestion = {
  id: string;
  prompt: string;
  visual?: string;
  choices: PracticeChoice[];
};

export type LessonContent = {
  videoUrl?: string | undefined;
  conceptTitle: string;
  conceptBody: string;
  examples: WorkedExample[];
  practiceQuestions: PracticeQuestion[];
};

export type LessonDraft = {
  title: string;
  topicId: string;
  difficulty: LessonDifficulty;
  gradeLevel: LessonGradeLevel;
  content: LessonContent;
};

function id(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultLessonContent(): LessonContent {
  return {
    videoUrl: "",
    conceptTitle: "",
    conceptBody: "",
    examples: [],
    practiceQuestions: []
  };
}

export function createDefaultWorkedExample(): WorkedExample {
  return {
    id: id("example"),
    prompt: "",
    visual: "",
    steps: [""],
    answer: ""
  };
}

export function createDefaultPracticeQuestion(): PracticeQuestion {
  return {
    id: id("question"),
    prompt: "",
    visual: "",
    choices: [
      { id: id("choice"), text: "test", isCorrect: true },
      { id: id("choice"), text: "", isCorrect: false }
    ]
  };
}
