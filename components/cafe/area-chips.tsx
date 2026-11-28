"use client";

import Link from "next/link";
import { AREAS } from "@/lib/areas";
import { cn } from "@/lib/utils";
import { usePendingUrl } from "@/components/site/pending-nav";
import ChipScroller from "@/components/site/chip-scroller";

/** Neighborhood filter as links, so it works without JavaScript and keeps a shareable URL. */
export default function AreaChips({
  basePath,
  active: serverActive,
  extra = {},
  lead,
}: {
  basePath: string;
  active?: string;
  extra?: Record<string, string | undefined>;
  /** Shown before the area chips, for example the Near me chip. */
  lead?: React.ReactNode;
}) {
  // Highlight the tapped chip straight away, before the new results arrive.
  const pending = usePendingUrl();
  const active = pending?.pathname === basePath ? pending.searchParams.get("area") ?? undefined : serverActive;
  const href = (area?: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
    if (area) p.set("area", area);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const chip = "flex shrink-0 snap-start items-center rounded-full border px-3 py-2 title-4 whitespace-nowrap transition-[color,background-color,border-color,transform] duration-300 ease-base active:scale-[0.96] pointer-coarse:min-h-11";
  return (
    <ChipScroller label="Filter by area" activeKey={active ?? "all"}>
      <ul className="flex gap-2 py-1">
        {lead && <li className="flex">{lead}</li>}
        <li>
          <Link
            href={href()}
            aria-current={!active ? "page" : undefined}
            className={cn(chip, !active ? "border-fg bg-fg text-canvas" : "border-line text-muted hover:text-fg")}
          >
            All Jaksel
          </Link>
        </li>
        {AREAS.map((a) => (
          <li key={a.id}>
            <Link
              href={href(a.id)}
              aria-current={active === a.id ? "page" : undefined}
              className={cn(chip, active === a.id ? "border-fg bg-fg text-canvas" : "border-line text-muted hover:text-fg")}
            >
              {a.name}
            </Link>
          </li>
        ))}
      </ul>
    </ChipScroller>
  );
}
