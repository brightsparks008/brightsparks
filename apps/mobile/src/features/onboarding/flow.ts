import { GRADE_LEVELS, type BaseGradeLevel } from "../../constants/grades";

export function normalizeOnboardingName(value: string | string[] | undefined) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value)) {
    return (value[0] ?? "").trim();
  }

  return "";
}

export function getValidOnboardingGrade(
  value: string | string[] | undefined,
  fallback?: BaseGradeLevel
) {
  const raw = Array.isArray(value) ? value[0] : value;

  if (GRADE_LEVELS.includes(raw as BaseGradeLevel)) {
    return raw as BaseGradeLevel;
  }

  return fallback ?? null;
}
