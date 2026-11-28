"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PixelCup } from "@/components/site/pixel-loader";

/** A page failed to load. Keeps the header and tab bar, so people can retry or go elsewhere. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 px-4 pt-24 text-center">
      <div className="rounded-2xl border border-line-strong bg-surface-1 p-2">
        <div className="grid place-items-center rounded-lg bg-[#131209] px-8 py-6">
          <PixelCup className="size-20" />
        </div>
      </div>
      <h1 className="heading-5">{offline ? "No connection right now" : "This page spilled"}</h1>
      <p className="body-6 text-muted">
        {offline
          ? "Check your connection and try again. Pages you opened before still work."
          : "Something went wrong while loading it. Trying again usually fixes it."}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={reset}>
          Try again
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/cafes">Browse cafes</Link>
        </Button>
      </div>
    </div>
  );
}
