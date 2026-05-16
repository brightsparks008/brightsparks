import { ConvexError, v } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx
} from "./_generated/server";
import { api, internal } from "./_generated/api";
import { createAccount, getAuthUserId, modifyAccountCredentials } from "@convex-dev/auth/server";
import type { Doc, Id, TableNames } from "./_generated/dataModel";
import { requireAdmin } from "./lib/admin";
import { isPasswordLongEnough } from "./lib/passwordPolicy";
import {
  STARTER_CONTENT_SEED,
  type SeedGradeLevel,
  type SeedLevelOrder,
  type SeedPathName,
  type SeedPuzzle,
  type SeedPuzzleSet,
  type SeedPuzzleType,
  type SeedSubject
} from "./lib/starterContentSeed";

const BOOTSTRAP_ADMIN_EMAIL = process.env.ADMIN_BOOTSTRAP_EMAIL ?? "rickyblazzesystems@gmail.com";
const PASSWORD_PROVIDER = "password";
const IMAGE_VISUAL_BY_WORD: Array<{ pattern: RegExp; visual: string }> = [
  { pattern: /\bapples?\b/i, visual: "\u{1F34E}" },
  { pattern: /\bbananas?\b/i, visual: "\u{1F34C}" },
  { pattern: /\bcats?\b/i, visual: "\u{1F431}" },
  { pattern: /\bdogs?\b/i, visual: "\u{1F436}" },
  { pattern: /\bducks?\b/i, visual: "\u{1F436}" },
  { pattern: /\bfish(es)?\b/i, visual: "\u{1F41F}" },
  { pattern: /\bstars?\b/i, visual: "\u2B50" },
  { pattern: /\bsuns?\b/i, visual: "\u2B50" },
  { pattern: /\bmoons?\b/i, visual: "\u2B50" },
  { pattern: /\boranges?\b/i, visual: "\u{1F353}" },
  { pattern: /\bgrapes?\b/i, visual: "\u{1F353}" },
  { pattern: /\bpears?\b/i, visual: "\u{1F353}" },
  { pattern: /\bstrawberry|strawberries|straberry|straberries\b/i, visual: "\u{1F353}" },
  { pattern: /\bballoons?\b/i, visual: "\u{1F41F}" },
  { pattern: /\bblocks?\b/i, visual: "\u{1F436}" },
  { pattern: /\bcrayons?\b/i, visual: "\u{1F353}" }
];

export const isCurrentUserAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return false;
    }

    const admin = await ctx.db
      .query("admins")
      .filter((q) => q.eq(q.field("userId"), userId))
      .unique();

    return admin !== null;
  }
});

export const currentUserEmail = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    return user?.email ?? null;
  }
});

export const hasBootstrapAdminPasswordAccount = query({
  args: {},
  handler: async (ctx) => {
    const account = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", PASSWORD_PROVIDER).eq("providerAccountId", normalizeEmail(BOOTSTRAP_ADMIN_EMAIL))
      )
      .unique();

    return account !== null;
  }
});

export const ensureBootstrapAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { added: false as const, reason: "not_authenticated" as const };
    }

    const user = await ctx.db.get(userId);
    if (!user?.email) {
      return { added: false as const, reason: "missing_email" as const };
    }

    if (user.email.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      return { added: false as const, reason: "not_bootstrap_email" as const };
    }

    const existing = await ctx.db
      .query("admins")
      .filter((q) => q.eq(q.field("userId"), userId))
      .unique();

    if (existing) {
      return { added: false as const, reason: "already_admin" as const };
    }

    await ctx.db.insert("admins", {
      userId,
      email: user.email,
      createdAt: Date.now()
    });

    return { added: true as const };
  }
});

export const listAdminAccounts = query({
  args: {},
  handler: async (ctx) => {
    const { userId: currentUserId } = await requireAdmin(ctx);
    const admins = await ctx.db.query("admins").collect();
    const adminUsers = await Promise.all(admins.map((admin) => ctx.db.get(admin.userId)));

    return admins
      .map((admin, index) => ({
        _id: admin._id,
        userId: admin.userId,
        email: admin.email,
        createdAt: admin.createdAt,
        name: adminUsers[index]?.name?.trim() || null,
        isCurrentUser: admin.userId === currentUserId
      }))
      .sort((left, right) => left.email.localeCompare(right.email));
  }
});

export const createAdminAccount = action({
  args: {
    email: v.string(),
    password: v.string()
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const password = args.password;
    const authCtx = ctx as unknown as Parameters<typeof createAccount>[0];

    if (!email) {
      throw new ConvexError("Admin email is required.");
    }

    if (!isValidEmail(email)) {
      throw new ConvexError("Enter a valid admin email address.");
    }

    if (!isPasswordLongEnough(password)) {
      throw new ConvexError("Admin passwords must be at least 8 characters.");
    }

    const isCurrentUserAdmin = await ctx.runQuery(api.admins.isCurrentUserAdmin, {});
    if (!isCurrentUserAdmin) {
      throw new ConvexError("You are not authorized to manage admin accounts.");
    }

    const existing = await ctx.runQuery(internal.admins.getAdminProvisioningState, { email });

    if (existing.hasDuplicateEmailUsers) {
      throw new ConvexError("Multiple users already exist for this email. Use a different email.");
    }

    if (existing.adminExists) {
      if (!existing.hasPasswordAccount) {
        throw new ConvexError("This admin account cannot be updated through password auth.");
      }

      await modifyAccountCredentials(authCtx, {
        provider: PASSWORD_PROVIDER,
        account: {
          id: email,
          secret: password
        }
      });

      return {
        email,
        outcome: "updated_admin_password" as const
      };
    }

    if (existing.hasPasswordAccount || existing.userId) {
      throw new ConvexError("This email already belongs to an existing non-admin account.");
    }

    const { user } = await createAccount(authCtx, {
      provider: PASSWORD_PROVIDER,
      account: {
        id: email,
        secret: password
      },
      profile: {
        email
      }
    });

    await ctx.runMutation(internal.admins.upsertAdminRecord, {
      userId: user._id,
      email
    });

    return {
      email,
      outcome: "created_admin" as const
    };
  }
});

export const listStudentAccounts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [users, admins, studentProfiles, attempts, lessonAttempts] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("admins").collect(),
      ctx.db.query("studentProfiles").collect(),
      ctx.db.query("attempts").collect(),
      ctx.db.query("lessonAttempts").collect()
    ]);

    const adminUserIds = new Set(admins.map((admin) => admin.userId));
    const profileByUserId = new Map(studentProfiles.map((profile) => [profile.userId, profile]));
    const attemptCounts = countByUserId(attempts);
    const lessonAttemptCounts = countByUserId(lessonAttempts);

    return users
      .filter((user) => !adminUserIds.has(user._id))
      .map((user) => {
        const profile = profileByUserId.get(user._id);
        const email = user.email?.trim() || "No email";
        return {
          _id: user._id,
          email,
          name: resolveStudentName({
            userName: user.name,
            displayName: profile?.displayName,
            email: user.email
          }),
          attemptCount: attemptCounts.get(user._id) ?? 0,
          lessonAttemptCount: lessonAttemptCounts.get(user._id) ?? 0
        };
      })
      .sort(
        (left, right) =>
          left.name.localeCompare(right.name) || left.email.localeCompare(right.email)
      );
  }
});

export const getAdminProvisioningState = internalQuery({
  args: {
    email: v.string()
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const passwordAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", PASSWORD_PROVIDER).eq("providerAccountId", email)
      )
      .unique();

    const emailUsers = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).collect();
    const userId = passwordAccount?.userId ?? emailUsers[0]?._id ?? null;
    const admin = userId
      ? await ctx.db.query("admins").withIndex("by_userId", (q) => q.eq("userId", userId)).unique()
      : null;

    return {
      userId,
      adminExists: admin !== null,
      hasPasswordAccount: passwordAccount !== null,
      hasDuplicateEmailUsers: emailUsers.length > 1
    };
  }
});

export const upsertAdminRecord = internalMutation({
  args: {
    userId: v.id("users"),
    email: v.string()
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const existing = await ctx.db
      .query("admins")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .unique();

    if (existing) {
      if (existing.email !== email) {
        await ctx.db.patch(existing._id, { email });
      }
      return existing._id;
    }

    return await ctx.db.insert("admins", {
      userId: args.userId,
      email,
      createdAt: Date.now()
    });
  }
});

export const deleteStudentAccount = mutation({
  args: {
    userId: v.id("users")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new ConvexError("Student account not found.");
    }

    const adminRecord = await ctx.db
      .query("admins")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .unique();
    if (adminRecord) {
      throw new ConvexError("Admin accounts cannot be deleted from student management.");
    }

    const [attempts, lessonAttempts, studentProfiles, lessonProgress, puzzleSetProgress, pathProgress, topicProgress, progressSnapshots, authAccounts, authSessions, authVerifiers] =
      await Promise.all([
        ctx.db.query("attempts").withIndex("by_userId", (q) => q.eq("userId", args.userId)).collect(),
        ctx.db
          .query("lessonAttempts")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("studentProfiles")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("lessonProgress")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("puzzleSetProgress")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("userPathProgress")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("userTopicProgress")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("studentProgressSnapshots")
          .withIndex("by_userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("authAccounts")
          .withIndex("userIdAndProvider", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db
          .query("authSessions")
          .withIndex("userId", (q) => q.eq("userId", args.userId))
          .collect(),
        ctx.db.query("authVerifiers").collect()
      ]);

    const deleted = {
      attempts: await deleteRows(ctx, attempts),
      lessonAttempts: await deleteRows(ctx, lessonAttempts),
      studentProfiles: await deleteRows(ctx, studentProfiles),
      lessonProgress: await deleteRows(ctx, lessonProgress),
      puzzleSetProgress: await deleteRows(ctx, puzzleSetProgress),
      userPathProgress: await deleteRows(ctx, pathProgress),
      userTopicProgress: await deleteRows(ctx, topicProgress),
      studentProgressSnapshots: await deleteRows(ctx, progressSnapshots),
      authVerificationCodes: 0,
      authRefreshTokens: 0,
      authSessions: 0,
      authAccounts: 0,
      authVerifiers: 0,
      users: 0
    };

    for (const account of authAccounts) {
      const verificationCodes = await ctx.db
        .query("authVerificationCodes")
        .withIndex("accountId", (q) => q.eq("accountId", account._id))
        .collect();
      deleted.authVerificationCodes += await deleteRows(ctx, verificationCodes);
    }

    const sessionIds = new Set(authSessions.map((session) => session._id));
    const verifiersToDelete = authVerifiers.filter(
      (verifier) => verifier.sessionId && sessionIds.has(verifier.sessionId)
    );

    for (const session of authSessions) {
      const refreshTokens = await ctx.db
        .query("authRefreshTokens")
        .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
        .collect();
      deleted.authRefreshTokens += await deleteRows(ctx, refreshTokens);
    }

    deleted.authVerifiers = await deleteRows(ctx, verifiersToDelete);
    deleted.authSessions = await deleteRows(ctx, authSessions);
    deleted.authAccounts = await deleteRows(ctx, authAccounts);
    await ctx.db.delete(args.userId);
    deleted.users = 1;

    return {
      deleted,
      totalDeleted: Object.values(deleted).reduce((sum, count) => sum + count, 0)
    };
  }
});

export const resetTestData = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    if (!isResetTestDataEnabled()) {
      throw new ConvexError(
        "Reset is disabled in production. Set ALLOW_PRODUCTION_RESET=true to override intentionally."
      );
    }

    const attempts = await ctx.db.query("attempts").collect();
    for (const row of attempts) {
      await ctx.db.delete(row._id);
    }

    const lessonAttempts = await ctx.db.query("lessonAttempts").collect();
    for (const row of lessonAttempts) {
      await ctx.db.delete(row._id);
    }

    const studentProfiles = await ctx.db.query("studentProfiles").collect();
    for (const row of studentProfiles) {
      await ctx.db.delete(row._id);
    }

    const lessonProgress = await ctx.db.query("lessonProgress").collect();
    for (const row of lessonProgress) {
      await ctx.db.delete(row._id);
    }

    const puzzleSetProgress = await ctx.db.query("puzzleSetProgress").collect();
    for (const row of puzzleSetProgress) {
      await ctx.db.delete(row._id);
    }

    const studentProgressSnapshots = await ctx.db.query("studentProgressSnapshots").collect();
    for (const row of studentProgressSnapshots) {
      await ctx.db.delete(row._id);
    }
    const userPathProgress = await ctx.db.query("userPathProgress").collect();
    for (const row of userPathProgress) {
      await ctx.db.delete(row._id);
    }
    const userTopicProgress = await ctx.db.query("userTopicProgress").collect();
    for (const row of userTopicProgress) {
      await ctx.db.delete(row._id);
    }

    const puzzles = await ctx.db.query("puzzles").collect();
    for (const row of puzzles) {
      await ctx.db.delete(row._id);
    }

    const puzzleSets = await ctx.db.query("puzzleSets").collect();
    for (const row of puzzleSets) {
      await ctx.db.delete(row._id);
    }

    const lessons = await ctx.db.query("lessons").collect();
    for (const row of lessons) {
      await ctx.db.delete(row._id);
    }

    const topics = await ctx.db.query("topics").collect();
    for (const row of topics) {
      await ctx.db.delete(row._id);
    }

    const deleted = {
      attempts: attempts.length,
      lessonAttempts: lessonAttempts.length,
      studentProfiles: studentProfiles.length,
      lessonProgress: lessonProgress.length,
      puzzleSetProgress: puzzleSetProgress.length,
      userPathProgress: userPathProgress.length,
      userTopicProgress: userTopicProgress.length,
      studentProgressSnapshots: studentProgressSnapshots.length,
      puzzles: puzzles.length,
      puzzleSets: puzzleSets.length,
      lessons: lessons.length,
      topics: topics.length
    };

    return {
      deleted,
      totalDeleted: Object.values(deleted).reduce((sum, count) => sum + count, 0)
    };
  }
});

export const getRuntimeFlags = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const canResetTestData = isResetTestDataEnabled();
    return {
      canResetTestData,
      resetBlockedReason: canResetTestData
        ? null
        : "Reset is disabled in production deployment."
    };
  }
});

export const seedStarterContent = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    await ctx.runMutation(api.learningPaths.bootstrapLearningPathsAndBackfill, {});

    const [topics, lessons, puzzleSets, levels, learningPaths] = await Promise.all([
      ctx.db.query("topics").collect(),
      ctx.db.query("lessons").collect(),
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("learningPaths").collect()
    ]);
    const pathById = new Map(learningPaths.map((path) => [path._id, path] as const));
    const levelIdByPathLevel = new Map<string, Id<"levels">>();
    const fallbackLevelIdByPathLevel = new Map<string, Id<"levels">>();
    for (const level of levels) {
      const path = pathById.get(level.pathId);
      if (!path) {
        continue;
      }
      const canonicalPathName = getCanonicalSeedPathName(path.name);
      if (canonicalPathName) {
        const subject = getSeedSubjectForPath(canonicalPathName);
        levelIdByPathLevel.set(
          makePathLevelSubjectKey(
            canonicalPathName,
            level.levelOrder as SeedLevelOrder,
            subject
          ),
          level._id
        );
        continue;
      }

      for (const seedPathName of deriveLegacySeedPathNames(path.name, level.legacyGradeLevel)) {
        const subject = getSeedSubjectForPath(seedPathName);
        const key = makePathLevelSubjectKey(
          seedPathName,
          level.levelOrder as SeedLevelOrder,
          subject
        );
        if (!fallbackLevelIdByPathLevel.has(key)) {
          fallbackLevelIdByPathLevel.set(key, level._id);
        }
      }
    }
    for (const [key, levelId] of fallbackLevelIdByPathLevel) {
      if (!levelIdByPathLevel.has(key)) {
        levelIdByPathLevel.set(key, levelId);
      }
    }

    const topicIdByKey = new Map<string, Id<"topics">>();
    const topicMetaById = new Map<
      Id<"topics">,
      {
        _id: Id<"topics">;
        name: string;
        subject: SeedSubject;
        levelId?: Id<"levels">;
      }
    >();
    const nextTopicOrderByLevelId = new Map<string, number>();
    for (const topic of topics) {
      if (topic.levelId) {
        const key = makeTopicKey(topic.subject, topic.name, topic.levelId);
        topicIdByKey.set(key, topic._id);
        nextTopicOrderByLevelId.set(
          topic.levelId,
          Math.max(nextTopicOrderByLevelId.get(topic.levelId) ?? 0, topic.topicOrder ?? 0)
        );
      }
      topicMetaById.set(topic._id, {
        _id: topic._id,
        name: topic.name,
        subject: topic.subject,
        ...(topic.levelId ? { levelId: topic.levelId } : {})
      });
    }

    const existingLessonKeys = new Set<string>();
    for (const lesson of lessons) {
      const topic = topicMetaById.get(lesson.topicId);
      if (!topic?.levelId) {
        continue;
      }
      existingLessonKeys.add(makeLessonKey(topic.subject, topic.name, topic.levelId, lesson.title));
    }

    const existingPuzzleSetKeys = new Set<string>();
    for (const puzzleSet of puzzleSets) {
      const topicId = puzzleSet.topicId;
      const topic = topicId ? topicMetaById.get(topicId) : undefined;
      if (!topic?.levelId) {
        continue;
      }
      existingPuzzleSetKeys.add(
        makePuzzleSetKey(topic.subject, topic.name, topic.levelId, puzzleSet.title, normalizeKeyPart(puzzleSet.puzzleType ?? ""))
      );
    }

    const nextSetOrderByLevelId = new Map<string, number>();
    for (const puzzleSet of puzzleSets) {
      const currentMax = nextSetOrderByLevelId.get(puzzleSet.levelId) ?? 0;
      nextSetOrderByLevelId.set(puzzleSet.levelId, Math.max(currentMax, puzzleSet.setOrder));
    }

    const summary = {
      topicsCreated: 0,
      topicsReused: 0,
      lessonsCreated: 0,
      lessonsSkipped: 0,
      puzzleSetsCreated: 0,
      puzzleSetsSkipped: 0,
      puzzlesCreated: 0
    };

    for (const seedTopic of STARTER_CONTENT_SEED) {
      const levelId = levelIdByPathLevel.get(
        makePathLevelSubjectKey(seedTopic.pathName, seedTopic.levelOrder, seedTopic.subject)
      );
      if (!levelId) {
        continue;
      }

      const topicKey = makeTopicKey(seedTopic.subject, seedTopic.name, levelId);
      let topicId = topicIdByKey.get(topicKey);

      if (topicId) {
        summary.topicsReused += 1;
      } else {
        const now = Date.now();
        const nextTopicOrder = (nextTopicOrderByLevelId.get(levelId) ?? 0) + 1;
        nextTopicOrderByLevelId.set(levelId, nextTopicOrder);
        topicId = await ctx.db.insert("topics", {
          name: seedTopic.name,
          subject: seedTopic.subject,
          color: seedTopic.color,
          icon: seedTopic.icon,
          levelId,
          topicOrder: nextTopicOrder,
          createdAt: now,
          updatedAt: now
        });
        topicIdByKey.set(topicKey, topicId);
        topicMetaById.set(topicId, {
          _id: topicId,
          name: seedTopic.name,
          subject: seedTopic.subject,
          levelId
        });
        summary.topicsCreated += 1;
      }

      if (!topicId) {
        throw new ConvexError(`Unable to resolve topic id for ${seedTopic.name}.`);
      }

      for (const lesson of seedTopic.lessons) {
        const lessonKey = makeLessonKey(seedTopic.subject, seedTopic.name, levelId, lesson.title);
        if (existingLessonKeys.has(lessonKey)) {
          summary.lessonsSkipped += 1;
          continue;
        }

        const now = Date.now();
        await ctx.db.insert("lessons", {
          topicId,
          levelId,
          title: lesson.title,
          difficulty: lesson.difficulty,
          gradeLevel: lesson.gradeLevel,
          isPublished: true,
          content: lesson.content,
          createdAt: now,
          updatedAt: now
        });
        existingLessonKeys.add(lessonKey);
        summary.lessonsCreated += 1;
      }

      for (const puzzleSet of seedTopic.puzzleSets) {
        const puzzleSetKey = makePuzzleSetKey(
          seedTopic.subject,
          seedTopic.name,
          levelId,
          puzzleSet.title,
          puzzleSet.puzzleType
        );
        if (existingPuzzleSetKeys.has(puzzleSetKey)) {
          summary.puzzleSetsSkipped += 1;
          continue;
        }

        const nextSetOrder = (nextSetOrderByLevelId.get(levelId) ?? 0) + 1;
        nextSetOrderByLevelId.set(levelId, nextSetOrder);
        const now = Date.now();
        const puzzleSetId = await ctx.db.insert("puzzleSets", {
          levelId,
          subject: seedTopic.subject,
          setOrder: nextSetOrder,
          topicId,
          title: puzzleSet.title,
          difficulty: puzzleSet.difficulty,
          gradeLevel: puzzleSet.gradeLevel,
          puzzleType: puzzleSet.puzzleType,
          isPublished: true,
          createdAt: now,
          updatedAt: now,
          ...(puzzleSet.description ? { description: puzzleSet.description } : {}),
          ...(puzzleSet.totalTimeLimit !== undefined
            ? { totalTimeLimit: puzzleSet.totalTimeLimit }
            : {})
        });

        for (const [order, puzzle] of puzzleSet.puzzles.entries()) {
          await ctx.db.insert("puzzles", {
            puzzleSetId,
            type: puzzle.type,
            order,
            data: puzzle.data,
            points: puzzle.points,
            createdAt: now,
            updatedAt: now,
            ...(puzzle.timeLimit !== undefined ? { timeLimit: puzzle.timeLimit } : {})
          });
          summary.puzzlesCreated += 1;
        }

        existingPuzzleSetKeys.add(puzzleSetKey);
        summary.puzzleSetsCreated += 1;
      }
    }

    return summary;
  }
});

export const repairStarterContentFromSeed = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    await ctx.runMutation(api.learningPaths.bootstrapLearningPathsAndBackfill, {});

    const [learningPaths, levels, topics, lessons, puzzleSets, puzzles] = await Promise.all([
      ctx.db.query("learningPaths").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("topics").collect(),
      ctx.db.query("lessons").collect(),
      ctx.db.query("puzzleSets").collect(),
      ctx.db.query("puzzles").collect()
    ]);

    const pathById = new Map(learningPaths.map((path) => [path._id, path] as const));
    const canonicalPathIdByName = new Map<SeedPathName, Id<"learningPaths">>();
    for (const path of learningPaths) {
      const canonicalPathName = getCanonicalSeedPathName(path.name);
      if (canonicalPathName) {
        canonicalPathIdByName.set(canonicalPathName, path._id);
      }
    }

    const levelIdByPathLevel = new Map<string, Id<"levels">>();
    for (const level of levels) {
      const path = pathById.get(level.pathId);
      if (!path) {
        continue;
      }
      const canonicalPathName = getCanonicalSeedPathName(path.name);
      if (!canonicalPathName || canonicalPathIdByName.get(canonicalPathName) !== path._id) {
        continue;
      }
      const subject = getSeedSubjectForPath(canonicalPathName);
      levelIdByPathLevel.set(
        makePathLevelSubjectKey(canonicalPathName, level.levelOrder as SeedLevelOrder, subject),
        level._id
      );
    }

    const topicsByLevelSubject = new Map<string, Doc<"topics">[]>();
    for (const topic of topics) {
      if (!topic.levelId) {
        continue;
      }
      const key = `${topic.levelId}::${topic.subject}`;
      const existing = topicsByLevelSubject.get(key) ?? [];
      existing.push(topic);
      topicsByLevelSubject.set(key, existing);
    }
    topicsByLevelSubject.forEach((rows) =>
      rows.sort((left, right) => (left.topicOrder ?? 0) - (right.topicOrder ?? 0) || left.createdAt - right.createdAt)
    );

    const lessonsByTopicId = new Map<string, Doc<"lessons">[]>();
    for (const lesson of lessons) {
      const existing = lessonsByTopicId.get(lesson.topicId) ?? [];
      existing.push(lesson);
      lessonsByTopicId.set(lesson.topicId, existing);
    }
    lessonsByTopicId.forEach((rows) => rows.sort((left, right) => left.createdAt - right.createdAt));

    const puzzleSetsByTopicId = new Map<string, Doc<"puzzleSets">[]>();
    for (const puzzleSet of puzzleSets) {
      if (!puzzleSet.topicId) {
        continue;
      }
      const existing = puzzleSetsByTopicId.get(puzzleSet.topicId) ?? [];
      existing.push(puzzleSet);
      puzzleSetsByTopicId.set(puzzleSet.topicId, existing);
    }
    puzzleSetsByTopicId.forEach((rows) =>
      rows.sort((left, right) => left.setOrder - right.setOrder || left.createdAt - right.createdAt)
    );

    const puzzlesBySetId = new Map<string, Doc<"puzzles">[]>();
    for (const puzzle of puzzles) {
      const existing = puzzlesBySetId.get(puzzle.puzzleSetId) ?? [];
      existing.push(puzzle);
      puzzlesBySetId.set(puzzle.puzzleSetId, existing);
    }
    puzzlesBySetId.forEach((rows) => rows.sort((left, right) => left.order - right.order || left.createdAt - right.createdAt));

    const usedTopicIds = new Set<Id<"topics">>();
    const summary = {
      topicsUpdated: 0,
      topicsCreated: 0,
      lessonsUpdated: 0,
      lessonsCreated: 0,
      puzzleSetsUpdated: 0,
      puzzleSetsCreated: 0,
      puzzlesDeleted: 0,
      puzzlesCreated: 0
    };

    for (const seedTopic of STARTER_CONTENT_SEED) {
      const levelId = levelIdByPathLevel.get(
        makePathLevelSubjectKey(seedTopic.pathName, seedTopic.levelOrder, seedTopic.subject)
      );
      if (!levelId) {
        continue;
      }

      const topicCandidates = topicsByLevelSubject.get(`${levelId}::${seedTopic.subject}`) ?? [];
      let topic = topicCandidates.find(
        (candidate) => !usedTopicIds.has(candidate._id) && normalizeKeyPart(candidate.name) === normalizeKeyPart(seedTopic.name)
      );
      if (!topic) {
        topic = topicCandidates.find((candidate) => !usedTopicIds.has(candidate._id));
      }

      const now = Date.now();
      let topicId: Id<"topics">;
      if (topic) {
        topicId = topic._id;
        usedTopicIds.add(topicId);
        await ctx.db.patch(topicId, {
          name: seedTopic.name,
          subject: seedTopic.subject,
          color: seedTopic.color,
          icon: seedTopic.icon,
          levelId,
          topicOrder: seedTopic.levelOrder,
          updatedAt: now
        });
        summary.topicsUpdated += 1;
      } else {
        topicId = await ctx.db.insert("topics", {
          name: seedTopic.name,
          subject: seedTopic.subject,
          color: seedTopic.color,
          icon: seedTopic.icon,
          levelId,
          topicOrder: seedTopic.levelOrder,
          createdAt: now,
          updatedAt: now
        });
        usedTopicIds.add(topicId);
        summary.topicsCreated += 1;
      }

      const existingLessons = lessonsByTopicId.get(topicId) ?? [];
      for (const [lessonIndex, seedLesson] of seedTopic.lessons.entries()) {
        const existingLesson = existingLessons[lessonIndex];
        if (existingLesson) {
          await ctx.db.patch(existingLesson._id, {
            topicId,
            levelId,
            title: seedLesson.title,
            difficulty: seedLesson.difficulty,
            gradeLevel: seedLesson.gradeLevel,
            isPublished: true,
            content: seedLesson.content,
            updatedAt: now
          });
          summary.lessonsUpdated += 1;
        } else {
          await ctx.db.insert("lessons", {
            topicId,
            levelId,
            title: seedLesson.title,
            difficulty: seedLesson.difficulty,
            gradeLevel: seedLesson.gradeLevel,
            isPublished: true,
            content: seedLesson.content,
            createdAt: now,
            updatedAt: now
          });
          summary.lessonsCreated += 1;
        }
      }

      const existingPuzzleSets = puzzleSetsByTopicId.get(topicId) ?? [];
      for (const [setIndex, seedPuzzleSet] of seedTopic.puzzleSets.entries()) {
        const setOrder = setIndex + 1;
        const existingPuzzleSet = existingPuzzleSets[setIndex];
        const patch = makeSeedPuzzleSetPatch(seedTopic.subject, topicId, levelId, setOrder, seedPuzzleSet, now);
        let puzzleSetId: Id<"puzzleSets">;
        if (existingPuzzleSet) {
          puzzleSetId = existingPuzzleSet._id;
          await ctx.db.patch(puzzleSetId, patch);
          summary.puzzleSetsUpdated += 1;
        } else {
          puzzleSetId = await ctx.db.insert("puzzleSets", {
            ...patch,
            createdAt: now
          });
          summary.puzzleSetsCreated += 1;
        }

        const existingPuzzles = puzzlesBySetId.get(puzzleSetId) ?? [];
        for (const existingPuzzle of existingPuzzles) {
          await ctx.db.delete(existingPuzzle._id);
          summary.puzzlesDeleted += 1;
        }
        for (const [order, seedPuzzle] of seedPuzzleSet.puzzles.entries()) {
          await insertSeedPuzzle(ctx, puzzleSetId, order, seedPuzzle, now);
          summary.puzzlesCreated += 1;
        }
      }
    }

    return summary;
  }
});

export const repairStarterSeedImageVisuals = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const puzzles = await ctx.db.query("puzzles").collect();
    let updated = 0;
    const sample: Array<{ puzzleId: Id<"puzzles">; from: string; to: string; prompt: string }> = [];

    for (const puzzle of puzzles) {
      if (
        puzzle.type !== "image-arithmetic" &&
        puzzle.type !== "image-counter" &&
        puzzle.type !== "image-multichoice"
      ) {
        continue;
      }

      const next = getExpectedVisualUpdate(puzzle.type, puzzle.data as Record<string, unknown>);
      if (!next) {
        continue;
      }

      await ctx.db.patch(puzzle._id, { data: next.data, updatedAt: Date.now() });
      updated += 1;
      if (sample.length < 25) {
        sample.push({
          puzzleId: puzzle._id,
          from: next.from,
          to: next.to,
          prompt: next.prompt
        });
      }
    }

    return { updated, sample };
  }
});

function makeSeedPuzzleSetPatch(
  subject: SeedSubject,
  topicId: Id<"topics">,
  levelId: Id<"levels">,
  setOrder: number,
  puzzleSet: SeedPuzzleSet,
  now: number
) {
  return {
    levelId,
    subject,
    setOrder,
    topicId,
    title: puzzleSet.title,
    difficulty: puzzleSet.difficulty,
    gradeLevel: puzzleSet.gradeLevel,
    puzzleType: puzzleSet.puzzleType,
    isPublished: true,
    updatedAt: now,
    ...(puzzleSet.description ? { description: puzzleSet.description } : {}),
    ...(puzzleSet.totalTimeLimit !== undefined
      ? { totalTimeLimit: puzzleSet.totalTimeLimit }
      : {})
  };
}

async function insertSeedPuzzle(
  ctx: MutationCtx,
  puzzleSetId: Id<"puzzleSets">,
  order: number,
  puzzle: SeedPuzzle,
  now: number
) {
  await ctx.db.insert("puzzles", {
    puzzleSetId,
    type: puzzle.type,
    order,
    data: puzzle.data,
    points: puzzle.points,
    createdAt: now,
    updatedAt: now,
    ...(puzzle.timeLimit !== undefined ? { timeLimit: puzzle.timeLimit } : {})
  });
}

function makePathLevelSubjectKey(
  pathName: SeedPathName,
  levelOrder: SeedLevelOrder,
  subject: SeedSubject
) {
  return `${normalizeKeyPart(pathName)}::${levelOrder}::${subject}`;
}

function makeTopicKey(subject: SeedSubject, name: string, levelId: Id<"levels">) {
  return `${subject}::${levelId}::${normalizeKeyPart(name)}`;
}

function makeLessonKey(
  subject: SeedSubject,
  topicName: string,
  levelId: Id<"levels">,
  title: string
) {
  return `${makeTopicKey(subject, topicName, levelId)}::${normalizeKeyPart(title)}`;
}

function makePuzzleSetKey(
  subject: SeedSubject,
  topicName: string,
  levelId: Id<"levels">,
  title: string,
  puzzleType: SeedPuzzleType | string
) {
  return `${makeTopicKey(subject, topicName, levelId)}::${normalizeKeyPart(title)}::${normalizeKeyPart(
    puzzleType
  )}`;
}

function normalizeKeyPart(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function expectedVisualFromPrompt(prompt: string) {
  for (const entry of IMAGE_VISUAL_BY_WORD) {
    if (entry.pattern.test(prompt)) {
      return entry.visual;
    }
  }
  return null;
}

function getExpectedVisualUpdate(type: string, data: Record<string, unknown>) {
  if (type === "image-arithmetic" || type === "image-counter") {
    const prompt = typeof data.instruction === "string" ? data.instruction : "";
    const currentVisual = typeof data.image === "string" ? data.image : "";
    const expectedVisual = expectedVisualFromPrompt(prompt);
    if (!expectedVisual || !currentVisual || currentVisual === expectedVisual) {
      return null;
    }

    return {
      from: currentVisual,
      to: expectedVisual,
      prompt,
      data: { ...data, image: expectedVisual }
    };
  }

  if (type === "image-multichoice") {
    const prompt = typeof data.question === "string" ? data.question : "";
    const currentVisual = typeof data.imageUrl === "string" ? data.imageUrl : "";
    const expectedVisual = expectedVisualFromPrompt(prompt);
    if (!expectedVisual || !currentVisual || currentVisual === expectedVisual) {
      return null;
    }

    return {
      from: currentVisual,
      to: expectedVisual,
      prompt,
      data: { ...data, imageUrl: expectedVisual }
    };
  }

  return null;
}

function isResetTestDataEnabled() {
  if (process.env.DISABLE_TEST_DATA_RESET === "true") {
    return false;
  }

  if (process.env.ALLOW_PRODUCTION_RESET === "true") {
    return true;
  }

  const deployment = process.env.CONVEX_DEPLOYMENT?.trim().toLowerCase();
  if (deployment?.startsWith("dev:") || deployment?.startsWith("local:")) {
    return true;
  }
  if (deployment?.startsWith("prod:")) {
    return false;
  }

  if (process.env.NODE_ENV !== "production") {
    return true;
  }

  // Some Convex runtimes do not expose deployment metadata even for dev deployments.
  // In that case we allow reset unless explicitly disabled above.
  return true;
}

const SEED_PATH_NAMES: SeedPathName[] = [
  "Kinder Math",
  "Kinder Values",
  "Grade 1 Math",
  "Grade 1 Values",
  "Grade 2 Math",
  "Grade 2 Values",
  "Grade 3 Math",
  "Grade 3 Values",
  "Grade 4 Math",
  "Grade 4 Values",
  "Grade 5 Math",
  "Grade 5 Values",
  "Grade 6 Math",
  "Grade 6 Values"
];

const SEED_PATH_BY_NORMALIZED_NAME = new Map(
  SEED_PATH_NAMES.map((pathName) => [normalizeKeyPart(pathName), pathName] as const)
);

const SEED_PATH_BY_GRADE_AND_SUBJECT: Record<SeedGradeLevel, Record<SeedSubject, SeedPathName>> = {
  K: { MATH: "Kinder Math", VALUES: "Kinder Values" },
  "1": { MATH: "Grade 1 Math", VALUES: "Grade 1 Values" },
  "2": { MATH: "Grade 2 Math", VALUES: "Grade 2 Values" },
  "3": { MATH: "Grade 3 Math", VALUES: "Grade 3 Values" },
  "4": { MATH: "Grade 4 Math", VALUES: "Grade 4 Values" },
  "5": { MATH: "Grade 5 Math", VALUES: "Grade 5 Values" },
  "6": { MATH: "Grade 6 Math", VALUES: "Grade 6 Values" }
};

function getCanonicalSeedPathName(pathName: string): SeedPathName | null {
  return SEED_PATH_BY_NORMALIZED_NAME.get(normalizeKeyPart(pathName)) ?? null;
}

function deriveLegacySeedPathNames(pathName: string, legacyGradeLevel: SeedGradeLevel): SeedPathName[] {
  const normalized = normalizeKeyPart(pathName);
  const subject = normalized.endsWith(" values") ? "VALUES" : "MATH";

  if (normalized.startsWith("little explorers")) {
    return [SEED_PATH_BY_GRADE_AND_SUBJECT.K[subject]];
  }

  if (normalized.startsWith("super learners")) {
    return (["1", "2", "3", "4", "5", "6"] as const).map(
      (gradeLevel) => SEED_PATH_BY_GRADE_AND_SUBJECT[gradeLevel][subject]
    );
  }

  return [SEED_PATH_BY_GRADE_AND_SUBJECT[legacyGradeLevel][subject]];
}

function getSeedSubjectForPath(pathName: SeedPathName): SeedSubject {
  return pathName.endsWith("Values") ? "VALUES" : "MATH";
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function countByUserId<T extends { userId: Id<"users"> }>(rows: T[]) {
  const counts = new Map<Id<"users">, number>();

  for (const row of rows) {
    counts.set(row.userId, (counts.get(row.userId) ?? 0) + 1);
  }

  return counts;
}

function resolveStudentName({
  userName,
  displayName,
  email
}: {
  userName: string | undefined;
  displayName: string | undefined;
  email: string | undefined;
}) {
  const trimmedDisplayName = displayName?.trim();
  if (trimmedDisplayName) {
    return trimmedDisplayName;
  }

  const trimmedUserName = userName?.trim();
  if (trimmedUserName) {
    return trimmedUserName;
  }

  const emailLocalPart = email?.split("@")[0]?.trim();
  if (emailLocalPart) {
    return emailLocalPart;
  }

  return "Unnamed student";
}

async function deleteRows<TableName extends TableNames>(
  ctx: MutationCtx,
  rows: Array<Pick<Doc<TableName>, "_id">>
) {
  for (const row of rows) {
    await ctx.db.delete(row._id);
  }

  return rows.length;
}
