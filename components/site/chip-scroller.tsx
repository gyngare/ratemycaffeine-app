"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Horizontal row of chips for phones: snaps, hides the scrollbar, fades at the edges to hint there is
 * more, and keeps the selected chip in view (so picking "Tebet" does not leave it off screen).
 */
export default function ChipScroller({ label, children, activeKey }: { label: string; children: ReactNode; activeKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    const active = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !active) return;
    const left = active.offsetLeft - box.clientWidth / 2 + active.offsetWidth / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [activeKey]);
  return (
    <nav aria-label={label} className="-mx-4">
      <div
        ref={ref}
        className={cn(
          "snap-x snap-proximity overflow-x-auto overscroll-x-contain scroll-px-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-24px),transparent)]"
        )}
      >
        {children}
      </div>
    </nav>
  );
}
