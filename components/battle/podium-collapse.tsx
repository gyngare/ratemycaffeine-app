"use client";

import { useState, type ReactNode } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * Phones: the podium folds into one line ("#1 Es Kopi Susu Tetangga"), so the battle stays on the first
 * screen. Tap to see all three. Desktop always shows it open.
 */
export default function PodiumCollapse({ heading, leader, children }: { heading: ReactNode; leader: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-2 pt-2 text-left md:pointer-events-none"
      >
        {heading}
        <span className="flex min-w-0 items-center gap-2 md:hidden">
          {!open && leader}
          <CaretDownIcon className={cn("size-4 shrink-0 text-muted transition-transform duration-300 ease-base", open && "rotate-180")} />
        </span>
      </button>
      <div className={cn("flex flex-col gap-4", !open && "max-md:hidden")}>{children}</div>
    </>
  );
}
