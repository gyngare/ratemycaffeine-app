"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { signOut, useSession } from "next-auth/react";
import { CaretDownIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { NAV, isActive } from "./nav";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function SiteHeader() {
  const pathname = usePathname();
  const { data: session } = useSession();
  // The menu stays open only on the page where it was opened, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean) => setOpenOn(v ? pathname : null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  // Escape to close, lock page scroll, focus the first link.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    firstLink.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const mobileLinks = NAV;

  return (
    <>
      <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
        <nav
          aria-label="Main"
          className="flex w-full max-w-fit items-center gap-2 rounded-full border border-line bg-canvas/70 p-2 pl-4 backdrop-blur-xl max-md:max-w-none"
        >
          <Link href="/" className="mr-2 shrink-0 rounded-full" aria-label="ratemycaffeine home">
            <Image src="/assets/logo.png" alt="ratemycaffeine" width={73} height={36} priority />
          </Link>

          <ul className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={cn(
                    "block rounded-full px-3 py-2 title-4 text-muted transition-colors duration-300 ease-base hover:text-fg",
                    isActive(pathname, item.href) && "bg-surface-2 text-fg"
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="ml-auto hidden md:block md:ml-4">
            {session?.user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="sm">
                    {session.user.image && (
                      <Image
                        src={session.user.image}
                        alt=""
                        width={20}
                        height={20}
                        className="rounded-full"
                      />
                    )}
                    {session.user.name?.split(" ")[0] ?? "Account"}
                    <CaretDownIcon className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 rounded-2xl p-2">
                  <DropdownMenuItem asChild className="rounded-lg px-3 py-2 body-5">
                    <Link href="/passport">Your passport</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="rounded-lg px-3 py-2 body-5"
                    onSelect={() => signOut({ callbackUrl: "/" })}
                  >
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild size="sm">
                <Link href={`/login?next=${encodeURIComponent(pathname)}`}>Sign in</Link>
              </Button>
            )}
          </div>

          {/* Menu toggle: two lines that rotate into an X */}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(!open)}
            className="relative ml-auto grid size-10 place-items-center rounded-full bg-surface-2 transition-colors duration-300 ease-base hover:bg-surface-3 active:scale-[0.98] md:hidden"
          >
            {[-1, 1].map((dir) => (
              <motion.span
                key={dir}
                className="absolute h-0.5 w-4 rounded-full bg-fg"
                initial={false}
                animate={open ? { y: 0, rotate: dir * 45 } : { y: dir * 3, rotate: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            ))}
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-40 flex flex-col bg-canvas/95 px-6 pt-24 pb-10 backdrop-blur-2xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            <ul className="flex flex-col gap-2">
              {mobileLinks.map((item, i) => (
                <motion.li
                  key={item.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.06, 0.34) }}
                >
                  <Link
                    ref={i === 0 ? firstLink : undefined}
                    href={item.href}
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                    className={cn(
                      "block rounded-2xl px-4 py-3 heading-5 text-muted transition-colors duration-300 ease-base",
                      isActive(pathname, item.href) && "bg-surface-2 text-fg"
                    )}
                  >
                    {item.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <motion.div
              className="mt-auto"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.34 }}
            >
              {session?.user ? (
                <Button variant="secondary" size="lg" className="w-full" onClick={() => signOut({ callbackUrl: "/" })}>
                  Sign out
                </Button>
              ) : (
                <Button asChild size="lg" className="w-full">
                  <Link href={`/login?next=${encodeURIComponent(pathname)}`}>Sign in with Google</Link>
                </Button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
