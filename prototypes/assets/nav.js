// Mobile menu toggle for the prototypes. Progressive enhancement:
// without JS the navigation is shown in full (see .no-js rules in each theme).
document.documentElement.classList.remove("no-js");
for (const btn of document.querySelectorAll("[data-nav-toggle]")) {
  const target = document.getElementById(btn.getAttribute("aria-controls"));
  if (!target) continue;
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    target.dataset.open = String(!open);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      btn.setAttribute("aria-expanded", "false");
      target.dataset.open = "false";
      btn.focus();
    }
  });
}
