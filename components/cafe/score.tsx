import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Horizontal score bar. Uses scaleX so it never animates width. */
export function ScoreBar({ label, icon, value }: { label: string; icon: ReactNode; value: number | null }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 body-5 text-muted [&_svg]:size-4">
          {icon}
          {label}
        </span>
        <span className="body-4 tabular-nums">{value == null ? "No data" : `${value}%`}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div
          className="h-full origin-left rounded-full bg-accent"
          style={{ transform: `scaleX(${(value ?? 0) / 100})` }}
        />
      </div>
    </div>
  );
}

/** Round badge for the overall work score. */
export function WorkScore({ value, size = "md" }: { value: number | null; size?: "md" | "lg" }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-full bg-canvas/80 backdrop-blur-md",
        size === "lg" ? "size-20" : "size-12"
      )}
      aria-label={value == null ? "Work score not available" : `Work score ${value} out of 100`}
    >
      <span className={cn("tabular-nums text-accent", size === "lg" ? "heading-5" : "body-4")}>
        {value ?? "?"}
      </span>
      <span className={cn("text-muted", size === "lg" ? "caption-4" : "hidden")}>work score</span>
    </div>
  );
}

/** Small inline percentage with icon. */
export function MiniScore({ icon, value, label }: { icon: ReactNode; value: number | null; label: string }) {
  return (
    <span className="flex items-center gap-1 caption-4 text-muted [&_svg]:size-4" title={label}>
      {icon}
      <span className="sr-only">{label}</span>
      <span className="tabular-nums text-fg">{value == null ? "?" : `${value}%`}</span>
    </span>
  );
}
