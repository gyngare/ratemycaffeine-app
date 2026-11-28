import { LoadingOverlay } from "@/components/site/pixel-loader";
import { HeaderSkeleton } from "@/components/site/skeletons";

/** Fallback for any page without its own skeleton. */
export default function Loading() {
  return (
    // At least a screen tall, so the footer never flashes into view and then jumps away.
    <div className="min-h-dvh">
      <HeaderSkeleton />
      <div className="mx-auto max-w-6xl px-4 pt-8" aria-label="Loading">
        <div className="h-64 animate-pulse rounded-3xl bg-surface-1" />
      </div>
      <LoadingOverlay />
    </div>
  );
}
