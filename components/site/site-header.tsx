"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { BookmarkSimpleIcon, CaretDownIcon, IdentificationBadgeIcon, SignOutIcon, UserCircleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { NAV, isActive } from "./nav";
import { usePendingUrl } from "./pending-nav";

/**
 * Desktop: a floating pill with the main links and the account menu.
 * Phones: just the logo and the account button. Navigation lives in the bottom tab bar, and the
 * header slides away while scrolling down so content gets the whole screen, returning on scroll up.
 */
export default function SiteHeader() {
  const pathname = usePathname();
  // The tapped nav item lights up at once; the real pathname only changes once the page arrives.
  const shownPath = usePendingUrl()?.pathname ?? pathname;
  const { data: session } = useSession();
  // The account sheet stays open only on the page where it was opened, so navigating closes it.
  const [sheetOn, setSheetOn] = useState<string | null>(null);
  const sheetOpen = sheetOn === pathname;
  const hidden = useHideOnScroll();
  const loginHref = `/login?next=${encodeURIComponent(pathname)}`;
  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-safe-4 z-50 flex justify-center px-4 transition-transform duration-500 ease-base md:translate-y-0",
          hidden && "max-md:-translate-y-[calc(100%+2rem)]"
        )}
      >
        <nav
          aria-label="Site"
          className="flex w-full max-w-fit items-center gap-2 rounded-full border border-line bg-canvas/70 p-2 pl-4 backdrop-blur-xl max-md:max-w-none"
        >
          <Link href="/" className="mr-2 flex shrink-0 items-center rounded-full tap" aria-label="ratemycaffeine home">
            <Image src="/assets/logo.png" alt="ratemycaffeine" width={73} height={36} priority />
          </Link>

          <ul className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(shownPath, item.href) ? "page" : undefined}
                  className={cn(
                    "block rounded-full px-3 py-2 title-4 text-muted transition-colors duration-300 ease-base hover:text-fg",
                    isActive(shownPath, item.href) && "bg-surface-2 text-fg"
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop account menu */}
          <div className="ml-auto hidden md:ml-4 md:block">
            {session?.user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="sm">
                    {session.user.image && (
                      <Image src={session.user.image} alt="" width={20} height={20} className="rounded-full" />
                    )}
                    {firstName ?? "Account"}
                    <CaretDownIcon className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-2xl p-2">
                  <DropdownMenuItem asChild className="rounded-lg px-3 py-2 body-5">
                    <Link href="/passport">Your passport</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="rounded-lg px-3 py-2 body-5" onSelect={() => signOut({ callbackUrl: "/" })}>
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm">
                <Link href={loginHref}>Sign in</Link>
              </Button>
            )}
          </div>

          {/* Phone account button: opens a bottom sheet, within thumb reach. */}
          <div className="ml-auto md:hidden">
            {session?.user ? (
              <button
                type="button"
                onClick={() => setSheetOn(pathname)}
                aria-haspopup="dialog"
                aria-label={`Account, ${firstName ?? "signed in"}`}
                className="grid size-11 place-items-center rounded-full bg-surface-2 transition-transform duration-300 ease-base active:scale-[0.96]"
              >
                {session.user.image ? (
                  <Image src={session.user.image} alt="" width={32} height={32} className="rounded-full" />
                ) : (
                  <UserCircleIcon className="size-6" />
                )}
              </button>
            ) : (
              <Button asChild size="sm">
                <Link href={loginHref}>Sign in</Link>
              </Button>
            )}
          </div>
        </nav>
      </header>

      <Sheet open={sheetOpen} onClose={() => setSheetOn(null)} title={firstName ? `Hi, ${firstName}` : "Your account"}>
        <ul className="flex flex-col gap-2">
          <li>
            <Link href="/passport" className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4 title-3 active:scale-[0.98]">
              <IdentificationBadgeIcon className="size-5 text-accent" /> Your passport
            </Link>
          </li>
          <li>
            <Link href="/passport#saved" className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4 title-3 active:scale-[0.98]">
              <BookmarkSimpleIcon className="size-5 text-accent" /> Saved spots
            </Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 title-3 text-muted active:scale-[0.98]"
            >
              <SignOutIcon className="size-5" /> Sign out
            </button>
          </li>
        </ul>
      </Sheet>
    </>
  );
}

/** True while scrolling down past the top, false when scrolling up. rAF throttled, passive listener. */
function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  const ticking = useRef(false);
  useEffect(() => {
    const onScroll = () => {
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - last.current;
        if (y < 80) setHidden(false);
        else if (delta > 6) setHidden(true);
        else if (delta < -6) setHidden(false);
        last.current = y;
        ticking.current = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}
