import { ConvexError } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type AdminContext = MutationCtx | QueryCtx;

export async function requireAdmin(ctx: AdminContext) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError("You must be signed in.");
  }

  const admin = await ctx.db
    .query("admins")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .unique();

  if (!admin) {
    throw new ConvexError("You are not authorized to manage admin content.");
  }

  return { userId, admin };
}
