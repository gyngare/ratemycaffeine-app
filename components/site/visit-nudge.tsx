"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CoffeeIcon, XIcon } from "@phosphor-icons/react";

const KEY = "rmc:last-visit";
// Ask from an hour after they asked for directions, up to two days later.
const MIN_AGE = 60 * 60 * 1000;
const MAX_AGE = 2 * 24 * 60 * 60 * 1000;

type Visit = { id: string; name: string; at: number };

/** Called when someone opens directions to a cafe. Stored only in this browser. */
export function rememberVisit(id: string, name: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ id, name, at: Date.now() } satisfies Visit));
  } catch {}
}

function readVisit(): Visit | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Visit | null;
    if (!v?.id || !v.name) return null;
    const age = Date.now() - v.at;
    if (age > MAX_AGE) {
      localStorage.removeItem(KEY);
      return null;
    }
    return age >= MIN_AGE ? v : null;
  } catch {
    return null;
  }
}

/** "Were you at X? Rate it" toast, shown once on the next visit after asking for directions. */
export default function VisitNudge() {
  const pathname = usePathname();
  const [visit, setVisit] = useState<Visit | null>(null);

  useEffect(() => {
    // Not while checking in already, and only read storage after hydration.
    if (pathname.startsWith("/checkin")) return;
    const v = readVisit();
    if (!v) return;
    const t = setTimeout(() => setVisit(v), 1200);
    return () => clearTimeout(t);
  }, [pathname]);

  function dismiss() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    setVisit(null);
  }

  return (
    <AnimatePresence>
      {visit && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] z-50 mx-auto flex max-w-md md:bottom-4 items-center gap-3 rounded-2xl border border-line-strong bg-surface-2/95 p-3 pl-4 shadow-lg shadow-black/40 backdrop-blur"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-3 text-accent">
            <CoffeeIcon className="size-5" weight="duotone" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="title-4 line-clamp-1">Were you at {visit.name}?</p>
            <p className="caption-5 text-muted">Rate it in under a minute.</p>
          </div>
          <Link
            href={`/checkin?cafe=${visit.id}`}
            onClick={dismiss}
            className="flex shrink-0 items-center rounded-full bg-fg px-3 py-2 tap button-sm text-canvas transition-transform duration-300 ease-base active:scale-[0.98]"
          >
            Rate it
          </Link>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors duration-300 ease-base hover:text-fg"
          >
            <XIcon className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
