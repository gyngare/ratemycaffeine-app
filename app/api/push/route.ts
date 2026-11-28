import { NextResponse } from "next/server";
import { z } from "zod";
import { currentEmail } from "@/lib/auth";
import { db } from "@/lib/db";
import { pushReady, TOPICS } from "@/lib/push";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const Sub = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});
const Topics = z.array(z.enum(TOPICS)).max(TOPICS.length);

async function guard(req: Request) {
  if (!(await rateLimit(`push:${clientIp(req)}`, 20))) {
    return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  }
  if (!db() || !pushReady()) return NextResponse.json({ error: "Reminders are not set up on this server yet." }, { status: 503 });
  return null;
}

/** Subscribe this browser (or update its topics). */
export async function POST(req: Request) {
  const blocked = await guard(req);
  if (blocked) return blocked;
  const parsed = z
    .object({ subscription: Sub, device: z.string().uuid().optional(), topics: Topics.optional() })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid subscription." }, { status: 400 });
  const { subscription, device, topics } = parsed.data;
  const { error } = await db()!
    .from("push_subscriptions")
    .upsert(
      {
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        device_id: device ?? null,
        user_email: await currentEmail(),
        ...(topics ? { topics } : {}),
      },
      { onConflict: "endpoint" }
    );
  if (error) {
    console.error("push subscribe", error.message);
    return NextResponse.json({ error: "Could not turn on reminders. Try again later." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

/** Which topics this browser gets, for the settings switches. */
export async function PUT(req: Request) {
  const blocked = await guard(req);
  if (blocked) return blocked;
  const parsed = z.object({ endpoint: z.string().url().max(1000), topics: Topics.optional() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { endpoint, topics } = parsed.data;
  const client = db()!;
  if (topics) await client.from("push_subscriptions").update({ topics }).eq("endpoint", endpoint);
  const { data } = await client.from("push_subscriptions").select("topics").eq("endpoint", endpoint).maybeSingle();
  return NextResponse.json({ subscribed: !!data, topics: data?.topics ?? [] });
}

/** Turn reminders off for this browser. */
export async function DELETE(req: Request) {
  const blocked = await guard(req);
  if (blocked) return blocked;
  const parsed = z.object({ endpoint: z.string().url().max(1000) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  await db()!.from("push_subscriptions").delete().eq("endpoint", parsed.data.endpoint);
  return NextResponse.json({ ok: true });
}
