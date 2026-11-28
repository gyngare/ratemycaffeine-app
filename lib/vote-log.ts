"use client";

/**
 * The votes cast in this browser, kept only in localStorage. Powers the daily battle progress,
 * "Your picks" on the leaderboard and the weekly streak, without an account.
 */
const LOG = "rmc:votes";
const DONE = "rmc:daily-done";
export const DAILY_ROUNDS = 5;
const MAX = 400;

export type VoteEntry = { winner: string; loser: string; agreed: boolean; at: string };

const listeners = new Set<() => void>();
let cache: { raw: string | null; log: VoteEntry[] } = { raw: null, log: [] };

function read(): VoteEntry[] {
  try {
    const raw = localStorage.getItem(LOG);
    if (raw !== cache.raw) cache = { raw, log: raw ? (JSON.parse(raw) as VoteEntry[]) : [] };
  } catch {
    cache = { raw: null, log: [] };
  }
  return cache.log;
}

export function subscribeVotes(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === LOG && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export const getVotes = () => read();
const EMPTY: VoteEntry[] = [];
export const getServerVotes = () => EMPTY;

/** Jakarta calendar day, so "today" flips at midnight WIB. */
export const jakartaDay = (t: Date | string = new Date()) => new Date(new Date(t).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

export function logVote(entry: Omit<VoteEntry, "at">) {
  try {
    const next = [...read(), { ...entry, at: new Date().toISOString() }].slice(-MAX);
    localStorage.setItem(LOG, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

export function todayStats(log: VoteEntry[]) {
  const today = jakartaDay();
  const votes = log.filter((v) => jakartaDay(v.at) === today);
  return { count: votes.length, agreed: votes.filter((v) => v.agreed).length };
}

/** The daily summary shows once per day. */
export function dailySummarySeen(): boolean {
  try {
    return localStorage.getItem(DONE) === jakartaDay();
  } catch {
    return true;
  }
}
export function markDailySummarySeen() {
  try {
    localStorage.setItem(DONE, jakartaDay());
  } catch {}
}

/** Drinks this browser voted for, most recent first, for "Your picks". */
export const pickedIds = (log: VoteEntry[]) => [...new Set(log.map((v) => v.winner).reverse())];
