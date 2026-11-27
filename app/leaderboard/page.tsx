import type { Metadata } from "next";
import Link from "next/link";
import { TrophyIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import AreaChips from "@/components/cafe/area-chips";
import CategoryTabs from "@/components/battle/category-tabs";
import DemoBanner from "@/components/site/demo-banner";
import EmptyState from "@/components/site/empty-state";
import PageHeader from "@/components/site/page-header";
import ShareButton from "@/components/site/share-button";
import { kopiSusuIndex, leaderboard } from "@/lib/data";
import { AREAS, areaName } from "@/lib/areas";
import { formatIdr } from "@/lib/format";
import { categoryLabel, isCategory, MIN_BATTLES } from "@/lib/types";
import { cn } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Best drinks in Jakarta Selatan, ranked by votes",
  description: "The es kopi susu, lattes and matcha Jaksel votes for most, plus the Es Kopi Susu Index by neighborhood.",
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function LeaderboardPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = isCategory(sp.category) ? sp.category : "es-kopi-susu";
  const area = AREAS.some((a) => a.id === sp.area) ? (sp.area as string) : undefined;
  const [board, index] = await Promise.all([
    leaderboard(category, area),
    category === "es-kopi-susu" && !area ? kopiSusuIndex() : Promise.resolve([]),
  ]);
  const label = categoryLabel(category).toLowerCase();

  return (
    <>
      <PageHeader
        eyebrow="Leaderboard"
        title={`Best ${label} in ${area ? areaName(area) : "Jaksel"}`}
        description={`Ranked by head to head votes. A drink needs ${MIN_BATTLES} votes before it shows up here.`}
      >
        <div className="flex flex-col gap-3">
          <CategoryTabs basePath="/leaderboard" active={category} extra={{ area }} />
          <AreaChips basePath="/leaderboard" active={area} extra={{ category }} />
        </div>
      </PageHeader>

      <DemoBanner />

      <section className="mx-auto max-w-6xl px-4 pt-8" aria-label="Rankings">
        {board.length ? (
          <ol className="flex flex-col gap-2">
            {board.map((d, i) => {
              const rank = i + 1;
              return (
                <li
                  key={d.id}
                  className={cn(
                    "flex flex-wrap items-center gap-4 rounded-2xl border px-4 py-3 sm:flex-nowrap",
                    rank <= 3 ? "border-accent/40 bg-surface-2" : "border-line bg-surface-1"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full body-4 tabular-nums",
                      rank <= 3 ? "bg-accent text-accent-fg" : "bg-surface-3 text-muted"
                    )}
                  >
                    {rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="title-3 line-clamp-1">{d.name}</p>
                    <p className="caption-5 text-muted line-clamp-1">
                      <Link href={`/cafes/${d.cafe_id}`} className="hover:text-fg hover:underline">
                        {d.cafe_name}
                      </Link>{" "}
                      · {areaName(d.area)}
                      {d.price_idr ? ` · ${formatIdr(d.price_idr)}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="body-4 tabular-nums">{Math.round(d.elo)}</p>
                    <p className="caption-5 text-muted tabular-nums">
                      {Math.round((d.wins / d.battles) * 100)}% of {d.battles} won
                    </p>
                  </div>
                  {rank <= 10 && (
                    <div className="w-full sm:w-auto">
                      <ShareButton
                        cardUrl={`/api/card/drink/${d.id}`}
                        fileName={`${d.name.replace(/\W+/g, "-").toLowerCase()}-rank-${rank}.png`}
                        shareText={`#${rank} ${label} in Jaksel: ${d.name} at ${d.cafe_name}.`}
                        shareUrl={`/leaderboard?category=${category}`}
                        label="Share"
                        variant="outline"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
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
      </section>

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
            <table className="w-full min-w-[480px] text-left">
              <thead className="bg-surface-1 caption-3 text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Area</th>
                  <th scope="col" className="px-4 py-3 text-right">Avg price</th>
                  <th scope="col" className="px-4 py-3 text-right">Avg rating</th>
                  <th scope="col" className="px-4 py-3 text-right">Drinks</th>
                </tr>
              </thead>
              <tbody className="body-6">
                {index.map((row) => (
                  <tr key={row.area} className="border-t border-line">
                    <th scope="row" className="px-4 py-3 title-4">
                      <Link href={`/leaderboard?category=es-kopi-susu&area=${row.area}`} className="hover:underline">
                        {areaName(row.area)}
                      </Link>
                    </th>
                    <td className="px-4 py-3 text-right tabular-nums">{formatIdr(row.avg_price_idr) ?? "Unknown"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{row.avg_elo}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted">{row.drinks}</td>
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
