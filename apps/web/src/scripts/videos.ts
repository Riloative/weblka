/**
 * Videoteka: plays a video on the page after the visitor clicks it (owner's decision of 2026-12-08).
 *
 * Until the click the page holds only a link to YouTube and nothing from YouTube loads. The click replaces the
 * link with YouTube's "privacy-enhanced" player (www.youtube-nocookie.com), the one address the content security
 * policy allows in a frame. Without JavaScript, or with a modified click (new tab), the link works as a link.
 */
const PLAYER = "https://www.youtube-nocookie.com/embed/";

export function enhanceVideos(root: ParentNode = document): void {
  for (const item of root.querySelectorAll<HTMLElement>("[data-video]")) {
    const link = item.querySelector<HTMLAnchorElement>("a");
    const id = item.dataset.video ?? "";
    if (!link || !/^[\w-]{11}$/.test(id)) continue;
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const frame = document.createElement("iframe");
      frame.className = "video-frame";
      frame.src = `${PLAYER}${id}?autoplay=1&rel=0`;
      frame.title = item.dataset.videoTitle ?? "";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      // YouTube refuses to play without knowing which site embeds it; the origin is all it gets.
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.tabIndex = 0;
      item.dataset.playing = "true";
      item.insertBefore(frame, link);
      frame.focus();
    });
  }
}
