"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CoffeeIcon,
  IdentificationBadgeIcon,
  PlusIcon,
  SwordIcon,
  TrophyIcon,
  type Icon,
} from "@phosphor-icons/react";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { isActive } from "./nav";
import { usePendingUrl } from "./pending-nav";

const TABS: { href: string; label: string; icon: Icon }[] = [
  { href: "/cafes", label: "Cafes", icon: CoffeeIcon },
  { href: "/battle", label: "Battle", icon: SwordIcon },
  { href: "/leaderboard", label: "Ranks", icon: TrophyIcon },
  { href: "/passport", label: "Passport", icon: IdentificationBadgeIcon },
];

/** Paths where the bar would get in the way of a focused task. */
const HIDDEN_ON = ["/login", "/checkin", "/offline"];

/**
 * Phone navigation in the thumb zone: four tabs plus a raised Check in button in the middle.
 * The active tab follows the tapped destination at once, not when the page finishes loading.
 * Uses useSearchParams, so render it inside <Suspense>.
 */
export default function TabBar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const pending = usePendingUrl();
  const shown = pending?.pathname ?? pathname;
  const shownParams = pending?.searchParams ?? search;
  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;
  const checkingIn = shown.startsWith("/checkin") || (shown === "/cafes" && shownParams.get("checkin") === "1");

  const tab = (t: (typeof TABS)[number]) => {
    const active = isActive(shown, t.href) && !checkingIn;
    const Glyph = t.icon;
    return (
      <li key={t.href} className="flex-1">
        <Link
          href={t.href}
          onClick={() => haptic("select")}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex h-14 flex-col items-center justify-center gap-1 rounded-2xl caption-4 transition-colors duration-300 ease-base active:scale-[0.96]",
            active ? "text-fg" : "text-subtle"
          )}
        >
          <Glyph className={cn("size-6 transition-transform duration-300 ease-base", active && "scale-110 text-accent")} weight={active ? "fill" : "regular"} />
          {t.label}
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-canvas/85 px-2 pb-safe backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-center">
        {TABS.slice(0, 2).map(tab)}
        <li className="flex-1">
          <Link
            href="/cafes?checkin=1"
            onClick={() => haptic("select")}
            aria-label="Check in at a cafe"
            aria-current={checkingIn ? "page" : undefined}
            className="mx-auto -mt-6 grid size-14 place-items-center rounded-full bg-accent text-accent-fg shadow-lg shadow-black/50 ring-4 ring-canvas transition-transform duration-300 ease-base active:scale-[0.94]"
          >
            <PlusIcon className="size-7" weight="bold" />
          </Link>
        </li>
        {TABS.slice(2).map(tab)}
      </ul>
    </nav>
  );
}
