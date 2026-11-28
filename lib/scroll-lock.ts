"use client";

/**
 * Locks page scrolling behind sheets, menus and the photo viewer. `overflow: hidden` on body is not
 * enough on iOS Safari, so the body is pinned with position fixed and the scroll position restored
 * afterwards. Nested locks are counted, so two overlays can be open at once.
 */
let locks = 0;
let savedY = 0;

export function lockScroll() {
  if (typeof document === "undefined") return () => {};
  if (locks++ === 0) {
    savedY = window.scrollY;
    const s = document.body.style;
    s.position = "fixed";
    s.top = `-${savedY}px`;
    s.left = "0";
    s.right = "0";
    s.overflow = "hidden";
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) {
      const s = document.body.style;
      s.position = s.top = s.left = s.right = s.overflow = "";
      window.scrollTo(0, savedY);
    }
  };
}
