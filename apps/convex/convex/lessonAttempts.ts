import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStudentProfile } from "./lib/student";
import {
  assertNonNegativeWhole,
  assertValidAttemptWindow,
  computeLessonAttemptStatus,
  getLessonStatusRank
} from "./lib/lessonAttempts";
import { markLessonCompleted, recomputeAndSaveStudentSnapshot } from "./lib/studentProgress";

const lessonAttemptStatus = v.union(
  v.literal("read_only"),
  v.literal("some_correct"),
  v.literal("all_correct")
);

const questionResultValidator = v.object({
  questionId: v.string(),
  isCorrect: v.boolean()
});

export const submitLessonAttempt = mutation({
  args: {
    lessonId: v.id("lessons"),
    startedAt: v.number(),
    completedAt: v.number(),
    conceptViewMs: v.number(),
    questionResults: v.array(questionResultValidator)
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireStudentProfile(ctx);

    assertValidAttemptWindow(args.startedAt, args.completedAt);
    assertNonNegativeWhole(args.conceptViewMs, "Concept view time");

    const lesson = await ctx.db.get(args.lessonId);
    if (!lesson || !lesson.isPublished) {
      throw new ConvexError("Lesson is not available.");
    }

    if (profile.gradeLevel !== "ALL" && lesson.gradeLevel !== profile.gradeLevel) {
      throw new ConvexError("This lesson is not available for your grade.");
    }

    const content = (lesson.content ?? {}) as Record<string, unknown>;
    const practiceQuestions = Array.isArray(content.practiceQuestions)
      ? content.practiceQuestions
      : [];

    const validQuestionIdSet = new Set<string>();
    for (const rawQuestion of practiceQuestions) {
      if (!rawQuestion || typeof rawQuestion !== "object" || Array.isArray(rawQuestion)) {
        continue;
      }
      const questionId = (rawQuestion as Record<string, unknown>).id;
      if (typeof questionId === "string" && questionId.trim()) {
        validQuestionIdSet.add(questionId.trim());
      }
    }

    const seenQuestionIds = new Set<string>();
    const normalizedQuestionResults: Array<{ questionId: string; isCorrect: boolean }> = [];

    for (const result of args.questionResults) {
      const questionId = result.questionId.trim();
      if (!questionId) {
        throw new ConvexError("Question id is required.");
      }
      if (seenQuestionIds.has(questionId)) {
        throw new ConvexError("Duplicate question results are not allowed.");
      }
      if (validQuestionIdSet.size > 0 && !validQuestionIdSet.has(questionId)) {
        throw new ConvexError("Question result includes an invalid question id.");
      }

      seenQuestionIds.add(questionId);
      normalizedQuestionResults.push({ questionId, isCorrect: result.isCorrect });
    }

    const totalQuestionsAtAttempt = validQuestionIdSet.size;
    if (normalizedQuestionResults.length > totalQuestionsAtAttempt) {
      throw new ConvexError("Too many question results were submitted.");
    }

    const correctAnswers = normalizedQuestionResults.filter((result) => result.isCorrect).length;
    const status = computeLessonAttemptStatus({
      correctAnswers,
      totalQuestionsAtAttempt
    });

    const attemptId = await ctx.db.insert("lessonAttempts", {
      userId,
      lessonId: args.lessonId,
      topicId: lesson.topicId,
      startedAt: args.startedAt,
      completedAt: args.completedAt,
      conceptViewMs: args.conceptViewMs,
      questionResults: normalizedQuestionResults,
      totalQuestionsAtAttempt,
      correctAnswers,
      status
    });

    await markLessonCompleted(ctx, {
      userId,
      lessonId: args.lessonId,
      topicId: lesson.topicId,
      status,
      correctAnswers,
      totalQuestionsAtAttempt,
      completedAt: args.completedAt
    });
    await recomputeAndSaveStudentSnapshot(ctx, {
      userId,
      gradeLevel: profile.gradeLevel
    });

    return {
      attemptId,
      status,
      correctAnswers,
      totalQuestionsAtAttempt
    };
  }
});

export const getLessonAttemptSummaryForStudent = query({
  args: {
    lessonId: v.id("lessons")
  },
  handler: async (ctx, args) => {
    const { userId } = await requireStudentProfile(ctx);

    const attempts = await ctx.db
      .query("lessonAttempts")
      .withIndex("by_userId_lessonId", (q) => q.eq("userId", userId).eq("lessonId", args.lessonId))
      .collect();

    if (attempts.length === 0) {
      return {
        bestStatus: "read_only" as const,
        bestStatusOrNotStarted: "not_started" as const,
        attemptCount: 0,
        bestCorrectAnswers: 0,
        bestTotalQuestions: 0,
        lastCompletedAt: null
      };
    }

    const firstAttempt = attempts[0]!;

    const best = attempts.reduce((current, candidate) => {
      const currentRank = getLessonStatusRank(current.status);
      const candidateRank = getLessonStatusRank(candidate.status);

      if (candidateRank > currentRank) {
        return candidate;
      }
      if (candidateRank < currentRank) {
        return current;
      }

      if (candidate.correctAnswers > current.correctAnswers) {
        return candidate;
      }

      if (candidate.correctAnswers < current.correctAnswers) {
        return current;
      }

      return candidate.completedAt > current.completedAt ? candidate : current;
    }, firstAttempt);

    const lastCompletedAt = attempts.reduce((maxValue, attempt) => {
      return Math.max(maxValue, attempt.completedAt);
    }, firstAttempt.completedAt);

    return {
      bestStatus: best.status,
      bestStatusOrNotStarted: best.status,
      attemptCount: attempts.length,
      bestCorrectAnswers: best.correctAnswers,
      bestTotalQuestions: best.totalQuestionsAtAttempt,
      lastCompletedAt
    };
  }
});

export { lessonAttemptStatus };
