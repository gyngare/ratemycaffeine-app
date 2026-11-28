"use client";

import { deviceId } from "./device-id";

export type Topic = "streak" | "weekly" | "photo";
const ASKED = "rmc:push-asked";
const ASK_AGAIN_AFTER = 14 * 86_400_000;

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration("/")) ?? (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Asks the browser for permission (must follow a tap), subscribes and saves it on the server. */
export async function turnOnPush(topics?: Topic[]): Promise<"on" | "denied" | "failed"> {
  if (!pushSupported()) return "failed";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";
  try {
    const reg = await registration();
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!) }));
    const res = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub.toJSON(), device: deviceId() || undefined, topics }),
    });
    return res.ok ? "on" : "failed";
  } catch {
    return "failed";
  }
}

export async function turnOffPush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

export async function pushTopics(topics?: Topic[]): Promise<{ subscribed: boolean; topics: Topic[] }> {
  const sub = await currentSubscription();
  if (!sub) return { subscribed: false, topics: [] };
  const res = await fetch("/api/push", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: sub.endpoint, topics }),
  }).catch(() => null);
  return res?.ok ? res.json() : { subscribed: true, topics: topics ?? [] };
}

/**
 * Ask at a moment of value (after a daily battle, after a check in), never on arrival.
 * Shows the opt in sheet if the browser can do push, has not decided yet, and we have not asked lately.
 */
export function askForPushLater() {
  try {
    if (!pushSupported() || Notification.permission !== "default") return;
    if (Date.now() - Number(localStorage.getItem(ASKED) ?? 0) < ASK_AGAIN_AFTER) return;
    localStorage.setItem(ASKED, String(Date.now()));
    setTimeout(() => window.dispatchEvent(new CustomEvent("rmc:push-ask")), 1200);
  } catch {}
}
