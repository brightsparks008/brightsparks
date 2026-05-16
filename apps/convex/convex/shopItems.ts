import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/admin";

function validateName(name: string) {
  const normalized = name.trim();
  if (normalized.length < 2) {
    throw new ConvexError("Name must be at least 2 characters.");
  }
  return normalized;
}

function validateImage(image: string) {
  const normalized = image.trim();
  if (!normalized) {
    throw new ConvexError("Image is required.");
  }
  return normalized;
}

function validatePoints(points: number) {
  if (!Number.isInteger(points) || points <= 0) {
    throw new ConvexError("Points must be a whole number greater than 0.");
  }
  return points;
}

export const listShopItems = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const items = await ctx.db.query("shopItems").collect();
    return items.sort((left, right) => {
      if (left.points !== right.points) {
        return right.points - left.points;
      }
      return left.name.localeCompare(right.name);
    });
  }
});

export const createShopItem = mutation({
  args: {
    name: v.string(),
    image: v.string(),
    points: v.number()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const now = Date.now();
    const shopItemId = await ctx.db.insert("shopItems", {
      name: validateName(args.name),
      image: validateImage(args.image),
      points: validatePoints(args.points),
      createdAt: now,
      updatedAt: now
    });

    return { shopItemId };
  }
});

export const updateShopItem = mutation({
  args: {
    shopItemId: v.id("shopItems"),
    name: v.string(),
    image: v.string(),
    points: v.number()
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.shopItemId);
    if (!existing) {
      throw new ConvexError("Shop item not found.");
    }

    await ctx.db.patch(args.shopItemId, {
      name: validateName(args.name),
      image: validateImage(args.image),
      points: validatePoints(args.points),
      updatedAt: Date.now()
    });

    return { shopItemId: args.shopItemId };
  }
});

export const deleteShopItem = mutation({
  args: {
    shopItemId: v.id("shopItems")
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const existing = await ctx.db.get(args.shopItemId);
    if (!existing) {
      throw new ConvexError("Shop item not found.");
    }

    await ctx.db.delete(args.shopItemId);
    return { deleted: true as const };
  }
});
