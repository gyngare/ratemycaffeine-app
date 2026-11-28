import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/site/legal-page";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What ratemycaffeine collects, why, and how to see, change or delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="28 November 2026">
      <section>
        <p>
          ratemycaffeine.com helps people find work friendly cafes in Jakarta Selatan. This page explains what we collect,
          why, and what you can do about it. It is written to follow Indonesia&apos;s Personal Data Protection Law (UU PDP,
          Law No. 27 of 2022).
        </p>
      </section>

      <section>
        <h2>What you can do without an account</h2>
        <p>
          Browsing cafes, reading scores and voting in drink battles need no account. Battle votes are stored without your
          name or email. Your browser keeps a random device code that is sent with each vote, so a weekly streak can be
          counted without an account. It is not linked to your name.
        </p>
      </section>

      <section>
        <h2>What we collect when you sign in</h2>
        <ul>
          <li>Your name, email address and profile photo from Google, to identify your account.</li>
          <li>Your check ins: the cafe, your rating, your wifi, plug and noise answers, and the drink you picked.</li>
          <li>Photos you add. They are public and can appear on cafe pages and as a cafe cover.</li>
          <li>Photos you like or report, cafes you save, and cafe suggestions you send.</li>
          <li>If you claim a cafe: your name, Instagram handle and the menu you submit.</li>
        </ul>
      </section>

      <section>
        <h2>What is public</h2>
        <p>
          Cafe scores are calculated from everyone&apos;s check ins and shown without names. Photos you add are public. Your
          email, your individual answers and your passport are never shown to other people.
        </p>
      </section>

      <section>
        <h2>Photos and location</h2>
        <p>
          Before a photo leaves your phone we shrink it and remove its hidden metadata, including GPS location. The
          &ldquo;Near me&rdquo; button uses your location only in your browser to sort cafes; we do not store it.
        </p>
      </section>

      <section>
        <h2>Technical data</h2>
        <ul>
          <li>Your IP address is used briefly to limit abuse, such as too many requests per minute, and is not kept.</li>
          <li>We count page visits with Vercel Web Analytics, which does not use cookies or identify you.</li>
          <li>If something breaks, an error report may include the page and browser involved, so we can fix it.</li>
          <li>
            &ldquo;Were you at this cafe?&rdquo; reminders, your vote history and your streak are stored only in your own
            browser and can be cleared with your browser data.
          </li>
          <li>
            If you turn on reminders, we store your browser&apos;s push address, the reminder types you chose and your device
            code (plus your email if signed in). We send at most two a week. Turn them off any time in your passport, which
            deletes that record.
          </li>
          <li>
            When the site is installed or offline, recently opened pages are kept on your phone so they open without signal.
            Your passport and check in pages are never stored this way.
          </li>
        </ul>
      </section>

      <section>
        <h2>Who processes the data</h2>
        <p>
          The site runs on Vercel, data and photos are stored with Supabase, and sign in is handled by Google. Each acts
          as our processor under their own security terms. We do not sell your data or use it for advertising.
        </p>
      </section>

      <section>
        <h2>Your rights</h2>
        <ul>
          <li>
            See, edit or delete any of your check ins and photos yourself from your{" "}
            <Link href="/passport">passport</Link>.
          </li>
          <li>
            Ask for a copy of your data, a correction, or deletion of your whole account by emailing{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We reply as soon as we can and act on the request without delay.
          </li>
          <li>Withdraw consent at any time by deleting your account. Scores then stop counting your answers.</li>
        </ul>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          We keep your account and check ins until you delete them or ask us to delete your account. Deleted photos are
          removed from storage straight away.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          If this policy changes in a way that matters, we will update the date above and note the change on this page.
          Questions: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
