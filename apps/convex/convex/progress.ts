import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireStudentProfile } from "./lib/student";
import {
  markLessonStarted,
  markPuzzleSetStarted,
  recomputeAndSaveStudentSnapshot
} from "./lib/studentProgress";

export const markLessonStartedForStudent = mutation({
  args: {
    lessonId: v.id("lessons")
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireStudentProfile(ctx);

    const lesson = await ctx.db.get(args.lessonId);
    if (!lesson || !lesson.isPublished) {
      throw new ConvexError("Lesson is not available.");
    }
    if (profile.gradeLevel !== "ALL" && lesson.gradeLevel !== profile.gradeLevel) {
      throw new ConvexError("This lesson is not available for your grade.");
    }

    await markLessonStarted(ctx, {
      userId,
      lessonId: args.lessonId,
      topicId: lesson.topicId,
      startedAt: Date.now()
    });
    await recomputeAndSaveStudentSnapshot(ctx, {
      userId,
      gradeLevel: profile.gradeLevel
    });

    return { ok: true as const };
  }
});

export const markPuzzleSetStartedForStudent = mutation({
  args: {
    puzzleSetId: v.id("puzzleSets")
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireStudentProfile(ctx);

    const puzzleSet = await ctx.db.get(args.puzzleSetId);
    if (!puzzleSet || !puzzleSet.isPublished) {
      throw new ConvexError("Puzzle set is not available.");
    }
    if (profile.gradeLevel !== "ALL" && puzzleSet.gradeLevel !== profile.gradeLevel) {
      throw new ConvexError("This puzzle set is not available for your grade.");
    }

    await markPuzzleSetStarted(ctx, {
      userId,
      puzzleSetId: args.puzzleSetId,
      startedAt: Date.now()
    });
    await recomputeAndSaveStudentSnapshot(ctx, {
      userId,
      gradeLevel: profile.gradeLevel
    });

    return { ok: true as const };
  }
});
