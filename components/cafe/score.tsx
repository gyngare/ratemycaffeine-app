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
        <span className={cn("tabular-nums", value == null ? "caption-2 text-subtle" : "body-4")}>
          {value == null ? "Not rated yet" : `${value}%`}
        </span>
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

/** Round badge for the overall work score. Unrated cafes get a "New" pill instead of a question mark. */
export function WorkScore({ value, size = "md" }: { value: number | null; size?: "md" | "lg" }) {
  if (value == null) {
    return (
      <span
        className={cn(
          "rounded-full bg-canvas/80 text-fg backdrop-blur-md",
          size === "lg" ? "px-4 py-2 caption-1" : "px-3 py-1 caption-4"
        )}
        aria-label="New, not rated yet"
      >
        New
      </span>
    );
  }
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-full bg-canvas/80 backdrop-blur-md",
        size === "lg" ? "size-20" : "size-12"
      )}
      aria-label={`Work score ${value} out of 100`}
    >
      <span className={cn("tabular-nums text-accent", size === "lg" ? "heading-5" : "body-4")}>
        {value}
      </span>
      <span className={cn("text-muted", size === "lg" ? "caption-4" : "hidden")}>work score</span>
    </div>
  );
}

/** Small inline percentage with icon. */
export function MiniScore({ icon, value, label }: { icon: ReactNode; value: number | null; label: string }) {
  return (
    <span className="flex items-center gap-1 caption-4 text-muted [&_svg]:size-4">
      {icon}
      <span className="tabular-nums text-fg">{value == null ? "n/a" : `${value}%`}</span>
      {/* Visible label: icons alone are guesswork on a phone, where there is no hover tooltip. */}
      <span>{label}</span>
    </span>
  );
}
