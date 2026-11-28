import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ClockIcon,
  ImagesIcon,
  InstagramLogoIcon,
  MapPinIcon,
  PlugIcon,
  SealCheckIcon,
  SpeakerSimpleLowIcon,
  StarIcon,
  TrophyIcon,
  WifiHighIcon,
} from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import CafePhoto from "@/components/cafe/cafe-photo";
import CafeActionBar from "@/components/cafe/cafe-action-bar";
import HeroCarousel from "@/components/cafe/hero-carousel";
import DirectionsButton from "@/components/cafe/directions-button";
import OwnerPhotoUpload from "@/components/cafe/owner-photo-upload";
import PhotoGallery from "@/components/cafe/photo-gallery";
import SaveButton from "@/components/cafe/save-button";
import BackLink from "@/components/site/back-link";
import { ScoreBar, WorkScore } from "@/components/cafe/score";
import DemoBanner from "@/components/site/demo-banner";
import ShareButton from "@/components/site/share-button";
import { currentEmail } from "@/lib/auth";
import { cafeAreaRank, cafeDrinks, cafePhotos, getCafe, isSaved } from "@/lib/data";
import { hoursRows, isOpenNow, parseHours } from "@/lib/hours";
import { cn } from "@/lib/utils";
import { areaName } from "@/lib/areas";
import { formatIdr, photoUrl } from "@/lib/format";
import { categoryLabel, MIN_BATTLES } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cafe = await getCafe((await params).id);
  if (!cafe) return { title: "Cafe not found" };
  return {
    title: `${cafe.name}, ${areaName(cafe.area)}`,
    description:
      cafe.score_summary ??
      `Wifi, plug and noise scores for ${cafe.name} in ${areaName(cafe.area)}, Jakarta Selatan.`,
  };
}

const CONFIDENCE: Record<string, string> = {
  high: "Many reviews mention working here",
  medium: "A few reviews mention working here",
  low: "Few reviews mention working here, so treat this as a rough guess",
};

export default async function CafePage({ params }: Props) {
  const cafe = await getCafe((await params).id);
  if (!cafe) notFound();
  const email = await currentEmail();
  const [drinks, rank, photos, saved] = await Promise.all([
    cafeDrinks(cafe.id),
    cafeAreaRank(cafe),
    cafePhotos(cafe.id, email),
    email ? isSaved(cafe.id, email) : Promise.resolve(false),
  ]);
  const area = areaName(cafe.area);
  const coverUrl = photoUrl(cafe.photo_name);
  const isOwner = !!email && cafe.claimed_by === email;
  const loginHref = `/login?next=${encodeURIComponent(`/cafes/${cafe.id}`)}`;
  const week = parseHours(cafe.opening_hours);
  const open = isOpenNow(week);
  // OpenStreetMap embed: free, no key. About 600 m around the cafe with a marker.
  const d = 0.004;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${cafe.lng - d}%2C${cafe.lat - d}%2C${cafe.lng + d}%2C${cafe.lat + d}&layer=mapnik&marker=${cafe.lat}%2C${cafe.lng}`;
  // Google place ids give an exact pin; other sources fall back to a name plus address search. Links cost nothing.
  const mapsUrl = cafe.place_id.startsWith("osm:")
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cafe.name}, ${cafe.address ?? `${area}, Jakarta`}`)}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cafe.name)}&query_place_id=${cafe.place_id}`;

  return (
    <article className="mx-auto max-w-6xl px-4 pt-24 pb-20 md:pt-32 md:pb-0">
      <BackLink href={`/cafes?area=${cafe.area}`} label={`${area} cafes`} className="mb-6" />

      <DemoBanner />

      <div className="relative mt-4">
        <HeroCarousel
          cafeName={cafe.name}
          photos={photos.filter((p) => p.url !== coverUrl).slice(0, 7)}
          cover={
            <CafePhoto
              photoName={cafe.photo_name}
              alt={cafe.name}
              className="aspect-[4/3] rounded-3xl sm:aspect-[21/9]"
              sizes="(min-width: 1152px) 1152px, 100vw"
              priority
              emptyHint={
                <Link
                  href={`/checkin?cafe=${cafe.id}`}
                  className="absolute right-4 bottom-4 rounded-full bg-canvas/80 px-3 py-2 caption-1 text-muted backdrop-blur transition-colors duration-300 ease-base hover:text-fg"
                >
                  No photo yet. Add the first one when you check in
                </Link>
              }
            />
          }
        />
        <div className="absolute top-4 right-4">
          <WorkScore value={cafe.wfc_score} size="lg" />
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-8">
          <header>
            <h1 className="heading-4 md:heading-3">{cafe.name}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 body-6 text-muted">
              {open != null && (
                <span
                  className={cn(
                    "flex items-center gap-1 rounded-full px-2 py-0.5 caption-3",
                    open ? "bg-accent/15 text-accent" : "bg-surface-2 text-muted"
                  )}
                >
                  <ClockIcon className="size-3.5" /> {open ? "Open now" : "Closed now"}
                </span>
              )}
              <span className="flex items-center gap-1">
                <MapPinIcon className="size-4" /> {cafe.address ?? area}
              </span>
              {cafe.google_rating != null && (
                <span className="flex items-center gap-1">
                  <StarIcon className="size-4 text-accent" weight="fill" />
                  {cafe.google_rating} on Google ({cafe.google_rating_count.toLocaleString("en")})
                </span>
              )}
            </p>
            {cafe.claimed_by && (
              <p className="mt-3 flex items-center gap-2 caption-1 text-accent">
                <SealCheckIcon className="size-4" weight="fill" /> Managed by the owner
                {cafe.instagram && (
                  <a
                    href={`https://instagram.com/${cafe.instagram.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-2 inline-flex items-center gap-1 text-muted hover:text-fg"
                  >
                    <InstagramLogoIcon className="size-4" /> {cafe.instagram}
                  </a>
                )}
              </p>
            )}
          </header>

          {photos.length > 0 && (
            <section aria-labelledby="photos-heading">
              <div className="mb-4 flex items-end justify-between gap-4">
                <h2 id="photos-heading" className="flex items-center gap-2 heading-6">
                  <ImagesIcon className="size-5 text-muted" /> Photos
                  <span className="caption-2 text-subtle tabular-nums">{photos.length}</span>
                </h2>
                <Link href={`/checkin?cafe=${cafe.id}`} className="inline-flex items-center tap caption-1 text-accent underline-offset-4 hover:underline">
                  Add yours
                </Link>
              </div>
              <PhotoGallery cafeName={cafe.name} photos={photos} signedIn={!!email} loginHref={loginHref} />
            </section>
          )}

          <section aria-labelledby="drinks-heading">
            <div className="flex items-end justify-between gap-4">
              <h2 id="drinks-heading" className="heading-6">
                Drinks people rank here
              </h2>
              {drinks.length >= 1 && (
                <Link href="/battle" className="inline-flex items-center tap caption-1 text-accent underline-offset-4 hover:underline">
                  Vote in battles
                </Link>
              )}
            </div>
            {drinks.length ? (
              <ul className="mt-4 flex flex-col gap-2">
                {drinks.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-4 rounded-2xl bg-surface-1 px-4 py-3">
                    <div className="min-w-0">
                      <p className="title-3 line-clamp-1">{d.name}</p>
                      <p className="caption-5 text-muted">
                        {categoryLabel(d.category)}
                        {d.price_idr ? ` · ${formatIdr(d.price_idr)}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {d.battles >= MIN_BATTLES ? (
                        <>
                          <p className="body-4 tabular-nums">{Math.round(d.elo)}</p>
                          <p className="caption-5 text-muted tabular-nums">
                            {d.wins} of {d.battles} won
                          </p>
                        </>
                      ) : (
                        <p className="caption-4 text-subtle">Needs votes</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-2xl bg-surface-1 px-4 py-6 body-6 text-muted">
                No drinks listed yet. Add the one you ordered when you check in and it joins the battles.
              </p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-5 rounded-3xl border border-line bg-surface-1 p-6" aria-labelledby="scores-heading">
            <h2 id="scores-heading" className="title-1">
              Work scores
            </h2>
            <ScoreBar label="Wifi" icon={<WifiHighIcon />} value={cafe.wifi_score} />
            <ScoreBar label="Plugs" icon={<PlugIcon />} value={cafe.plugs_score} />
            <ScoreBar label="Quiet" icon={<SpeakerSimpleLowIcon />} value={cafe.quiet_score} />
            {cafe.score_summary && <p className="body-6 text-muted">{cafe.score_summary}</p>}
            <p className="caption-5 text-subtle">
              {cafe.score_confidence ? `${CONFIDENCE[cafe.score_confidence]}. ` : ""}
              {cafe.checkin_count > 0
                ? `Based on ${cafe.checkin_count} check ${cafe.checkin_count === 1 ? "in" : "ins"}. Scores start neutral and settle as more people rate.`
                : "Nobody has rated this cafe yet. Your check in sets the first score."}
            </p>
            {/* On phones these live in the pinned action bar instead. */}
            <Button asChild size="lg" className="w-full max-md:hidden">
              <Link href={`/checkin?cafe=${cafe.id}`}>Check in here</Link>
            </Button>
            <div className="grid gap-2">
              <div className="grid gap-2 max-md:hidden">
                <DirectionsButton href={mapsUrl} cafeId={cafe.id} cafeName={cafe.name} />
                <SaveButton cafeId={cafe.id} initial={saved} signedIn={!!email} loginHref={loginHref} />
              </div>
              {isOwner && <OwnerPhotoUpload cafeId={cafe.id} />}
            </div>
          </section>

          <section className="flex flex-col gap-4 rounded-3xl border border-line bg-surface-1 p-2" aria-labelledby="where-heading">
            <iframe
              title={`Map showing ${cafe.name}`}
              src={mapSrc}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-2xl border-0 bg-surface-2 grayscale-[30%] invert-[90%] hue-rotate-180"
            />
            <div className="flex flex-col gap-3 px-4 pb-4">
              <h2 id="where-heading" className="flex items-center gap-2 title-3">
                <ClockIcon className="size-4 text-muted" /> Opening hours
              </h2>
              {week ? (
                <dl className="flex flex-col gap-1">
                  {hoursRows(week).map((r) => (
                    <div key={r.days} className={cn("flex justify-between gap-4 caption-2", r.today ? "text-fg" : "text-muted")}>
                      <dt>{r.days}</dt>
                      <dd className="text-right tabular-nums">{r.hours}</dd>
                    </div>
                  ))}
                </dl>
              ) : cafe.opening_hours ? (
                <p className="caption-2 text-muted">{cafe.opening_hours}</p>
              ) : (
                <p className="caption-2 text-subtle">Hours not listed yet. Check the cafe Instagram or Google Maps before you go.</p>
              )}
              <p className="caption-5 text-subtle">
                Map and hours ©{" "}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                  OpenStreetMap
                </a>
              </p>
            </div>
          </section>

          {rank && rank.rank <= 10 && (
            <section className="flex flex-col gap-3 rounded-3xl bg-surface-2 p-6" aria-label="Area ranking">
              <p className="flex items-center gap-2 title-3">
                <TrophyIcon className="size-5 text-accent" weight="fill" />
                #{rank.rank} work cafe in {area}
              </p>
              <p className="body-6 text-muted">Out of {rank.total} scored cafes in the area.</p>
              <ShareButton
                cardUrl={`/api/card/cafe/${cafe.id}`}
                fileName={`${cafe.name.replace(/\W+/g, "-").toLowerCase()}-ratemycaffeine.png`}
                shareText={`${cafe.name} is the #${rank.rank} work cafe in ${area} on ratemycaffeine.`}
                shareUrl={`/cafes/${cafe.id}`}
                label="Share badge"
              />
            </section>
          )}

          {!cafe.claimed_by && (
            <Link
              href={`/cafes/${cafe.id}/claim`}
              className="rounded-3xl border border-line px-6 py-4 caption-2 text-muted transition-colors duration-300 ease-base hover:bg-surface-1 hover:text-fg"
            >
              Own this cafe? <span className="text-fg">Claim it</span> to add your menu and get a badge for your
              Instagram.
            </Link>
          )}
        </aside>
      </div>
      <CafeActionBar
        cafeId={cafe.id}
        cafeName={cafe.name}
        mapsUrl={mapsUrl}
        saved={saved}
        signedIn={!!email}
        loginHref={loginHref}
      />
    </article>
  );
}
