"use client";

/**
 * Tiny synthesized sounds: no audio files to download. Browsers only allow sound after a tap or key
 * press, which is always the case here because sounds play in response to a vote.
 */
const KEY = "rmc:sound";
let ctx: AudioContext | null = null;
const listeners = new Set<() => void>();

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  listeners.forEach((l) => l());
}

export function subscribeSound(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** A short two note "ting", like a coin pickup. */
export function playTing() {
  if (!soundOn()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    const notes = [1318.5, 1975.5]; // E6 then B6
    notes.forEach((freq, i) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      const start = t + i * 0.07;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (i ? 0.32 : 0.1));
      osc.connect(gain).connect(ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  } catch {
    // No audio support: voting still works silently.
  }
}
