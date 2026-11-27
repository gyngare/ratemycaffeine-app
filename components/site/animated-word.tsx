"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const WORDS = ["quiet", "cozy", "calm", "comfy"];

/**
 * Cycles through adjectives in the hero headline. A fixed width box (sized for the widest word)
 * keeps the line from shifting. It holds no hidden text, because the gradient heading uses
 * background-clip: text, which would paint hidden glyphs too.
 */
export default function AnimatedWord() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="relative inline-block w-[2.9em] text-center align-baseline">
      {" "}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={WORDS[index]}
          className="absolute inset-x-0 top-0 text-accent"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -24 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          {WORDS[index]}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">{WORDS[0]}</span>
    </span>
  );
}
