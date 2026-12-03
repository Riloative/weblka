import { z } from "zod";

/** Trims, collapses whitespace and rejects control characters, so stored text is clean for whoever reads it. */
const line = (max: number) =>
  z
    .string()
    .transform((s) => s.normalize("NFC").replace(/\s+/g, " ").trim())
    .pipe(
      z
        .string()
        .max(max, "too_long")
        .regex(/^[^\u0000-\u001f\u007f<>]*$/, "invalid"),
    );
const requiredLine = (max: number) => line(max).pipe(z.string().min(1, "required"));
const email = line(254).pipe(z.string().min(1, "required")).pipe(z.email("invalid"));
const locale = z.enum(["lt", "en"]).default("lt");

/** The six fields of the registration form on the current lka.lt (docs/discovery.md §2.7). */
export const registrationSchema = z.strictObject({
  locale,
  firstName: requiredLine(100),
  lastName: requiredLine(100),
  email,
  phone: requiredLine(30).pipe(z.string().regex(/^\+?[0-9 ()-]{6,30}$/, "invalid")),
  town: line(100).optional().default(""),
  school: line(200).optional().default(""),
});
export type Registration = z.infer<typeof registrationSchema>;

export const NEWSLETTER_LISTS = ["applicants", "readers", "alumni"] as const;
export const newsletterSchema = z.strictObject({
  locale,
  email,
  list: z
    .preprocess(
      (v) => (typeof v === "string" ? [v] : v),
      z.array(z.enum(NEWSLETTER_LISTS)).min(1, "required").max(3),
    )
    .transform((lists) => [...new Set(lists)]),
});
export type Newsletter = z.infer<typeof newsletterSchema>;

/** Like `line`, but keeps line breaks: for the message of the contact form. */
const text = (max: number) =>
  z
    .string()
    .transform((s) =>
      s
        .normalize("NFC")
        .replace(/\r\n?/g, "\n")
        .replace(/[^\S\n]+/g, " ")
        .replace(/ ?\n ?/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
    )
    .pipe(
      z
        .string()
        .min(1, "required")
        .max(max, "too_long")
        .regex(/^[^\u0000-\u0009\u000b-\u001f\u007f]*$/, "invalid"),
    );

export const CONTACT_TOPICS = ["general", "admissions", "accessibility", "other"] as const;
export const contactSchema = z.strictObject({
  locale,
  name: requiredLine(150),
  email,
  topic: z.enum(CONTACT_TOPICS).default("general"),
  message: text(4000),
});
export type Contact = z.infer<typeof contactSchema>;

/** "Was this useful?" on a service description (Resolution 480, p. 23). No text, nothing about the visitor. */
export const ratingSchema = z.strictObject({
  locale,
  service: z.string().regex(/^[a-z0-9-]{1,60}$/, "invalid"),
  helpful: z.enum(["yes", "no"]),
});

/** Field name → first error code. Codes are translated by the website, never shown raw. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.code === "unrecognized_keys" ? "_form" : String(issue.path[0] ?? "_form");
    const known = ["required", "invalid", "too_long"].includes(issue.message);
    const missing = issue.code === "invalid_type";
    out[field] ??= known ? issue.message : missing ? "required" : "invalid";
  }
  return out;
}
