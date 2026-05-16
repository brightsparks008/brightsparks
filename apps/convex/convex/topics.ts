import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/admin";

const subject = v.union(v.literal("MATH"), v.literal("VALUES"));

export const listTopics = query({
  args: {
    subject: v.optional(subject),
    pathId: v.optional(v.id("learningPaths")),
    levelId: v.optional(v.id("levels")),
    search: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const [topics, levels, paths] = await Promise.all([
      ctx.db.query("topics").collect(),
      ctx.db.query("levels").collect(),
      ctx.db.query("learningPaths").collect()
    ]);
    const search = args.search?.trim().toLowerCase();
    const levelById = new Map(levels.map((level) => [level._id, level] as const));
    const pathById = new Map(paths.map((path) => [path._id, path] as const));

    return topics
      .map((topic) => {
        const level = topic.levelId ? levelById.get(topic.levelId) ?? null : null;
        const path = level ? pathById.get(level.pathId) ?? null : null;
        return {
          ...topic,
          level,
          path
        };
      })
      .filter((topic) => (args.subject ? topic.subject === args.subject : true))
      .filter((topic) => (args.pathId ? topic.level?.pathId === args.pathId : true))
      .filter((topic) => (args.levelId ? topic.levelId === args.levelId : true))
      .filter((topic) => (search ? topic.name.toLowerCase().includes(search) : true))
      .sort((left, right) => {
        const leftPathOrder = left.path?.displayOrder ?? Number.MAX_SAFE_INTEGER;
        const rightPathOrder = right.path?.displayOrder ?? Number.MAX_SAFE_INTEGER;
        if (leftPathOrder !== rightPathOrder) {
          return leftPathOrder - rightPathOrder;
        }
        const leftLevelOrder = left.level?.levelOrder ?? Number.MAX_SAFE_INTEGER;
        const rightLevelOrder = right.level?.levelOrder ?? Number.MAX_SAFE_INTEGER;
        if (leftLevelOrder !== rightLevelOrder) {
          return leftLevelOrder - rightLevelOrder;
        }
        const leftTopicOrder = left.topicOrder ?? Number.MAX_SAFE_INTEGER;
        const rightTopicOrder = right.topicOrder ?? Number.MAX_SAFE_INTEGER;
        if (leftTopicOrder !== rightTopicOrder) {
          return leftTopicOrder - rightTopicOrder;
        }
        return left.name.localeCompare(right.name);
      });
  }
});

export const createTopic = mutation({
  args: {
    name: v.string(),
    subject,
    color: v.string(),
    icon: v.string(),
    levelId: v.id("levels"),
    topicOrder: v.number()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Topic name is required.");
    }

    const level = await ctx.db.get(args.levelId);
    if (!level) {
      throw new ConvexError("Level not found.");
    }

    const now = Date.now();
    const topicId = await ctx.db.insert("topics", {
      name,
      subject: args.subject,
      color: args.color.trim(),
      icon: args.icon.trim(),
      levelId: args.levelId,
      topicOrder: args.topicOrder,
      createdAt: now,
      updatedAt: now
    });

    return { topicId };
  }
});

export const updateTopic = mutation({
  args: {
    topicId: v.id("topics"),
    name: v.string(),
    subject,
    color: v.string(),
    icon: v.string(),
    levelId: v.id("levels"),
    topicOrder: v.number()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.topicId);
    if (!existing) {
      throw new ConvexError("Topic not found.");
    }

    const name = args.name.trim();
    if (!name) {
      throw new ConvexError("Topic name is required.");
    }

    const level = await ctx.db.get(args.levelId);
    if (!level) {
      throw new ConvexError("Level not found.");
    }

    await ctx.db.patch(args.topicId, {
      name,
      subject: args.subject,
      color: args.color.trim(),
      icon: args.icon.trim(),
      levelId: args.levelId,
      topicOrder: args.topicOrder,
      updatedAt: Date.now()
    });

    return { topicId: args.topicId };
  }
});

export const deleteTopic = mutation({
  args: {
    topicId: v.id("topics")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.topicId);
    if (!existing) {
      throw new ConvexError("Topic not found.");
    }

    await ctx.db.delete(args.topicId);

    return { deleted: true as const };
  }
});
