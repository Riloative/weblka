/**
 * Photo gallery viewer: a click on a gallery picture opens it large on the page, with previous and next.
 *
 * Without JavaScript, or with a modified click (new tab), each picture is a plain link to its larger file.
 * The viewer is a <dialog> opened as a modal: the browser keeps focus inside it, closes it on Escape and
 * returns focus to the picture that opened it.
 */
export function enhanceGalleries(root: ParentNode = document): void {
  for (const gallery of root.querySelectorAll<HTMLElement>("[data-gallery]")) {
    const links = [...gallery.querySelectorAll<HTMLAnchorElement>("a[data-gallery-item]")];
    const dialog = gallery.querySelector<HTMLDialogElement>("dialog");
    const big = dialog?.querySelector<HTMLImageElement>("img");
    const count = dialog?.querySelector<HTMLElement>("[data-gallery-count]");
    if (!dialog || !big || !count || links.length === 0 || typeof dialog.showModal !== "function") continue;
    let at = 0;

    const show = (index: number): void => {
      at = (index + links.length) % links.length;
      const thumb = links[at]?.querySelector("img");
      if (!thumb) return;
      // The same files the page already lists; the browser picks the one that fits the screen.
      big.sizes = "100vw";
      big.srcset = thumb.srcset;
      big.src = links[at]?.href ?? thumb.src;
      big.alt = thumb.alt;
      count.textContent = `${at + 1} / ${links.length}`;
    };

    links.forEach((link, index) => {
      link.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        show(index);
        dialog.showModal();
      });
    });
    dialog.querySelector("[data-gallery-prev]")?.addEventListener("click", () => show(at - 1));
    dialog.querySelector("[data-gallery-next]")?.addEventListener("click", () => show(at + 1));
    dialog.querySelector("[data-gallery-close]")?.addEventListener("click", () => dialog.close());
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") show(at - 1);
      if (event.key === "ArrowRight") show(at + 1);
    });
    // A click on the dark surround (the dialog itself, not what is in it) closes the viewer.
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => links[at]?.focus());
  }
}
