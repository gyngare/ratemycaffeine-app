"use client";

import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The cafe's cover plus its other photos as a swipeable strip (native scroll snap: smooth, no library).
 * Dots and a counter show there is more to see.
 */
export default function HeroCarousel({ cover, photos, cafeName, className }: { cover: ReactNode; photos: { id: string; url: string }[]; cafeName: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const total = photos.length + 1;

  if (!photos.length) return <>{cover}</>;

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className={cn(
          "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className
        )}
        aria-label={`Photos of ${cafeName}, swipe for more`}
        role="region"
        tabIndex={0}
      >
        <div className="w-full shrink-0 snap-center">{cover}</div>
        {photos.map((p, i) => (
          <div key={p.id} className="relative aspect-[4/3] w-full shrink-0 snap-center overflow-hidden rounded-3xl bg-surface-2 sm:aspect-[21/9]">
            {/* eslint-disable-next-line @next/next/no-img-element -- resized at upload, served from storage */}
            <img src={p.url} alt={`Photo ${i + 2} of ${cafeName}`} loading="lazy" className="absolute inset-0 size-full object-cover" />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
        {Array.from({ length: Math.min(total, 8) }, (_, i) => (
          <span key={i} className={cn("size-1.5 rounded-full transition-[opacity,transform] duration-300 ease-base", i === index ? "scale-125 bg-fg" : "bg-fg/40")} />
        ))}
      </div>
      <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-canvas/80 px-2 py-0.5 caption-4 tabular-nums backdrop-blur" aria-hidden>
        {index + 1}/{total}
      </span>
    </div>
  );
}
