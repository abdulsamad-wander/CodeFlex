import { v } from "convex/values";
import { mutation } from "./_generated/server";

export const syncUser = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    clerkId: v.string(),
    image: v.optional(v.string()),
  },

  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("clerkId"), args.clerkId))
      .first();

    if (existingUser) {
      console.log("✅ User already exists:", args.clerkId);
      return existingUser._id;
    }

    const userId = await ctx.db.insert("users", args);

    console.log("🔥 New user inserted:", userId);

    return userId;
  },
});
