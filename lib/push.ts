import "server-only";
import * as webpush from "web-push";
import { db } from "./db";
import { weekKey } from "./streak";

/**
 * Web push with VAPID (free, no third party service). Keys come from environment variables:
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (a mailto: address)
 * Generate them once with: pnpm push:keys
 */
export const TOPICS = ["streak", "weekly", "photo"] as const;
export type Topic = (typeof TOPICS)[number];
/** No more than this many reminders per person per week, whatever happens. */
export const WEEKLY_CAP = 2;

export type PushRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  device_id: string | null;
  user_email: string | null;
  topics: string[];
  sent_this_week: number;
  week_start: string | null;
};

export type PushPayload = { title: string; body: string; url: string; tag?: string; badge?: boolean };

let configured: boolean | null = null;
export function pushReady(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (configured = false);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:hello@ratemycaffeine.com", pub, priv);
  return (configured = true);
}

/** Sends one notification, honoring the weekly cap. Expired subscriptions are removed. */
export async function sendPush(row: PushRow, payload: PushPayload, opts: { ignoreCap?: boolean } = {}): Promise<"sent" | "capped" | "gone" | "failed"> {
  const client = db();
  if (!client || !pushReady()) return "failed";
  const week = weekKey(new Date());
  const sentThisWeek = row.week_start === week ? row.sent_this_week : 0;
  if (!opts.ignoreCap && sentThisWeek >= WEEKLY_CAP) return "capped";
  try {
    await webpush.sendNotification(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 12, urgency: "normal", topic: payload.tag }
    );
    await client
      .from("push_subscriptions")
      .update({ last_sent_at: new Date().toISOString(), sent_this_week: sentThisWeek + 1, week_start: week })
      .eq("id", row.id);
    return "sent";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await client.from("push_subscriptions").delete().eq("id", row.id);
      return "gone";
    }
    console.error("push failed", status, (e as Error).message);
    return "failed";
  }
}
