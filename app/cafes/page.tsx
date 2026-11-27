import type { Metadata } from "next";
import Link from "next/link";
import { MagnifyingGlassIcon, SealCheckIcon, StorefrontIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import AreaChips from "@/components/cafe/area-chips";
import CafeCard from "@/components/cafe/cafe-card";
import NearMeButton from "@/components/cafe/near-me-button";
import DemoBanner from "@/components/site/demo-banner";
import EmptyState from "@/components/site/empty-state";
import PageHeader from "@/components/site/page-header";
import { listCafes } from "@/lib/data";
import { AREAS, areaName } from "@/lib/areas";

export const metadata: Metadata = {
  title: "Work friendly cafes in Jakarta Selatan",
  description: "Wifi, plug and noise scores for cafes in Senopati, Kemang, Blok M, SCBD and more.",
};

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const PAGE = 60;
const MAX_SHOWN = 600;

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

  const show = Math.min(MAX_SHOWN, Math.max(PAGE, Math.floor(Number(one(sp.show)) / PAGE) * PAGE || PAGE));

  // Ask for one extra row to know whether a "Show more" link is needed.
  const fetched = await listCafes({ area, q, limit: show + 1, ...(near ? { lat, lng } : {}) });
  const hasMore = fetched.length > show && show < MAX_SHOWN;
  const cafes = fetched.slice(0, show);
  const moreParams = new URLSearchParams({
    ...(area ? { area } : {}),
    ...(q ? { q } : {}),
    ...(near ? { lat: String(lat), lng: String(lng) } : {}),
    ...mode,
    show: String(show + PAGE),
  });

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
      <PageHeader
        eyebrow={checkin ? "Check in" : "Jakarta Selatan"}
        title={title}
        description={description}
      >
        <div className="flex flex-col gap-4">
          {checkin && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-surface-1 px-4 py-3">
              <p className="flex items-center gap-2 caption-1">
                <SealCheckIcon className="size-4 shrink-0 text-accent" weight="fill" />
                Tap a cafe to check in there
              </p>
              <Link
                href={near ? `/cafes?lat=${lat}&lng=${lng}` : area ? `/cafes?area=${area}` : "/cafes"}
                className="caption-1 text-muted underline-offset-4 transition-colors duration-300 ease-base hover:text-fg hover:underline"
              >
                Just browsing
              </Link>
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <form action="/cafes" className="relative flex-1" role="search">
              {area && <input type="hidden" name="area" value={area} />}
              {checkin && <input type="hidden" name="checkin" value="1" />}
              <label htmlFor="cafe-search" className="sr-only">
                Search cafes by name
              </label>
              <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-subtle" />
              <input
                id="cafe-search"
                name="q"
                defaultValue={q}
                placeholder="Search by cafe name"
                className="w-full rounded-full border border-line-strong bg-surface-1 py-3 pr-4 pl-10 body-6 placeholder:text-subtle focus-visible:border-accent focus-visible:outline-none"
              />
            </form>
            <NearMeButton extra={mode} />
          </div>
          {!near && <AreaChips basePath="/cafes" active={area} extra={{ q, ...mode }} />}
          {near && (
            <Link href={allHref} className="w-fit caption-1 text-accent underline-offset-4 hover:underline">
              Show all of Jaksel instead
            </Link>
          )}
        </div>
      </PageHeader>

      <DemoBanner />

      <section className="mx-auto max-w-6xl px-4 pt-8" aria-label="Cafes">
        {cafes.length ? (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cafes.map((cafe, i) => (
                <CafeCard key={cafe.id} cafe={cafe} priority={i < 3} href={checkin ? `/checkin?cafe=${cafe.id}` : undefined} />
              ))}
            </ul>
            <div className="mt-8 flex flex-col items-center gap-3">
              <p className="caption-2 text-subtle tabular-nums">
                Showing {cafes.length} {cafes.length === 1 ? "cafe" : "cafes"}
              </p>
              {hasMore && (
                <Button asChild variant="secondary" size="lg">
                  <Link href={`/cafes?${moreParams}`} scroll={false}>
                    Show more cafes
                  </Link>
                </Button>
              )}
            </div>
          </>
        ) : (
          <EmptyState
            icon={<StorefrontIcon />}
            title={q ? `No cafes match "${q}"` : "No cafes here yet"}
            action={
              <Button asChild variant="secondary">
                <Link href={allHref}>Show all cafes</Link>
              </Button>
            }
          >
            {q
              ? "Check the spelling or try a different area."
              : near
                ? "We only cover Jakarta Selatan for now. Browse the areas we have instead."
                : "Cafes appear here once the seed script has run for this area."}
          </EmptyState>
        )}
      </section>
    </>
  );
}
