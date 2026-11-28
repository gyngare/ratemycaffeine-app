"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DeviceMobileIcon, ExportIcon, PlusSquareIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const VISITS = "rmc:visits";
const DISMISSED = "rmc:install-dismissed";
const THIRTY_DAYS = 30 * 86_400_000;
const QUIET_PATHS = ["/checkin", "/login", "/offline"];

export const isStandalone = () =>
  typeof window !== "undefined" &&
  (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
export const isIos = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);

/**
 * App shell for installs: registers the service worker (offline pages, cached assets, push), clears the
 * app icon badge on open, and offers "Add to home screen" from the second visit on. Never on the first
 * visit, never in the middle of a check in, and a "Not now" is respected for 30 days.
 */
export default function Pwa() {
  const pathname = usePathname();
  const [offer, setOffer] = useState<"android" | "ios" | null>(null);
  const deferred = useRef<InstallEvent | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    // Development uses fresh files on every save, so the worker only runs in production builds.
    if (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_SW_DEV !== "1") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => {});
  }, []);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(VISITS)) {
        sessionStorage.setItem(VISITS, "1");
        localStorage.setItem(VISITS, String(Number(localStorage.getItem(VISITS) ?? 0) + 1));
      }
    } catch {}

    const eligible = () => {
      try {
        if (isStandalone()) return false;
        if (Number(localStorage.getItem(VISITS) ?? 0) < 2) return false;
        return Date.now() - Number(localStorage.getItem(DISMISSED) ?? 0) > THIRTY_DAYS;
      } catch {
        return false;
      }
    };

    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred.current = e as InstallEvent;
      if (eligible()) setTimeout(() => setOffer("android"), 8000);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    // iOS has no install event: explain the Share sheet steps instead.
    const t = isIos() && eligible() ? setTimeout(() => setOffer("ios"), 8000) : undefined;
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      if (t) clearTimeout(t);
    };
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(DISMISSED, String(Date.now()));
    } catch {}
    setOffer(null);
  }

  async function install() {
    const e = deferred.current;
    if (!e) return dismiss();
    await e.prompt();
    const { outcome } = await e.userChoice;
    deferred.current = null;
    if (outcome === "accepted") setOffer(null);
    else dismiss();
  }

  const open = !!offer && !QUIET_PATHS.some((p) => pathname.startsWith(p));

  return (
    <Sheet
      open={open}
      onClose={dismiss}
      title="Put ratemycaffeine on your home screen"
      description="Opens full screen like an app, works with a weak cafe signal, and can remind you to keep your streak."
    >
      {offer === "ios" ? (
        <ol className="flex flex-col gap-3">
          <li className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 body-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-3 text-accent">
              <ExportIcon className="size-5" />
            </span>
            <span>
              Tap <strong className="text-fg">Share</strong> in Safari&apos;s toolbar
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 body-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-3 text-accent">
              <PlusSquareIcon className="size-5" />
            </span>
            <span>
              Choose <strong className="text-fg">Add to Home Screen</strong>
            </span>
          </li>
          <li className="mt-2">
            <Button size="lg" className="w-full" onClick={dismiss}>
              Got it
            </Button>
          </li>
        </ol>
      ) : (
        <div className="flex flex-col gap-2">
          <Button size="lg" className="w-full" onClick={install} data-autofocus>
            <DeviceMobileIcon className="size-5" /> Add to home screen
          </Button>
          <Button size="lg" variant="ghost" className="w-full" onClick={dismiss}>
            Not now
          </Button>
        </div>
      )}
    </Sheet>
  );
}
