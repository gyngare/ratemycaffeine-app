"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { FireIcon } from "@phosphor-icons/react";
import { computeStreak, VOTES_PER_WEEK } from "@/lib/streak";
import { getServerVotes, getVotes, subscribeVotes } from "@/lib/vote-log";
import { cn } from "@/lib/utils";

/**
 * Weekly streak: a week counts with one check in or three battle votes. Check ins come from the server,
 * votes from this browser's log. Weekly, not daily, so normal cafe habits are enough to keep it.
 */
export default function StreakCard({ checkinDates }: { checkinDates: string[] }) {
  const log = useSyncExternalStore(subscribeVotes, getVotes, getServerVotes);
  const s = computeStreak({ checkins: checkinDates, votes: log.map((v) => v.at) });
  const votesLeft = Math.max(0, VOTES_PER_WEEK - s.votesThisWeek);

  return (
    <section aria-label="Weekly streak" className={cn("flex flex-col gap-3 rounded-3xl border p-6", s.atRisk ? "border-accent bg-surface-2" : "border-line bg-surface-1")}>
      <div className="flex items-center gap-3">
        <span className={cn("grid size-12 place-items-center rounded-2xl", s.weeks ? "bg-accent text-accent-fg" : "bg-surface-3 text-subtle")}>
          <FireIcon className="size-6" weight={s.weeks ? "fill" : "regular"} />
        </span>
        <div>
          <p className="heading-6 tabular-nums">
            {s.weeks} week{s.weeks === 1 ? "" : "s"} streak
          </p>
          <p className="caption-5 text-muted tabular-nums">Best: {Math.max(s.best, s.weeks)} weeks</p>
        </div>
      </div>
      <p className="body-6 text-muted">
        {s.thisWeekDone
          ? "This week counts. See you next week."
          : s.atRisk
            ? `Keep it alive: check in once, or vote in ${votesLeft} more ${votesLeft === 1 ? "battle" : "battles"} before Sunday night.`
            : `Start one: check in once, or vote in ${VOTES_PER_WEEK} battles this week.`}
      </p>
      {!s.thisWeekDone && (
        <>
          <div className="flex gap-1.5" aria-label={`${s.votesThisWeek} of ${VOTES_PER_WEEK} votes this week`} role="img">
            {Array.from({ length: VOTES_PER_WEEK }, (_, i) => (
              <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < s.votesThisWeek ? "bg-accent" : "bg-surface-3")} />
            ))}
          </div>
          <div className="flex gap-2">
            <Link href="/battle" className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-fg px-3 button-sm text-canvas active:scale-[0.98]">
              Vote now
            </Link>
            <Link href="/cafes?checkin=1" className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-surface-3 px-3 button-sm active:scale-[0.98]">
              Check in
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
