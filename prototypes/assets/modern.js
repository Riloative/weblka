// Pause/play controls for moving content (WCAG 2.2.2). Prototype only.
for (const btn of document.querySelectorAll("[data-pause-target]")) {
  const target = document.getElementById(btn.dataset.pauseTarget);
  if (!target) continue;
  const label = btn.querySelector("[data-label]");
  // Respect reduced motion: start paused.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    target.dataset.paused = "true";
    btn.setAttribute("aria-pressed", "true");
    if (label) label.textContent = btn.dataset.playText;
  }
  btn.addEventListener("click", () => {
    const paused = target.dataset.paused === "true";
    target.dataset.paused = String(!paused);
    btn.setAttribute("aria-pressed", String(!paused));
    if (label) label.textContent = paused ? btn.dataset.pauseText : btn.dataset.playText;
  });
}
