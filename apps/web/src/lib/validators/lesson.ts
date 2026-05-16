import { z } from "zod";
import {
  createDefaultLessonContent,
  type LessonContent
} from "@/types/lesson";

const workedExampleSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1, "Each example needs a prompt."),
  visual: z.string().optional(),
  steps: z
    .array(z.string().min(1, "Example steps cannot be empty."))
    .min(1, "Each example needs at least one step."),
  answer: z.string().min(1, "Each example needs a final answer.")
});

const practiceChoiceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1, "Choice text is required."),
  isCorrect: z.boolean()
});

const practiceQuestionSchema = z
  .object({
    id: z.string().min(1),
    prompt: z.string().min(1, "Each practice question needs a prompt."),
    visual: z.string().optional(),
    choices: z.array(practiceChoiceSchema).min(2, "Each question needs at least 2 choices.")
  })
  .refine((value) => value.choices.filter((choice) => choice.isCorrect).length === 1, {
    message: "Each practice question must have exactly one correct answer.",
    path: ["choices"]
  });

const lessonContentSchema = z.object({
  videoUrl: z.string().trim().min(1, "Video is required."),
  conceptTitle: z.string(),
  conceptBody: z.string(),
  examples: z.array(workedExampleSchema),
  practiceQuestions: z.array(practiceQuestionSchema)
});

const draftLessonContentSchema = z.object({
  videoUrl: z.string().optional(),
  conceptTitle: z.string(),
  conceptBody: z.string(),
  examples: z.array(
    z.object({
      id: z.string().min(1),
      prompt: z.string(),
      visual: z.string().optional(),
      steps: z.array(z.string()),
      answer: z.string()
    })
  ),
  practiceQuestions: z.array(
    z.object({
      id: z.string().min(1),
      prompt: z.string(),
      visual: z.string().optional(),
      choices: z.array(
        z.object({
          id: z.string().min(1),
          text: z.string(),
          isCorrect: z.boolean()
        })
      )
    })
  )
});

function normalizeLessonContent(content: z.output<typeof draftLessonContentSchema>): LessonContent {
  return {
    ...(content.videoUrl !== undefined ? { videoUrl: content.videoUrl } : {}),
    conceptTitle: content.conceptTitle,
    conceptBody: content.conceptBody,
    examples: content.examples.map((example) => ({
      id: example.id,
      prompt: example.prompt,
      ...(example.visual !== undefined ? { visual: example.visual } : {}),
      steps: example.steps,
      answer: example.answer
    })),
    practiceQuestions: content.practiceQuestions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      ...(question.visual !== undefined ? { visual: question.visual } : {}),
      choices: question.choices.map((choice) => ({
        id: choice.id,
        text: choice.text,
        isCorrect: choice.isCorrect
      }))
    }))
  };
}

export function validateLessonForPublish(content: LessonContent): string | null {
  const result = lessonContentSchema.safeParse(content);
  return result.success ? null : (result.error.issues[0]?.message ?? "Invalid lesson content.");
}

export function validateLessonDraft(content: LessonContent): string | null {
  const result = draftLessonContentSchema.safeParse(content);
  return result.success ? null : (result.error.issues[0]?.message ?? "Invalid lesson draft.");
}

export function coerceLessonContentFromStored(value: unknown): LessonContent {
  const base = createDefaultLessonContent();
  const result = draftLessonContentSchema.safeParse(value);
  return result.success ? normalizeLessonContent(result.data) : base;
}
