import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/admin";

const IMAGE_UPLOAD_LOCK_SCOPE = "image_optimization_migration";
const IMAGE_UPLOAD_LOCK_TTL_MS = 2 * 60 * 1000;
const IMAGE_MIGRATION_BATCH_LIMIT = 50;

export const listMedia = query({
  args: {
    mimeType: v.optional(v.string()),
    search: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const allMedia = await ctx.db.query("media").withIndex("by_uploadedAt").order("desc").collect();

    const search = args.search?.trim().toLowerCase();

    return allMedia
      .filter((item) => (args.mimeType ? item.mimeType === args.mimeType : true))
      .filter((item) =>
        search
          ? item.filename.toLowerCase().includes(search) ||
            (item.tags ?? []).some((tag) => tag.toLowerCase().includes(search))
          : true
      );
  }
});

export const getImageUploadLockState = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireAdmin(ctx);
    const now = Date.now();
    const activeLock = await getActiveUploadLock(ctx, IMAGE_UPLOAD_LOCK_SCOPE, now);

    if (!activeLock) {
      return {
        isLocked: false as const,
        scope: IMAGE_UPLOAD_LOCK_SCOPE
      };
    }

    const ownerAdmin = await ctx.db
      .query("admins")
      .withIndex("by_userId", (q) => q.eq("userId", activeLock.ownerUserId))
      .unique();

    return {
      isLocked: true as const,
      scope: IMAGE_UPLOAD_LOCK_SCOPE,
      lockId: activeLock._id,
      startedAt: activeLock.startedAt,
      updatedAt: activeLock.updatedAt,
      expiresAt: activeLock.expiresAt,
      remainingMs: Math.max(0, activeLock.expiresAt - now),
      ownerUserId: activeLock.ownerUserId,
      ownerEmail: ownerAdmin?.email ?? null,
      isOwnedByCurrentAdmin: activeLock.ownerUserId === userId
    };
  }
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    await assertUploadsUnlocked(ctx);
    return await ctx.storage.generateUploadUrl();
  }
});

export const saveMedia = mutation({
  args: {
    storageId: v.id("_storage"),
    filename: v.string(),
    mimeType: v.string(),
    tags: v.optional(v.array(v.string()))
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await assertUploadsUnlocked(ctx);

    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) {
      throw new ConvexError("Failed to get URL for uploaded file.");
    }
    const storageMetadata = await ctx.db.system.get("_storage", args.storageId);

    const filename = args.filename.trim();
    if (!filename) {
      throw new ConvexError("Filename is required.");
    }

    const mediaId = await ctx.db.insert("media", {
      storageId: args.storageId,
      url,
      mimeType: args.mimeType,
      filename,
      tags: args.tags ?? [],
      ...(typeof storageMetadata?.size === "number" ? { sizeBytes: storageMetadata.size } : {}),
      uploadedAt: Date.now()
    });

    return { mediaId, url };
  }
});

export const getImageOptimizationDryRun = query({
  args: {
    runToken: v.optional(v.number())
  },
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const [mediaRows, topics, puzzles] = await Promise.all([
      ctx.db.query("media").withIndex("by_uploadedAt").order("desc").collect(),
      ctx.db.query("topics").collect(),
      ctx.db.query("puzzles").collect()
    ]);

    const imageMediaRows = mediaRows.filter((media) => isImageMimeType(media.mimeType));
    const mediaUrlSet = new Set(imageMediaRows.map((media) => media.url));
    const referenceCountByUrl = new Map<string, number>();

    for (const url of mediaUrlSet) {
      referenceCountByUrl.set(url, 0);
    }

    let topicIconReferenceCount = 0;
    const puzzleReferenceCountByType = {
      imageMultichoice: 0,
      wordToPictureMatching: 0,
      imageCounter: 0,
      imageArithmetic: 0,
      memoryMatch: 0,
      pictureToPictureMatching: 0
    };

    for (const topic of topics) {
      if (mediaUrlSet.has(topic.icon)) {
        topicIconReferenceCount += 1;
        referenceCountByUrl.set(topic.icon, (referenceCountByUrl.get(topic.icon) ?? 0) + 1);
      }
    }

    for (const puzzle of puzzles) {
      const matchedUrls = getRelevantPuzzleImageUrls(puzzle.type, puzzle.data).filter((url) =>
        mediaUrlSet.has(url)
      );
      if (matchedUrls.length === 0) {
        continue;
      }

      for (const url of matchedUrls) {
        referenceCountByUrl.set(url, (referenceCountByUrl.get(url) ?? 0) + 1);
      }

      if (puzzle.type === "image-multichoice") {
        puzzleReferenceCountByType.imageMultichoice += matchedUrls.length;
      } else if (puzzle.type === "word-to-picture-matching") {
        puzzleReferenceCountByType.wordToPictureMatching += matchedUrls.length;
      } else if (puzzle.type === "picture-to-picture-matching") {
        puzzleReferenceCountByType.pictureToPictureMatching += matchedUrls.length;
      } else if (puzzle.type === "image-counter") {
        puzzleReferenceCountByType.imageCounter += matchedUrls.length;
      } else if (puzzle.type === "image-arithmetic") {
        puzzleReferenceCountByType.imageArithmetic += matchedUrls.length;
      } else if (puzzle.type === "memory-match") {
        puzzleReferenceCountByType.memoryMatch += matchedUrls.length;
      }
    }

    const totalPuzzleReferenceCount =
      puzzleReferenceCountByType.imageMultichoice +
      puzzleReferenceCountByType.wordToPictureMatching +
      puzzleReferenceCountByType.imageCounter +
      puzzleReferenceCountByType.imageArithmetic +
      puzzleReferenceCountByType.memoryMatch +
      puzzleReferenceCountByType.pictureToPictureMatching;

    const candidates = imageMediaRows.map((media) => ({
      mediaId: media._id,
      storageId: media.storageId,
      filename: media.filename,
      mimeType: media.mimeType,
      url: media.url,
      sizeBytes: media.sizeBytes ?? null,
      uploadedAt: media.uploadedAt,
      referenceCount: referenceCountByUrl.get(media.url) ?? 0
    }));

    return {
      generatedAt: Date.now(),
      candidateCount: candidates.length,
      mediaLibraryUrlCount: mediaUrlSet.size,
      topicIconReferenceCount,
      totalPuzzleReferenceCount,
      totalReferenceCount: topicIconReferenceCount + totalPuzzleReferenceCount,
      puzzleReferenceCountByType,
      candidates
    };
  }
});

export const startImageOptimizationMigration = mutation({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireAdmin(ctx);
    const now = Date.now();
    const activeLock = await getActiveUploadLockForMutation(ctx, IMAGE_UPLOAD_LOCK_SCOPE, now);

    if (activeLock) {
      throw new ConvexError("Image optimization migration is already running.");
    }

    const lockId = await ctx.db.insert("mediaUploadLocks", {
      scope: IMAGE_UPLOAD_LOCK_SCOPE,
      ownerUserId: userId,
      startedAt: now,
      updatedAt: now,
      expiresAt: now + IMAGE_UPLOAD_LOCK_TTL_MS
    });

    return {
      lockId,
      scope: IMAGE_UPLOAD_LOCK_SCOPE,
      startedAt: now,
      expiresAt: now + IMAGE_UPLOAD_LOCK_TTL_MS
    };
  }
});

export const heartbeatImageOptimizationMigration = mutation({
  args: {
    lockId: v.id("mediaUploadLocks")
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    await assertValidMigrationLock(ctx, {
      lockId: args.lockId,
      ownerUserId: userId
    });

    const now = Date.now();
    const expiresAt = now + IMAGE_UPLOAD_LOCK_TTL_MS;
    await ctx.db.patch(args.lockId, {
      updatedAt: now,
      expiresAt
    });

    return { lockId: args.lockId, updatedAt: now, expiresAt };
  }
});

export const finishImageOptimizationMigration = mutation({
  args: {
    lockId: v.id("mediaUploadLocks")
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    const lock = await ctx.db.get(args.lockId);
    if (!lock) {
      return { released: false as const };
    }
    if (lock.scope !== IMAGE_UPLOAD_LOCK_SCOPE) {
      throw new ConvexError("Invalid migration lock scope.");
    }
    if (lock.ownerUserId !== userId) {
      throw new ConvexError("You do not own this migration lock.");
    }

    await ctx.db.delete(args.lockId);
    return { released: true as const };
  }
});

export const generateMigrationUploadUrl = mutation({
  args: {
    lockId: v.id("mediaUploadLocks")
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    await assertValidMigrationLock(ctx, {
      lockId: args.lockId,
      ownerUserId: userId
    });
    return await ctx.storage.generateUploadUrl();
  }
});

export const resolveMigrationStorageAsset = mutation({
  args: {
    lockId: v.id("mediaUploadLocks"),
    storageId: v.id("_storage")
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    await assertValidMigrationLock(ctx, {
      lockId: args.lockId,
      ownerUserId: userId
    });

    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) {
      throw new ConvexError("Failed to resolve URL for migrated image.");
    }

    const storageMetadata = await ctx.db.system.get("_storage", args.storageId);
    return {
      url,
      sizeBytes: typeof storageMetadata?.size === "number" ? storageMetadata.size : null,
      mimeType: typeof storageMetadata?.contentType === "string" ? storageMetadata.contentType : null
    };
  }
});

export const applyImageOptimizationBatch = mutation({
  args: {
    lockId: v.id("mediaUploadLocks"),
    items: v.array(
      v.object({
        mediaId: v.id("media"),
        filename: v.string(),
        oldStorageId: v.id("_storage"),
        oldUrl: v.string(),
        newStorageId: v.id("_storage"),
        newUrl: v.string(),
        newMimeType: v.string(),
        newSizeBytes: v.number()
      })
    )
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    await assertValidMigrationLock(ctx, {
      lockId: args.lockId,
      ownerUserId: userId
    });

    if (args.items.length === 0) {
      return {
        processedCount: 0,
        mediaUpdatedCount: 0,
        topicsUpdatedCount: 0,
        puzzlesUpdatedCount: 0,
        topicReferenceUpdates: 0,
        puzzleReferenceUpdates: 0,
        totalReferenceUpdates: 0,
        deletedOriginalCount: 0,
        failedEntries: [] as Array<{ mediaId: string; filename: string; reason: string }>,
        deleteFailures: [] as Array<{ mediaId: string; filename: string; reason: string }>
      };
    }

    if (args.items.length > IMAGE_MIGRATION_BATCH_LIMIT) {
      throw new ConvexError(
        `Batch is too large. Maximum supported batch size is ${IMAGE_MIGRATION_BATCH_LIMIT}.`
      );
    }

    const successfulItems: typeof args.items = [];
    const failedEntries: Array<{ mediaId: string; filename: string; reason: string }> = [];
    const urlRemap = new Map<string, string>();

    for (const item of args.items) {
      const media = await ctx.db.get(item.mediaId);
      if (!media) {
        failedEntries.push({
          mediaId: item.mediaId,
          filename: item.filename,
          reason: "Media row no longer exists."
        });
        continue;
      }
      if (media.storageId !== item.oldStorageId || media.url !== item.oldUrl) {
        failedEntries.push({
          mediaId: item.mediaId,
          filename: item.filename,
          reason: "Media row changed since dry run. Refresh dry run before retrying."
        });
        continue;
      }
      if (item.newStorageId === item.oldStorageId || item.newUrl === item.oldUrl) {
        failedEntries.push({
          mediaId: item.mediaId,
          filename: item.filename,
          reason: "Optimized upload did not produce a new asset."
        });
        continue;
      }

      successfulItems.push(item);
      urlRemap.set(item.oldUrl, item.newUrl);
    }

    if (successfulItems.length === 0) {
      return {
        processedCount: args.items.length,
        mediaUpdatedCount: 0,
        topicsUpdatedCount: 0,
        puzzlesUpdatedCount: 0,
        topicReferenceUpdates: 0,
        puzzleReferenceUpdates: 0,
        totalReferenceUpdates: 0,
        deletedOriginalCount: 0,
        failedEntries,
        deleteFailures: [] as Array<{ mediaId: string; filename: string; reason: string }>
      };
    }

    for (const item of successfulItems) {
      await ctx.db.patch(item.mediaId, {
        storageId: item.newStorageId,
        url: item.newUrl,
        mimeType: item.newMimeType,
        sizeBytes: item.newSizeBytes
      });
    }

    const topics = await ctx.db.query("topics").collect();
    let topicsUpdatedCount = 0;
    let topicReferenceUpdates = 0;
    for (const topic of topics) {
      const nextIcon = urlRemap.get(topic.icon);
      if (!nextIcon || nextIcon === topic.icon) {
        continue;
      }
      await ctx.db.patch(topic._id, { icon: nextIcon });
      topicsUpdatedCount += 1;
      topicReferenceUpdates += 1;
    }

    const puzzles = await ctx.db.query("puzzles").collect();
    let puzzlesUpdatedCount = 0;
    let puzzleReferenceUpdates = 0;
    for (const puzzle of puzzles) {
      const remapResult = remapPuzzleDataForMigration(puzzle.type, puzzle.data, urlRemap);
      if (!remapResult.changed) {
        continue;
      }

      await ctx.db.patch(puzzle._id, { data: remapResult.data });
      puzzlesUpdatedCount += 1;
      puzzleReferenceUpdates += remapResult.remappedUrls;
    }

    const deletedStorageIds = new Set<string>();
    let deletedOriginalCount = 0;
    const deleteFailures: Array<{ mediaId: string; filename: string; reason: string }> = [];

    for (const item of successfulItems) {
      const storageIdKey = item.oldStorageId;
      if (deletedStorageIds.has(storageIdKey)) {
        continue;
      }

      try {
        await ctx.storage.delete(item.oldStorageId);
        deletedStorageIds.add(storageIdKey);
        deletedOriginalCount += 1;
      } catch {
        deleteFailures.push({
          mediaId: item.mediaId,
          filename: item.filename,
          reason: "Failed to delete original storage file."
        });
      }
    }

    return {
      processedCount: args.items.length,
      mediaUpdatedCount: successfulItems.length,
      topicsUpdatedCount,
      puzzlesUpdatedCount,
      topicReferenceUpdates,
      puzzleReferenceUpdates,
      totalReferenceUpdates: topicReferenceUpdates + puzzleReferenceUpdates,
      deletedOriginalCount,
      failedEntries,
      deleteFailures
    };
  }
});

export const deleteMedia = mutation({
  args: {
    mediaId: v.id("media")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const media = await ctx.db.get(args.mediaId);
    if (!media) {
      throw new ConvexError("Media not found.");
    }

    await ctx.storage.delete(media.storageId);
    await ctx.db.delete(args.mediaId);

    return { deleted: true as const };
  }
});

export const updateMediaTags = mutation({
  args: {
    mediaId: v.id("media"),
    tags: v.array(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const media = await ctx.db.get(args.mediaId);
    if (!media) {
      throw new ConvexError("Media not found.");
    }

    await ctx.db.patch(args.mediaId, {
      tags: args.tags
    });

    return { mediaId: args.mediaId };
  }
});

async function assertUploadsUnlocked(ctx: MutationCtx) {
  const activeLock = await getActiveUploadLockForMutation(ctx, IMAGE_UPLOAD_LOCK_SCOPE, Date.now());
  if (activeLock) {
    throw new ConvexError(
      "Image uploads are temporarily locked while image optimization migration is running."
    );
  }
}

async function assertValidMigrationLock(
  ctx: MutationCtx,
  args: {
    lockId: Id<"mediaUploadLocks">;
    ownerUserId: Id<"users">;
  }
) {
  const lock = await ctx.db.get(args.lockId);
  if (!lock) {
    throw new ConvexError("Migration lock not found. Start migration again.");
  }
  if (lock.scope !== IMAGE_UPLOAD_LOCK_SCOPE) {
    throw new ConvexError("Invalid migration lock scope.");
  }
  if (lock.ownerUserId !== args.ownerUserId) {
    throw new ConvexError("You do not own this migration lock.");
  }
  if (lock.expiresAt <= Date.now()) {
    await ctx.db.delete(lock._id);
    throw new ConvexError("Migration lock expired. Start migration again.");
  }

  return lock;
}

async function getActiveUploadLock(
  ctx: QueryCtx | MutationCtx,
  scope: string,
  now: number
) {
  const locks = await ctx.db
    .query("mediaUploadLocks")
    .withIndex("by_scope", (q) => q.eq("scope", scope))
    .collect();

  return locks
    .filter((lock) => lock.expiresAt > now)
    .sort((left, right) => right.updatedAt - left.updatedAt)[0];
}

async function getActiveUploadLockForMutation(
  ctx: MutationCtx,
  scope: string,
  now: number
) {
  const locks = await ctx.db
    .query("mediaUploadLocks")
    .withIndex("by_scope", (q) => q.eq("scope", scope))
    .collect();

  for (const lock of locks) {
    if (lock.expiresAt <= now) {
      await ctx.db.delete(lock._id);
    }
  }

  return locks
    .filter((lock) => lock.expiresAt > now)
    .sort((left, right) => right.updatedAt - left.updatedAt)[0];
}

function isImageMimeType(mimeType: string) {
  return mimeType.toLowerCase().startsWith("image/");
}

function getRelevantPuzzleImageUrls(type: string, data: unknown) {
  const record = asRecord(data);
  if (!record) {
    return [] as string[];
  }

  if (type === "image-multichoice") {
    const imageUrl = toNonEmptyString(record.imageUrl);
    return imageUrl ? [imageUrl] : [];
  }

  if (type === "word-to-picture-matching") {
    if (!Array.isArray(record.pairs)) {
      return [] as string[];
    }
    return record.pairs
      .map((pair) => asRecord(pair))
      .map((pair) => toNonEmptyString(pair?.imageUrl))
      .filter((value): value is string => value !== null);
  }

  if (type === "picture-to-picture-matching") {
    if (!Array.isArray(record.pairs)) {
      return [] as string[];
    }
    const urls: string[] = [];
    for (const pair of record.pairs) {
      const pairRecord = asRecord(pair);
      if (!pairRecord) {
        continue;
      }
      const sourceImageUrl = toNonEmptyString(pairRecord.sourceImageUrl);
      if (sourceImageUrl) {
        urls.push(sourceImageUrl);
      }
      const targetImageUrl = toNonEmptyString(pairRecord.targetImageUrl);
      if (targetImageUrl) {
        urls.push(targetImageUrl);
      }
    }
    return urls;
  }

  if (type === "image-counter") {
    const image = toNonEmptyString(record.image);
    return image ? [image] : [];
  }

  if (type === "image-arithmetic") {
    const image = toNonEmptyString(record.image);
    return image ? [image] : [];
  }

  if (type === "memory-match") {
    if (!Array.isArray(record.pairs)) {
      return [] as string[];
    }
    const urls: string[] = [];
    for (const pair of record.pairs) {
      const pairRecord = asRecord(pair);
      if (!pairRecord) {
        continue;
      }
      const left = asRecord(pairRecord.left);
      const right = asRecord(pairRecord.right);
      const leftImage = getMemorySideImageUrl(left);
      if (leftImage) {
        urls.push(leftImage);
      }
      const rightImage = getMemorySideImageUrl(right);
      if (rightImage) {
        urls.push(rightImage);
      }
    }
    return urls;
  }

  return [] as string[];
}

function remapPuzzleDataForMigration(type: string, data: unknown, urlRemap: Map<string, string>) {
  const record = asRecord(data);
  if (!record) {
    return {
      changed: false,
      remappedUrls: 0,
      data
    };
  }

  if (type === "image-multichoice") {
    const imageUrl = toNonEmptyString(record.imageUrl);
    if (!imageUrl) {
      return { changed: false, remappedUrls: 0, data };
    }
    const nextUrl = urlRemap.get(imageUrl);
    if (!nextUrl || nextUrl === imageUrl) {
      return { changed: false, remappedUrls: 0, data };
    }
    return {
      changed: true,
      remappedUrls: 1,
      data: { ...record, imageUrl: nextUrl }
    };
  }

  if (type === "word-to-picture-matching") {
    if (!Array.isArray(record.pairs)) {
      return { changed: false, remappedUrls: 0, data };
    }
    let remappedUrls = 0;
    let changed = false;
    const nextPairs = record.pairs.map((pair) => {
      const pairRecord = asRecord(pair);
      if (!pairRecord) {
        return pair;
      }
      const currentUrl = toNonEmptyString(pairRecord.imageUrl);
      if (!currentUrl) {
        return pair;
      }
      const nextUrl = urlRemap.get(currentUrl);
      if (!nextUrl || nextUrl === currentUrl) {
        return pair;
      }
      changed = true;
      remappedUrls += 1;
      return { ...pairRecord, imageUrl: nextUrl };
    });
    if (!changed) {
      return { changed: false, remappedUrls: 0, data };
    }
    return {
      changed: true,
      remappedUrls,
      data: { ...record, pairs: nextPairs }
    };
  }

  if (type === "picture-to-picture-matching") {
    if (!Array.isArray(record.pairs)) {
      return { changed: false, remappedUrls: 0, data };
    }
    let remappedUrls = 0;
    let changed = false;
    const nextPairs = record.pairs.map((pair) => {
      const pairRecord = asRecord(pair);
      if (!pairRecord) {
        return pair;
      }

      let pairChanged = false;
      const sourceUrl = toNonEmptyString(pairRecord.sourceImageUrl);
      const nextSourceUrl = sourceUrl ? urlRemap.get(sourceUrl) : undefined;
      if (sourceUrl && nextSourceUrl && nextSourceUrl !== sourceUrl) {
        remappedUrls += 1;
        pairChanged = true;
      }

      const targetUrl = toNonEmptyString(pairRecord.targetImageUrl);
      const nextTargetUrl = targetUrl ? urlRemap.get(targetUrl) : undefined;
      if (targetUrl && nextTargetUrl && nextTargetUrl !== targetUrl) {
        remappedUrls += 1;
        pairChanged = true;
      }

      if (!pairChanged) {
        return pair;
      }
      changed = true;

      return {
        ...pairRecord,
        ...(nextSourceUrl ? { sourceImageUrl: nextSourceUrl } : {}),
        ...(nextTargetUrl ? { targetImageUrl: nextTargetUrl } : {})
      };
    });

    if (!changed) {
      return { changed: false, remappedUrls: 0, data };
    }

    return {
      changed: true,
      remappedUrls,
      data: {
        ...record,
        pairs: nextPairs
      }
    };
  }

  if (type === "image-counter") {
    const currentImage = toNonEmptyString(record.image);
    if (!currentImage) {
      return { changed: false, remappedUrls: 0, data };
    }
    const nextImage = urlRemap.get(currentImage);
    if (!nextImage || nextImage === currentImage) {
      return { changed: false, remappedUrls: 0, data };
    }
    return {
      changed: true,
      remappedUrls: 1,
      data: { ...record, image: nextImage }
    };
  }

  if (type === "image-arithmetic") {
    const currentImage = toNonEmptyString(record.image);
    if (!currentImage) {
      return { changed: false, remappedUrls: 0, data };
    }
    const nextImage = urlRemap.get(currentImage);
    if (!nextImage || nextImage === currentImage) {
      return { changed: false, remappedUrls: 0, data };
    }
    return {
      changed: true,
      remappedUrls: 1,
      data: { ...record, image: nextImage }
    };
  }

  if (type === "memory-match") {
    if (!Array.isArray(record.pairs)) {
      return { changed: false, remappedUrls: 0, data };
    }
    let remappedUrls = 0;
    let changed = false;
    const nextPairs = record.pairs.map((pair) => {
      const pairRecord = asRecord(pair);
      if (!pairRecord) {
        return pair;
      }

      const leftRemap = remapMemorySide(pairRecord.left, urlRemap);
      const rightRemap = remapMemorySide(pairRecord.right, urlRemap);

      if (!leftRemap.changed && !rightRemap.changed) {
        return pair;
      }

      changed = true;
      remappedUrls += leftRemap.remappedUrls + rightRemap.remappedUrls;
      return {
        ...pairRecord,
        ...(leftRemap.changed ? { left: leftRemap.value } : {}),
        ...(rightRemap.changed ? { right: rightRemap.value } : {})
      };
    });

    if (!changed) {
      return { changed: false, remappedUrls: 0, data };
    }
    return {
      changed: true,
      remappedUrls,
      data: {
        ...record,
        pairs: nextPairs
      }
    };
  }

  return { changed: false, remappedUrls: 0, data };
}

function remapMemorySide(value: unknown, urlRemap: Map<string, string>) {
  const side = asRecord(value);
  if (!side || side.mode !== "image") {
    return {
      changed: false,
      remappedUrls: 0,
      value
    };
  }
  const currentValue = toNonEmptyString(side.value);
  if (!currentValue) {
    return {
      changed: false,
      remappedUrls: 0,
      value
    };
  }
  const nextValue = urlRemap.get(currentValue);
  if (!nextValue || nextValue === currentValue) {
    return {
      changed: false,
      remappedUrls: 0,
      value
    };
  }

  return {
    changed: true,
    remappedUrls: 1,
    value: {
      ...side,
      value: nextValue
    }
  };
}

function getMemorySideImageUrl(value: Record<string, unknown> | null) {
  if (!value || value.mode !== "image") {
    return null;
  }
  return toNonEmptyString(value.value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
