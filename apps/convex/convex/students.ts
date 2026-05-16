import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc, Id, TableNames } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { recomputeAndSaveStudentSnapshot } from "./lib/studentProgress";

const gradeLevel = v.union(
  v.literal("K"),
  v.literal("1"),
  v.literal("2"),
  v.literal("3"),
  v.literal("4"),
  v.literal("5"),
  v.literal("6"),
  v.literal("ALL")
);
const learnerCharacterId = v.union(v.literal("male"), v.literal("female"));

export const getCurrentStudentProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    return ctx.db
      .query("studentProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
  }
});

export const upsertCurrentStudentProfile = mutation({
  args: {
    gradeLevel,
    selectedLearningPathId: v.optional(v.id("learningPaths")),
    displayName: v.optional(v.string()),
    clearDisplayName: v.optional(v.boolean()),
    characterId: v.optional(learnerCharacterId),
    clearCharacterId: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("You must be signed in.");
    }

    const existing = await ctx.db
      .query("studentProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    const now = Date.now();
    const hasDisplayName = Object.prototype.hasOwnProperty.call(args, "displayName");
    const hasCharacterId = Object.prototype.hasOwnProperty.call(args, "characterId");
    const shouldClearDisplayName = args.clearDisplayName === true;
    const shouldClearCharacterId = args.clearCharacterId === true;

    if (hasDisplayName && shouldClearDisplayName) {
      throw new ConvexError("Choose either displayName or clearDisplayName, not both.");
    }
    if (hasCharacterId && shouldClearCharacterId) {
      throw new ConvexError("Choose either characterId or clearCharacterId, not both.");
    }

    if (!hasDisplayName && !shouldClearDisplayName && !hasCharacterId && !shouldClearCharacterId) {
      throw new ConvexError(
        "Provide displayName, characterId, clearDisplayName, or clearCharacterId.",
      );
    }

    let displayNameToSave: string | undefined;
    if (hasDisplayName) {
      const displayName = args.displayName?.trim();
      if (!displayName) {
        throw new ConvexError(
          "Display name cannot be empty. Use clearDisplayName: true to clear it."
        );
      }
      displayNameToSave = displayName;
    }

    if (existing) {
      await ctx.db.patch(existing._id, {
        gradeLevel: args.gradeLevel,
        ...(Object.prototype.hasOwnProperty.call(args, "selectedLearningPathId")
          ? { selectedLearningPathId: args.selectedLearningPathId }
          : {}),
        ...(displayNameToSave ? { displayName: displayNameToSave } : { displayName: undefined }),
        ...(hasCharacterId
          ? { characterId: args.characterId }
          : shouldClearCharacterId
            ? { characterId: undefined }
            : {}),
        updatedAt: now
      });

      await recomputeAndSaveStudentSnapshot(ctx, {
        userId,
        gradeLevel: args.gradeLevel
      });

      return { profileId: existing._id };
    }

    const profileId = await ctx.db.insert("studentProfiles", {
      userId,
      gradeLevel: args.gradeLevel,
      ...(Object.prototype.hasOwnProperty.call(args, "selectedLearningPathId")
        ? { selectedLearningPathId: args.selectedLearningPathId }
        : {}),
      ...(displayNameToSave ? { displayName: displayNameToSave } : {}),
      ...(hasCharacterId ? { characterId: args.characterId } : {}),
      createdAt: now,
      updatedAt: now
    });

    await recomputeAndSaveStudentSnapshot(ctx, {
      userId,
      gradeLevel: args.gradeLevel
    });

    return { profileId };
  }
});

export const bootstrapGuestDeviceProfile = mutation({
  args: {
    deviceId: v.string(),
    gradeLevel: v.optional(gradeLevel),
    selectedLearningPathId: v.optional(v.id("learningPaths")),
    displayName: v.optional(v.string()),
    characterId: v.optional(learnerCharacterId),
  },
  handler: async (ctx, args) => {
    const deviceId = args.deviceId.trim();
    if (!deviceId) {
      throw new ConvexError("Device id is required.");
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .unique();

    const nextGradeLevel = args.gradeLevel ?? existing?.gradeLevel ?? "ALL";
    const nextSelectedLearningPathId =
      args.selectedLearningPathId ?? existing?.selectedLearningPathId ?? undefined;
    const nextDisplayName =
      typeof args.displayName === "string" && args.displayName.trim().length > 0
        ? args.displayName.trim()
        : existing?.displayName;
    const nextCharacterId = args.characterId ?? existing?.characterId ?? undefined;

    if (existing) {
      await ctx.db.patch(existing._id, {
        gradeLevel: nextGradeLevel,
        ...(nextSelectedLearningPathId ? { selectedLearningPathId: nextSelectedLearningPathId } : {}),
        ...(nextDisplayName ? { displayName: nextDisplayName } : {}),
        ...(nextCharacterId ? { characterId: nextCharacterId } : {}),
        updatedAt: now
      });

      return {
        profileId: existing._id,
        deviceId,
        gradeLevel: nextGradeLevel,
        selectedLearningPathId: nextSelectedLearningPathId ?? null,
        displayName: nextDisplayName ?? null,
        characterId: nextCharacterId ?? null,
      };
    }

    const profileId = await ctx.db.insert("guestDeviceProfiles", {
      deviceId,
      gradeLevel: nextGradeLevel,
      ...(nextSelectedLearningPathId ? { selectedLearningPathId: nextSelectedLearningPathId } : {}),
      ...(nextDisplayName ? { displayName: nextDisplayName } : {}),
      ...(nextCharacterId ? { characterId: nextCharacterId } : {}),
      createdAt: now,
      updatedAt: now
    });

    return {
      profileId,
      deviceId,
      gradeLevel: nextGradeLevel,
      selectedLearningPathId: nextSelectedLearningPathId ?? null,
      displayName: nextDisplayName ?? null,
      characterId: nextCharacterId ?? null,
    };
  }
});

export const getLearnerProfile = query({
  args: {
    deviceId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);

    if (userId) {
      const profile = await ctx.db
        .query("studentProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique();
      return {
        displayName: profile?.displayName?.trim() || null,
        characterId: profile?.characterId ?? null,
      };
    }

    const deviceId = args.deviceId?.trim();
    if (!deviceId) {
      return { displayName: null, characterId: null };
    }

    const profile = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .unique();

    return {
      displayName: profile?.displayName?.trim() || null,
      characterId: profile?.characterId ?? null,
    };
  },
});

export const updateLearnerProfile = mutation({
  args: {
    deviceId: v.optional(v.string()),
    displayName: v.optional(v.string()),
    clearDisplayName: v.optional(v.boolean()),
    characterId: v.optional(learnerCharacterId),
    clearCharacterId: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const hasDisplayName = Object.prototype.hasOwnProperty.call(args, "displayName");
    const hasCharacterId = Object.prototype.hasOwnProperty.call(args, "characterId");
    const shouldClearDisplayName = args.clearDisplayName === true;
    const shouldClearCharacterId = args.clearCharacterId === true;

    if (hasDisplayName && shouldClearDisplayName) {
      throw new ConvexError("Choose either displayName or clearDisplayName, not both.");
    }
    if (hasCharacterId && shouldClearCharacterId) {
      throw new ConvexError("Choose either characterId or clearCharacterId, not both.");
    }
    if (!hasDisplayName && !shouldClearDisplayName && !hasCharacterId && !shouldClearCharacterId) {
      throw new ConvexError(
        "Provide displayName, characterId, clearDisplayName, or clearCharacterId.",
      );
    }

    const now = Date.now();
    const displayName = typeof args.displayName === "string" ? args.displayName.trim() : "";
    const displayNamePatch =
      hasDisplayName
        ? { displayName: displayName || undefined }
        : shouldClearDisplayName
          ? { displayName: undefined }
          : {};
    const displayNameInsertPatch = hasDisplayName && displayName ? { displayName } : {};
    const characterPatch =
      hasCharacterId
        ? { characterId: args.characterId }
        : shouldClearCharacterId
          ? { characterId: undefined }
          : {};
    const characterInsertPatch =
      hasCharacterId && args.characterId !== undefined ? { characterId: args.characterId } : {};

    const userId = await getAuthUserId(ctx);
    if (userId) {
      const existing = await ctx.db
        .query("studentProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique();

      if (existing) {
        await ctx.db.patch(existing._id, {
          ...displayNamePatch,
          ...characterPatch,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("studentProfiles", {
          userId,
          gradeLevel: "ALL",
          ...displayNameInsertPatch,
          ...characterInsertPatch,
          createdAt: now,
          updatedAt: now,
        });
      }

      const updated = await ctx.db
        .query("studentProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique();
      return {
        mode: "signed_in" as const,
        displayName: updated?.displayName?.trim() || null,
        characterId: updated?.characterId ?? null,
      };
    }

    const deviceId = args.deviceId?.trim();
    if (!deviceId) {
      throw new ConvexError("Device id is required for guest learners.");
    }
    const existing = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        ...displayNamePatch,
        ...characterPatch,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("guestDeviceProfiles", {
        deviceId,
        gradeLevel: "ALL",
        ...displayNameInsertPatch,
        ...characterInsertPatch,
        createdAt: now,
        updatedAt: now,
      });
    }

    const updated = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .unique();
    return {
      mode: "guest" as const,
      displayName: updated?.displayName?.trim() || null,
      characterId: updated?.characterId ?? null,
    };
  },
});

export const getCurrentAuthAccountSummary = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const [user, profile] = await Promise.all([
      ctx.db.get(userId),
      ctx.db
        .query("studentProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique()
    ]);

    const rawUser = (user ?? null) as
      | {
          email?: string;
          name?: string;
          image?: string;
        }
      | null;

    const normalizedName =
      typeof rawUser?.name === "string" && rawUser.name.trim().length > 0
        ? rawUser.name.trim()
        : null;
    const normalizedEmail =
      typeof rawUser?.email === "string" && rawUser.email.trim().length > 0
        ? rawUser.email.trim().toLowerCase()
        : null;
    const normalizedAvatar =
      typeof rawUser?.image === "string" && rawUser.image.trim().length > 0
        ? rawUser.image.trim()
        : null;

    return {
      userId,
      name: normalizedName,
      email: normalizedEmail,
      avatarUrl: normalizedAvatar,
      displayName: profile?.displayName?.trim() || null,
      characterId: profile?.characterId ?? null,
    };
  }
});

export const resetLearnerProgressForDevelopment = mutation({
  args: {
    deviceId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const deviceId = args.deviceId?.trim() ?? "";

    if (!userId && !deviceId) {
      throw new ConvexError("Device id is required for guest learners.");
    }

    const deleted = {
      signedIn: {
        attempts: 0,
        lessonAttempts: 0,
        lessonProgress: 0,
        puzzleSetProgress: 0,
        levelProgress: 0,
        userPathProgress: 0,
        userTopicProgress: 0,
        puzzlePointEarnings: 0,
        userOwnedShopItems: 0,
        userPointSpendTransactions: 0,
        studentProgressSnapshots: 0,
      },
      guestDevice: {
        guestPathProgress: 0,
        guestTopicProgress: 0,
        guestPuzzleSetProgress: 0,
        guestLevelProgress: 0,
        guestLessonProgress: 0,
        guestPuzzlePointEarnings: 0,
        guestOwnedShopItems: 0,
        guestPointSpendTransactions: 0,
        guestProgressEvents: 0,
        guestProgressMigrations: 0,
      },
    };

    if (userId) {
      const [
        attempts,
        lessonAttempts,
        lessonProgress,
        puzzleSetProgress,
        levelProgress,
        userPathProgress,
        userTopicProgress,
        puzzlePointEarnings,
        userOwnedShopItems,
        userPointSpendTransactions,
        studentProgressSnapshots,
        studentProfile,
      ] = await Promise.all([
        ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("lessonAttempts").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("levelProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userPathProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userTopicProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("puzzlePointEarnings").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userOwnedShopItems").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db
          .query("userPointSpendTransactions")
          .withIndex("by_userId", (q) => q.eq("userId", userId))
          .collect(),
        ctx.db
          .query("studentProgressSnapshots")
          .withIndex("by_userId", (q) => q.eq("userId", userId))
          .collect(),
        ctx.db.query("studentProfiles").withIndex("by_userId", (q) => q.eq("userId", userId)).unique(),
      ]);

      deleted.signedIn.attempts = await deleteRows(ctx, attempts);
      deleted.signedIn.lessonAttempts = await deleteRows(ctx, lessonAttempts);
      deleted.signedIn.lessonProgress = await deleteRows(ctx, lessonProgress);
      deleted.signedIn.puzzleSetProgress = await deleteRows(ctx, puzzleSetProgress);
      deleted.signedIn.levelProgress = await deleteRows(ctx, levelProgress);
      deleted.signedIn.userPathProgress = await deleteRows(ctx, userPathProgress);
      deleted.signedIn.userTopicProgress = await deleteRows(ctx, userTopicProgress);
      deleted.signedIn.puzzlePointEarnings = await deleteRows(ctx, puzzlePointEarnings);
      deleted.signedIn.userOwnedShopItems = await deleteRows(ctx, userOwnedShopItems);
      deleted.signedIn.userPointSpendTransactions = await deleteRows(ctx, userPointSpendTransactions);
      deleted.signedIn.studentProgressSnapshots = await deleteRows(ctx, studentProgressSnapshots);

      if (studentProfile) {
        await recomputeAndSaveStudentSnapshot(ctx, {
          userId,
          gradeLevel: studentProfile.gradeLevel,
        });
      }
    }

    if (deviceId) {
      const [
        guestPathProgress,
        guestTopicProgress,
        guestPuzzleSetProgress,
        guestLevelProgress,
        guestLessonProgress,
        guestPuzzlePointEarnings,
        guestOwnedShopItems,
        guestPointSpendTransactions,
        guestProgressEvents,
        guestProgressMigrations,
      ] = await Promise.all([
        ctx.db.query("guestPathProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("guestTopicProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db
          .query("guestPuzzleSetProgress")
          .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
          .collect(),
        ctx.db.query("guestLevelProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("guestLessonProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db
          .query("guestPuzzlePointEarnings")
          .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
          .collect(),
        ctx.db
          .query("guestOwnedShopItems")
          .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
          .collect(),
        ctx.db
          .query("guestPointSpendTransactions")
          .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
          .collect(),
        ctx.db.query("guestProgressEvents").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db
          .query("guestProgressMigrations")
          .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
          .collect(),
      ]);

      deleted.guestDevice.guestPathProgress = await deleteRows(ctx, guestPathProgress);
      deleted.guestDevice.guestTopicProgress = await deleteRows(ctx, guestTopicProgress);
      deleted.guestDevice.guestPuzzleSetProgress = await deleteRows(ctx, guestPuzzleSetProgress);
      deleted.guestDevice.guestLevelProgress = await deleteRows(ctx, guestLevelProgress);
      deleted.guestDevice.guestLessonProgress = await deleteRows(ctx, guestLessonProgress);
      deleted.guestDevice.guestPuzzlePointEarnings = await deleteRows(ctx, guestPuzzlePointEarnings);
      deleted.guestDevice.guestOwnedShopItems = await deleteRows(ctx, guestOwnedShopItems);
      deleted.guestDevice.guestPointSpendTransactions = await deleteRows(ctx, guestPointSpendTransactions);
      deleted.guestDevice.guestProgressEvents = await deleteRows(ctx, guestProgressEvents);
      deleted.guestDevice.guestProgressMigrations = await deleteRows(ctx, guestProgressMigrations);
    }

    const totalDeleted =
      Object.values(deleted.signedIn).reduce((sum, count) => sum + count, 0) +
      Object.values(deleted.guestDevice).reduce((sum, count) => sum + count, 0);

    return {
      clearedSignedIn: Boolean(userId),
      clearedGuestDevice: deviceId.length > 0,
      deleted,
      totalDeleted,
      resetAt: Date.now(),
    };
  },
});

export const setLearnerSelectedPath = mutation({
  args: {
    pathId: v.id("learningPaths"),
    deviceId: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const now = Date.now();

    if (userId) {
      const profile = await ctx.db
        .query("studentProfiles")
        .withIndex("by_userId", (q) => q.eq("userId", userId))
        .unique();
      if (!profile) {
        throw new ConvexError("Student profile not found.");
      }
      await ctx.db.patch(profile._id, {
        selectedLearningPathId: args.pathId,
        updatedAt: now
      });
      return { mode: "signed_in" as const, selectedLearningPathId: args.pathId };
    }

    const deviceId = args.deviceId?.trim();
    if (!deviceId) {
      throw new ConvexError("Device id is required for guest learners.");
    }

    const profile = await ctx.db
      .query("guestDeviceProfiles")
      .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
      .unique();
    if (!profile) {
      throw new ConvexError("Guest profile not found for device.");
    }

    await ctx.db.patch(profile._id, {
      selectedLearningPathId: args.pathId,
      updatedAt: now
    });
    return { mode: "guest" as const, selectedLearningPathId: args.pathId };
  }
});

export const mergeGuestProgressIntoCurrentUser = mutation({
  args: {
    deviceId: v.string()
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("You must be signed in.");
    }

    const deviceId = args.deviceId.trim();
    if (!deviceId) {
      throw new ConvexError("Device id is required.");
    }

    const now = Date.now();
    const existingMigration = await ctx.db
      .query("guestProgressMigrations")
      .withIndex("by_deviceId_userId", (q) => q.eq("deviceId", deviceId).eq("userId", userId))
      .unique();

    if (existingMigration?.status === "completed") {
      return {
        mergedPaths: existingMigration.mergedPathCount,
        mergedTopics: existingMigration.mergedTopicCount,
        mergedPuzzleSets: existingMigration.mergedPuzzleSetCount,
        skipped: existingMigration.skippedCount,
        errors: existingMigration.errorCount,
        deduplicated: true as const
      };
    }

    const [
      studentProfile,
      guestProfile,
      levels,
      puzzleSets,
      lessons,
      guestPathRows,
      userPathRows,
      guestTopicRows,
      userTopicRows,
      guestSetRows,
      userSetRows,
      guestLevelRows,
      userLevelRows,
      guestLessonRows,
      userLessonRows,
      guestPointRows,
      userPointRows,
      guestOwnedItemRows,
      userOwnedItemRows,
      guestSpendRows,
      userSpendRows,
    ] =
      await Promise.all([
        ctx.db
          .query("studentProfiles")
          .withIndex("by_userId", (q) => q.eq("userId", userId))
          .unique(),
        ctx.db
          .query("guestDeviceProfiles")
          .withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId))
          .unique(),
        ctx.db.query("levels").collect(),
        ctx.db.query("puzzleSets").collect(),
        ctx.db.query("lessons").collect(),
        ctx.db.query("guestPathProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("userPathProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestTopicProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("userTopicProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestPuzzleSetProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("puzzleSetProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestLevelProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("levelProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestLessonProgress").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("lessonProgress").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestPuzzlePointEarnings").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("puzzlePointEarnings").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestOwnedShopItems").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("userOwnedShopItems").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("guestPointSpendTransactions").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
        ctx.db.query("userPointSpendTransactions").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ]);

    const levelOrderByPath = buildLevelOrderMap(levels);
    const levelById = new Map(levels.map((row) => [row._id, row] as const));
    const progressSummary = buildMergeProgressSummaries({
      levels,
      puzzleSets,
      lessons,
      guestLevelRows,
      userLevelRows,
      guestSetRows,
      userSetRows,
      guestLessonRows,
      userLessonRows,
    });
    const userPathByPathId = new Map(userPathRows.map((row) => [row.pathId, row] as const));
    const userTopicByTopicId = new Map(userTopicRows.map((row) => [row.topicId, row] as const));
    const userSetBySetId = new Map(userSetRows.map((row) => [row.puzzleSetId, row] as const));
    const userLevelByLevelId = new Map(userLevelRows.map((row) => [row.levelId, row] as const));
    const userLessonByLessonId = new Map(userLessonRows.map((row) => [row.lessonId, row] as const));
    const userPointByPuzzleId = new Map(userPointRows.map((row) => [row.puzzleId, row] as const));

    let mergedPaths = 0;
    let mergedTopics = 0;
    let mergedPuzzleSets = 0;
    let skipped = 0;
    let errors = 0;

    for (const guestPath of guestPathRows) {
      try {
        const existing = userPathByPathId.get(guestPath.pathId);
        const preferredLevelId = choosePreferredMergeLevelId({
          pathId: guestPath.pathId,
          guestLevelId: guestPath.currentLevelId,
          ...(existing ? { userLevelId: existing.currentLevelId } : {}),
          progressSummary,
          levelOrderByPath,
          levelById,
        });
        if (!existing) {
          const insertedId = await ctx.db.insert("userPathProgress", {
            userId,
            pathId: guestPath.pathId,
            currentLevelId: preferredLevelId,
            isActive: guestPath.isActive,
            startedAt: guestPath.startedAt,
            updatedAt: Math.max(guestPath.updatedAt, now)
          });
          userPathByPathId.set(guestPath.pathId, {
            ...guestPath,
            _id: insertedId,
            _creationTime: now,
            userId
          } as Doc<"userPathProgress">);
          mergedPaths += 1;
          continue;
        }

        const nextStartedAt = Math.min(existing.startedAt, guestPath.startedAt);
        const nextUpdatedAt = Math.max(existing.updatedAt, guestPath.updatedAt, now);
        const nextIsActive = existing.isActive || guestPath.isActive;
        const changed =
          preferredLevelId !== existing.currentLevelId ||
          nextStartedAt !== existing.startedAt ||
          nextUpdatedAt !== existing.updatedAt ||
          nextIsActive !== existing.isActive;

        if (!changed) {
          skipped += 1;
          continue;
        }

        await ctx.db.patch(existing._id, {
          currentLevelId: preferredLevelId,
          startedAt: nextStartedAt,
          isActive: nextIsActive,
          updatedAt: nextUpdatedAt
        });
        mergedPaths += 1;
      } catch {
        errors += 1;
      }
    }

    for (const guestTopic of guestTopicRows) {
      try {
        const existing = userTopicByTopicId.get(guestTopic.topicId);
        if (!existing) {
          const insertedId = await ctx.db.insert("userTopicProgress", {
            userId,
            topicId: guestTopic.topicId,
            starsEarned: guestTopic.starsEarned,
            isUnlocked: guestTopic.isUnlocked,
            isCompleted: guestTopic.isCompleted,
            ...(guestTopic.lastPlayedAt ? { lastPlayedAt: guestTopic.lastPlayedAt } : {}),
            createdAt: guestTopic.createdAt,
            updatedAt: Math.max(guestTopic.updatedAt, now)
          });
          userTopicByTopicId.set(guestTopic.topicId, {
            ...guestTopic,
            _id: insertedId,
            _creationTime: now,
            userId
          } as Doc<"userTopicProgress">);
          mergedTopics += 1;
          continue;
        }

        const nextStars = Math.max(existing.starsEarned, guestTopic.starsEarned);
        const nextIsCompleted = existing.isCompleted || guestTopic.isCompleted;
        const nextIsUnlocked = existing.isUnlocked || guestTopic.isUnlocked;
        const nextLastPlayedAt = Math.max(existing.lastPlayedAt ?? 0, guestTopic.lastPlayedAt ?? 0) || undefined;
        const nextUpdatedAt = Math.max(existing.updatedAt, guestTopic.updatedAt, now);
        const changed =
          nextStars !== existing.starsEarned ||
          nextIsCompleted !== existing.isCompleted ||
          nextIsUnlocked !== existing.isUnlocked ||
          (nextLastPlayedAt ?? null) !== (existing.lastPlayedAt ?? null) ||
          nextUpdatedAt !== existing.updatedAt;

        if (!changed) {
          skipped += 1;
          continue;
        }

        await ctx.db.patch(existing._id, {
          starsEarned: nextStars,
          isCompleted: nextIsCompleted,
          isUnlocked: nextIsUnlocked,
          ...(nextLastPlayedAt ? { lastPlayedAt: nextLastPlayedAt } : { lastPlayedAt: undefined }),
          updatedAt: nextUpdatedAt
        });
        mergedTopics += 1;
      } catch {
        errors += 1;
      }
    }

    for (const guestSet of guestSetRows) {
      try {
        const existing = userSetBySetId.get(guestSet.puzzleSetId);
        if (!existing) {
          const insertedId = await ctx.db.insert("puzzleSetProgress", {
            userId,
            puzzleSetId: guestSet.puzzleSetId,
            state: guestSet.state,
            bestScore: guestSet.bestScore,
            ...(guestSet.bestPerformanceTier ? { bestPerformanceTier: guestSet.bestPerformanceTier } : {}),
            starCount: guestSet.starCount,
            attemptCount: guestSet.attemptCount,
            lastStartedAt: guestSet.lastStartedAt,
            ...(guestSet.lastCompletedAt ? { lastCompletedAt: guestSet.lastCompletedAt } : {}),
            updatedAt: Math.max(guestSet.updatedAt, now)
          });
          userSetBySetId.set(guestSet.puzzleSetId, {
            ...guestSet,
            _id: insertedId,
            _creationTime: now,
            userId
          } as Doc<"puzzleSetProgress">);
          mergedPuzzleSets += 1;
          continue;
        }

        const nextState = getHigherProgressState(existing.state, guestSet.state);
        const nextBestScore = Math.max(existing.bestScore, guestSet.bestScore);
        const nextTier = getHigherPerformanceTier(existing.bestPerformanceTier, guestSet.bestPerformanceTier);
        const nextStars = Math.max(existing.starCount, guestSet.starCount);
        const nextAttempts = Math.max(existing.attemptCount, guestSet.attemptCount);
        const nextLastStartedAt = Math.max(existing.lastStartedAt, guestSet.lastStartedAt);
        const nextLastCompletedAt =
          Math.max(existing.lastCompletedAt ?? 0, guestSet.lastCompletedAt ?? 0) || undefined;
        const nextUpdatedAt = Math.max(existing.updatedAt, guestSet.updatedAt, now);
        const changed =
          nextState !== existing.state ||
          nextBestScore !== existing.bestScore ||
          (nextTier ?? null) !== (existing.bestPerformanceTier ?? null) ||
          nextStars !== existing.starCount ||
          nextAttempts !== existing.attemptCount ||
          nextLastStartedAt !== existing.lastStartedAt ||
          (nextLastCompletedAt ?? null) !== (existing.lastCompletedAt ?? null) ||
          nextUpdatedAt !== existing.updatedAt;

        if (!changed) {
          skipped += 1;
          continue;
        }

        await ctx.db.patch(existing._id, {
          state: nextState,
          bestScore: nextBestScore,
          ...(nextTier ? { bestPerformanceTier: nextTier } : { bestPerformanceTier: undefined }),
          starCount: nextStars,
          attemptCount: nextAttempts,
          lastStartedAt: nextLastStartedAt,
          ...(nextLastCompletedAt ? { lastCompletedAt: nextLastCompletedAt } : { lastCompletedAt: undefined }),
          updatedAt: nextUpdatedAt
        });
        mergedPuzzleSets += 1;
      } catch {
        errors += 1;
      }
    }

    for (const guestLesson of guestLessonRows) {
      try {
        const existing = userLessonByLessonId.get(guestLesson.lessonId);
        if (!existing) {
          const insertedId = await ctx.db.insert("lessonProgress", {
            userId,
            lessonId: guestLesson.lessonId,
            topicId: guestLesson.topicId,
            state: guestLesson.state,
            ...(guestLesson.bestStatus ? { bestStatus: guestLesson.bestStatus } : {}),
            bestCorrectAnswers: guestLesson.bestCorrectAnswers,
            bestTotalQuestions: guestLesson.bestTotalQuestions,
            starCount: guestLesson.starCount,
            attemptCount: guestLesson.attemptCount,
            lastStartedAt: guestLesson.lastStartedAt,
            ...(guestLesson.lastCompletedAt ? { lastCompletedAt: guestLesson.lastCompletedAt } : {}),
            updatedAt: Math.max(guestLesson.updatedAt, now),
          });
          userLessonByLessonId.set(guestLesson.lessonId, {
            ...guestLesson,
            _id: insertedId,
            _creationTime: now,
            userId,
          } as Doc<"lessonProgress">);
          continue;
        }

        const nextState = getHigherProgressState(existing.state, guestLesson.state);
        const nextStatus = getHigherLessonStatus(existing.bestStatus, guestLesson.bestStatus);
        const nextBestCorrectAnswers = Math.max(existing.bestCorrectAnswers, guestLesson.bestCorrectAnswers);
        const nextBestTotalQuestions = Math.max(existing.bestTotalQuestions, guestLesson.bestTotalQuestions);
        const nextStarCount = Math.max(existing.starCount, guestLesson.starCount);
        const nextAttemptCount = Math.max(existing.attemptCount, guestLesson.attemptCount);
        const nextLastStartedAt = Math.max(existing.lastStartedAt, guestLesson.lastStartedAt);
        const nextLastCompletedAt =
          Math.max(existing.lastCompletedAt ?? 0, guestLesson.lastCompletedAt ?? 0) || undefined;
        const nextUpdatedAt = Math.max(existing.updatedAt, guestLesson.updatedAt, now);
        const changed =
          nextState !== existing.state ||
          (nextStatus ?? null) !== (existing.bestStatus ?? null) ||
          nextBestCorrectAnswers !== existing.bestCorrectAnswers ||
          nextBestTotalQuestions !== existing.bestTotalQuestions ||
          nextStarCount !== existing.starCount ||
          nextAttemptCount !== existing.attemptCount ||
          nextLastStartedAt !== existing.lastStartedAt ||
          (nextLastCompletedAt ?? null) !== (existing.lastCompletedAt ?? null) ||
          nextUpdatedAt !== existing.updatedAt;

        if (!changed) {
          skipped += 1;
          continue;
        }

        await ctx.db.patch(existing._id, {
          state: nextState,
          ...(nextStatus ? { bestStatus: nextStatus } : { bestStatus: undefined }),
          bestCorrectAnswers: nextBestCorrectAnswers,
          bestTotalQuestions: nextBestTotalQuestions,
          starCount: nextStarCount,
          attemptCount: nextAttemptCount,
          lastStartedAt: nextLastStartedAt,
          ...(nextLastCompletedAt ? { lastCompletedAt: nextLastCompletedAt } : { lastCompletedAt: undefined }),
          updatedAt: nextUpdatedAt,
        });
      } catch {
        errors += 1;
      }
    }

    for (const guestLevel of guestLevelRows) {
      try {
        const existing = userLevelByLevelId.get(guestLevel.levelId);
        if (!existing) {
          const insertedId = await ctx.db.insert("levelProgress", {
            userId,
            levelId: guestLevel.levelId,
            bestStarsEarned: guestLevel.bestStarsEarned,
            lastStarsEarned: guestLevel.lastStarsEarned,
            lastCompletedAt: guestLevel.lastCompletedAt,
            updatedAt: Math.max(guestLevel.updatedAt, now),
          });
          userLevelByLevelId.set(guestLevel.levelId, {
            ...guestLevel,
            _id: insertedId,
            _creationTime: now,
            userId,
          } as Doc<"levelProgress">);
          continue;
        }

        const nextBest = Math.max(existing.bestStarsEarned, guestLevel.bestStarsEarned);
        const nextLastCompletedAt = Math.max(existing.lastCompletedAt, guestLevel.lastCompletedAt);
        const nextLast =
          nextLastCompletedAt === guestLevel.lastCompletedAt ? guestLevel.lastStarsEarned : existing.lastStarsEarned;
        const nextUpdatedAt = Math.max(existing.updatedAt, guestLevel.updatedAt, now);
        const changed =
          nextBest !== existing.bestStarsEarned ||
          nextLast !== existing.lastStarsEarned ||
          nextLastCompletedAt !== existing.lastCompletedAt ||
          nextUpdatedAt !== existing.updatedAt;

        if (!changed) {
          skipped += 1;
          continue;
        }

        await ctx.db.patch(existing._id, {
          bestStarsEarned: nextBest,
          lastStarsEarned: nextLast,
          lastCompletedAt: nextLastCompletedAt,
          updatedAt: nextUpdatedAt,
        });
      } catch {
        errors += 1;
      }
    }

    for (const guestPoint of guestPointRows) {
      try {
        const existing = userPointByPuzzleId.get(guestPoint.puzzleId);
        if (existing) {
          skipped += 1;
          continue;
        }

        const insertedId = await ctx.db.insert("puzzlePointEarnings", {
          userId,
          puzzleId: guestPoint.puzzleId,
          points: guestPoint.points,
          createdAt: guestPoint.createdAt,
        });
        userPointByPuzzleId.set(guestPoint.puzzleId, {
          ...guestPoint,
          _id: insertedId,
          _creationTime: now,
          userId,
        } as Doc<"puzzlePointEarnings">);
      } catch {
        errors += 1;
      }
    }

    const userOwnedByShopItemId = new Map(userOwnedItemRows.map((r) => [r.shopItemId, r] as const));

    for (const guestOwned of guestOwnedItemRows) {
      try {
        if (userOwnedByShopItemId.has(guestOwned.shopItemId)) {
          skipped += 1;
          continue;
        }
        const insertedId = await ctx.db.insert("userOwnedShopItems", {
          userId,
          shopItemId: guestOwned.shopItemId,
          purchasedAt: guestOwned.purchasedAt,
        });
        userOwnedByShopItemId.set(guestOwned.shopItemId, {
          _id: insertedId,
          _creationTime: now,
          userId,
          shopItemId: guestOwned.shopItemId,
          purchasedAt: guestOwned.purchasedAt,
        });
      } catch {
        errors += 1;
      }
    }

    const userSpentShopItemIds = new Set(userSpendRows.map((r) => r.shopItemId));

    for (const guestSpend of guestSpendRows) {
      try {
        if (userSpentShopItemIds.has(guestSpend.shopItemId)) {
          skipped += 1;
          continue;
        }
        await ctx.db.insert("userPointSpendTransactions", {
          userId,
          shopItemId: guestSpend.shopItemId,
          pointsSpent: guestSpend.pointsSpent,
          createdAt: guestSpend.createdAt,
        });
        userSpentShopItemIds.add(guestSpend.shopItemId);
      } catch {
        errors += 1;
      }
    }

    if (studentProfile && !studentProfile.selectedLearningPathId && guestProfile?.selectedLearningPathId) {
      await ctx.db.patch(studentProfile._id, {
        selectedLearningPathId: guestProfile.selectedLearningPathId,
        updatedAt: now
      });
      mergedPaths += 1;
    }

    if (
      studentProfile &&
      guestProfile &&
      (!studentProfile.displayName && guestProfile.displayName || !studentProfile.characterId && guestProfile.characterId)
    ) {
      await ctx.db.patch(studentProfile._id, {
        ...(studentProfile.displayName ? {} : guestProfile.displayName ? { displayName: guestProfile.displayName } : {}),
        ...(studentProfile.characterId ? {} : guestProfile.characterId ? { characterId: guestProfile.characterId } : {}),
        updatedAt: now,
      });
    }

    if (studentProfile) {
      await recomputeAndSaveStudentSnapshot(ctx, {
        userId,
        gradeLevel: studentProfile.gradeLevel
      });
    }

    const payload = {
      deviceId,
      userId,
      status: "completed" as const,
      mergedPathCount: mergedPaths,
      mergedTopicCount: mergedTopics,
      mergedPuzzleSetCount: mergedPuzzleSets,
      skippedCount: skipped,
      errorCount: errors,
      ...(errors > 0 ? { lastError: "Some progress rows could not be merged." } : {}),
      lastAttemptAt: now,
      completedAt: now,
      updatedAt: now
    };

    if (existingMigration) {
      await ctx.db.patch(existingMigration._id, payload);
    } else {
      await ctx.db.insert("guestProgressMigrations", {
        ...payload,
        createdAt: now
      });
    }

    return {
      mergedPaths,
      mergedTopics,
      mergedPuzzleSets,
      skipped,
      errors,
      deduplicated: false as const
    };
  }
});

type MergeSide = "guest" | "user";

type PathProgressSummary = {
  score: number;
  completedLevelCount: number;
  completedPuzzleSetCount: number;
  completedLessonCount: number;
  highestCompletedLevelOrder: number;
  highestCompletedLevelId: Id<"levels"> | null;
};

function createEmptyPathProgressSummary(): PathProgressSummary {
  return {
    score: 0,
    completedLevelCount: 0,
    completedPuzzleSetCount: 0,
    completedLessonCount: 0,
    highestCompletedLevelOrder: -1,
    highestCompletedLevelId: null,
  };
}

function getPathSummary(
  summaries: Map<MergeSide, Map<Id<"learningPaths">, PathProgressSummary>>,
  side: MergeSide,
  pathId: Id<"learningPaths">
) {
  let sideSummaries = summaries.get(side);
  if (!sideSummaries) {
    sideSummaries = new Map();
    summaries.set(side, sideSummaries);
  }

  let summary = sideSummaries.get(pathId);
  if (!summary) {
    summary = createEmptyPathProgressSummary();
    sideSummaries.set(pathId, summary);
  }

  return summary;
}

function buildMergeProgressSummaries({
  levels,
  puzzleSets,
  lessons,
  guestLevelRows,
  userLevelRows,
  guestSetRows,
  userSetRows,
  guestLessonRows,
  userLessonRows,
}: {
  levels: Doc<"levels">[];
  puzzleSets: Doc<"puzzleSets">[];
  lessons: Doc<"lessons">[];
  guestLevelRows: Doc<"guestLevelProgress">[];
  userLevelRows: Doc<"levelProgress">[];
  guestSetRows: Doc<"guestPuzzleSetProgress">[];
  userSetRows: Doc<"puzzleSetProgress">[];
  guestLessonRows: Doc<"guestLessonProgress">[];
  userLessonRows: Doc<"lessonProgress">[];
}) {
  const summaries = new Map<MergeSide, Map<Id<"learningPaths">, PathProgressSummary>>();
  const levelById = new Map(levels.map((level) => [level._id, level] as const));
  const puzzleSetById = new Map(puzzleSets.map((set) => [set._id, set] as const));
  const lessonById = new Map(lessons.map((lesson) => [lesson._id, lesson] as const));

  function addCompletedLevel(side: MergeSide, levelId: Id<"levels">) {
    const level = levelById.get(levelId);
    if (!level) return;
    const summary = getPathSummary(summaries, side, level.pathId);
    summary.completedLevelCount += 1;
    if (level.levelOrder > summary.highestCompletedLevelOrder) {
      summary.highestCompletedLevelOrder = level.levelOrder;
      summary.highestCompletedLevelId = level._id;
    }
  }

  for (const row of guestLevelRows) {
    addCompletedLevel("guest", row.levelId);
  }
  for (const row of userLevelRows) {
    addCompletedLevel("user", row.levelId);
  }

  function addCompletedPuzzleSet(side: MergeSide, puzzleSetId: Id<"puzzleSets">) {
    const puzzleSet = puzzleSetById.get(puzzleSetId);
    const level = puzzleSet ? levelById.get(puzzleSet.levelId) : null;
    if (!puzzleSet || !level) return;
    const summary = getPathSummary(summaries, side, level.pathId);
    summary.completedPuzzleSetCount += 1;
  }

  for (const row of guestSetRows) {
    if (row.state === "completed") {
      addCompletedPuzzleSet("guest", row.puzzleSetId);
    }
  }
  for (const row of userSetRows) {
    if (row.state === "completed") {
      addCompletedPuzzleSet("user", row.puzzleSetId);
    }
  }

  function addCompletedLesson(side: MergeSide, lessonId: Id<"lessons">) {
    const lesson = lessonById.get(lessonId);
    const levelId = lesson?.levelId;
    const level = levelId ? levelById.get(levelId) : null;
    if (!lesson || !level) return;
    const summary = getPathSummary(summaries, side, level.pathId);
    summary.completedLessonCount += 1;
  }

  for (const row of guestLessonRows) {
    if (row.state === "completed") {
      addCompletedLesson("guest", row.lessonId);
    }
  }
  for (const row of userLessonRows) {
    if (row.state === "completed") {
      addCompletedLesson("user", row.lessonId);
    }
  }

  for (const sideSummaries of summaries.values()) {
    for (const summary of sideSummaries.values()) {
      summary.score =
        summary.completedLevelCount * 1000 +
        Math.max(0, summary.highestCompletedLevelOrder) * 100 +
        summary.completedPuzzleSetCount * 10 +
        summary.completedLessonCount;
    }
  }

  return summaries;
}

function buildLevelOrderMap(levels: Doc<"levels">[]) {
  const byPath = new Map<Id<"learningPaths">, Map<Id<"levels">, number>>();
  for (const level of levels) {
    const existing = byPath.get(level.pathId) ?? new Map<Id<"levels">, number>();
    existing.set(level._id, level.levelOrder);
    byPath.set(level.pathId, existing);
  }
  return byPath;
}

function choosePreferredLevelId({
  pathId,
  guestLevelId,
  userLevelId,
  levelOrderByPath
}: {
  pathId: Id<"learningPaths">;
  guestLevelId: Id<"levels">;
  userLevelId: Id<"levels">;
  levelOrderByPath: Map<Id<"learningPaths">, Map<Id<"levels">, number>>;
}) {
  const orderMap = levelOrderByPath.get(pathId);
  if (!orderMap) {
    return guestLevelId;
  }
  const guestOrder = orderMap.get(guestLevelId) ?? -1;
  const userOrder = orderMap.get(userLevelId) ?? -1;
  return guestOrder >= userOrder ? guestLevelId : userLevelId;
}

function choosePreferredMergeLevelId({
  pathId,
  guestLevelId,
  userLevelId,
  progressSummary,
  levelOrderByPath,
  levelById,
}: {
  pathId: Id<"learningPaths">;
  guestLevelId: Id<"levels">;
  userLevelId?: Id<"levels">;
  progressSummary: Map<MergeSide, Map<Id<"learningPaths">, PathProgressSummary>>;
  levelOrderByPath: Map<Id<"learningPaths">, Map<Id<"levels">, number>>;
  levelById: Map<Id<"levels">, Doc<"levels">>;
}) {
  const guestSummary = progressSummary.get("guest")?.get(pathId) ?? createEmptyPathProgressSummary();
  const userSummary = progressSummary.get("user")?.get(pathId) ?? createEmptyPathProgressSummary();

  if (userSummary.score > guestSummary.score) {
    return getNextLevelAfterCompleted({
      completedLevelId: userSummary.highestCompletedLevelId,
      fallbackLevelId: userLevelId ?? guestLevelId,
      levelOrderByPath,
      levelById,
    });
  }

  if (guestSummary.score > userSummary.score || !userLevelId) {
    return getNextLevelAfterCompleted({
      completedLevelId: guestSummary.highestCompletedLevelId,
      fallbackLevelId: guestLevelId,
      levelOrderByPath,
      levelById,
    });
  }

  return choosePreferredLevelId({
    pathId,
    guestLevelId,
    userLevelId,
    levelOrderByPath,
  });
}

function getNextLevelAfterCompleted({
  completedLevelId,
  fallbackLevelId,
  levelOrderByPath,
  levelById,
}: {
  completedLevelId: Id<"levels"> | null;
  fallbackLevelId: Id<"levels">;
  levelOrderByPath: Map<Id<"learningPaths">, Map<Id<"levels">, number>>;
  levelById: Map<Id<"levels">, Doc<"levels">>;
}) {
  if (!completedLevelId) {
    return fallbackLevelId;
  }

  const completedLevel = levelById.get(completedLevelId);
  if (!completedLevel) {
    return fallbackLevelId;
  }

  const orderMap = levelOrderByPath.get(completedLevel.pathId);
  if (!orderMap) {
    return completedLevelId;
  }

  let nextLevelId: Id<"levels"> | null = null;
  let nextLevelOrder = Number.POSITIVE_INFINITY;
  for (const [candidateLevelId, candidateOrder] of orderMap) {
    if (candidateOrder > completedLevel.levelOrder && candidateOrder < nextLevelOrder) {
      nextLevelId = candidateLevelId;
      nextLevelOrder = candidateOrder;
    }
  }

  return nextLevelId ?? completedLevelId;
}

function getProgressStateRank(state: "in_progress" | "completed") {
  return state === "completed" ? 2 : 1;
}

function getHigherProgressState(
  left: "in_progress" | "completed",
  right: "in_progress" | "completed"
) {
  return getProgressStateRank(right) > getProgressStateRank(left) ? right : left;
}

function getPerformanceRank(value: "great" | "good" | "practice") {
  if (value === "great") return 3;
  if (value === "good") return 2;
  return 1;
}

function getHigherPerformanceTier(
  left?: "great" | "good" | "practice",
  right?: "great" | "good" | "practice"
) {
  if (!left) return right;
  if (!right) return left;
  return getPerformanceRank(right) > getPerformanceRank(left) ? right : left;
}

function getLessonStatusRank(value: "read_only" | "some_correct" | "all_correct") {
  if (value === "all_correct") return 3;
  if (value === "some_correct") return 2;
  return 1;
}

function getHigherLessonStatus(
  left?: "read_only" | "some_correct" | "all_correct",
  right?: "read_only" | "some_correct" | "all_correct",
) {
  if (!left) return right;
  if (!right) return left;
  return getLessonStatusRank(right) > getLessonStatusRank(left) ? right : left;
}

async function deleteRows<T extends { _id: Id<TableNames> }>(ctx: MutationCtx, rows: T[]) {
  for (const row of rows) {
    await ctx.db.delete(row._id);
  }
  return rows.length;
}
