"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

export default function FounderNote() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotate = useTransform(scrollYProgress, [0, 1], [6, 0]);
  const x = useTransform(scrollYProgress, [0, 1], [48, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.4], [0, 1]);

  return (
    <section ref={ref} className="mx-auto flex max-w-6xl justify-center overflow-x-clip px-4 py-24" aria-label="A note from the builder">
      <motion.figure
        style={{ rotate, x, opacity }}
        className="w-full max-w-[680px] rounded-3xl border border-line bg-surface-1 p-8 will-change-transform md:p-10"
      >
        <p className="heading-5">Hi,</p>
        <blockquote className="mt-4 flex flex-col gap-4 body-3 text-muted">
          <p>
            I am Geary Audie, a software engineer who works remotely from Jakarta. I built ratemycaffeine.com because
            finding a cafe with working wifi and a free plug kept costing me the first hour of my day.
          </p>
          <p className="text-fg">If I can build it, you can too. Start building something now.</p>
        </blockquote>
        <figcaption className="mt-6 caption-2 text-subtle">Geary Audie, builder of ratemycaffeine</figcaption>
      </motion.figure>
    </section>
  );
}
