"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CrosshairIcon, NavigationArrowIcon } from "@phosphor-icons/react";
import { usePendingNav } from "@/components/site/pending-nav";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

type State = "idle" | "busy" | "denied" | "timeout" | "unsupported";

const MESSAGES: Record<Exclude<State, "idle" | "busy">, string> = {
  denied: "Location is blocked. Allow it in your browser settings, or pick an area instead.",
  timeout: "Could not find your location in time. Step near a window and try again, or pick an area.",
  unsupported: "This browser cannot share your location. Pick an area instead.",
};

/**
 * "Near me" as a chip at the start of the area row. Asks for the browser location and reloads the
 * list sorted by distance. Problems show as a short toast above the tab bar, since a chip has no room.
 * With `autoStart`, it asks straight away (used by the home page's "Find a cafe near me").
 */
export default function NearMeButton({
  basePath = "/cafes",
  extra,
  active = false,
  autoStart = false,
  autoIfGranted = false,
}: {
  basePath?: string;
  /** Query params to keep, for example check-in mode. */
  extra?: Record<string, string>;
  /** The list is already sorted by distance. */
  active?: boolean;
  autoStart?: boolean;
  /** Locate straight away, but only if the browser already has permission (no surprise prompt). */
  autoIfGranted?: boolean;
}) {
  const router = useRouter();
  const { start } = usePendingNav();
  const [state, setState] = useState<State>("idle");
  const started = useRef(false);

  function locate() {
    haptic("select");
    if (!("geolocation" in navigator)) return setState("unsupported");
    setState("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const params = new URLSearchParams({ ...extra, lat: latitude.toFixed(5), lng: longitude.toFixed(5) });
        start(`${basePath}?${params}`);
        router.replace(`${basePath}?${params}`, { scroll: false });
        setState("idle");
      },
      (err) => setState(err.code === err.PERMISSION_DENIED ? "denied" : "timeout"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 }
    );
  }

  useEffect(() => {
    if (!autoStart || started.current) return;
    started.current = true;
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, [autoStart]);

  useEffect(() => {
    if (!autoIfGranted || active || started.current || !navigator.permissions) return;
    navigator.permissions
      .query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted" && !started.current) {
          started.current = true;
          locate();
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, [autoIfGranted, active]);

  // Toasts go away on their own.
  useEffect(() => {
    if (state === "idle" || state === "busy") return;
    const t = setTimeout(() => setState("idle"), 6000);
    return () => clearTimeout(t);
  }, [state]);

  const message = state !== "idle" && state !== "busy" ? MESSAGES[state] : null;

  return (
    <>
      <button
        type="button"
        onClick={locate}
        disabled={state === "busy"}
        aria-pressed={active}
        className={cn(
          "flex shrink-0 snap-start items-center gap-2 rounded-full border px-3 py-2 title-4 whitespace-nowrap transition-[color,background-color,border-color,transform] duration-300 ease-base active:scale-[0.96] disabled:opacity-60 pointer-coarse:min-h-11",
          active ? "border-accent bg-accent text-accent-fg" : "border-accent/50 text-accent hover:bg-surface-2"
        )}
      >
        {active ? <NavigationArrowIcon className="size-4" weight="fill" /> : <CrosshairIcon className="size-4" />}
        {state === "busy" ? "Finding you" : "Near me"}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {message && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setState("idle")}
                className="fixed inset-x-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] z-[65] mx-auto max-w-md rounded-2xl border border-line-strong bg-surface-2 px-4 py-3 caption-2 text-fg shadow-lg shadow-black/40 md:bottom-6"
              >
                {message}
              </motion.p>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
