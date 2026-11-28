import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { BookmarkSimpleIcon, MedalIcon, SealCheckIcon, SignInIcon, StampIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import DemoBanner from "@/components/site/demo-banner";
import EmptyState from "@/components/site/empty-state";
import PageHeader from "@/components/site/page-header";
import ShareButton from "@/components/site/share-button";
import StreakCard from "@/components/site/streak-card";
import PushSettings from "@/components/site/push-settings";
import BadgeGrid from "@/components/site/badge-grid";
import CheckinActions from "@/components/checkin/checkin-actions";
import CafeCard from "@/components/cafe/cafe-card";
import { authOptions } from "@/lib/auth";
import { savedCafes, userCheckins, userPhotoCount } from "@/lib/data";
import { passportBadges, passportSummary } from "@/lib/passport";
import { areaName } from "@/lib/areas";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your cafe passport", robots: { index: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function PassportPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const notice =
    sp.deleted === "1"
      ? "Check in deleted. Its answers no longer count toward the cafe scores."
      : sp.updated === "1"
        ? sp.photo === "skipped"
          ? "Changes saved, but the new photo could not be saved."
          : "Changes saved. The cafe scores now use your updated answers."
        : null;
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;

  if (!email) {
    return (
      <>
        <PageHeader eyebrow="Passport" title="Collect a stamp for every neighborhood" />
        <div className="px-4">
          <EmptyState
            icon={<SignInIcon />}
            title="Sign in to start your passport"
            action={
              <Button asChild>
                <Link href="/login?next=/passport">Sign in with Google</Link>
              </Button>
            }
          >
            Every check in adds a stamp. Fill all {9} Jaksel areas and share your passport to your story.
          </EmptyState>
        </div>
      </>
    );
  }

  const [checkins, photos, saved] = await Promise.all([userCheckins(email), userPhotoCount(email), savedCafes(email)]);
  const p = passportSummary(checkins);
  const badges = passportBadges(checkins, photos);
  const firstName = session.user?.name?.split(" ")[0];

  return (
    <>
      <PageHeader
        eyebrow="Passport"
        title={firstName ? `${firstName}'s cafe passport` : "Your cafe passport"}
        description={`${p.areasVisited} of ${p.stamps.length} Jaksel areas stamped.`}
      />
      <DemoBanner />

      {notice && (
        <p role="status" className="mx-auto mt-6 max-w-6xl px-4">
          <span className="block rounded-2xl border border-line bg-surface-1 px-4 py-3 caption-2 text-muted">{notice}</span>
        </p>
      )}

      <div className="mx-auto grid max-w-6xl gap-4 px-4 pt-8 lg:grid-cols-[1fr_360px]">
        <section aria-labelledby="stamps-heading" className="rounded-3xl border border-line bg-surface-1 p-6">
          <h2 id="stamps-heading" className="sr-only">
            Area stamps
          </h2>
          <ul className="grid grid-cols-3 gap-3">
            {p.stamps.map((s) => (
              <li key={s.id}>
                {/* An empty stamp is an invitation: it opens that area's cafes. */}
                <Link
                  href={`/cafes?area=${s.id}`}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border p-2 text-center transition-transform duration-300 ease-base active:scale-[0.96]",
                    s.visits ? "border-accent/50 bg-surface-2" : "border-dashed border-line-strong hover:bg-surface-2"
                  )}
                >
                <StampIcon
                  className={cn("size-8", s.visits ? "text-accent" : "text-surface-3")}
                  weight={s.visits ? "fill" : "regular"}
                />
                <span className={cn("caption-4 md:title-4", s.visits ? "text-fg" : "text-subtle")}>{s.name}</span>
                <span className="caption-5 text-muted">{s.visits ? `${s.visits} ${s.visits === 1 ? "visit" : "visits"}` : "Find cafes"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <aside className="flex flex-col gap-4 max-lg:order-first">
          <StreakCard checkinDates={checkins.map((c) => c.created_at)} />
          <PushSettings />
          <section className="flex flex-col gap-3 rounded-3xl bg-surface-2 p-6" aria-label="Coffee personality">
            <p className="caption-3 tracking-wide text-accent uppercase">Your coffee personality</p>
            <p className="heading-5">{p.persona}</p>
            <dl className="mt-2 grid grid-cols-2 gap-4">
              <div>
                <dt className="caption-5 text-muted">Check ins</dt>
                <dd className="heading-6 tabular-nums">{p.total}</dd>
              </div>
              <div>
                <dt className="caption-5 text-muted">Cafes</dt>
                <dd className="heading-6 tabular-nums">{p.cafesVisited}</dd>
              </div>
            </dl>
            {p.total > 0 && (
              <ShareButton
                cardUrl="/api/card/passport"
                fileName="my-cafe-passport.png"
                shareText={`I am a ${p.persona} with ${p.areasVisited} Jaksel areas stamped on ratemycaffeine.`}
                shareUrl="/"
                label="Share passport"
                variant="primary"
              />
            )}
          </section>

          <section className="flex flex-col gap-2 rounded-3xl border border-line bg-surface-1 p-6" aria-label="Year so far">
            <p className="title-3">Your {p.year} so far</p>
            {p.yearCheckins ? (
              <p className="body-6 text-muted">
                {p.yearCheckins} check {p.yearCheckins === 1 ? "in" : "ins"} across {p.yearMonths}{" "}
                {p.yearMonths === 1 ? "month" : "months"}.
                {p.yearTopCafe && <> Most visited: <span className="text-fg">{p.yearTopCafe}</span>.</>}
              </p>
            ) : (
              <p className="body-6 text-muted">No check ins this year yet.</p>
            )}
          </section>
        </aside>
      </div>

      <section className="mx-auto max-w-6xl px-4 pt-8" aria-labelledby="badges-heading">
        <div className="flex items-end justify-between gap-4">
          <h2 id="badges-heading" className="flex items-center gap-2 heading-6">
            <MedalIcon className="size-5 text-accent" weight="fill" /> Badges
          </h2>
        </div>
        <BadgeGrid serverBadges={badges} checkinDates={checkins.map((c) => c.created_at)} />
      </section>

      <section id="saved" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-12" aria-labelledby="saved-heading">
        <h2 id="saved-heading" className="flex items-center gap-2 heading-6">
          <BookmarkSimpleIcon className="size-5 text-accent" weight="fill" /> Your work spots
        </h2>
        {saved.length ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((c) => (
              <CafeCard key={c.id} cafe={c} />
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-surface-1 px-4 py-6 body-6 text-muted">
            Tap <span className="text-fg">Save to your spots</span> on any cafe page to keep your favorites here.
          </p>
        )}
      </section>
      <section className="mx-auto max-w-6xl px-4 pt-12" aria-labelledby="history-heading">
        <h2 id="history-heading" className="heading-6">
          Recent check ins
        </h2>
        {checkins.length ? (
          <ul className="mt-4 flex flex-col gap-2">
            {checkins.slice(0, 20).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 rounded-2xl bg-surface-1 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/cafes/${c.cafe_id}`} className="title-3 line-clamp-1 hover:underline">
                    {c.cafe_name}
                  </Link>
                  <p className="caption-5 text-muted">
                    {areaName(c.area)}
                    {c.drink_name ? ` · ${c.drink_name}` : ""} ·{" "}
                    {new Date(c.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="body-4 text-accent tabular-nums">{c.rating}/5</span>
                  <CheckinActions id={c.id} cafeName={c.cafe_name} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={<SealCheckIcon />}
              title="No stamps yet"
              action={
                <Button asChild>
                  <Link href="/cafes?checkin=1">Check in now</Link>
                </Button>
              }
            >
              Check in at the cafe you are working from to collect your first stamp.
            </EmptyState>
          </div>
        )}
      </section>
    </>
  );
}
