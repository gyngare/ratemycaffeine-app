"use client";

import Link from "next/link";
import { CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";
import { usePendingUrl } from "@/components/site/pending-nav";
import ChipScroller from "@/components/site/chip-scroller";

export default function CategoryTabs({
  basePath,
  active: serverActive,
  extra = {},
  include = CATEGORIES.filter((c) => c.id !== "other").map((c) => c.id),
}: {
  basePath: string;
  active: string;
  extra?: Record<string, string | undefined>;
  include?: readonly string[];
}) {
  // Highlight the tapped tab straight away, before the new content arrives.
  const pending = usePendingUrl();
  const active = pending?.pathname === basePath ? (pending.searchParams.get("category") ?? serverActive) : serverActive;
  const href = (id: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    p.set("category", id);
    return `${basePath}?${p}`;
  };
  return (
    <ChipScroller label="Drink category" activeKey={active}>
      <ul className="flex gap-2 py-1">
        {CATEGORIES.filter((c) => include.includes(c.id)).map((c) => (
          <li key={c.id}>
            <Link
              href={href(c.id)}
              aria-current={active === c.id ? "page" : undefined}
              className={cn(
                "flex shrink-0 snap-start items-center rounded-full border px-3 py-2 title-4 whitespace-nowrap transition-[color,background-color,border-color,transform] duration-300 ease-base active:scale-[0.96] pointer-coarse:min-h-11",
                active === c.id ? "border-accent bg-accent text-accent-fg" : "border-line text-muted hover:text-fg"
              )}
            >
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </ChipScroller>
  );
}
