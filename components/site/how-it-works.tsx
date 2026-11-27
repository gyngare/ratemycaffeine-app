"use client";

import { motion } from "motion/react";
import { CheckIcon, MapPinIcon, PlugIcon, SpeakerSimpleLowIcon, WifiHighIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const inView = { once: true, margin: "-80px" } as const;

/** Step 1 mock: area chips with one picked, and a "near me" pin. */
function AreaMock() {
  const chips = ["Senopati", "Kemang", "SCBD", "Blok M", "Cipete", "Tebet"];
  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="flex flex-wrap gap-2">
        {chips.map((c, i) => (
          <motion.span
            key={c}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={inView}
            transition={{ duration: 0.5, ease: EASE, delay: 0.15 + i * 0.05 }}
            className={cn(
              "rounded-full border px-3 py-1 caption-4",
              i === 0 ? "border-fg bg-fg text-canvas" : "border-line-strong text-muted"
            )}
          >
            {c}
          </motion.span>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-xl bg-surface-3 p-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-accent-fg">
          <MapPinIcon className="size-4" weight="fill" />
        </span>
        <div className="min-w-0">
          <p className="title-4">Cafes near you</p>
          <p className="caption-5 text-muted">Sorted by distance</p>
        </div>
      </div>
    </div>
  );
}

/** Step 2 mock: the three work score bars filling in. */
function ScoresMock() {
  const rows = [
    { label: "Wifi", icon: <WifiHighIcon />, value: 0.86 },
    { label: "Plugs", icon: <PlugIcon />, value: 0.72 },
    { label: "Quiet", icon: <SpeakerSimpleLowIcon />, value: 0.58 },
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-4">
      {rows.map((r, i) => (
        <div key={r.label} className="flex flex-col gap-2">
          <div className="flex items-center justify-between caption-4">
            <span className="flex items-center gap-2 text-muted [&_svg]:size-4">
              {r.icon}
              {r.label}
            </span>
            <span className="tabular-nums">{Math.round(r.value * 100)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-3">
            <motion.div
              className="h-full origin-left rounded-full bg-accent"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: r.value }}
              viewport={inView}
              transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.1 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Step 3 mock: a drink battle with one side picked. */
function VoteMock() {
  const drinks = ["Es kopi susu aren", "Es kopi susu pandan"];
  return (
    <div className="grid h-full grid-cols-2 gap-3">
      {drinks.map((d, i) => (
        <motion.div
          key={d}
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: i === 0 ? 1 : 0.5, y: 0 }}
          viewport={inView}
          transition={{ duration: 0.5, ease: EASE, delay: 0.15 + i * 0.08 }}
          className={cn(
            "relative flex flex-col justify-end rounded-xl border p-3",
            i === 0 ? "border-accent bg-surface-3" : "border-line bg-surface-3"
          )}
        >
          {i === 0 && (
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={inView}
              transition={{ duration: 0.5, ease: EASE, delay: 0.6 }}
              className="absolute top-3 right-3 grid size-6 place-items-center rounded-full bg-accent text-accent-fg"
            >
              <CheckIcon className="size-3" weight="bold" />
            </motion.span>
          )}
          <p className="title-5">{d}</p>
          <p className="caption-5 text-muted">Tap to vote</p>
        </motion.div>
      ))}
    </div>
  );
}

const STEPS = [
  {
    title: "Pick your area",
    body: "Filter by neighborhood or let your phone find the cafes closest to you.",
    mock: <AreaMock />,
  },
  {
    title: "Check the scores",
    body: "Wifi, plugs and quiet, rated by people who actually sat down and worked there.",
    mock: <ScoresMock />,
  },
  {
    title: "Check in and vote",
    body: "Tell us how it went, then settle a few drink battles while your coffee cools.",
    mock: <VoteMock />,
  },
];

export default function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="how-heading">
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={inView}
        transition={{ duration: 0.7, ease: EASE }}
        className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <p className="caption-3 tracking-wide text-accent uppercase">How it works</p>
          <h2 id="how-heading" className="mt-3 max-w-[560px] heading-4 md:heading-3">
            From laptop bag to a good table in three steps
          </h2>
        </div>
        <p className="max-w-[360px] body-6 text-muted">No account needed to browse. Sign in only when you want to check in.</p>
      </motion.div>

      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={inView}
            transition={{ duration: 0.7, ease: EASE, delay: i * 0.06 }}
            className="group flex flex-col rounded-3xl border border-line bg-surface-1 p-2 transition-colors duration-300 ease-base hover:bg-surface-2"
          >
            <div className="aspect-[4/3] rounded-2xl bg-surface-2 p-4 transition-colors duration-300 ease-base group-hover:bg-surface-1">
              {s.mock}
            </div>
            <div className="flex flex-col gap-2 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line-strong caption-3 tabular-nums text-accent">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="title-1">{s.title}</h3>
              </div>
              <p className="body-6 text-muted">{s.body}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
