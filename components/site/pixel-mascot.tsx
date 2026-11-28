import { cn } from "@/lib/utils";

/**
 * "Kopi", the pixel coffee cup mascot from the loader, wearing a medal. Gold also gets a crown and
 * twinkling sparkles. Pure SVG + CSS (see .rmc-mascot-* in globals.css), so it works anywhere.
 */
export type Medal = "gold" | "silver" | "bronze" | "none";

export const MEDAL_COLORS: Record<Exclude<Medal, "none">, { main: string; dark: string; label: string }> = {
  gold: { main: "#f5c542", dark: "#b8860b", label: "Gold" },
  silver: { main: "#d4dae2", dark: "#8a939e", label: "Silver" },
  bronze: { main: "#d08a4e", dark: "#8c5226", label: "Bronze" },
};

// 16 x 16. o outline, w cup, c coffee, k eyes, r ribbon, m medal, d medal shine, s saucer.
const BODY = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "..oooooooooo....",
  "..occcccccco....",
  "..owkwwwwkwoooo.",
  "..owwrwwrwwo..o.",
  "..owwwrrwwwo..o.",
  "..owwmmmmwwoooo.",
  "...owmddmwo.....",
  "....ommmmo......",
  "ssssssssssssss..",
  ".ssssssssssss...",
];
// Crown for the winner, sitting on the rim.
const CROWN = [
  "....m..m..m.....",
  "....mmmmmmm.....",
  "....mrmmmrm.....",
  "....ddddddd.....",
];
const STEAM: [number, number][] = [
  [5, 4],
  [6, 3],
  [5, 2],
  [8, 4],
  [9, 3],
  [8, 2],
];
const SPARKLES: [number, number][] = [
  [1, 1],
  [13, 2],
  [0, 5],
  [14, 5],
];

export default function PixelMascot({ medal, className }: { medal: Medal; className?: string }) {
  const m = medal === "none" ? null : MEDAL_COLORS[medal];
  const fill: Record<string, string> = {
    o: "var(--color-fg)",
    w: "var(--color-surface-3)",
    h: "var(--color-subtle)",
    c: "var(--color-accent)",
    k: "#131209",
    s: "var(--color-muted)",
    m: m?.main ?? "var(--color-surface-3)",
    d: m?.dark ?? "var(--color-surface-3)",
    r: "#e0525d",
  };
  const px = (rows: string[], offsetY = 0) =>
    rows.flatMap((row, y) =>
      [...row].map((ch, x) => (fill[ch] ? <rect key={`${x}-${y + offsetY}`} x={x} y={y + offsetY} width={1} height={1} fill={fill[ch]} /> : null))
    );

  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={cn(medal === "gold" ? "rmc-mascot-gold" : "rmc-mascot-bob", !m && "opacity-30", className)}
      style={medal === "bronze" ? { animationDelay: "300ms" } : medal === "silver" ? { animationDelay: "150ms" } : undefined}
      aria-hidden
    >
      {medal === "gold" ? (
        <>
          {px(CROWN, 2)}
          {SPARKLES.map(([x, y], i) => (
            <rect key={`s${i}`} x={x} y={y} width={1} height={1} fill="#fff6c9" className="rmc-sparkle" style={{ animationDelay: `${i * 220}ms` }} />
          ))}
        </>
      ) : (
        <g className="rmc-steam">
          {STEAM.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="var(--color-muted)" />
          ))}
        </g>
      )}
      {px(BODY)}
    </svg>
  );
}
