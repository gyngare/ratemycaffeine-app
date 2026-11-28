import { LoadingOverlay } from "@/components/site/pixel-loader";
import { HeaderSkeleton, RankListSkeleton } from "@/components/site/skeletons";

export default function Loading() {
  return (
    // At least a screen tall, so the footer never flashes into view and then jumps away.
    <div className="min-h-dvh">
      <HeaderSkeleton chips={6} />
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <RankListSkeleton />
      </div>
      <LoadingOverlay />
    </div>
  );
}
