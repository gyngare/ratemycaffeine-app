"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

/** Save a cafe to "Your work spots" in the passport. */
export default function SaveButton({
  cafeId,
  initial,
  signedIn,
  loginHref,
  compact,
}: {
  cafeId: string;
  initial: boolean;
  signedIn: boolean;
  loginHref: string;
  /** Icon only, for the phone action bar. */
  compact?: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    if (!signedIn) return router.push(loginHref);
    setBusy(true);
    setFailed(false);
    haptic("select");
    setSaved(!saved);
    const res = await fetch(`/api/cafes/${cafeId}/save`, { method: "POST" }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (res?.ok && typeof body?.saved === "boolean") setSaved(body.saved);
    else {
      setSaved(saved);
      setFailed(true);
    }
    setBusy(false);
  }

  if (compact) {
    return (
      <Button
        variant="secondary"
        size="icon"
        className={saved ? "size-12 shrink-0 text-accent pointer-coarse:size-12" : "size-12 shrink-0 pointer-coarse:size-12"}
        onClick={toggle}
        disabled={busy}
        aria-pressed={saved}
        aria-label={failed ? "Saving failed. Try again" : saved ? "Saved to your spots" : "Save to your spots"}
      >
        <BookmarkSimpleIcon className="size-5" weight={saved ? "fill" : "regular"} />
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" className="w-full" onClick={toggle} disabled={busy} aria-pressed={saved}>
        <BookmarkSimpleIcon className="size-4" weight={saved ? "fill" : "regular"} />
        {saved ? "Saved to your spots" : "Save to your spots"}
      </Button>
      {failed && (
        <p role="alert" className="caption-2 text-danger">
          Saving did not work. Check your connection and try again.
        </p>
      )}
    </div>
  );
}
