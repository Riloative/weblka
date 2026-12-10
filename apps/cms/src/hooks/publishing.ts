import {
  Forbidden,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionSlug,
  type PayloadRequest,
} from "payload";
import { canPublish, roleOf } from "../access/roles";

const KEY = "liveStatusBefore";

/**
 * The status of the live document (not of its newest draft), read inside the current transaction.
 * Read straight from the database adapter: no hooks run and the request is left untouched.
 */
async function liveStatus(req: PayloadRequest, collection: string, id: number | string): Promise<string> {
  const row = await req.payload.db.findOne<{ id: number | string; _status?: string }>({
    collection: collection as CollectionSlug,
    where: { id: { equals: id } },
    req,
  });
  return row?._status ?? "draft";
}

/**
 * Only approvers and admins may change what the public sees.
 *
 * The rule is checked against the outcome, not the request: we record whether the live document is published
 * before the change and compare after it. An author saving a new draft of a published story leaves the live
 * document untouched and passes; publishing or unpublishing changes it and is refused. Because the check throws
 * inside the operation's transaction, a refused change is rolled back completely. The same rule covers scheduled
 * publishing, which Payload runs as the person who scheduled it.
 */
export const rememberLiveStatus: CollectionBeforeChangeHook = async ({
  req,
  operation,
  originalDoc,
  collection,
}) => {
  // Translators work on the English version only.
  if (roleOf(req) === "translator" && req.locale !== "en") throw new Forbidden(req.t);
  if (req.user && !canPublish(req)) {
    const id = (originalDoc as { id?: number | string } | undefined)?.id;
    const before =
      operation === "update" && id !== undefined ? await liveStatus(req, collection.slug, id) : "draft";
    req.context[KEY] = before;
  }
};

export const guardLiveStatus: CollectionAfterChangeHook = async ({ req, doc, collection }) => {
  // No user means a trusted server-side call (seeding, migrations); signed-in publishers are allowed.
  if (!req.user || canPublish(req)) return;
  const before = req.context[KEY];
  const after = await liveStatus(req, collection.slug, (doc as { id: number | string }).id);
  // A missing "before" means the first hook did not run: refuse rather than guess.
  if (typeof before !== "string" || before !== after) throw new Forbidden(req.t);
};
