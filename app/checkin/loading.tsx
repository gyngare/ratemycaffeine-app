import { LoadingOverlay } from "@/components/site/pixel-loader";
import { HeaderSkeleton } from "@/components/site/skeletons";

export default function Loading() {
  return (
    // At least a screen tall, so the footer never flashes into view and then jumps away.
    <div className="min-h-dvh">
      <HeaderSkeleton narrow />
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4" aria-label="Loading check in">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 animate-pulse rounded-3xl bg-surface-1" />
        ))}
      </div>
      <LoadingOverlay />
    </div>
  );
}
