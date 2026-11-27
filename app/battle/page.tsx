import type { Metadata } from "next";
import BattleArena from "@/components/battle/battle-arena";
import CategoryTabs from "@/components/battle/category-tabs";
import DemoBanner from "@/components/site/demo-banner";
import PageHeader from "@/components/site/page-header";
import { battlePair } from "@/lib/data";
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
  const pair = await battlePair(category);
  const initial = pair ? { pair, token: issueToken(pair[0].id, pair[1].id) } : null;

  return (
    <>
      <PageHeader
        eyebrow="Drink battle"
        title={`Which ${categoryLabel(category).toLowerCase()} would you order again?`}
        description="Two drinks from different cafes. Pick one and the rankings update right away. No account needed."
      >
        <CategoryTabs basePath="/battle" active={category} />
      </PageHeader>
      <DemoBanner />
      <section className="mx-auto max-w-3xl px-4 pt-8">
        <BattleArena key={category} initial={initial} category={category} />
      </section>
    </>
  );
}
