"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { LockSimpleIcon, MedalIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import Confetti from "@/components/battle/confetti";
import type { Badge } from "@/lib/passport";
import { computeStreak } from "@/lib/streak";
import { getServerVotes, getVotes, subscribeVotes } from "@/lib/vote-log";
import { haptic } from "@/lib/haptics";
import { playTing } from "@/lib/sound";
import { cn } from "@/lib/utils";

const SEEN = "rmc:badges-seen";

const goal = (id: string, title: string, description: string, have: number, need: number): Badge => ({
  id,
  title,
  description,
  earned: have >= need,
  progress: `${Math.min(have, need)}/${need}`,
});

/**
 * Passport badges: the check in badges from the server plus vote and streak badges from this browser.
 * A badge earned since the last visit gets a reveal (a variable reward), once.
 */
export default function BadgeGrid({ serverBadges, checkinDates }: { serverBadges: Badge[]; checkinDates: string[] }) {
  const log = useSyncExternalStore(subscribeVotes, getVotes, getServerVotes);
  const streak = computeStreak({ checkins: checkinDates, votes: log.map((v) => v.at) });
  const badges = [
    ...serverBadges,
    goal("first-vote", "First vote", "Vote in a drink battle", log.length, 1),
    goal("tastemaker", "Tastemaker", "Vote in 50 battles", log.length, 50),
    goal("weekly-regular", "Weekly regular", "Keep a 4 week streak", Math.max(streak.best, streak.weeks), 4),
  ];
  const earnedIds = badges.filter((b) => b.earned).map((b) => b.id).join(",");
  const [reveal, setReveal] = useState<Badge | null>(null);

  useEffect(() => {
    const earned = earnedIds ? earnedIds.split(",") : [];
    try {
      const raw = localStorage.getItem(SEEN);
      // First visit to the passport: everything so far counts as seen, no wall of reveals.
      const seen: string[] = raw ? JSON.parse(raw) : earned;
      const fresh = earned.find((id) => !seen.includes(id));
      localStorage.setItem(SEEN, JSON.stringify([...new Set([...seen, ...earned])]));
      if (raw && fresh) {
        const t = setTimeout(() => {
          setReveal(badges.find((b) => b.id === fresh) ?? null);
          playTing();
          haptic("success");
        }, 600);
        return () => clearTimeout(t);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps -- badges derive from earnedIds
  }, [earnedIds]);

  const earned = badges.filter((b) => b.earned).length;

  return (
    <>
      <p className="caption-2 text-muted tabular-nums" data-badge-count>
        {earned} of {badges.length} earned
      </p>
      <ul
        tabIndex={0}
        aria-label="Badges, scroll sideways for more"
        className="-mx-4 mt-4 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
      >
        {[...badges]
          .sort((x, y) => Number(y.earned) - Number(x.earned))
          .map((b) => (
            <li
              key={b.id}
              className={cn(
                "flex w-40 shrink-0 snap-start flex-col gap-2 rounded-2xl border p-4 sm:w-auto",
                b.earned ? "border-accent/40 bg-surface-2" : "border-line bg-surface-1"
              )}
            >
              <span className={cn("grid size-8 place-items-center rounded-full", b.earned ? "bg-accent text-accent-fg" : "bg-surface-3 text-subtle")}>
                {b.earned ? <MedalIcon className="size-4" weight="fill" /> : <LockSimpleIcon className="size-4" />}
              </span>
              <p className={cn("title-4", !b.earned && "text-muted")}>{b.title}</p>
              <p className="caption-5 text-muted">{b.description}</p>
              {!b.earned && <p className="caption-4 text-subtle tabular-nums">{b.progress}</p>}
            </li>
          ))}
      </ul>

      <Sheet open={!!reveal} onClose={() => setReveal(null)} title="New badge unlocked">
        {reveal && (
          <div className="relative flex flex-col items-center gap-3 py-4 text-center">
            <Confetti seed={5} />
            <motion.span
              initial={{ scale: 0.3, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 14 }}
              className="grid size-20 place-items-center rounded-full bg-accent text-accent-fg"
            >
              <MedalIcon className="size-10" weight="fill" />
            </motion.span>
            <p className="heading-5">{reveal.title}</p>
            <p className="body-6 text-muted">{reveal.description}</p>
            <Button size="lg" className="mt-2 w-full" onClick={() => setReveal(null)}>
              Nice
            </Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
