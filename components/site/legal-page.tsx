import type { ReactNode } from "react";
import PageHeader from "./page-header";

/** Where people can reach the site owner. Set NEXT_PUBLIC_CONTACT_EMAIL in the environment. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@ratemycaffeine.com";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow="Legal" title={title} description={`Last updated ${updated}.`} back={{ href: "/", label: "Home" }} narrow />
      <article className="mx-auto flex max-w-3xl flex-col gap-8 px-4 body-6 text-muted [&_a]:text-fg [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:title-1 [&_h2]:text-fg [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
        {children}
      </article>
    </>
  );
}
