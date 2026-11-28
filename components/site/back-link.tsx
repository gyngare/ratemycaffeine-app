"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * Back link for secondary pages. Goes back in history when the visitor came from this site, so
 * filters and scroll position survive; otherwise (opened from a share or a new tab) it goes to `href`.
 */
export default function BackLink({ href, label, className }: { href: string; label: string; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const fromHere = document.referrer.startsWith(window.location.origin);
        if (fromHere && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className={cn(
        "group inline-flex w-fit items-center gap-2 rounded-full py-1 pr-2 tap caption-1 text-muted transition-colors duration-300 ease-base hover:text-fg",
        className
      )}
    >
      <span className="grid size-7 place-items-center rounded-full border border-line-strong transition-transform duration-300 ease-base group-hover:-translate-x-0.5">
        <ArrowLeftIcon className="size-3.5" weight="bold" />
      </span>
      {label}
    </Link>
  );
}
