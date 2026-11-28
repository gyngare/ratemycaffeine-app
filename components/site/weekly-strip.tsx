import Link from "next/link";
import { ChartLineUpIcon, CoffeeIcon, ImagesIcon, TrophyIcon } from "@phosphor-icons/react/ssr";
import type { WeeklyHighlights } from "@/lib/data";
import { areaName } from "@/lib/areas";

/** "This week in Jaksel": fresh activity from the last 7 days. Renders nothing on a quiet week. */
export default function WeeklyStrip({ h, className }: { h: WeeklyHighlights; className?: string }) {
  // A strip built on one or two actions looks emptier than no strip at all.
  if (h.checkins + h.votes < 5 || (!h.topCafe && !h.topDrink && !h.photos.length)) return null;
  return (
    <section className={className} aria-labelledby="weekly-heading">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 caption-3 tracking-wide text-accent uppercase">
              <ChartLineUpIcon className="size-4" /> Last 7 days
            </p>
            <h2 id="weekly-heading" className="mt-2 heading-5">
              This week in Jaksel
            </h2>
          </div>
          <p className="caption-2 text-muted tabular-nums">
            {h.checkins} check {h.checkins === 1 ? "in" : "ins"} · {h.votes} drink {h.votes === 1 ? "vote" : "votes"}
          </p>
        </div>

        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {h.topCafe && (
            <li>
              <Link
                href={`/cafes/${h.topCafe.id}`}
                className="flex h-full flex-col gap-3 rounded-3xl border border-line bg-surface-1 p-6 transition-colors duration-300 ease-base hover:bg-surface-2"
              >
                <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-accent">
                  <CoffeeIcon className="size-5" />
                </span>
                <p className="caption-4 text-muted">Most checked in</p>
                <p className="title-1 line-clamp-1">{h.topCafe.name}</p>
                <p className="caption-2 text-muted">
                  {areaName(h.topCafe.area)} · {h.topCafe.checkins} {h.topCafe.checkins === 1 ? "check in" : "check ins"}
                </p>
              </Link>
            </li>
          )}
          {h.topDrink && (
            <li>
              <Link
                href="/leaderboard"
                className="flex h-full flex-col gap-3 rounded-3xl border border-line bg-surface-1 p-6 transition-colors duration-300 ease-base hover:bg-surface-2"
              >
                <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-accent">
                  <TrophyIcon className="size-5" />
                </span>
                <p className="caption-4 text-muted">Most battles won</p>
                <p className="title-1 line-clamp-1">{h.topDrink.name}</p>
                <p className="caption-2 text-muted">
                  {h.topDrink.cafe_name} · {h.topDrink.wins} {h.topDrink.wins === 1 ? "win" : "wins"}
                </p>
              </Link>
            </li>
          )}
          {h.photos.length > 0 && (
            <li className="flex flex-col gap-3 rounded-3xl border border-line bg-surface-1 p-6">
              <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-accent">
                <ImagesIcon className="size-5" />
              </span>
              <p className="caption-4 text-muted">New photos</p>
              <div className="grid grid-cols-2 gap-2">
                {h.photos.slice(0, 4).map((p) => (
                  <Link
                    key={p.id}
                    href={`/cafes/${p.cafe_id}`}
                    className="relative aspect-square overflow-hidden rounded-lg bg-surface-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- resized at upload */}
                    <img src={p.url} alt="" loading="lazy" width={160} height={160} className="size-full object-cover" />
                    {/* The cafe name is visible, not a hover tooltip, so it works on phones. */}
                    <span className="absolute inset-x-0 bottom-0 bg-canvas/75 px-2 py-1 caption-5 line-clamp-1 backdrop-blur">
                      {p.cafe_name}
                    </span>
                  </Link>
                ))}
              </div>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
