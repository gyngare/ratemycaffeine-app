import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { weeklyHighlights } from "@/lib/data";
import { pushReady, sendPush, type PushRow } from "@/lib/push";
import { computeStreak } from "@/lib/streak";

/**
 * Daily reminder job, run by Vercel Cron at 10:00 UTC (17:00 in Jakarta, see vercel.json).
 *   Friday: "Your streak ends Sunday" to people whose weekly streak is alive but not done this week.
 *   Monday: "This week's top drink" to people who chose the weekly digest.
 * Every person gets at most 2 reminders a week (see WEEKLY_CAP in lib/push.ts).
 *
 * Protected by CRON_SECRET (Vercel sends it as a Bearer token). For testing:
 *   /api/cron/push?run=streak|weekly   run a job on any day
 *   /api/cron/push?test=<device id>    send a test notification to one browser
 *   &dry=1                             count only, send nothing
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const WEEKS_BACK = 12;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const client = db();
  if (!client || !pushReady()) return NextResponse.json({ error: "Push is not configured." }, { status: 503 });

  const url = new URL(req.url);
  const dry = url.searchParams.get("dry") === "1";
  const day = new Date(Date.now() + 7 * 3_600_000).getUTCDay(); // Jakarta weekday, 0 = Sunday
  const run = url.searchParams.get("run") ?? (day === 5 ? "streak" : day === 1 ? "weekly" : null);
  const test = url.searchParams.get("test");

  if (test) {
    const { data } = await client.from("push_subscriptions").select("*").eq("device_id", test);
    const rows = (data ?? []) as PushRow[];
    const results = dry
      ? rows.map(() => "dry")
      : await Promise.all(
          rows.map((r) =>
            sendPush(r, { title: "Test from ratemycaffeine", body: "Reminders work on this device.", url: "/passport", tag: "test" }, { ignoreCap: true })
          )
        );
    return NextResponse.json({ test: true, subscriptions: rows.length, results });
  }
  if (!run) return NextResponse.json({ skipped: "Nothing scheduled today." });

  const { data } = await client.from("push_subscriptions").select("*").contains("topics", [run]);
  const rows = (data ?? []) as PushRow[];
  const tally: Record<string, number> = {};
  const count = (k: string) => (tally[k] = (tally[k] ?? 0) + 1);

  if (run === "weekly") {
    const h = await weeklyHighlights();
    if (!h.topDrink) return NextResponse.json({ skipped: "No votes this week, nothing to report." });
    const payload = {
      title: "This week's top drink in Jaksel",
      body: `${h.topDrink.name} at ${h.topDrink.cafe_name} won the most battles. Do you agree?`,
      url: "/battle?source=push-weekly",
      tag: "weekly",
    };
    for (const r of rows) count(dry ? "dry" : await sendPush(r, payload));
    return NextResponse.json({ run, subscriptions: rows.length, ...tally });
  }

  if (run === "streak") {
    const since = new Date(Date.now() - WEEKS_BACK * 7 * 86_400_000).toISOString();
    const devices = [...new Set(rows.map((r) => r.device_id).filter(Boolean))] as string[];
    const emails = [...new Set(rows.map((r) => r.user_email).filter(Boolean))] as string[];
    const [votes, checkins] = await Promise.all([
      devices.length
        ? client.from("battles").select("device_id, created_at").in("device_id", devices).gte("created_at", since).limit(20000)
        : Promise.resolve({ data: [] as { device_id: string; created_at: string }[] }),
      emails.length
        ? client.from("checkins").select("user_email, created_at").in("user_email", emails).gte("created_at", since).limit(20000)
        : Promise.resolve({ data: [] as { user_email: string; created_at: string }[] }),
    ]);
    for (const r of rows) {
      const s = computeStreak({
        votes: (votes.data ?? []).filter((v) => v.device_id === r.device_id).map((v) => v.created_at),
        checkins: (checkins.data ?? []).filter((c) => c.user_email === r.user_email).map((c) => c.created_at),
      });
      if (!s.atRisk) {
        count("not at risk");
        continue;
      }
      const payload = {
        title: `Your ${s.weeks} week streak ends Sunday`,
        body: "One check in or 3 quick battle votes keeps it going.",
        url: "/battle?source=push-streak",
        tag: "streak",
        badge: true,
      };
      count(dry ? "dry" : await sendPush(r, payload));
    }
    return NextResponse.json({ run, subscriptions: rows.length, ...tally });
  }

  return NextResponse.json({ error: `Unknown job ${run}` }, { status: 400 });
}
