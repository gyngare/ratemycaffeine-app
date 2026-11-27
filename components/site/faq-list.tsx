"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PlusIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Accordion for the landing page questions. Opening fades and lifts the answer in, and the
 * questions below slide to their new place. Only transform and opacity animate.
 */
export default function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <motion.ul layout className="flex flex-col gap-2">
      {items.map((f, i) => {
        const isOpen = open === i;
        const panel = `${base}-panel-${i}`;
        return (
          <motion.li
            key={f.q}
            layout="position"
            transition={{ duration: 0.5, ease: EASE }}
            className={cn(
              "rounded-2xl border transition-colors duration-300 ease-base",
              isOpen ? "border-line-strong bg-surface-2" : "border-line bg-surface-1 hover:bg-surface-2"
            )}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left title-3"
              >
                {f.q}
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full transition-[transform,background-color] duration-500 ease-base",
                    isOpen ? "rotate-45 bg-accent text-accent-fg" : "bg-surface-3 text-fg"
                  )}
                  aria-hidden
                >
                  <PlusIcon className="size-4" weight="bold" />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panel}
                  role="region"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8, transition: { duration: 0.2, ease: EASE } }}
                  transition={{ duration: 0.5, ease: EASE }}
                >
                  <p className="max-w-[680px] px-6 pb-6 body-6 text-muted">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}
