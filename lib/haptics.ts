"use client";

/**
 * Short vibrations for key moments. Android Chrome supports this; iOS Safari ignores it silently,
 * so it is always safe to call. Never used for errors alone, and never longer than a tap.
 */
const PATTERNS: Record<"tap" | "success" | "select", number | number[]> = { tap: 8, success: [10, 40, 18], select: 12 };

export function haptic(kind: keyof typeof PATTERNS = "tap") {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(PATTERNS[kind]);
  } catch {}
}
