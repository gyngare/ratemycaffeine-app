"use client";

import { NavigationArrowIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { rememberVisit } from "@/components/site/visit-nudge";

/** Opens directions and remembers the cafe, so the next visit can ask "How was it?". */
export default function DirectionsButton({
  href,
  cafeId,
  cafeName,
  compact,
}: {
  href: string;
  cafeId: string;
  cafeName: string;
  /** Icon only, for the phone action bar. */
  compact?: boolean;
}) {
  return (
    <Button asChild variant={compact ? "secondary" : "outline"} size={compact ? "icon" : "md"} className={compact ? "size-12 shrink-0 pointer-coarse:size-12" : "w-full"}>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={compact ? `Directions to ${cafeName}` : undefined}
        onClick={() => rememberVisit(cafeId, cafeName)}
      >
        <NavigationArrowIcon className={compact ? "size-5" : "size-4"} />
        {!compact && "Directions"}
      </a>
    </Button>
  );
}
