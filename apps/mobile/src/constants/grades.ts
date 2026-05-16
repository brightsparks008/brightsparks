export const GRADE_LEVELS = ["K", "1", "2", "3", "4", "5", "6"] as const;

export const GRADE_FILTER_LEVELS = [...GRADE_LEVELS, "ALL"] as const;

export type BaseGradeLevel = (typeof GRADE_LEVELS)[number];
export type GradeLevel = (typeof GRADE_FILTER_LEVELS)[number];
