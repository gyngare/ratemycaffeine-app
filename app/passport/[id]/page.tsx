import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import CheckinForm from "@/components/checkin/checkin-form";
import PageHeader from "@/components/site/page-header";
import { currentEmail } from "@/lib/auth";
import { cafeDrinks, getOwnCheckin } from "@/lib/data";
import { areaName } from "@/lib/areas";
import { photoUrl, STORED_PHOTO_PREFIX } from "@/lib/format";

export const metadata: Metadata = { title: "Edit check in", robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default async function EditCheckinPage({ params }: Props) {
  const { id } = await params;
  const email = await currentEmail();
  if (!email) redirect(`/login?next=${encodeURIComponent(`/passport/${id}`)}`);

  const checkin = await getOwnCheckin(id, email);
  if (!checkin) notFound();

  // Keep the drink already picked in the list, even when it is not among the top 12.
  const all = await cafeDrinks(checkin.cafe_id);
  const top = all.slice(0, 12);
  const picked = all.find((d) => d.id === checkin.drink_id);
  const drinks = picked && !top.includes(picked) ? [picked, ...top.slice(0, 11)] : top;

  const when = new Date(checkin.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <PageHeader
        eyebrow={`Edit check in · ${areaName(checkin.area)}`}
        title={checkin.cafe_name}
        description={`From ${when}.`}
        back={{ href: "/passport", label: "Your passport" }}
        narrow
      />
      <section className="mx-auto max-w-3xl px-4 pt-8">
        <CheckinForm
          cafeId={checkin.cafe_id}
          cafeName={checkin.cafe_name}
          drinks={drinks}
          edit={{
            id: checkin.id,
            rating: checkin.rating,
            drinkId: checkin.drink_id,
            wifiOk: checkin.wifi_ok,
            plugsOk: checkin.plugs_ok,
            quietOk: checkin.quiet_ok,
            photoUrl: checkin.photo_path ? photoUrl(`${STORED_PHOTO_PREFIX}${checkin.photo_path}`) : null,
          }}
        />
      </section>
    </>
  );
}
