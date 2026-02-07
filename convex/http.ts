import { httpRouter } from "convex/server";
import { Webhook } from "svix";
import { WebhookEvent } from "@clerk/nextjs/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/clerk_webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    console.log("🔥 Webhook hit");

    const secret = process.env.CLERK_WEBHOOK_SECRET;

    if (!secret) {
      console.error("❌ Missing webhook secret");
      return new Response("Missing secret", { status: 500 });
    }

    // ✅ Get RAW body (critical!)
    const body = await request.text();

    // ✅ Headers (safe access)
    const svixId =
      request.headers.get("svix-id") ||
      request.headers.get("svix_id");

    const svixTimestamp =
      request.headers.get("svix-timestamp") ||
      request.headers.get("svix_timestamp");

    const svixSignature =
      request.headers.get("svix-signature") ||
      request.headers.get("svix_signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      console.error("❌ Missing Svix headers");
      return new Response("Invalid headers", { status: 400 });
    }

    let event: WebhookEvent;

    try {
      const wh = new Webhook(secret);

      event = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as WebhookEvent;

      console.log("✅ Verified event:", event.type);
    } catch (err) {
      console.error("❌ Verification failed:", err);
      return new Response("Verification failed", { status: 400 });
    }

    // ✅ Handle Clerk user creation
    if (event.type === "user.created") {
      const data = event.data;

      const email = data.email_addresses?.[0]?.email_address;
      const name =
        `${data.first_name ?? ""} ${data.last_name ?? ""}`.trim();

      if (!email) {
        console.error("❌ Missing email");
        return new Response("No email", { status: 400 });
      }

      try {
        await ctx.runMutation(api.users.syncUser, {
          email,
          name,
          image: data.image_url,
          clerkId: data.id,
        });

        console.log("✅ User stored in DB");
      } catch (err) {
        console.error("❌ DB mutation failed:", err);
        return new Response("DB error", { status: 500 });
      }
    }

    return new Response("Webhook processed", { status: 200 });
  }),
});

export default http;
