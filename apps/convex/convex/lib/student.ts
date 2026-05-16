import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type StudentContext = MutationCtx | QueryCtx;

export async function requireStudentProfile(ctx: StudentContext) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError("You must be signed in.");
  }

  const profile = await ctx.db
    .query("studentProfiles")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();

  if (!profile) {
    throw new ConvexError("Complete onboarding to continue.");
  }

  return { userId, profile };
}

