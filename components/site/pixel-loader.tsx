import { cn } from "@/lib/utils";

/**
 * A handheld style loading screen: an 8 bit coffee cup with rising steam on a little LCD panel.
 * Pure SVG and CSS (see .rmc-* in globals.css), so it works in server components and loading.tsx.
 */

// 16 x 16 sprite. o outline, w cup, c coffee, h highlight, s saucer.
export const CUP = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "..oooooooooo....",
  "..occcccccco....",
  "..ohwwwwwwwoooo.",
  "..ohwwwwwwwo..o.",
  "..owwwwwwwwo..o.",
  "..owwwwwwwwoooo.",
  "...owwwwwwo.....",
  "....oooooo......",
  "ssssssssssssss..",
  ".ssssssssssss...",
];
const FILL: Record<string, string> = {
  o: "var(--color-fg)",
  w: "var(--color-surface-3)",
  h: "var(--color-subtle)",
  c: "var(--color-accent)",
  s: "var(--color-muted)",
};
// Three wisps of steam, each a short zigzag that rises and fades on its own beat.
export const STEAM = [
  [[4, 5], [5, 4], [4, 3], [5, 2]],
  [[7, 4], [8, 3], [7, 2], [8, 1]],
  [[10, 5], [9, 4], [10, 3], [9, 2]],
];

const pixels = CUP.flatMap((row, y) =>
  [...row].map((ch, x) => (FILL[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={FILL[ch]} /> : null))
);

export function PixelCup({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden>
      {STEAM.map((wisp, i) => (
        <g key={i} className="rmc-steam" style={{ animationDelay: `${i * 260}ms` }}>
          {wisp.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="var(--color-muted)" />
          ))}
        </g>
      ))}
      <g className="rmc-cup">{pixels}</g>
    </svg>
  );
}

/** The panel: a bezel with a small LCD screen, the cup, and an 8 segment progress meter. */
export function PixelLoader({ label = "Brewing" }: { label?: string }) {
  return (
    <div role="status" className="rounded-2xl border border-line-strong bg-surface-1 p-2 shadow-2xl shadow-black/60">
      <div className="flex w-44 flex-col items-center gap-3 rounded-lg bg-[#131209] px-4 pt-4 pb-3">
        <PixelCup className="size-16" />
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="rmc-seg size-2 bg-accent" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
        <p className="font-mono caption-3 tracking-widest text-accent uppercase">
          {label}
          <span className="rmc-blink">_</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Dims whatever sits underneath (usually a skeleton) and floats the loader on top.
 * "page" covers the viewport below the header; "section" covers only its parent block.
 */
export function LoadingOverlay({ scope = "page", delay = 0 }: { scope?: "page" | "section"; delay?: number }) {
  return (
    <div
      className={cn(
        "rmc-overlay pointer-events-none z-40 bg-canvas/50 backdrop-blur-[2px]",
        scope === "page" ? "fixed inset-0 grid place-items-center" : "absolute inset-0 -mx-2 rounded-3xl"
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      {scope === "page" ? (
        <PixelLoader />
      ) : (
        <div className="sticky top-[35vh] flex justify-center pt-16">
          <PixelLoader />
        </div>
      )}
    </div>
  );
}
