"use client";

import Image from "next/image";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

const TOP = [1, 2, 3, 4, 5, 6, 7, 8];
const BOTTOM = [6, 8, 5, 7, 2, 4, 1, 3];

function Row({ photos, x, priority }: { photos: number[]; x: MotionValue<string>; priority?: boolean }) {
  return (
    <motion.ul style={{ x }} className="flex w-max gap-3 md:gap-4">
      {photos.map((n, i) => (
        <li
          key={`${n}-${i}`}
          // 2 px frame that fades from light grey at the top to dark at the bottom.
          className="shrink-0 rounded-3xl bg-linear-to-b from-white/50 via-white/20 to-white/5 p-0.5 shadow-lg shadow-black/40"
        >
          <div className="relative h-40 w-60 overflow-hidden rounded-[calc(var(--radius-3xl)-2px)] bg-surface-2 md:h-48 md:w-72">
            <Image
              src={`/assets/strip/cafe-${n}.webp`}
              alt=""
              fill
              sizes="(min-width: 768px) 288px, 240px"
              priority={priority && i < 4}
              className="object-cover"
            />
          </div>
        </li>
      ))}
    </motion.ul>
  );
}

/** Two rows of cafe photos that drift in opposite directions while scrolling. */
export default function PhotoStrips() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const topX = useTransform(scrollYProgress, [0, 1], ["-30%", "0%"]);
  const bottomX = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);

  return (
    <div
      ref={ref}
      className="relative overflow-hidden py-8 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
      aria-hidden
    >
      <div className="flex flex-col gap-3 md:gap-4">
        <Row photos={TOP} x={topX} priority />
        <Row photos={BOTTOM} x={bottomX} />
      </div>
    </div>
  );
}
