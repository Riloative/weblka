/**
 * Text of /.well-known/security.txt (RFC 9116): where to report a security problem with the site.
 * Returns `null` when no contact is configured, and then the file is not published at all:
 * a security.txt without a working contact is worse than none.
 */
export function securityTxt(contact: string | undefined, site: string, now: Date): string | null {
  const value = contact?.trim();
  if (!value) return null;
  // RFC 9116 wants a URI: an email address becomes mailto:, a web address must be https.
  const uri = /^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(value) ? `mailto:${value}` : value;
  if (!/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/.test(uri))
    throw new Error("SECURITY_CONTACT must be an email address or an https address");
  // The file must expire within a year. The site is rebuilt every night, so this date keeps moving forward.
  const expires = new Date(now.getTime() + 180 * 86_400_000).toISOString().replace(/\.\d+Z$/, "Z");
  const canonical = new URL("/.well-known/security.txt", site).href;
  return [
    `Contact: ${uri}`,
    `Expires: ${expires}`,
    "Preferred-Languages: lt, en",
    `Canonical: ${canonical}`,
    "",
  ].join("\n");
}
