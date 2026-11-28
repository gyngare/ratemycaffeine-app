import type { Metadata } from "next";
import Link from "next/link";
import { SwordIcon, TrophyIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import AreaChips from "@/components/cafe/area-chips";
import CategoryTabs from "@/components/battle/category-tabs";
import DemoBanner from "@/components/site/demo-banner";
import EmptyState from "@/components/site/empty-state";
import PageHeader from "@/components/site/page-header";
import { PendingContent } from "@/components/site/pending-nav";
import { RankListSkeleton } from "@/components/site/skeletons";
import ShareButton from "@/components/site/share-button";
import Podium from "@/components/battle/podium";
import YourPick from "@/components/battle/your-pick";
import WeeklyStrip from "@/components/site/weekly-strip";
import { kopiSusuIndex, leaderboard, weeklyHighlights } from "@/lib/data";
import { AREAS, areaName } from "@/lib/areas";
import { formatIdr } from "@/lib/format";
import { categoryLabel, isCategory, MIN_BATTLES } from "@/lib/types";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Best drinks in Jakarta Selatan, ranked by votes",
  description:
    "The es kopi susu, lattes and matcha Jaksel votes for most, plus the Es Kopi Susu Index by neighborhood.",
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function LeaderboardPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = isCategory(sp.category) ? sp.category : "es-kopi-susu";
  const area = AREAS.some((a) => a.id === sp.area) ? (sp.area as string) : undefined;
  const [board, index, weekly] = await Promise.all([
    leaderboard(category, area),
    category === "es-kopi-susu" && !area ? kopiSusuIndex() : Promise.resolve([]),
    weeklyHighlights(),
  ]);
  const label = categoryLabel(category).toLowerCase();

  return (
    <>
      <PageHeader
        eyebrow="Leaderboard"
        title={`Best ${label} in ${area ? areaName(area) : "Jaksel"}`}
        description={`Ranked by head to head votes. A drink joins after ${MIN_BATTLES} votes.`}
      />

      {/* Pinned on phones, like the cafes toolbar, so switching drink or area never needs a scroll up. */}
      <div className="sticky top-0 z-[55] bg-canvas/90 pt-safe backdrop-blur-xl md:static md:z-auto md:bg-transparent md:backdrop-blur-none">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2">
          <CategoryTabs basePath="/leaderboard" active={category} extra={{ area }} />
          <AreaChips basePath="/leaderboard" active={area} extra={{ category }} />
        </div>
      </div>

      <DemoBanner />

      <section className="mx-auto max-w-6xl px-4 pt-4 md:pt-8" aria-label="Rankings">
        <PendingContent fallback={<RankListSkeleton />}>
          {board.length ? (
            <>
              {/* The top 3 get a stage of their own: easier to read on a phone than three dense rows. */}
              <div className="rounded-4xl border border-line bg-surface-1 px-3 pt-6 sm:px-6">
                <Podium drinks={board.slice(0, 3)} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <Link
                  href={`/battle?category=${category}`}
                  className="inline-flex items-center gap-2 tap caption-1 text-accent underline-offset-4 hover:underline"
                >
                  <SwordIcon className="size-4" /> Disagree? Vote to change it
                </Link>
                <ShareButton
                  cardUrl={`/api/card/drink/${board[0].id}`}
                  fileName={`${board[0].name.replace(/\W+/g, "-").toLowerCase()}-rank-1.png`}
                  shareText={`#1 ${label} in ${area ? areaName(area) : "Jaksel"}: ${board[0].name} at ${board[0].cafe_name}.`}
                  shareUrl={`/leaderboard?category=${category}`}
                  label="Share #1"
                  variant="outline"
                />
              </div>

              {board.length > 3 && (
                <ol start={4} className="mt-6 flex flex-col divide-y divide-line rounded-3xl border border-line bg-surface-1">
                  {board.slice(3).map((d, i) => {
                    const rank = i + 4;
                    return (
                      <li key={d.id} className="flex items-center gap-3 px-4">
                        <span className="w-7 shrink-0 font-mono body-4 text-subtle tabular-nums">{rank}</span>
                        {/* The whole row opens the cafe: one big target instead of a tiny inline link. */}
                        <Link href={`/cafes/${d.cafe_id}`} className="group/row flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2">
                          <span className="flex items-center gap-2 title-4">
                            <span className="line-clamp-1">{d.name}</span>
                            <YourPick drinkId={d.id} />
                          </span>
                          <span className="line-clamp-1 caption-5 text-muted group-hover/row:text-fg">
                            {d.cafe_name.split(" - ")[0]}
                            <span className="max-md:hidden">
                              {" "}
                              · {areaName(d.area)}
                              {d.price_idr ? ` · ${formatIdr(d.price_idr)}` : ""}
                            </span>
                          </span>
                        </Link>
                        <span className="shrink-0 text-right">
                          <span className="block body-4 tabular-nums">{Math.round((d.wins / d.battles) * 100)}%</span>
                          <span className="block caption-5 text-subtle tabular-nums">{d.battles} votes</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          ) : (
            <EmptyState
              icon={<TrophyIcon />}
              title="No rankings yet"
              action={
                <Button asChild>
                  <Link href={`/battle?category=${category}`}>Start voting</Link>
                </Button>
              }
            >
              Drinks appear once they have {MIN_BATTLES} votes. A few battles is all it takes.
            </EmptyState>
          )}
        </PendingContent>
      </section>

      <WeeklyStrip h={weekly} className="pt-16" />

      {index.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-16" aria-labelledby="index-heading">
          <h2 id="index-heading" className="heading-5">
            The Es Kopi Susu Index
          </h2>
          <p className="mt-2 max-w-[680px] body-6 text-muted">
            Average price and average vote rating of es kopi susu in each neighborhood. Higher rating for a lower price
            means better value.
          </p>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-left">
              <thead className="bg-surface-1 caption-3 text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Area
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Avg price
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Avg rating
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Drinks
                  </th>
                </tr>
              </thead>
              <tbody className="body-6">
                {index.map((row) => (
                  <tr key={row.area} className="border-t border-line">
                    <th scope="row" className="px-4 py-1 title-4">
                      <Link href={`/leaderboard?category=es-kopi-susu&area=${row.area}`} className="flex min-h-11 items-center hover:underline">
                        {areaName(row.area)}
                      </Link>
                    </th>
                    <td className="px-4 py-3 text-right tabular-nums">{formatIdr(row.avg_price_idr) ?? "Unknown"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.avg_elo}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted max-sm:hidden">{row.drinks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
