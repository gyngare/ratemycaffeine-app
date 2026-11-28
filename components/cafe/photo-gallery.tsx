"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { lockScroll } from "@/lib/scroll-lock";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CaretLeftIcon, CaretRightIcon, FlagIcon, HeartIcon, SealCheckIcon, XIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import type { CafePhoto } from "@/lib/types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const REASONS = [
  { id: "inappropriate", label: "Inappropriate" },
  { id: "not-this-cafe", label: "Not this cafe" },
  { id: "personal-info", label: "Shows someone's personal info" },
  { id: "other", label: "Something else" },
] as const;

/**
 * Cafe photo grid. Tap a photo to view it large, like it (likes pick the cover) or report it.
 * Signed out visitors can browse; liking and reporting ask them to sign in.
 */
export default function PhotoGallery({
  cafeName,
  photos: initial,
  signedIn,
  loginHref,
}: {
  cafeName: string;
  photos: CafePhoto[];
  signedIn: boolean;
  loginHref: string;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState(initial);
  const [open, setOpen] = useState<number | null>(null);
  const [reporting, setReporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const current = open == null ? null : photos[open];

  const close = useCallback(() => {
    setOpen(null);
    setReporting(false);
    setNotice(null);
  }, []);
  const step = useCallback(
    (d: number) => {
      setReporting(false);
      setNotice(null);
      setOpen((i) => (i == null ? i : (i + d + photos.length) % photos.length));
    },
    [photos.length]
  );

  useEffect(() => {
    if (open == null) return;
    const release = lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      release();
    };
  }, [open, close, step]);

  async function like(p: CafePhoto) {
    if (!signedIn) return router.push(loginHref);
    // Optimistic: flip now, correct from the server reply.
    setPhotos((ps) => ps.map((x) => (x.id === p.id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x)));
    const res = await fetch(`/api/photos/${p.id}/like`, { method: "POST" }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (res?.ok && typeof body?.likes === "number") {
      setPhotos((ps) => ps.map((x) => (x.id === p.id ? { ...x, likes: body.likes } : x)));
      router.refresh(); // the cover may have changed
    } else {
      setPhotos((ps) => ps.map((x) => (x.id === p.id ? p : x)));
      setNotice(body?.error ?? "Could not save your like. Try again.");
    }
  }

  async function report(p: CafePhoto, reason: string) {
    if (!signedIn) return router.push(loginHref);
    const res = await fetch(`/api/photos/${p.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setReporting(false);
    setNotice(
      res?.ok
        ? body?.alreadyReported
          ? "You already reported this photo."
          : "Thanks. We will review this photo."
        : (body?.error ?? "Report failed. Try again.")
    );
  }

  if (!photos.length) return null;

  return (
    <>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.slice(0, 8).map((p, i) => (
          <li key={p.id} className="relative">
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-surface-2"
              aria-label={`Open photo ${i + 1} of ${photos.length}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- resized at upload, served from storage */}
              <img
                src={p.url}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-500 ease-base group-hover:scale-105"
              />
              {p.source === "owner" && (
                <span className="absolute top-2 left-2 grid size-6 place-items-center rounded-full bg-canvas/80 text-accent backdrop-blur">
                  <SealCheckIcon className="size-3.5" weight="fill" />
                </span>
              )}
              {p.likes > 0 && (
                <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-canvas/80 px-2 py-0.5 caption-4 backdrop-blur">
                  <HeartIcon className="size-3" weight="fill" /> {p.likes}
                </span>
              )}
              {i === 7 && photos.length > 8 && (
                <span className="absolute inset-0 grid place-items-center bg-canvas/70 title-2">+{photos.length - 8}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Photo of ${cafeName}`}
            className="fixed inset-0 z-[70] flex flex-col bg-black/95 backdrop-blur"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <div className="flex items-center justify-between gap-4 p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))]">
              <p className="caption-2 text-muted tabular-nums">
                {open! + 1} of {photos.length}
                {current.source === "owner" && <span className="ml-2 text-accent">From the owner</span>}
              </p>
              <Button size="icon" variant="ghost" onClick={close} aria-label="Close photo" autoFocus>
                <XIcon className="size-5" />
              </Button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4">
              {/* Swipe sideways for the next photo, down to close; double tap to like. */}
              <motion.img
                key={current.id}
                src={current.url}
                alt={`Photo of ${cafeName}`}
                draggable={false}
                className="max-h-full max-w-full touch-none rounded-2xl object-contain select-none"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: EASE }}
                drag
                dragDirectionLock
                dragSnapToOrigin
                dragElastic={0.5}
                onDragEnd={(_, info) => {
                  const { offset, velocity } = info;
                  if (Math.abs(offset.x) > Math.abs(offset.y)) {
                    if (offset.x < -60 || velocity.x < -400) step(1);
                    else if (offset.x > 60 || velocity.x > 400) step(-1);
                  } else if (offset.y > 100 || velocity.y > 600) close();
                }}
                onPointerUp={(e) => {
                  const now = e.timeStamp;
                  if (now - lastTap.current < 300) {
                    lastTap.current = 0;
                    if (!current.liked) void like(current);
                    haptic("success");
                    setBurst((b) => b + 1);
                  } else lastTap.current = now;
                }}
              />
              <AnimatePresence>
                {burst > 0 && (
                  <motion.span
                    key={burst}
                    className="pointer-events-none absolute grid place-items-center text-accent"
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: [0, 1, 0], scale: [0.4, 1.15, 1] }}
                    transition={{ duration: 0.8, ease: EASE, times: [0, 0.3, 1] }}
                    onAnimationComplete={() => setBurst(0)}
                    aria-hidden
                  >
                    <HeartIcon className="size-24 drop-shadow-lg" weight="fill" />
                  </motion.span>
                )}
              </AnimatePresence>
              {photos.length > 1 && (
                <>
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                    className="absolute left-4 max-md:hidden"
                  >
                    <CaretLeftIcon className="size-5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={() => step(1)}
                    aria-label="Next photo"
                    className="absolute right-4 max-md:hidden"
                  >
                    <CaretRightIcon className="size-5" />
                  </Button>
                </>
              )}
            </div>

            <div className="flex flex-col items-center gap-3 p-4 pb-safe-6">
              {notice && (
                <p role="status" className="caption-2 text-muted">
                  {notice}
                </p>
              )}
              {reporting ? (
                <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Why are you reporting this photo?">
                  {REASONS.map((r) => (
                    <Button key={r.id} size="sm" variant="outline" onClick={() => report(current, r.id)}>
                      {r.label}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={() => setReporting(false)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    variant={current.liked ? "accent" : "secondary"}
                    onClick={() => like(current)}
                    aria-pressed={current.liked}
                  >
                    <HeartIcon className="size-4" weight={current.liked ? "fill" : "regular"} />
                    {current.likes > 0 ? current.likes : "Like"}
                  </Button>
                  {!current.mine && (
                    <Button variant="ghost" onClick={() => (signedIn ? setReporting(true) : router.push(loginHref))}>
                      <FlagIcon className="size-4" /> Report
                    </Button>
                  )}
                </div>
              )}
              <p className={cn("caption-5 text-subtle", reporting && "hidden")}>
                <span className="md:hidden">Swipe for more, double tap to like. </span>
                The most liked photo becomes the cover, unless the owner picks their own.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
