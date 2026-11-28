"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon, CoffeeIcon, HandTapIcon, SpeakerHighIcon, SpeakerSlashIcon, TrophyIcon } from "@phosphor-icons/react";
import CafeCover from "@/components/cafe/cafe-cover";
import Confetti from "./confetti";

import { Button } from "@/components/ui/button";
import type { Category, Drink } from "@/lib/types";
import { areaName } from "@/lib/areas";
import { formatIdr, isStoredPhoto, photoUrl } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { deviceId } from "@/lib/device-id";
import { askForPushLater } from "@/lib/push-client";
import { playTing, setSoundOn, soundOn, subscribeSound } from "@/lib/sound";
import {
  DAILY_ROUNDS,
  dailySummarySeen,
  getServerVotes,
  getVotes,
  logVote,
  markDailySummarySeen,
  subscribeVotes,
  todayStats,
} from "@/lib/vote-log";
import { cn } from "@/lib/utils";

type Pair = { pair: [Drink, Drink]; token: string };
const EASE = [0.22, 1, 0.36, 1] as const;
const CHEERS = ["Nice pick", "Good taste", "Counted", "Noted, barista", "Strong choice"];

/**
 * The next matchup. null means the category really has too few drinks (the API answers 404).
 * Network and server errors throw, so they are never mistaken for an empty category.
 */
async function fetchPair(category?: Category): Promise<Pair | null> {
  const res = await fetch(`/api/battles/pair${category ? `?category=${category}` : ""}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`pair ${res.status}`);
  return res.json();
}

/** A prefetch that never rejects: `undefined` means it failed and should be retried. */
const prefetchPair = (category?: Category) => fetchPair(category).catch(() => undefined);

export default function BattleArena({
  initial,
  category,
  topIds = [],
}: {
  initial: Pair | null;
  category?: Category;
  /** Current top 3 of this category, to badge drinks that are already on the podium. */
  topIds?: string[];
}) {
  const router = useRouter();
  const [current, setCurrent] = useState<Pair | null>(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [votes, setVotes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const next = useRef<Promise<Pair | null | undefined> | null>(null);
  const [stalled, setStalled] = useState(false);
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => true);
  // Daily battle: 5 rounds a day with visible progress (goal gradient), then a short summary.
  const log = useSyncExternalStore(subscribeVotes, getVotes, getServerVotes);
  const today = todayStats(log);
  const [summary, setSummary] = useState<{ agreed: number } | null>(null);
  // Variable rewards: an upset call-out, and news when your pick climbs the podium.
  const [upset, setUpset] = useState(false);
  const lastPick = useRef<{ id: string; rank: number } | null>(null);
  const [climb, setClimb] = useState<string | null>(null);
  const topKey = topIds.join(",");
  useEffect(() => {
    const pick = lastPick.current;
    if (!pick) return;
    const now = topIds.indexOf(pick.id);
    if (now >= 0 && (pick.rank < 0 || now < pick.rank)) {
      lastPick.current = null;
      setClimb(`Your pick moved up to #${now + 1}`);
      const t = setTimeout(() => setClimb(null), 3500);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reacts to the podium changing
  }, [topKey]);

  // Prefetch the following matchup so the next pair appears instantly.
  useEffect(() => {
    next.current = prefetchPair(category);
  }, [current, category]);

  /** Load the next matchup. Keeps the current cards (unlocked) and offers Retry if the network fails. */
  const advance = useCallback(async () => {
    let upcoming = await (next.current ?? prefetchPair(category));
    if (upcoming === undefined) upcoming = await prefetchPair(category);
    setPicked(null);
    if (upcoming === undefined) {
      setStalled(true);
      next.current = null;
      return;
    }
    setStalled(false);
    setCurrent(upcoming);
  }, [category]);

  const vote = useCallback(
    async (winner: Drink) => {
      if (!current || picked || stalled) return;
      // Feedback first, network second: the pick, the ting and the confetti all happen on tap.
      setPicked(winner.id);
      setHovered(null);
      {
        const other = current.pair[0].id === winner.id ? current.pair[1] : current.pair[0];
        setUpset(other.elo - winner.elo >= 60);
      }
      setError(null);
      playTing();
      haptic("success");
      const [a, b] = current.pair;
      const request = fetch("/api/battles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ a: a.id, b: b.id, winner: winner.id, token: current.token, device: deviceId() || undefined }),
      }).catch(() => null);

      const [res] = await Promise.all([request, new Promise((r) => setTimeout(r, 1000))]);
      if (res?.ok) {
        setVotes((v) => v + 1);
        const loser = winner.id === a.id ? b : a;
        logVote({ winner: winner.id, loser: loser.id, agreed: winner.elo >= loser.elo });
        lastPick.current = { id: winner.id, rank: topIds.indexOf(winner.id) };
        const after = todayStats(getVotes());
        if (after.count === DAILY_ROUNDS && !dailySummarySeen()) {
          markDailySummarySeen();
          setSummary({ agreed: after.agreed });
          askForPushLater(); // a good moment: they just finished something
        }
        router.refresh(); // moves the podium
      } else {
        const body = await res?.json().catch(() => null);
        setError(body?.error ?? "Your vote did not go through. Check your connection and try the next one.");
      }

      await advance();
    },
    [current, picked, stalled, router, advance, topIds]
  );

  // Left and right arrow keys vote.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current || (e.target as HTMLElement)?.closest("input, textarea")) return;
      if (e.key === "ArrowLeft") vote(current.pair[0]);
      if (e.key === "ArrowRight") vote(current.pair[1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, vote]);

  if (!current) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-4xl border border-line bg-surface-1 px-6 py-12 text-center">
        <CoffeeIcon className="size-10 text-accent" weight="duotone" />
        <h2 className="heading-6">Not enough drinks to battle yet</h2>
        <p className="max-w-md body-6 text-muted">
          This category needs drinks from at least two cafes. Check in and add what you ordered to get it started.
        </p>
        <Button asChild variant="secondary" className="mt-3">
          <Link href="/cafes?checkin=1">Check in</Link>
        </Button>
      </div>
    );
  }

  const bonus = today.count >= DAILY_ROUNDS;

  return (
    <section
      aria-labelledby="arena-heading"
      className="flex flex-col gap-4 rounded-4xl border border-line bg-surface-1 p-4"
    >
      {/* Stage header: names the task, so the cards read as choices rather than a display. */}
      <div className="flex items-center justify-between gap-3 px-2 pt-2">
        <div>
          <div className="flex items-center gap-3">
            <p className="font-mono caption-3 tracking-widest text-accent uppercase tabular-nums">
              {bonus ? `Bonus round ${today.count - DAILY_ROUNDS + 1}` : `Daily battle ${today.count + 1} of ${DAILY_ROUNDS}`}
            </p>
            {!bonus && (
              <span className="flex gap-1" aria-hidden>
                {Array.from({ length: DAILY_ROUNDS }, (_, i) => (
                  <span key={i} className={cn("size-2 transition-colors duration-500 ease-base", i < today.count ? "bg-accent" : "bg-surface-3")} />
                ))}
              </span>
            )}
          </div>
          <h2 id="arena-heading" className="mt-1 flex items-center gap-2 title-2 max-md:sr-only">
            <HandTapIcon className="size-5 shrink-0 text-accent" weight="fill" />
            Tap the one you would order again
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setSoundOn(!sound)}
          aria-pressed={sound}
          aria-label={sound ? "Mute vote sound" : "Turn vote sound on"}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors duration-300 ease-base hover:bg-surface-2 hover:text-fg"
        >
          {sound ? <SpeakerHighIcon className="size-4" /> : <SpeakerSlashIcon className="size-4" />}
        </button>
      </div>

      <AnimatePresence>
        {climb && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="mx-2 flex items-center gap-2 rounded-xl bg-accent px-3 py-2 title-4 text-accent-fg"
          >
            <TrophyIcon className="size-4" weight="fill" /> {climb}
          </motion.p>
        )}
      </AnimatePresence>

      {summary && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          role="status"
          className="relative flex flex-col items-center gap-3 rounded-2xl border-2 border-accent bg-surface-2 px-6 py-8 text-center"
        >
          <Confetti seed={99} count={36} />
          <p className="font-mono caption-3 tracking-widest text-accent uppercase">Daily battle done</p>
          <p className="heading-5">
            You agreed with Jaksel {summary.agreed} of {DAILY_ROUNDS} times
          </p>
          <p className="max-w-sm body-6 text-muted">
            {summary.agreed >= 4
              ? "Your taste matches the crowd. Come back tomorrow for five new matchups."
              : summary.agreed <= 1
                ? "A contrarian palate. Your votes are the ones that shake up the board."
                : "A healthy mix of crowd picks and wildcards. New matchups tomorrow."}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button onClick={() => setSummary(null)}>Keep voting</Button>
            <Button asChild variant="secondary">
              <Link href={`/leaderboard${category ? `?category=${category}` : ""}`}>See the leaderboard</Link>
            </Button>
          </div>
        </motion.div>
      )}

      {/* Phones: two big stacked answer buttons (like a quiz), room for the name and an obvious tap target.
          Desktop: side by side cards with photos. */}
      <div className={cn("relative grid grid-cols-1 gap-4 md:grid-cols-2", summary && "hidden")}>
        <AnimatePresence mode="popLayout" initial={false}>
          {current.pair.map((d, i) => {
            const isPicked = picked === d.id;
            const isOther = (!!picked && !isPicked) || (!!hovered && hovered !== d.id);
            const rank = topIds.indexOf(d.id);
            return (
              <motion.button
                key={`${current.token}-${d.id}`}
                type="button"
                onClick={() => vote(d)}
                onPointerEnter={(e) => e.pointerType === "mouse" && !picked && setHovered(d.id)}
                onPointerLeave={() => setHovered(null)}
                disabled={!!picked}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: isOther ? (picked ? 0.35 : 0.6) : 1, y: 0, scale: isPicked ? 1.03 : 1 }}
                exit={{ opacity: 0, y: -24 }}
                transition={{ duration: 0.5, ease: EASE, delay: picked || hovered ? 0 : i * 0.06 }}
                className={cn(
                  "group relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-surface-2 p-2 pr-3 text-left transition-[border-color,background-color,translate] duration-300 ease-base md:flex-col md:items-stretch md:gap-0 md:pr-2",
                  "active:bg-surface-3",
                  "hover:-translate-y-1 hover:border-accent focus-visible:border-accent focus-visible:outline-none active:translate-y-0 disabled:cursor-default",
                  isPicked ? "border-accent" : "border-line-strong"
                )}
              >
                <span className="sr-only">Vote for </span>
                <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-surface-3 md:aspect-[4/3] md:size-auto md:w-full">
                  {photoUrl(d.photo_name) ? (
                    <Image
                      src={photoUrl(d.photo_name)!}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 30vw, 50vw"
                      unoptimized={isStoredPhoto(d.photo_name)}
                      className="object-cover transition-transform duration-500 ease-base group-hover:scale-105"
                    />
                  ) : (
                    <>
                      <span className="absolute inset-0 md:hidden">
                        <CafeCover name={d.cafe_name} compact />
                      </span>
                      <span className="absolute inset-0 max-md:hidden">
                        <CafeCover name={d.cafe_name} />
                      </span>
                    </>
                  )}
                  {rank >= 0 && (
                    <span className="absolute top-2 left-2 rounded-full max-md:hidden bg-canvas/80 px-2 py-1 font-mono caption-3 text-accent backdrop-blur">
                      #{rank + 1} now
                    </span>
                  )}
                  {isPicked && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="absolute inset-0 grid place-items-center bg-canvas/60 max-md:hidden"
                    >
                      <motion.span
                        initial={{ scale: 0.4, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 420, damping: 16 }}
                        className="flex flex-col items-center gap-2"
                      >
                        <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-fg">
                          <CheckIcon className="size-7" weight="bold" />
                        </span>
                        <span className="rounded-full bg-canvas/80 px-3 py-1 title-5">{upset ? "Upset! Underdog pick" : CHEERS[votes % CHEERS.length]}</span>
                      </motion.span>
                    </motion.div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1 md:px-2 md:pt-3">
                  {rank >= 0 && <span className="w-fit rounded-full bg-accent/15 px-2 py-0.5 font-mono caption-3 text-accent md:hidden">#{rank + 1} now</span>}
                  <span className="title-2 line-clamp-2 md:title-1">{d.name}</span>
                  {isPicked ? (
                    <span className="caption-1 text-accent md:hidden">{upset ? "Upset! Underdog pick" : CHEERS[votes % CHEERS.length]}</span>
                  ) : (
                    <span className="caption-2 text-muted line-clamp-1 md:hidden">{d.cafe_name.split(" - ")[0]}</span>
                  )}
                  <span className="caption-2 text-muted line-clamp-1 max-md:hidden">
                    {d.cafe_name} · {areaName(d.area)}
                  </span>
                  {d.price_idr != null && <span className="caption-4 text-subtle max-md:hidden">{formatIdr(d.price_idr)}</span>}
                </div>

                {/* Phone tap target: a round button on the right, in thumb reach. */}
                <span
                  className={cn(
                    "grid size-12 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300 ease-base md:hidden",
                    isPicked ? "border-accent bg-accent text-accent-fg" : "border-accent/60 text-accent",
                    votes === 0 && !picked && "rmc-nudge"
                  )}
                  style={{ animationDelay: `${i * 150}ms` }}
                  aria-hidden
                >
                  {isPicked ? <CheckIcon className="size-6" weight="bold" /> : <HandTapIcon className="size-6" weight="fill" />}
                </span>

                {/* The signifier: a real looking button, visible without hover so it works on phones. */}
                <span
                  className={cn(
                    "mt-3 flex items-center justify-center gap-2 rounded-lg border px-3 py-2 button-sm transition-colors duration-300 ease-base max-md:hidden",
                    isPicked
                      ? "border-accent bg-accent text-accent-fg"
                      : "border-accent/40 text-accent group-hover:bg-accent group-hover:text-accent-fg",
                    votes === 0 && !picked && "rmc-nudge"
                  )}
                  style={{ animationDelay: `${i * 150}ms` }}
                  aria-hidden
                >
                  {isPicked ? (
                    <>
                      <CheckIcon className="size-4" weight="bold" /> Your pick
                    </>
                  ) : (
                    <>
                      <span className="hidden rounded border border-current px-1 font-mono caption-4 md:inline">
                        {i === 0 ? "←" : "→"}
                      </span>
                      Pick this
                    </>
                  )}
                </span>

                {isPicked && <Confetti seed={votes + 1} />}
              </motion.button>
            );
          })}
        </AnimatePresence>
        <span
          className="pointer-events-none absolute top-1/2 left-1/2 z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center md:top-[38%] rounded-full border-2 border-accent bg-canvas font-mono caption-3 text-accent md:size-14 md:body-4"
          aria-hidden
        >
          VS
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-2">
        <p className="caption-2 text-muted max-md:sr-only" aria-live="polite">
          {votes === 0 ? (
            <>
              No account needed.<span className="hidden md:inline"> Arrow keys work too.</span>
            </>
          ) : (
            `${votes} ${votes === 1 ? "vote" : "votes"} this session. Keep going.`
          )}
        </p>
        {error && !stalled && (
          <p role="alert" className="caption-2 text-danger">
            {error}
          </p>
        )}
      </div>
      {stalled && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line-strong bg-surface-2 px-4 py-3">
          <p className="caption-2 text-muted">Could not load the next matchup. Check your connection.</p>
          <Button size="sm" variant="secondary" onClick={() => void advance()}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
