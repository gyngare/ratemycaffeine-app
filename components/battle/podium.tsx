import Link from "next/link";
import PixelMascot, { MEDAL_COLORS, type Medal } from "@/components/site/pixel-mascot";
import type { Drink } from "@/lib/types";
import { cn } from "@/lib/utils";

const SPOTS: { rank: number; medal: Exclude<Medal, "none">; block: string; mascot: string; delay: number }[] = [
  // Visual order: silver, gold, bronze. Gold stands tallest in the middle.
  { rank: 2, medal: "silver", block: "h-16", mascot: "size-20", delay: 150 },
  { rank: 1, medal: "gold", block: "h-24", mascot: "size-24", delay: 0 },
  { rank: 3, medal: "bronze", block: "h-12", mascot: "size-16", delay: 300 },
];

/**
 * Game style podium for the top 3. Each spot has the pixel mascot wearing its medal, the drink, the cafe
 * and its win rate, on a block that rises in. Tapping a spot opens the cafe.
 */
export default function Podium({ drinks }: { drinks: Drink[] }) {
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Top 3">
      {SPOTS.map((s) => {
        const d = drinks[s.rank - 1];
        const c = MEDAL_COLORS[s.medal];
        const winRate = d ? Math.round((d.wins / Math.max(1, d.battles)) * 100) : null;
        const inner = (
          <>
            <span className="sr-only">
              {c.label}, number {s.rank}:{" "}
            </span>
            <div className="rmc-drop flex flex-col items-center" style={{ animationDelay: `${s.delay + 300}ms` }}>
              <PixelMascot medal={d ? s.medal : "none"} className={s.mascot} />
            </div>
            <div className="mt-2 flex min-h-[4.5rem] flex-col items-center px-1 text-center">
              {d ? (
                <>
                  <p className={cn("line-clamp-2 break-words", s.rank === 1 ? "title-3" : "title-4")}>{d.name}</p>
                  <p className="mt-0.5 line-clamp-1 caption-5 text-muted">{d.cafe_name.split(" - ")[0]}</p>
                  <p className="mt-1 caption-3 tabular-nums" style={{ color: c.main }}>
                    {winRate}% wins
                  </p>
                </>
              ) : (
                <p className="caption-5 text-subtle">Up for grabs</p>
              )}
            </div>
            {/* The block: medal coloured top edge, big pixel number. */}
            <div
              className={cn("rmc-rise relative mt-2 flex w-full items-start justify-center overflow-hidden rounded-t-xl border border-line bg-surface-2 pt-3", s.block)}
              style={{ animationDelay: `${s.delay}ms` }}
            >
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: d ? c.main : "var(--color-line-strong)" }} aria-hidden />
              <span className="font-mono heading-5 tabular-nums" style={{ color: d ? c.main : "var(--color-subtle)" }}>
                {s.rank}
              </span>
            </div>
          </>
        );
        return (
          <li key={s.rank} className="flex flex-col items-center">
            {d ? (
              <Link
                href={`/cafes/${d.cafe_id}`}
                className="flex w-full flex-col items-center transition-transform duration-300 ease-base active:scale-[0.97]"
              >
                {inner}
              </Link>
            ) : (
              <div className="flex w-full flex-col items-center">
                {inner}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
