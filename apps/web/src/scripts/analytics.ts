import { STATS_ENDPOINT, optedOut, pageView } from "../lib/analytics";

// One message per page view (docs/analytics.md). The page works the same whether or not it arrives.
const site = document.documentElement.dataset.statsSite;
if (site && !optedOut(navigator as Navigator & { globalPrivacyControl?: boolean })) {
  const view = pageView(
    site,
    {
      hostname: location.hostname,
      pathname: location.pathname,
      title: document.title,
      referrer: document.referrer,
    },
    { language: navigator.language, width: screen.width, height: screen.height },
  );
  void fetch(STATS_ENDPOINT, {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(view),
  }).catch(() => undefined);
}
