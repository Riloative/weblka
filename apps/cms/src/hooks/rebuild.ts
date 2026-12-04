import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, Payload } from "payload";

/**
 * Tells the site builder that published content changed, so it rebuilds the static site.
 * The address and shared secret come from the environment (never from Git). When they are not set, nothing happens.
 */
async function notify(payload: Payload, reason: string): Promise<void> {
  const url = process.env.CMS_BUILD_HOOK_URL;
  if (!url) return;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CMS_BUILD_HOOK_SECRET ?? ""}`,
      },
      body: JSON.stringify({ reason }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) payload.logger.warn(`Site rebuild request was refused (${res.status})`);
  } catch {
    // Publishing must not fail because the builder is down; the next publish or the nightly build catches up.
    payload.logger.warn("Site rebuild request could not be sent");
  }
}

type WithStatus = { _status?: string } | undefined;

export const rebuildAfterChange: CollectionAfterChangeHook = ({ doc, previousDoc, req, collection }) => {
  const now = (doc as WithStatus)?._status;
  const before = (previousDoc as WithStatus)?._status;
  // Draft saves do not change the public site. Collections without drafts (media) always count.
  const hasDrafts = Boolean(collection.versions?.drafts);
  if (!hasDrafts || now === "published" || before === "published")
    void notify(req.payload, `${collection.slug} changed`);
};

export const rebuildAfterDelete: CollectionAfterDeleteHook = ({ req, collection }) => {
  void notify(req.payload, `${collection.slug} deleted`);
};
