import { cn } from "@/lib/utils";
import { CafeCardSkeleton, CafeRowSkeleton } from "@/components/cafe/cafe-card";

/** Placeholder blocks shaped like the real layouts, shown while a page or its results load. */
const block = "animate-pulse bg-surface-1";

export function HeaderSkeleton({ narrow, chips = 0 }: { narrow?: boolean; chips?: number }) {
  return (
    <div className={cn("mx-auto px-4 pt-24 pb-6 md:pt-32 md:pb-8", narrow ? "max-w-3xl" : "max-w-6xl")} aria-hidden>
      <div className={cn(block, "mb-3 h-4 w-24 rounded-md")} />
      <div className={cn(block, "h-10 w-full max-w-md rounded-xl")} />
      <div className={cn(block, "mt-3 h-5 w-full max-w-lg rounded-lg")} />
      {chips > 0 && (
        <div className="mt-6 flex gap-2 overflow-hidden">
          {Array.from({ length: chips }, (_, i) => (
            <div key={i} className={cn(block, "h-10 w-24 shrink-0 rounded-full")} />
          ))}
        </div>
      )}
    </div>
  );
}

export function CafeGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading cafes">
      {Array.from({ length: count }, (_, i) => (
        <CafeCardSkeleton key={i} />
      ))}
    </ul>
  );
}

export function CafeListSkeleton({ count = 10 }: { count?: number }) {
  return (
    <ul className="grid gap-2 md:grid-cols-2" aria-label="Loading cafes">
      {Array.from({ length: count }, (_, i) => (
        <CafeRowSkeleton key={i} />
      ))}
    </ul>
  );
}

export function RankListSkeleton() {
  return (
    <div aria-label="Loading rankings">
      <div className="grid grid-cols-3 items-end gap-2 rounded-4xl border border-line bg-surface-1 px-3 pt-6 sm:gap-4 sm:px-6" aria-hidden>
        {["h-16", "h-24", "h-12"].map((h, i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <div className="size-16 animate-pulse rounded-lg bg-surface-2" />
            <div className="h-4 w-3/4 animate-pulse rounded-md bg-surface-2" />
            <div className={cn("mt-2 w-full animate-pulse rounded-t-xl bg-surface-2", h)} />
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col gap-2" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-2xl bg-surface-1" />
        ))}
      </div>
    </div>
  );
}

export function BattleSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-4xl border border-line bg-surface-1 p-4" aria-label="Loading battle">
      <div className="flex flex-col gap-2 px-2 pt-2" aria-hidden>
        <div className="h-4 w-20 animate-pulse rounded-md bg-surface-2" />
        <div className="h-6 w-2/3 animate-pulse rounded-lg bg-surface-2" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4" aria-hidden>
        {[0, 1].map((i) => (
          <div key={i} className="rounded-2xl border-2 border-line bg-surface-2 p-2">
            <div className="aspect-square animate-pulse rounded-lg md:aspect-[4/3] bg-surface-3" />
            <div className="flex flex-col gap-2 px-2 pt-3">
              <div className="h-6 w-3/4 animate-pulse rounded-lg bg-surface-3" />
              <div className="h-4 w-1/2 animate-pulse rounded-md bg-surface-3" />
            </div>
            <div className="mt-3 h-9 animate-pulse rounded-lg bg-surface-3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CafeDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-28 md:pt-32" aria-label="Loading cafe">
      <div className={cn(block, "mb-6 h-5 w-32 rounded-md")} />
      <div className={cn(block, "mt-4 aspect-[4/3] rounded-3xl sm:aspect-[21/9]")} />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          <div className={cn(block, "h-10 w-2/3 rounded-xl")} />
          <div className={cn(block, "h-5 w-1/2 rounded-lg")} />
          <div className={cn(block, "mt-4 h-40 rounded-3xl")} />
        </div>
        <div className={cn(block, "h-64 rounded-3xl")} />
      </div>
    </div>
  );
}

export function PassportSkeleton() {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 pt-8 lg:grid-cols-[1fr_360px]" aria-label="Loading passport">
      <div className="grid grid-cols-3 gap-3 rounded-3xl border border-line bg-surface-1 p-6">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-2xl bg-surface-2" />
        ))}
      </div>
      <div className={cn(block, "h-72 rounded-3xl")} />
    </div>
  );
}
