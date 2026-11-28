import type { Metadata } from "next";
import Link from "next/link";
import Form from "next/form";
import { MagnifyingGlassIcon, NavigationArrowIcon, SealCheckIcon, StorefrontIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import AreaChips from "@/components/cafe/area-chips";
import CafeCard from "@/components/cafe/cafe-card";
import NearMeButton from "@/components/cafe/near-me-button";
import CafeFilters from "@/components/cafe/cafe-filters";
import { FILTER_KEYS } from "@/lib/cafe-filters";
import AutoMore from "@/components/cafe/auto-more";
import SuggestCafe from "@/components/cafe/suggest-cafe";
import DemoBanner from "@/components/site/demo-banner";
import EmptyState from "@/components/site/empty-state";
import PageHeader from "@/components/site/page-header";
import { PendingContent } from "@/components/site/pending-nav";
import { CafeGridSkeleton, CafeListSkeleton } from "@/components/site/skeletons";
import { listCafes } from "@/lib/data";
import { AREAS, areaName } from "@/lib/areas";

export const metadata: Metadata = {
  title: "Work friendly cafes in Jakarta Selatan",
  description: "Wifi, plug and noise scores for cafes in Senopati, Kemang, Blok M, SCBD and more.",
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const PAGE = 24;
const MAX_SHOWN = 480;

export default async function CafesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const area = AREAS.some((a) => a.id === one(sp.area)) ? one(sp.area) : undefined;
  const q = one(sp.q)?.trim().slice(0, 80) || undefined;
  const lat = Number(one(sp.lat));
  const lng = Number(one(sp.lng));
  const near = Number.isFinite(lat) && Number.isFinite(lng) && one(sp.lat) != null;
  // Check-in mode: same list, but tapping a cafe opens its check-in form instead of its page.
  const checkin = one(sp.checkin) === "1";
  const mode: Record<string, string> = checkin ? { checkin: "1" } : {};
  const filters = FILTER_KEYS.filter((k) => one(sp[k]) === "1");
  const view: "cards" | "list" = one(sp.view) === "list" ? "list" : "cards";
  // Everything that shapes the list, so links that change one thing keep the rest.
  const keep: Record<string, string> = {
    ...(area ? { area } : {}),
    ...(q ? { q } : {}),
    ...(near ? { lat: String(lat), lng: String(lng) } : {}),
    ...mode,
    ...Object.fromEntries(filters.map((k) => [k, "1"])),
    ...(view === "list" ? { view } : {}),
  };

  const show = Math.min(MAX_SHOWN, Math.max(PAGE, Math.floor(Number(one(sp.show)) / PAGE) * PAGE || PAGE));

  // Ask for one extra row to know whether a "Show more" link is needed.
  const fetched = await listCafes({
    area,
    q,
    limit: show + 1,
    ...(near ? { lat, lng } : {}),
    openNow: filters.includes("open"),
    goodWifi: filters.includes("wifi"),
    goodPlugs: filters.includes("plugs"),
    quiet: filters.includes("quiet"),
  });
  const hasMore = fetched.length > show && show < MAX_SHOWN;
  const cafes = fetched.slice(0, show);
  const moreParams = new URLSearchParams({ ...keep, show: String(show + PAGE) });
  // Chips and Near me set the place; everything else carries over.
  const chipExtra = Object.fromEntries(Object.entries(keep).filter(([k]) => !["area", "lat", "lng"].includes(k)));

  const title = checkin
    ? "Which cafe are you at?"
    : near
      ? "Cafes near you"
      : area
        ? `Work cafes in ${areaName(area)}`
        : "Cafes you can actually work from";
  const description = checkin
    ? "Pick the cafe you are working from. Near me finds it fastest."
    : "Sorted by work score: wifi, plugs and quiet, rated by people who checked in.";
  const allHref = checkin ? "/cafes?checkin=1" : "/cafes";

  return (
    <>
      <PageHeader eyebrow={checkin ? "Check in" : "Jakarta Selatan"} title={title} description={description}>
        {checkin && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-surface-1 px-4 py-2">
            <p className="flex items-center gap-2 caption-1">
              <SealCheckIcon className="size-4 shrink-0 text-accent" weight="fill" />
              Tap a cafe to check in there
            </p>
            <Link
              href={near ? `/cafes?lat=${lat}&lng=${lng}` : area ? `/cafes?area=${area}` : "/cafes"}
              className="inline-flex items-center tap caption-1 text-muted underline-offset-4 transition-colors duration-300 ease-base hover:text-fg hover:underline"
            >
              Just browsing
            </Link>
          </div>
        )}
      </PageHeader>

      {/* Search, filters and places stay pinned while scrolling on phones, so changing the list never
          means scrolling back up. It sits over the slim header when pinned. */}
      <div className="sticky top-0 z-[55] bg-canvas/90 pt-safe backdrop-blur-xl md:static md:z-auto md:bg-transparent md:backdrop-blur-none">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2">
          <div className="flex items-center gap-2">
            <Form action="/cafes" className="relative flex-1" role="search">
              {Object.entries(keep)
                .filter(([k]) => k !== "q")
                .map(([k, v]) => (
                  <input key={k} type="hidden" name={k} value={v} />
                ))}
              <label htmlFor="cafe-search" className="sr-only">
                Search cafes by name
              </label>
              <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-subtle" />
              <input
                id="cafe-search"
                name="q"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                defaultValue={q}
                placeholder="Search by cafe name"
                className="h-12 w-full rounded-full border border-line-strong bg-surface-1 pr-4 pl-10 body-input placeholder:text-subtle focus-visible:border-accent focus-visible:outline-none"
              />
            </Form>
            <CafeFilters params={keep} active={filters} view={view} />
          </div>
          <AreaChips
            basePath="/cafes"
            active={near ? "__near" : area}
            extra={chipExtra}
            lead={<NearMeButton extra={chipExtra} active={near} autoStart={one(sp.near) === "1"} autoIfGranted={checkin} />}
          />
        </div>
      </div>

      <DemoBanner />

      <section className="mx-auto max-w-6xl px-4 pt-4 md:pt-8" aria-label="Cafes">
        <PendingContent fallback={view === "list" ? <CafeListSkeleton /> : <CafeGridSkeleton />}>
          {cafes.length ? (
            <>
              {/* Checking in and standing in a cafe: offer it as one tap (ability is the bottleneck, so cut the steps). */}
              {checkin && near && cafes[0].distance_m != null && cafes[0].distance_m <= 150 && (
                <Link
                  href={`/checkin?cafe=${cafes[0].id}`}
                  className="mb-4 flex items-center gap-4 rounded-3xl border border-accent/50 bg-surface-2 p-4 transition-transform duration-300 ease-base active:scale-[0.98]"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-fg">
                    <NavigationArrowIcon className="size-6" weight="fill" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block caption-3 tracking-wide text-accent uppercase">You are probably here</span>
                    <span className="block title-2 line-clamp-1">{cafes[0].name}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-fg px-3 py-2 button-sm text-canvas">Check in</span>
                </Link>
              )}
              <ul className={view === "list" ? "grid gap-2 md:grid-cols-2" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
                {cafes.map((cafe, i) => (
                  <CafeCard
                    key={cafe.id}
                    cafe={cafe}
                    priority={i < 3 && view === "cards"}
                    compact={view === "list"}
                    href={checkin ? `/checkin?cafe=${cafe.id}` : undefined}
                  />
                ))}
              </ul>
              <div className="mt-8 flex flex-col items-center gap-3">
                <p className="caption-2 text-subtle tabular-nums">
                  Showing {cafes.length} {cafes.length === 1 ? "cafe" : "cafes"}
                </p>
                {hasMore && <AutoMore href={`/cafes?${moreParams}`} />}
              </div>
              <div className="mx-auto mt-12 max-w-xl">
                <SuggestCafe defaultName={q} />
              </div>
            </>
          ) : (
            <EmptyState
              icon={<StorefrontIcon />}
              title={q ? `No cafes match "${q}"` : filters.length ? "No cafes match these filters" : "No cafes here yet"}
              action={
                <Button asChild variant="secondary">
                  <Link href={allHref}>Show all cafes</Link>
                </Button>
              }
            >
              {q
                ? "Check the spelling or try a different area."
                : filters.length
                  ? "Few cafes have enough check ins for every score yet. Turn a filter off, or check in to help."
                : near
                  ? "We only cover Jakarta Selatan for now. Browse the areas we have instead."
                  : "Cafes appear here once the seed script has run for this area."}
            </EmptyState>
          )}
          {!cafes.length && (
            <div className="mx-auto mt-6 max-w-xl">
              <SuggestCafe defaultName={q} />
            </div>
          )}
        </PendingContent>
      </section>
    </>
  );
}
