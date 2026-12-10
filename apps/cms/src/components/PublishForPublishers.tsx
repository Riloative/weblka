"use client";

import { PublishButton, useAuth } from "@payloadcms/ui";

/**
 * The publish button, shown only to those who may publish (approvers and administrators).
 * The server refuses publishing by anyone else in any case (src/hooks/publishing.ts); this only removes a button
 * that could never work for an author or translator. They still have "Išsaugoti juodraštį".
 */
export function PublishForPublishers() {
  const { user } = useAuth();
  const role = (user as { role?: unknown } | null)?.role;
  return role === "approver" || role === "admin" ? <PublishButton /> : null;
}
