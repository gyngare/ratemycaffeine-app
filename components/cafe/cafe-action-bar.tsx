"use client";

import Link from "next/link";
import { ShareNetworkIcon, SealCheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import DirectionsButton from "./directions-button";
import SaveButton from "./save-button";
import { haptic } from "@/lib/haptics";

/**
 * Phone only: the cafe page's main actions pinned just above the tab bar, so "Check in here" is always
 * one thumb tap away instead of a long scroll down. Desktop keeps them in the sidebar.
 */
export default function CafeActionBar({
  cafeId,
  cafeName,
  mapsUrl,
  saved,
  signedIn,
  loginHref,
}: {
  cafeId: string;
  cafeName: string;
  mapsUrl: string;
  saved: boolean;
  signedIn: boolean;
  loginHref: string;
}) {
  async function shareLink() {
    haptic("tap");
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: cafeName, text: `${cafeName} on ratemycaffeine`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  }

  return (
    <div className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-40 flex items-center gap-2 rounded-2xl border border-line-strong bg-surface-1/95 p-2 shadow-lg shadow-black/50 backdrop-blur-xl md:hidden">
      <Button asChild size="lg" className="h-12 min-w-0 flex-1 px-4">
        <Link href={`/checkin?cafe=${cafeId}`} onClick={() => haptic("select")}>
          <SealCheckIcon className="size-5" weight="fill" /> Check in here
        </Link>
      </Button>
      <DirectionsButton href={mapsUrl} cafeId={cafeId} cafeName={cafeName} compact />
      <SaveButton cafeId={cafeId} initial={saved} signedIn={signedIn} loginHref={loginHref} compact />
      <Button variant="secondary" size="icon" className="size-12 shrink-0 pointer-coarse:size-12" onClick={shareLink} aria-label={`Share ${cafeName}`}>
        <ShareNetworkIcon className="size-5" />
      </Button>
    </div>
  );
}
