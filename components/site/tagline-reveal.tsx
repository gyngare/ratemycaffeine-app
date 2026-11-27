"use client";

import { useRef } from "react";
import {
  cubicBezier,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";

const ease = cubicBezier(0.22, 1, 0.36, 1);

function Word({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = index / total;
  const opacity = useTransform(progress, [start, start + 1 / total], [0.3, 1], { ease });
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** Large tagline whose words brighten one by one as the section scrolls through view. */
export default function TaglineReveal({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");

  return (
    <section className="mx-auto max-w-6xl px-4 py-24" aria-label="What we rank">
      <p ref={ref} className="mx-auto max-w-[680px] heading-3 md:heading-2">
        {reduce
          ? text
          : words.map((w, i) => (
              <Word key={i} word={w} index={i} total={words.length} progress={scrollYProgress} />
            ))}
      </p>
    </section>
  );
}
