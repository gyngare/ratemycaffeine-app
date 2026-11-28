"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClockIcon, FadersHorizontalIcon, ListIcon, PlugIcon, SpeakerSimpleLowIcon, SquaresFourIcon, WifiHighIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { usePendingNav } from "@/components/site/pending-nav";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

import { FILTER_KEYS, type FilterKey } from "@/lib/cafe-filters";

const OPTIONS: { key: FilterKey; label: string; hint: string; icon: React.ReactNode }[] = [
  { key: "open", label: "Open now", hint: "From opening hours on OpenStreetMap", icon: <ClockIcon /> },
  { key: "wifi", label: "Good wifi", hint: "Wifi score 70 or more", icon: <WifiHighIcon /> },
  { key: "plugs", label: "Easy plugs", hint: "Plug score 70 or more", icon: <PlugIcon /> },
  { key: "quiet", label: "Quiet", hint: "Quiet score 70 or more", icon: <SpeakerSimpleLowIcon /> },
];

/**
 * "Filters" button plus a bottom sheet with toggles and the card or list layout.
 * Everything lives in the URL, so a filtered list can be shared and the back button works.
 */
export default function CafeFilters({ params, active, view }: { params: Record<string, string>; active: FilterKey[]; view: "cards" | "list" }) {
  const router = useRouter();
  const { start } = usePendingNav();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<FilterKey[]>(active);
  const [layout, setLayout] = useState(view);

  function apply(next: FilterKey[], nextView: "cards" | "list") {
    const p = new URLSearchParams(params);
    for (const k of FILTER_KEYS) p.delete(k);
    p.delete("show");
    p.delete("view");
    for (const k of next) p.set(k, "1");
    if (nextView === "list") p.set("view", "list");
    const href = `/cafes${p.size ? `?${p}` : ""}`;
    setOpen(false);
    start(href);
    router.push(href, { scroll: false });
  }

  const toggle = (k: FilterKey) => {
    haptic("select");
    setPicked((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));
  };

  return (
    <>
      <Button
        variant="outline"
        className="relative h-12 w-12 shrink-0 px-0 sm:w-auto sm:px-3"
        onClick={() => {
          setPicked(active);
          setLayout(view);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={active.length ? `Filters, ${active.length} on` : "Filters"}
      >
        <FadersHorizontalIcon className="size-4" />
        <span className="hidden sm:inline">Filters</span>
        {active.length > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-accent caption-3 text-accent-fg tabular-nums">{active.length}</span>
        )}
      </Button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Filter cafes" description="Only show cafes that match all of these.">
        <ul className="flex flex-col gap-2">
          {OPTIONS.map((o) => {
            const on = picked.includes(o.key);
            return (
              <li key={o.key}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => toggle(o.key)}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-2 text-left transition-colors duration-300 ease-base active:scale-[0.98]",
                    on ? "border-accent bg-surface-2" : "border-line bg-transparent"
                  )}
                >
                  <span className={cn("[&_svg]:size-5", on ? "text-accent" : "text-muted")}>{o.icon}</span>
                  <span className="flex-1">
                    <span className="block title-3">{o.label}</span>
                    <span className="block caption-5 text-muted">{o.hint}</span>
                  </span>
                  {/* Switch track */}
                  <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ease-base", on ? "bg-accent" : "bg-surface-3")} aria-hidden>
                    <span
                      className={cn(
                        "absolute top-1 left-1 size-5 rounded-full bg-fg transition-transform duration-300 ease-base",
                        on && "translate-x-5"
                      )}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="mt-6 mb-2 caption-3 tracking-wide text-muted uppercase">Layout</p>
        <div role="radiogroup" aria-label="Layout" className="grid grid-cols-2 gap-2">
          {(
            [
              { v: "cards", label: "Cards", icon: <SquaresFourIcon /> },
              { v: "list", label: "Compact list", icon: <ListIcon /> },
            ] as const
          ).map((o) => (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={layout === o.v}
              onClick={() => setLayout(o.v)}
              className={cn(
                "flex min-h-12 items-center justify-center gap-2 rounded-2xl border title-4 transition-colors duration-300 ease-base [&_svg]:size-4",
                layout === o.v ? "border-accent bg-surface-2 text-fg" : "border-line text-muted"
              )}
            >
              {o.icon}
              {o.label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex gap-2">
          <Button variant="secondary" size="lg" className="flex-1" onClick={() => apply([], layout)} disabled={!picked.length && !active.length}>
            Clear
          </Button>
          <Button size="lg" className="flex-[2]" onClick={() => apply(picked, layout)} data-autofocus>
            Show cafes
          </Button>
        </div>
      </Sheet>
    </>
  );
}
