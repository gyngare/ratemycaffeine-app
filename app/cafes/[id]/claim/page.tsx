import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PageHeader from "@/components/site/page-header";
import { currentEmail } from "@/lib/auth";
import { getCafe } from "@/lib/data";
import ClaimForm from "./claim-form";

export const metadata: Metadata = { title: "Claim your cafe", robots: { index: false } };

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cafe = await getCafe(id);
  if (!cafe) notFound();
  if (!(await currentEmail())) redirect(`/login?next=${encodeURIComponent(`/cafes/${id}/claim`)}`);

  return (
    <>
      <PageHeader
        eyebrow="For cafe owners"
        title={`Claim ${cafe.name}`}
        description="Add your menu so your drinks join the battles, link your Instagram, and get a ranking badge you can post."
        back={{ href: `/cafes/${cafe.id}`, label: cafe.name }}
        narrow
      />
      <section className="mx-auto max-w-3xl px-4 pt-4">
        {cafe.claimed_by ? (
          <p className="rounded-2xl bg-surface-1 px-4 py-6 body-6 text-muted">This cafe is already managed by its owner.</p>
        ) : (
          <ClaimForm cafeId={cafe.id} cafeName={cafe.name} />
        )}
      </section>
    </>
  );
}
