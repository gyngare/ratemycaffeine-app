import { LoadingOverlay } from "@/components/site/pixel-loader";
import { BattleSkeleton, HeaderSkeleton } from "@/components/site/skeletons";

export default function Loading() {
  return (
    // At least a screen tall, so the footer never flashes into view and then jumps away.
    <div className="min-h-dvh">
      <HeaderSkeleton chips={5} />
      <div className="mx-auto max-w-6xl px-4 pt-4">
        <BattleSkeleton />
      </div>
      <LoadingOverlay />
    </div>
  );
}
