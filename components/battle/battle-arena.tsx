"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckIcon, CoffeeIcon } from "@phosphor-icons/react";
import CafeCover from "@/components/cafe/cafe-cover";

import { Button } from "@/components/ui/button";
import type { Category, Drink } from "@/lib/types";
import { areaName } from "@/lib/areas";
import { formatIdr, isStoredPhoto, photoUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

type Pair = { pair: [Drink, Drink]; token: string };
const EASE = [0.22, 1, 0.36, 1] as const;

async function fetchPair(category?: Category): Promise<Pair | null> {
  const res = await fetch(`/api/battles/pair${category ? `?category=${category}` : ""}`, { cache: "no-store" });
  return res.ok ? res.json() : null;
}

export default function BattleArena({ initial, category }: { initial: Pair | null; category?: Category }) {
  const [current, setCurrent] = useState<Pair | null>(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [votes, setVotes] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const next = useRef<Promise<Pair | null> | null>(null);

  // Prefetch the following matchup so the next pair appears instantly.
  useEffect(() => {
    next.current = fetchPair(category);
  }, [current, category]);

  const vote = useCallback(
    async (winner: Drink) => {
      if (!current || picked) return;
      setPicked(winner.id);
      setError(null);
      const [a, b] = current.pair;
      const res = await fetch("/api/battles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ a: a.id, b: b.id, winner: winner.id, token: current.token }),
      }).catch(() => null);

      if (res?.ok) setVotes((v) => v + 1);
      else {
        const body = await res?.json().catch(() => null);
        setError(body?.error ?? "Your vote did not go through. Check your connection and try the next one.");
      }

      await new Promise((r) => setTimeout(r, 650));
      const upcoming = (await next.current) ?? (await fetchPair(category));
      setPicked(null);
      setCurrent(upcoming);
    },
    [current, picked, category]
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
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl border border-line bg-surface-1 px-6 py-12 text-center">
        <CoffeeIcon className="size-10 text-accent" weight="duotone" />
        <h2 className="heading-6">Not enough drinks to battle yet</h2>
        <p className="body-6 text-muted">
          This category needs drinks from at least two cafes. Check in and add what you ordered to get it started.
        </p>
        <Button asChild variant="secondary" className="mt-3">
          <Link href="/cafes?checkin=1">Check in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="relative grid grid-cols-2 gap-3 md:gap-6">
        <AnimatePresence mode="popLayout" initial={false}>
          {current.pair.map((d, i) => (
            <motion.button
              key={`${current.token}-${d.id}`}
              type="button"
              onClick={() => vote(d)}
              disabled={!!picked}
              initial={{ opacity: 0, y: 24 }}
              animate={{
                opacity: picked && picked !== d.id ? 0.4 : 1,
                y: 0,
                scale: picked === d.id ? 1.02 : 1,
              }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.5, ease: EASE, delay: picked ? 0 : i * 0.06 }}
              aria-label={`Vote for ${d.name} from ${d.cafe_name}`}
              className={cn(
                "group flex flex-col rounded-3xl border bg-surface-1 p-2 text-left transition-colors duration-300 ease-base hover:bg-surface-2 active:scale-[0.98] disabled:cursor-default",
                picked === d.id ? "border-accent" : "border-line"
              )}
            >
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-surface-2">
                {photoUrl(d.photo_name) ? (
                  <Image
                    src={photoUrl(d.photo_name)!}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 40vw, 50vw"
                    unoptimized={isStoredPhoto(d.photo_name)}
                    className="object-cover"
                  />
                ) : (
                  <CafeCover name={d.cafe_name} />
                )}
                {picked === d.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, ease: EASE }}
                    className="absolute inset-0 grid place-items-center bg-canvas/60"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-accent text-accent-fg">
                      <CheckIcon className="size-7" weight="bold" />
                    </span>
                  </motion.div>
                )}
              </div>
              <div className="flex flex-col gap-1 p-3">
                <span className="title-3 line-clamp-2 md:title-1">{d.name}</span>
                <span className="caption-5 text-muted line-clamp-1 md:caption-2">
                  {d.cafe_name} · {areaName(d.area)}
                </span>
                {d.price_idr != null && <span className="caption-4 text-subtle">{formatIdr(d.price_idr)}</span>}
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
        <span
          className="pointer-events-none absolute top-1/3 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border border-line bg-canvas caption-3 text-muted md:size-12"
          aria-hidden
        >
          VS
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="caption-2 text-muted" aria-live="polite">
          {votes === 0
            ? "Tap the one you would order again. Arrow keys work too."
            : `${votes} ${votes === 1 ? "vote" : "votes"} counted this session.`}
        </p>
        <Link href={`/leaderboard${category ? `?category=${category}` : ""}`} className="caption-1 text-accent underline-offset-4 hover:underline">
          See the leaderboard
        </Link>
      </div>
      {error && (
        <p role="alert" className="caption-2 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
