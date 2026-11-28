import type { Metadata } from "next";
import BattleArena from "@/components/battle/battle-arena";
import BattlePodium from "@/components/battle/battle-podium";
import CategoryTabs from "@/components/battle/category-tabs";
import DemoBanner from "@/components/site/demo-banner";
import PageHeader from "@/components/site/page-header";
import { PendingContent } from "@/components/site/pending-nav";
import { BattleSkeleton } from "@/components/site/skeletons";
import { battlePair, leaderboard } from "@/lib/data";
import { issueToken } from "@/lib/battle-token";
import { categoryLabel, isCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Drink battle",
  description: "Two Jakarta drinks, one tap. Vote for the one you would order again and move the leaderboard.",
};

export default async function BattlePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const c = (await searchParams).category;
  const category = isCategory(c) ? c : "es-kopi-susu";
  const [pair, top] = await Promise.all([battlePair(category), leaderboard(category, undefined, 3, 1)]);
  const initial = pair ? { pair, token: issueToken(pair[0].id, pair[1].id) } : null;

  return (
    <>
      <PageHeader
        eyebrow="Drink battle"
        title={`Which ${categoryLabel(category).toLowerCase()} would you order again?`}
        description={<span className="max-md:hidden">Two drinks from different cafes go head to head. Your vote moves the ranking straight away.</span>}
      >
        <CategoryTabs basePath="/battle" active={category} />
      </PageHeader>
      <DemoBanner />
      <div className="mx-auto grid max-w-6xl items-start gap-6 px-4 pt-4 lg:grid-cols-[1fr_360px]">
        <PendingContent fallback={<BattleSkeleton />}>
          <BattleArena key={category} initial={initial} category={category} topIds={top.map((d) => d.id)} />
        </PendingContent>
        <BattlePodium drinks={top} category={category} />
      </div>
    </>
  );
}
