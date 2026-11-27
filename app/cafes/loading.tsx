import { CafeCardSkeleton } from "@/components/cafe/cafe-card";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-32">
      <div className="h-10 w-2/3 max-w-md animate-pulse rounded-xl bg-surface-1" />
      <div className="mt-4 h-5 w-full max-w-lg animate-pulse rounded-lg bg-surface-1" />
      <div className="mt-8 h-12 animate-pulse rounded-full bg-surface-1" />
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <CafeCardSkeleton key={i} />
        ))}
      </ul>
    </div>
  );
}
