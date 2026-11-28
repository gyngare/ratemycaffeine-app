import { LoadingOverlay } from "@/components/site/pixel-loader";
import { HeaderSkeleton, PassportSkeleton } from "@/components/site/skeletons";

export default function Loading() {
  return (
    // At least a screen tall, so the footer never flashes into view and then jumps away.
    <div className="min-h-dvh">
      <HeaderSkeleton />
      <PassportSkeleton />
      <LoadingOverlay />
    </div>
  );
}
