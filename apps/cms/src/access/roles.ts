import type { Access, PayloadRequest } from "payload";

/**
 * Roles (owner decision D5: draft → review → publish).
 * - author: writes and edits drafts in any language. Cannot publish.
 * - translator: edits the English version only. Cannot publish.
 * - approver: reviews, publishes, schedules, unpublishes, deletes content.
 * - admin: everything, including users.
 * - builder: not a person. The website build signs in with an API key and reads published content only.
 */
export const ROLES = ["author", "translator", "approver", "admin", "builder"] as const;
export type Role = (typeof ROLES)[number];

export const roleOf = (req: PayloadRequest): Role | null => {
  const role = (req.user as { role?: unknown } | null)?.role;
  return ROLES.includes(role as Role) ? (role as Role) : null;
};
const is = (req: PayloadRequest, ...roles: Role[]) => {
  const role = roleOf(req);
  return role !== null && roles.includes(role);
};

export const canPublish = (req: PayloadRequest) => is(req, "approver", "admin");
export const isAdmin: Access = ({ req }) => is(req, "admin");
export const isEditor: Access = ({ req }) => is(req, "author", "translator", "approver", "admin");
export const isWriter: Access = ({ req }) => is(req, "author", "approver", "admin");
export const isPublisher: Access = ({ req }) => canPublish(req);

/** Nobody reads without signing in. People see everything; the website build sees published content only. */
export const readContent: Access = ({ req }) => {
  if (is(req, "author", "translator", "approver", "admin")) return true;
  if (is(req, "builder")) return { _status: { equals: "published" } };
  return false;
};
/** For collections without drafts (media, documents): any signed-in account, including the build. */
export const readAssets: Access = ({ req }) => roleOf(req) !== null;
