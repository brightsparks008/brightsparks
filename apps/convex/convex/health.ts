import { queryGeneric } from "convex/server";

export const getStatus = queryGeneric({
  args: {},
  handler: async () => {
    return {
      source: "convex",
      status: "ok",
      timestamp: Date.now()
    };
  }
});
