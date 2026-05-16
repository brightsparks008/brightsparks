import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getLearnerStoreState = query({
  args: {
    deviceId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const deviceId = args.deviceId?.trim() ?? null;

    const shopItems = await ctx.db
      .query("shopItems")
      .withIndex("by_points")
      .order("asc")
      .collect();

    const sortedShopItems = shopItems.slice().sort(
      (a, b) => a.points - b.points || a.name.localeCompare(b.name)
    );

    if (userId) {
      const [earnedRows, spentRows, ownedRows] = await Promise.all([
        ctx.db.query("puzzlePointEarnings").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userPointSpendTransactions").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userOwnedShopItems").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ]);

      const pointsEarnedTotal = earnedRows.reduce((sum, r) => sum + r.points, 0);
      const pointsSpentTotal = spentRows.reduce((sum, r) => sum + r.pointsSpent, 0);

      return {
        pointsEarnedTotal,
        pointsSpentTotal,
        pointsBalance: Math.max(0, pointsEarnedTotal - pointsSpentTotal),
        ownedItemIds: ownedRows.map((r) => r.shopItemId),
        shopItems: sortedShopItems.map((item) => ({
          _id: item._id,
          name: item.name,
          image: item.image,
          points: item.points,
        })),
      };
    }

    if (!deviceId) {
      return {
        pointsEarnedTotal: 0,
        pointsSpentTotal: 0,
        pointsBalance: 0,
        ownedItemIds: [] as string[],
        shopItems: sortedShopItems.map((item) => ({
          _id: item._id,
          name: item.name,
          image: item.image,
          points: item.points,
        })),
      };
    }

    const [earnedRows, spentRows, ownedRows] = await Promise.all([
      ctx.db.query("guestPuzzlePointEarnings").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
      ctx.db.query("guestPointSpendTransactions").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
      ctx.db.query("guestOwnedShopItems").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
    ]);

    const pointsEarnedTotal = earnedRows.reduce((sum, r) => sum + r.points, 0);
    const pointsSpentTotal = spentRows.reduce((sum, r) => sum + r.pointsSpent, 0);

    return {
      pointsEarnedTotal,
      pointsSpentTotal,
      pointsBalance: Math.max(0, pointsEarnedTotal - pointsSpentTotal),
      ownedItemIds: ownedRows.map((r) => r.shopItemId as string),
      shopItems: sortedShopItems.map((item) => ({
        _id: item._id,
        name: item.name,
        image: item.image,
        points: item.points,
      })),
    };
  },
});

export const purchaseLearnerShopItem = mutation({
  args: {
    deviceId: v.optional(v.string()),
    shopItemId: v.id("shopItems"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const deviceId = args.deviceId?.trim() ?? null;
    const now = Date.now();

    const shopItem = await ctx.db.get(args.shopItemId);
    if (!shopItem) {
      throw new ConvexError("Shop item not found.");
    }

    if (userId) {
      const existing = await ctx.db
        .query("userOwnedShopItems")
        .withIndex("by_userId_shopItemId", (q) =>
          q.eq("userId", userId).eq("shopItemId", args.shopItemId)
        )
        .unique();

      if (existing) {
        throw new ConvexError("already_owned");
      }

      const [earnedRows, spentRows] = await Promise.all([
        ctx.db.query("puzzlePointEarnings").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
        ctx.db.query("userPointSpendTransactions").withIndex("by_userId", (q) => q.eq("userId", userId)).collect(),
      ]);

      const earned = earnedRows.reduce((sum, r) => sum + r.points, 0);
      const spent = spentRows.reduce((sum, r) => sum + r.pointsSpent, 0);
      const balance = Math.max(0, earned - spent);

      if (balance < shopItem.points) {
        throw new ConvexError("insufficient_balance");
      }

      await Promise.all([
        ctx.db.insert("userOwnedShopItems", {
          userId,
          shopItemId: args.shopItemId,
          purchasedAt: now,
        }),
        ctx.db.insert("userPointSpendTransactions", {
          userId,
          shopItemId: args.shopItemId,
          pointsSpent: shopItem.points,
          createdAt: now,
        }),
      ]);

      const updatedSpent = spent + shopItem.points;
      return {
        pointsEarnedTotal: earned,
        pointsSpentTotal: updatedSpent,
        pointsBalance: Math.max(0, earned - updatedSpent),
        purchasedShopItemId: args.shopItemId as string,
      };
    }

    if (!deviceId) {
      throw new ConvexError("device_id_required");
    }

    const existing = await ctx.db
      .query("guestOwnedShopItems")
      .withIndex("by_deviceId_shopItemId", (q) =>
        q.eq("deviceId", deviceId).eq("shopItemId", args.shopItemId)
      )
      .unique();

    if (existing) {
      throw new ConvexError("already_owned");
    }

    const [earnedRows, spentRows] = await Promise.all([
      ctx.db.query("guestPuzzlePointEarnings").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
      ctx.db.query("guestPointSpendTransactions").withIndex("by_deviceId", (q) => q.eq("deviceId", deviceId)).collect(),
    ]);

    const earned = earnedRows.reduce((sum, r) => sum + r.points, 0);
    const spent = spentRows.reduce((sum, r) => sum + r.pointsSpent, 0);
    const balance = Math.max(0, earned - spent);

    if (balance < shopItem.points) {
      throw new ConvexError("insufficient_balance");
    }

    await Promise.all([
      ctx.db.insert("guestOwnedShopItems", {
        deviceId,
        shopItemId: args.shopItemId,
        purchasedAt: now,
      }),
      ctx.db.insert("guestPointSpendTransactions", {
        deviceId,
        shopItemId: args.shopItemId,
        pointsSpent: shopItem.points,
        createdAt: now,
      }),
    ]);

    const updatedSpent = spent + shopItem.points;
    return {
      pointsEarnedTotal: earned,
      pointsSpentTotal: updatedSpent,
      pointsBalance: Math.max(0, earned - updatedSpent),
      purchasedShopItemId: args.shopItemId as string,
    };
  },
});
