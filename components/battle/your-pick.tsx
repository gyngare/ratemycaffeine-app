"use client";

import { useSyncExternalStore } from "react";
import { getServerVotes, getVotes, subscribeVotes } from "@/lib/vote-log";

/** "Your pick" tag on drinks this browser voted for: your votes visibly shaped the board. */
export default function YourPick({ drinkId }: { drinkId: string }) {
  const log = useSyncExternalStore(subscribeVotes, getVotes, getServerVotes);
  if (!log.some((v) => v.winner === drinkId)) return null;
  return <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 caption-3 text-accent">Your pick</span>;
}
