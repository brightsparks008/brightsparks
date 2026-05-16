import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type LegacyGradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6";

type DbCtx = QueryCtx | MutationCtx;

export async function getLevelOrThrow(ctx: DbCtx, levelId: Id<"levels">) {
  const level = await ctx.db.get(levelId);
  if (!level) {
    throw new ConvexError("Level not found.");
  }
  return level;
}

export async function resolveLegacyGradeLevelOrThrow(ctx: DbCtx, levelId: Id<"levels">) {
  const level = await getLevelOrThrow(ctx, levelId);
  return level.legacyGradeLevel as LegacyGradeLevel;
}

