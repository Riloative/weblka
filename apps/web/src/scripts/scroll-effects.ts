// The scroll effects (statement that fills, pinned admission steps) are written in CSS with scroll-driven
// animations. Browsers without them (Firefox) get the same effects from this script: it measures how far each
// element has scrolled and hands that to CSS as --p, from 0 to 1 (styles/k1/scroll-fallback.css).
// With reduced motion, or where the browser does it natively, this does nothing.
const native = CSS.supports("animation-timeline: view()");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!native && !calm) {
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  // Same ranges as the CSS versions: "cover 15% to 55%" for the statement, "contain" for the pinned section.
  const fills = [...document.querySelectorAll<HTMLElement>(".k1-fill span")];
  const pins = [...document.querySelectorAll<HTMLElement>(".pin-h")];
  const last = new WeakMap<HTMLElement, string>();
  const set = (el: HTMLElement, p: number) => {
    const value = clamp(p).toFixed(4);
    if (last.get(el) === value) return;
    last.set(el, value);
    el.style.setProperty("--p", value);
  };

  const update = () => {
    const vh = window.innerHeight;
    for (const el of fills) {
      const r = el.getBoundingClientRect();
      const covered = (vh - r.top) / (vh + r.height);
      set(el, (covered - 0.15) / 0.4);
    }
    for (const el of pins) {
      const r = el.getBoundingClientRect();
      set(el, -r.top / Math.max(1, r.height - vh));
    }
  };

  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };

  if (fills.length + pins.length > 0) {
    document.documentElement.classList.add("scroll-js");
    update();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue, { passive: true });
  }
}
