/**
 * Weekly streaks. A week (Monday to Sunday, Jakarta time) counts when someone checks in at least once
 * or votes in at least VOTES_PER_WEEK battles. Weekly rather than daily, because people work from
 * cafes a few times a week, and a daily streak would punish normal behaviour.
 * One "saver" per calendar month can cover a single missed week.
 */
export const VOTES_PER_WEEK = 3;
const DAY = 86_400_000;
const JAKARTA_OFFSET = 7 * 3_600_000;

/** Monday 00:00 Jakarta time of the week containing `t`, as a yyyy-mm-dd key. */
export function weekKey(t: Date | number | string): string {
  const ms = new Date(t).getTime() + JAKARTA_OFFSET;
  const d = new Date(ms);
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * DAY);
  return monday.toISOString().slice(0, 10);
}

function previousWeek(key: string): string {
  return new Date(new Date(`${key}T00:00:00Z`).getTime() - 7 * DAY).toISOString().slice(0, 10);
}

export type StreakInput = { checkins: (Date | string)[]; votes: (Date | string)[]; savers?: string[] };
export type Streak = {
  /** Weeks in a row up to and including this week (or last week, if this week is not done yet). */
  weeks: number;
  /** This week already counts. */
  thisWeekDone: boolean;
  /** Votes so far this week, toward VOTES_PER_WEEK. */
  votesThisWeek: number;
  /** The streak is alive but this week is not done yet: worth a reminder. */
  atRisk: boolean;
  best: number;
};

export function computeStreak({ checkins, votes, savers = [] }: StreakInput, now: Date = new Date()): Streak {
  const active = new Set<string>(savers);
  for (const c of checkins) active.add(weekKey(c));
  const votesPerWeek = new Map<string, number>();
  for (const v of votes) {
    const k = weekKey(v);
    votesPerWeek.set(k, (votesPerWeek.get(k) ?? 0) + 1);
  }
  for (const [k, n] of votesPerWeek) if (n >= VOTES_PER_WEEK) active.add(k);

  const current = weekKey(now);
  const thisWeekDone = active.has(current);
  let weeks = 0;
  for (let k = thisWeekDone ? current : previousWeek(current); active.has(k); k = previousWeek(k)) weeks++;

  // Longest run ever, for the passport.
  let best = 0;
  for (const k of active) {
    if (active.has(previousWeek(k))) continue;
    let run = 0;
    for (let w = k; active.has(w); w = new Date(new Date(`${w}T00:00:00Z`).getTime() + 7 * DAY).toISOString().slice(0, 10)) run++;
    best = Math.max(best, run);
  }

  return { weeks, thisWeekDone, votesThisWeek: votesPerWeek.get(current) ?? 0, atRisk: weeks > 0 && !thisWeekDone, best };
}
