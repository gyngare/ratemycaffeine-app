import Link from "next/link";
import {
  ArrowRightIcon,
  CoffeeIcon,
  LightningIcon,
  MapPinIcon,
  StorefrontIcon,
  TrophyIcon,
  WifiHighIcon, CrosshairIcon, SwordIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import AnimatedWord from "@/components/site/animated-word";
import FaqList from "@/components/site/faq-list";
import FounderNote from "@/components/site/founder-note";
import HowItWorks from "@/components/site/how-it-works";
import PhotoStrips from "@/components/site/photo-strips";
import Reveal from "@/components/site/reveal";
import TaglineReveal from "@/components/site/tagline-reveal";
import WeeklyStrip from "@/components/site/weekly-strip";
import { stats, weeklyHighlights } from "@/lib/data";
import { AREAS } from "@/lib/areas";

export const revalidate = 300;

const BENEFITS = [
  {
    icon: <WifiHighIcon />,
    title: "Scores before you go",
    body: "Wifi, plugs and noise for listed cafes, rated by people who actually sat down and worked there.",
  },
  {
    icon: <TrophyIcon />,
    title: "Ranked by taste, not ads",
    body: "Drinks climb the leaderboard only by winning head to head votes against drinks from other cafes.",
  },
  {
    icon: <LightningIcon />,
    title: "A minute to contribute",
    body: "Pick the cafe you are sitting in, tap a rating, answer three yes or no questions. Add a photo if you like.",
  },
  {
    icon: <MapPinIcon />,
    title: "Built for Jaksel first",
    body: `${AREAS.slice(0, 4).map((a) => a.name).join(", ")} and ${AREAS.length - 4} more neighborhoods, covered properly before we go wider.`,
  },
];

const FAQ = [
  {
    q: "Where do the work scores come from?",
    a: "From check ins. After a session, people answer three quick questions about wifi, plugs and noise, and the scores update right away. A cafe nobody has checked in to yet shows no score instead of a guess.",
  },
  {
    q: "Do I need to add cafes myself?",
    a: "No. Cafes across Jakarta Selatan are already listed. You only rate the places you actually visit.",
  },
  {
    q: "How does the drink leaderboard work?",
    a: "Two drinks from different cafes appear side by side and you pick the one you would order again. Rankings use an Elo rating, the same idea used to rank chess players. A drink joins the board after three votes.",
  },
  {
    q: "Is it free?",
    a: "Yes. Browsing and voting are free and need no account. Check ins and your cafe passport need a Google sign in so we can keep your history.",
  },
  {
    q: "Which areas are covered?",
    a: `${AREAS.map((a) => a.name).join(", ")}. More of Jakarta comes once these areas have enough check ins.`,
  },
  {
    q: "I own a cafe. How do I update my page?",
    a: "Open your cafe page and choose Claim this cafe. Send your menu and Instagram handle. Once we confirm you are the owner, your drinks join the battles and you get a badge you can post.",
  },
];

function PrimaryCta() {
  return (
    <Button asChild size="lg">
      <Link href="/cafes">
        Find a work cafe
        <ArrowRightIcon className="size-5" />
      </Link>
    </Button>
  );
}

export default async function Home() {
  const [s, weekly] = await Promise.all([stats(), weeklyHighlights()]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />

      {/* Hero */}
      <section className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-28 pb-12 text-center md:pt-48">
        <p className="mb-4 rounded-full border border-line px-3 py-2 caption-4 text-muted md:mb-6">
          Now live in Jakarta Selatan
        </p>
        <h1 className="max-w-[680px] heading-3 text-hero md:heading-1">
          Find a <AnimatedWord /> cafe <br className="hidden md:block" />
          to work from in Jakarta
        </h1>
        <p className="mt-4 max-w-[680px] body-3 text-muted md:mt-6 md:title-2 md:font-normal">
          Wifi, plug and noise scores for cafes across Jakarta Selatan, rated by the people who actually worked
          there.
        </p>
        {/* One clear first action for someone standing in Jakarta with a phone: find the nearest good cafe. */}
        <div className="mt-8 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/cafes?near=1">
              <CrosshairIcon className="size-5" />
              Find a cafe near me
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
            <Link href="/battle">
              <SwordIcon className="size-5" />
              Play today&apos;s battle
            </Link>
          </Button>
        </div>
        {/* Small numbers read as an empty site, so the counter appears once there is real activity. */}
        {s.cafes >= 10 && (
          <p className="mt-6 caption-2 text-subtle">
            <span className="text-fg tabular-nums">{s.cafes.toLocaleString("en")}</span> {s.cafes === 1 ? "cafe" : "cafes"} rated
            {s.votes > 0 && (
              <>
                {" "}· <span className="text-fg tabular-nums">{Math.round(s.votes).toLocaleString("en")}</span> drink votes
              </>
            )}
          </p>
        )}
      </section>

      <PhotoStrips />

      <WeeklyStrip h={weekly} className="py-16" />

      <TaglineReveal text="Good wifi, a free plug and a table nobody rushes you off. That is what we rank, cafe by cafe." />

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="benefits-heading">
        <Reveal>
          <h2 id="benefits-heading" className="max-w-[680px] heading-4 md:heading-3">
            Stop opening five cafes on Google Maps to find one with a plug
          </h2>
        </Reveal>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {BENEFITS.map((b, i) => (
            <li key={b.title}>
              <Reveal delay={i * 0.06} className="h-full">
                <div className="flex h-full flex-col gap-3 rounded-3xl border border-line bg-surface-1 p-6">
                  <div className="grid size-10 place-items-center rounded-full bg-surface-2 text-accent [&_svg]:size-5">
                    {b.icon}
                  </div>
                  <h3 className="title-1">{b.title}</h3>
                  <p className="body-6 text-muted">{b.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <HowItWorks />

      {/* Battle teaser */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <div className="flex flex-col gap-8 rounded-3xl bg-surface-2 p-8 md:flex-row md:items-center md:justify-between md:p-12">
            <div className="max-w-[560px]">
              <p className="flex items-center gap-2 caption-3 tracking-wide text-accent uppercase">
                <CoffeeIcon className="size-4" /> Es kopi susu battle
              </p>
              <h2 className="mt-3 heading-5 md:heading-4">Which es kopi susu wins Jaksel?</h2>
              <p className="mt-3 body-3 text-muted">
                Two drinks, one tap. Every vote moves the leaderboard, and you can share your favorite straight to your
                story.
              </p>
            </div>
            <Button asChild variant="secondary" size="lg" className="bg-surface-3 hover:bg-surface-1">
              <Link href="/battle">Start voting</Link>
            </Button>
          </div>
        </Reveal>
      </section>

      <FounderNote />

      {/* FAQ */}
      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="faq-heading">
        <Reveal>
          <h2 id="faq-heading" className="heading-4 md:heading-3">
            Questions
          </h2>
        </Reveal>
        <div className="mt-8">
          <FaqList items={FAQ} />
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <div className="flex flex-col items-center gap-6 rounded-3xl border border-line bg-surface-1 px-6 py-16 text-center">
            <StorefrontIcon className="size-10 text-accent" weight="duotone" />
            <h2 className="max-w-[680px] heading-4 md:heading-3">Your next good work session starts with the right table</h2>
            <p className="max-w-[560px] body-3 text-muted">Free to browse, no account needed.</p>
            <PrimaryCta />
          </div>
        </Reveal>
      </section>
    </>
  );
}
