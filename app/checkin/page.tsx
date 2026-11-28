import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowsLeftRightIcon, MapPinIcon, SignInIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import CafePhoto from "@/components/cafe/cafe-photo";
import CheckinForm from "@/components/checkin/checkin-form";
import DemoBanner from "@/components/site/demo-banner";
import EmptyState from "@/components/site/empty-state";
import PageHeader from "@/components/site/page-header";
import { cafeDrinks, getCafe } from "@/lib/data";
import { currentEmail } from "@/lib/auth";
import { areaName } from "@/lib/areas";

export const metadata: Metadata = { title: "Check in", robots: { index: false } };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** Cafes page in check-in mode, keeping any search or location from an old /checkin link. */
function pickerUrl(sp: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams({ checkin: "1" });
  for (const k of ["q", "lat", "lng", "area"]) {
    const v = one(sp[k]);
    if (v) params.set(k, v);
  }
  return `/cafes?${params}`;
}

export default async function CheckinPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const cafeId = one(sp.cafe);
  const cafe = cafeId ? await getCafe(cafeId) : null;
  // Picking a cafe happens on the Cafes page in check-in mode. Old /checkin links land there.
  if (!cafe) redirect(pickerUrl(sp));

  const email = await currentEmail();
  if (!email) {
    return (
      <>
        <PageHeader eyebrow="Check in" title="Sign in to check in" back={{ href: `/cafes/${cafe.id}`, label: cafe.name }} narrow />
        <div className="mx-auto max-w-3xl px-4">
          <EmptyState
            icon={<SignInIcon />}
            title="One tap with Google"
            action={
              <Button asChild>
                <Link href={`/login?next=${encodeURIComponent(`/checkin?cafe=${cafe.id}`)}`}>Sign in with Google</Link>
              </Button>
            }
          >
            Check ins keep cafe scores honest, so each one is tied to an account. Voting in battles works without one.
          </EmptyState>
        </div>
      </>
    );
  }

  const drinks = await cafeDrinks(cafe.id);
  return (
    <>
      <PageHeader
        eyebrow="Check in"
        title="Tell us how it went"
        description="Takes about a minute. Your answers keep the work scores honest for everyone."
        back={{ href: `/cafes/${cafe.id}`, label: cafe.name }}
        narrow
      />
      <DemoBanner />
      <section className="mx-auto flex max-w-3xl flex-col gap-4 px-4" aria-label="Check in form">
        <div className="flex items-center gap-4 rounded-3xl border border-line bg-surface-1 p-2 pr-4">
          <CafePhoto
            photoName={cafe.photo_name}
            alt={cafe.name}
            className="size-16 shrink-0 rounded-2xl sm:size-20"
            sizes="80px"
            compact
          />
          <div className="min-w-0 flex-1">
            <p className="caption-4 text-muted">You are checking in at</p>
            <p className="title-1 line-clamp-1">{cafe.name}</p>
            <p className="flex items-center gap-1 caption-5 text-muted">
              <MapPinIcon className="size-3.5 shrink-0" />
              <span className="line-clamp-1">{cafe.address ?? areaName(cafe.area)}</span>
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 max-sm:size-11 max-sm:p-0">
            <Link href="/cafes?checkin=1" aria-label="Not here? Change cafe">
              <ArrowsLeftRightIcon className="size-4" />
              <span className="hidden sm:inline">Not here? Change</span>
            </Link>
          </Button>
        </div>
        <CheckinForm cafeId={cafe.id} cafeName={cafe.name} drinks={drinks.slice(0, 12)} />
      </section>
    </>
  );
}
