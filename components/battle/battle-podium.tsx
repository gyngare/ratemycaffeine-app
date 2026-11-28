import Link from "next/link";
import { CrownSimpleIcon, TrophyIcon } from "@phosphor-icons/react/ssr";
import type { Category, Drink } from "@/lib/types";
import { MIN_BATTLES, categoryLabel } from "@/lib/types";
import { areaName } from "@/lib/areas";
import { cn } from "@/lib/utils";
import PodiumCollapse from "./podium-collapse";

const MEDALS = [
  { ring: "border-accent bg-accent text-accent-fg", row: "border-accent/50 bg-surface-2", tag: "Champion" },
  { ring: "border-fg/80 bg-fg/90 text-canvas", row: "border-line-strong bg-surface-1", tag: "Runner up" },
  { ring: "border-[#c8743a] bg-[#c8743a] text-canvas", row: "border-line-strong bg-surface-1", tag: "Third" },
] as const;

/** "Top 3 right now" for the selected category, so every vote feels like it moves something. */
export default function BattlePodium({ drinks, category }: { drinks: Drink[]; category: Category }) {
  const top = drinks.slice(0, 3);
  return (
    <aside aria-labelledby="podium-heading" className="flex flex-col gap-4 rounded-4xl border border-line bg-surface-1 p-4">
      <PodiumCollapse
        heading={
          <span id="podium-heading" className="flex items-center gap-2 title-3">
            <TrophyIcon className="size-5 text-accent" weight="fill" />
            Top 3 right now
            <span className="caption-5 text-muted max-md:hidden">· {categoryLabel(category)}</span>
          </span>
        }
        leader={top[0] ? <span className="truncate caption-1 text-muted">#1 {top[0].name}</span> : null}
      >
        <ol className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => {
            const d = top[i];
            const m = MEDALS[i];
            return (
              <li
                key={d?.id ?? `empty-${i}`}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border p-3",
                  d ? m.row : "border-dashed border-line bg-transparent"
                )}
              >
                <span
                  className={cn(
                    "relative grid size-12 shrink-0 place-items-center rounded-sm border-2 font-mono heading-6 tabular-nums",
                    d ? m.ring : "border-line text-subtle"
                  )}
                >
                  {i === 0 && d && (
                    <CrownSimpleIcon className="absolute -top-3 left-1/2 size-5 -translate-x-1/2 text-accent" weight="fill" />
                  )}
                  #{i + 1}
                </span>
                {d ? (
                  <div className="min-w-0 flex-1">
                    <p className="caption-3 tracking-wide text-muted uppercase">{m.tag}</p>
                    <p className="title-4 line-clamp-1">{d.name}</p>
                    <p className="caption-5 text-muted line-clamp-1">
                      {d.cafe_name} · {areaName(d.area)}
                    </p>
                  </div>
                ) : (
                  <p className="caption-2 text-subtle">Up for grabs. Your votes decide who gets here.</p>
                )}
                {d && (
                  <span className="shrink-0 text-right">
                    <span className="block body-4 tabular-nums">{Math.round((d.wins / d.battles) * 100)}%</span>
                    <span className="block caption-5 text-subtle tabular-nums">{d.battles} votes</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        <p className="px-2 caption-5 text-subtle">
          Live from every vote. The full leaderboard lists drinks once they have {MIN_BATTLES} votes.
        </p>
        <Link
          href={`/leaderboard?category=${category}`}
          className="mx-2 mb-2 inline-flex w-fit items-center tap caption-1 text-accent underline-offset-4 hover:underline"
        >
          See the full leaderboard
        </Link>
      </PodiumCollapse>
    </aside>
  );
}
