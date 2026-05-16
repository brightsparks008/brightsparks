export type Subject = "MATH" | "VALUES" | "SCIENCE" | "READING";

export const SUBJECT_LABELS: Record<Subject, string> = {
  MATH: "Math",
  VALUES: "Values",
  SCIENCE: "Science",
  READING: "Reading",
};

export const SUBJECTS: Subject[] = Object.keys(SUBJECT_LABELS) as Subject[];
