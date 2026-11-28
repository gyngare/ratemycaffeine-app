import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The simple rules for using ratemycaffeine.com.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="28 November 2026">
      <section>
        <p>
          By using ratemycaffeine.com you agree to these terms. They are short on purpose. If anything is unclear, email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>

      <section>
        <h2>What the scores are</h2>
        <p>
          Work scores and drink rankings are opinions from people who used the site. They change over time and can be
          wrong. Check opening hours and details with the cafe before you rely on them. Cafe listings come from
          OpenStreetMap and may be out of date.
        </p>
      </section>

      <section>
        <h2>Your check ins and photos</h2>
        <ul>
          <li>Only check in at places you actually visited, and rate honestly.</li>
          <li>Only upload photos you took yourself, of the cafe, its drinks or its space.</li>
          <li>
            Do not upload photos that clearly show other people&apos;s faces without their permission, screens with private
            information, or anything offensive or illegal.
          </li>
          <li>
            You keep the rights to your photos. By uploading, you let us show them on the site and in share images for as
            long as they stay up. You can delete them any time from your <Link href="/passport">passport</Link>.
          </li>
        </ul>
      </section>

      <section>
        <h2>Fair play</h2>
        <ul>
          <li>No fake check ins, vote manipulation, automated requests or attempts to break the site.</li>
          <li>Cafe owners may claim their own page only, and may not rate their own cafe.</li>
          <li>
            We may hide photos after reports, remove content that breaks these rules, and suspend accounts that keep
            breaking them.
          </li>
        </ul>
      </section>

      <section>
        <h2>The service</h2>
        <p>
          ratemycaffeine.com is free and provided as it is. We work to keep it running and accurate, but cannot promise it
          will always be available or error free. We are not responsible for your experience at any cafe listed here.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>
          We may update these terms as the site grows. The date above shows the latest version. Continuing to use the site
          after a change means you accept it. Your data is covered by our <Link href="/privacy">privacy policy</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
