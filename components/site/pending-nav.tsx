"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { LoadingOverlay } from "./pixel-loader";

/**
 * Instant feedback for navigation.
 *
 * The App Router keeps the old page on screen until the new one is ready, so a tapped chip or tab only
 * lights up 1 to 2 seconds later. This provider notices the tap straight away (any internal link or GET
 * form), exposes the destination URL so chips and nav can highlight optimistically, shows a progress bar,
 * and lets <PendingContent> swap the results for a skeleton while the server works.
 */
type Pending = { url: URL; keepContent: boolean } | null;
type Ctx = { pending: Pending; start: (href: string, opts?: { keepContent?: boolean }) => void };

const PendingContext = createContext<Ctx>({ pending: null, start: () => {} });

export const usePendingNav = () => useContext(PendingContext);

/** The URL being navigated to, or null when nothing is loading. */
export const usePendingUrl = () => useContext(PendingContext).pending?.url ?? null;

const sameUrl = (a: URL, b: Location | URL) => a.pathname === b.pathname && a.search === b.search;

export function PendingNavProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending>(null);
  const pathname = usePathname();
  const marked = useRef<Element | null>(null);

  const clear = useCallback(() => {
    marked.current?.removeAttribute("data-pending");
    marked.current = null;
    setPending(null);
  }, []);

  const begin = useCallback(
    (url: URL, el: Element | null, keepContent: boolean) => {
      if (url.origin !== location.origin || sameUrl(url, location)) return;
      marked.current?.removeAttribute("data-pending");
      el?.setAttribute("data-pending", "");
      marked.current = el;
      setPending({ url, keepContent });
    },
    []
  );

  const start = useCallback(
    (href: string, opts?: { keepContent?: boolean }) => begin(new URL(href, location.href), null, !!opts?.keepContent),
    [begin]
  );

  useEffect(() => {
    // Capture phase, so this runs before next/link handles the click.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      begin(new URL(a.href, location.href), a, a.hasAttribute("data-keep-content"));
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (e.defaultPrevented || (form.method && form.method.toLowerCase() !== "get")) return;
      const action = form.getAttribute("action");
      if (!action || action.startsWith("javascript:")) return;
      const url = new URL(action, location.href);
      const data = new FormData(form, e.submitter);
      url.search = new URLSearchParams(
        [...data.entries()].filter((kv): kv is [string, string] => typeof kv[1] === "string")
      ).toString();
      begin(url, e.submitter ?? form, false);
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, [begin]);

  // Never get stuck: a failed or cancelled navigation clears itself.
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(clear, 15_000);
    return () => clearTimeout(t);
  }, [pending, clear]);

  return (
    <PendingContext.Provider value={{ pending, start }}>
      {children}
      <Suspense fallback={null}>
        <ClearOnArrive onArrive={clear} />
      </Suspense>
      <ProgressBar active={!!pending} />
      {/* Going to another page: cover the old one at once. Same page filters use <PendingContent>. */}
      {pending && pending.url.pathname !== pathname && <LoadingOverlay delay={120} />}
    </PendingContext.Provider>
  );
}

/** Clears the pending state once the URL actually changes (also covers back and forward). */
function ClearOnArrive({ onArrive }: { onArrive: () => void }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => onArrive(), [pathname, search, onArrive]);
  return null;
}

function ProgressBar({ active }: { active: boolean }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 transition-opacity duration-300 ease-base ${active ? "opacity-100" : "opacity-0"}`}
    >
      {active && <div className="rmc-progress h-full origin-left bg-accent" />}
    </div>
  );
}

/**
 * Wraps a block of server rendered results. While a link or form on this same page is loading new
 * results (a filter, a tab, a search), it shows the skeleton instead of the stale content.
 */
export function PendingContent({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const pathname = usePathname();
  const { pending } = usePendingNav();
  const loading = !!pending && !pending.keepContent && pending.url.pathname === pathname;
  return (
    <div aria-busy={loading || undefined} className="relative">
      {loading ? (
        <>
          {fallback}
          <LoadingOverlay scope="section" />
        </>
      ) : (
        children
      )}
    </div>
  );
}
