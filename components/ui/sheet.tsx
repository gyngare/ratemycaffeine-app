"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { lockScroll } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Bottom sheet: the mobile pattern for menus, filters, confirmations and short forms. It rises from
 * the bottom where the thumb already is. Drag the handle down, tap the backdrop or press Escape to close.
 * On wider screens it shows as a centered dialog.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const release = lockScroll();
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panel.current) {
        // Keep focus inside the sheet.
        const items = panel.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[data-autofocus], button, a[href], input")?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      release();
      previous?.focus?.();
    };
  }, [open, onClose]);

  // Rendered into <body>: a parent with backdrop blur or a transform would otherwise trap a fixed sheet.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            aria-describedby={description ? `${id}-desc` : undefined}
            className={cn(
              "relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line-strong bg-surface-1 md:max-w-md md:rounded-3xl",
              className
            )}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: 0.5, ease: EASE }}
            drag={reduce ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose();
            }}
          >
            {/* Drag handle: a 44px tall strip, so it is easy to grab. */}
            <div
              className="flex h-11 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing md:hidden"
              onPointerDown={(e) => drag.start(e)}
              aria-hidden
            >
              <span className="h-1 w-10 rounded-full bg-line-strong" />
            </div>
            <div className="overflow-y-auto overscroll-contain px-6 pb-safe-6 md:pt-6">
              <h2 id={`${id}-title`} className="heading-6">
                {title}
              </h2>
              {description && (
                <p id={`${id}-desc`} className="mt-1 body-6 text-muted">
                  {description}
                </p>
              )}
              <div className="mt-4">{children}</div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
