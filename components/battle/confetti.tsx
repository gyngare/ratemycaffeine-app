"use client";

import { motion, useReducedMotion } from "motion/react";

const COLORS = ["var(--color-accent)", "var(--color-fg)", "#f5c98f", "var(--color-muted)", "#c8743a"];

/** Seeded pseudo random, so the burst is stable during one render. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/** A burst of square pixel confetti from the middle of its parent. Mount it to fire once. */
export default function Confetti({ count = 28, seed = 1 }: { count?: number; seed?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const r = (k: number) => rand(seed * 100 + i * 7 + k);
        const angle = r(1) * Math.PI * 2;
        const dist = 80 + r(2) * 140;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist * 0.8 - 40;
        const size = 6 + Math.round(r(3) * 2) * 2;
        const spin = (r(4) - 0.5) * 540;
        return (
          <motion.span
            key={i}
            className="absolute top-1/2 left-1/2"
            style={{ width: size, height: size, background: COLORS[i % COLORS.length], marginLeft: -size / 2, marginTop: -size / 2 }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
            animate={{ x: [0, x, x * 1.15], y: [0, y, y + 120], opacity: [1, 1, 0], rotate: [0, spin / 2, spin], scale: [0.6, 1, 1] }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], times: [0, 0.55, 1] }}
          />
        );
      })}
    </div>
  );
}
