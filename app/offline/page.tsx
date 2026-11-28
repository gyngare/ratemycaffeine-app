import type { Metadata } from "next";
import { PixelCup } from "@/components/site/pixel-loader";
import RetryButton from "./retry-button";

export const metadata: Metadata = { title: "You are offline", robots: { index: false } };

/** Shown by the service worker when a page is not cached and there is no connection. */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 px-4 pt-24 text-center">
      <div className="rounded-2xl border border-line-strong bg-surface-1 p-2">
        <div className="grid place-items-center rounded-lg bg-[#131209] px-8 py-6">
          <PixelCup className="size-20" />
        </div>
      </div>
      <h1 className="heading-5">No connection right now</h1>
      <p className="body-6 text-muted">
        Pages you opened before still work. Try again when you are back online, or check the cafe&apos;s wifi.
      </p>
      <RetryButton />
    </div>
  );
}
