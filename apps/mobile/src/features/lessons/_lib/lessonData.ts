export type SafeLessonChoice = {
  id: string;
  text: string;
  isCorrect: boolean;
};

export type SafeLessonQuestion = {
  id: string;
  prompt: string;
  choices: SafeLessonChoice[];
};

export type SafeLessonExample = {
  id: string;
  prompt: string;
  steps: string[];
  answer: string;
};

export type SafeLessonContent = {
  videoUrl: string | null;
  conceptTitle: string;
  conceptBody: string;
  examples: SafeLessonExample[];
  practiceQuestions: SafeLessonQuestion[];
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function toId(value: unknown, fallback: string) {
  const parsed = toText(value);
  return parsed.length > 0 ? parsed : fallback;
}

function toVideoUrl(value: unknown) {
  const candidate = toText(value);
  if (!candidate) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? candidate : null;
  } catch {
    return null;
  }
}

export function toSafeLessonContent(value: unknown): SafeLessonContent {
  const content = isObject(value) ? value : {};

  const examples = Array.isArray(content.examples)
    ? content.examples
        .map((item, index) => {
          if (!isObject(item)) {
            return null;
          }

          const steps = Array.isArray(item.steps)
            ? item.steps
                .map((step) => toText(step))
                .filter((step) => step.length > 0)
            : [];

          return {
            id: toId(item.id, `example-${index + 1}`),
            prompt: toText(item.prompt),
            steps,
            answer: toText(item.answer)
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : [];

  const practiceQuestions = Array.isArray(content.practiceQuestions)
    ? content.practiceQuestions
        .map((item, index) => {
          if (!isObject(item)) {
            return null;
          }

          const choices = Array.isArray(item.choices)
            ? item.choices
                .map((choice, choiceIndex) => {
                  if (!isObject(choice)) {
                    return null;
                  }

                  const text = toText(choice.text);
                  if (!text) {
                    return null;
                  }

                  return {
                    id: toId(choice.id, `choice-${index + 1}-${choiceIndex + 1}`),
                    text,
                    isCorrect: Boolean(choice.isCorrect)
                  };
                })
                .filter((choice): choice is NonNullable<typeof choice> => choice !== null)
            : [];

          return {
            id: toId(item.id, `question-${index + 1}`),
            prompt: toText(item.prompt),
            choices
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : [];

  return {
    videoUrl: toVideoUrl(content.videoUrl),
    conceptTitle: toText(content.conceptTitle),
    conceptBody: toText(content.conceptBody),
    examples,
    practiceQuestions
  };
}
