import { cn } from "@/lib/utils";

/**
 * Designed stand-in for cafes without a photo: a large monogram plus a coffee ring mark.
 * Look is derived from the cafe name, so a cafe always gets the same cover. Flat backgrounds
 * from the dark palette only (no gradients). No hooks or icon imports, so it works in server
 * and client components alike.
 */

// Card bodies are surface-1, so covers use the other approved dark backgrounds to stand apart.
const BACKGROUNDS = ["bg-surface-2", "bg-[#131209]", "bg-black", "bg-surface-3"] as const;
const INKS = [
  { mark: "text-accent/35", ring: "text-accent/15" },
  { mark: "text-fg/15", ring: "text-fg/10" },
] as const;
// Where the rings sit, as a fraction of the box. Partly off the edge reads as a mug stain.
// Kept clear of the top right corner, where cards show the work score badge.
const RINGS = [
  { cx: 0.8, cy: 0.82 },
  { cx: 0.94, cy: 0.58 },
  { cx: 0.62, cy: 1.02 },
] as const;

/** Generic words that would make every monogram a K or C. */
const GENERIC = new Set(
  ["toko", "kedai", "warung", "kopi", "coffee", "cafe", "caffe", "café", "kafe", "the", "and", "co", "company", "roasters", "bar", "house", "shop"]
);

/** Up to two initials from the distinctive words: "Titik Temu" is TT, "Kopi Kenangan" is K. */
export function monogram(name: string): string {
  const words = name
    .split(/[\s\-–—&@,.()/]+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] && w)
    .filter((w): w is string => !!w);
  const distinctive = words.filter((w) => !GENERIC.has(w.toLowerCase()));
  const pick = (distinctive.length ? distinctive : words).slice(0, 2);
  const letters = pick.map((w) => w.match(/[\p{L}\p{N}]/u)![0].toUpperCase()).join("");
  return letters || "?";
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export default function CafeCover({
  name,
  className,
  compact,
  children,
}: {
  name: string;
  className?: string;
  /** Small thumbnails: a smaller monogram that fits the box. */
  compact?: boolean;
  children?: React.ReactNode;
}) {
  const h = hash(name.toLowerCase());
  const bg = BACKGROUNDS[h % BACKGROUNDS.length];
  const ink = INKS[(h >>> 3) % INKS.length];
  const ring = RINGS[(h >>> 5) % RINGS.length];

  return (
    <div className={cn("absolute inset-0 overflow-hidden", bg, className)}>
      <svg
        className={cn("absolute inset-0 size-full", ink.ring)}
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
        aria-hidden
      >
        <circle cx={ring.cx * 400} cy={ring.cy * 300} r={92} strokeWidth={10} />
        <circle cx={ring.cx * 400 + 6} cy={ring.cy * 300 - 4} r={74} strokeWidth={2} />
        <circle cx={ring.cx * 400 - 58} cy={ring.cy * 300 + 40} r={14} strokeWidth={2} />
      </svg>
      <span
        className={cn(
          "absolute leading-none font-semibold tracking-tight select-none",
          compact ? "bottom-2 left-2 text-3xl" : "bottom-4 left-5 text-9xl",
          ink.mark
        )}
        aria-hidden
      >
        {monogram(name)}
      </span>
      {children}
    </div>
  );
}
