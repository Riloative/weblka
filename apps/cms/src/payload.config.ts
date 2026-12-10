import { postgresAdapter } from "@payloadcms/db-postgres";
import { en } from "@payloadcms/translations/languages/en";
import { lt } from "@payloadcms/translations/languages/lt";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "payload";
import { migrations } from "./migrations";
import sharp from "sharp";
import { canPublish } from "./access/roles";
import { Documents } from "./collections/Documents";
import { Events } from "./collections/Events";
import { Media } from "./collections/Media";
import { News } from "./collections/News";
import { Pages } from "./collections/Pages";
import { Users } from "./collections/Users";
import { Videos } from "./collections/Videos";
import { editor } from "./editor";

const dirname = path.dirname(fileURLToPath(import.meta.url));

function required(name: string, minLength = 1): string {
  const value = process.env[name] ?? "";
  // `next build` evaluates this file without a real environment; only a running server needs the values.
  if (value.length < minLength && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(
      `${name} is not set${minLength > 1 ? ` or is shorter than ${minLength} characters` : ""}`,
    );
  }
  return value;
}

const serverURL = process.env.CMS_SERVER_URL ?? "";

export default buildConfig({
  serverURL,
  secret: required("PAYLOAD_SECRET", 32),
  admin: {
    user: Users.slug,
    // The built-in profile picture. The default asks gravatar.com, a third party, with a hash of each editor's address.
    avatar: "default",
    importMap: { baseDir: path.resolve(dirname) },
    // Pages whose three-monthly review is due, at the top of the first screen.
    components: { beforeDashboard: ["/components/ReviewReminders#ReviewReminders"] },
    meta: { titleSuffix: " – LKA turinio valdymas", robots: "noindex, nofollow" },
  },
  // The admin panel speaks Lithuanian by default; each user can switch to English.
  i18n: {
    supportedLanguages: { lt, en },
    fallbackLanguage: "lt",
    translations: {
      lt: {
        // The text editor ships no Lithuanian for these two toolbar labels.
        lexical: { paragraph: { label2: "Pastraipa" }, textState: { defaultStyle: "Įprasta spalva" } },
        // The CMS's own Lithuanian calls a draft "a project" and a language "a locale" or "a place".
        error: {
          localesNotSaved_one: "Nepavyko išsaugoti šios kalbos versijos:",
          localesNotSaved_other: "Nepavyko išsaugoti šių kalbų versijų:",
        },
        general: {
          allLocales: "Visos kalbos",
          fallbackToDefaultLocale: "Rodyti pagrindinės kalbos tekstą",
          locale: "Kalba",
          locales: "Kalbos",
        },
        localization: {
          cannotCopySameLocale: "Negalima kopijuoti į tą pačią kalbą",
          copyToLocale: "Kopijuoti į kitą kalbą",
          localeToPublish: "Kalba, kuria skelbiama",
          selectedLocales: "Pasirinktos kalbos",
          selectLocaleToCopy: "Pasirinkite kalbą, iš kurios kopijuoti",
          selectLocaleToDuplicate: "Pasirinkite kalbas, kurias dubliuoti",
        },
        version: {
          currentDraft: "Dabartinis juodraštis",
          draft: "Juodraštis",
          draftSavedSuccessfully: "Juodraštis išsaugotas.",
          publishAllLocales: "Skelbti visomis kalbomis",
          selectLocales: "Pasirinkite kalbas, kurias rodyti",
          showLocales: "Rodyti kalbas:",
        },
      },
    },
  },
  // Content languages. English is not filled from Lithuanian: an empty English field means "no English version".
  localization: {
    locales: [
      { code: "lt", label: "Lietuvių" },
      { code: "en", label: "English" },
    ],
    defaultLocale: "lt",
    fallback: false,
  },
  collections: [News, Events, Videos, Pages, Media, Documents, Users],
  editor,
  db: postgresAdapter({
    pool: { connectionString: required("CMS_DATABASE_URL") },
    schemaName: "cms",
    migrationDir: path.resolve(dirname, "migrations"),
    // In production the server applies pending migrations itself when it starts (the container has no CLI).
    prodMigrations: migrations,
  }),
  // The CMS is internal and has one front end: its own admin panel. No cross-origin access, no GraphQL.
  cors: [],
  csrf: serverURL ? [serverURL] : [],
  graphQL: { disable: true },
  jobs: {
    // Scheduled publishing: the queue is checked every minute inside this server process.
    autoRun: [{ cron: "* * * * *", queue: "default", limit: 20 }],
    access: { queue: ({ req }) => canPublish(req), cancel: ({ req }) => canPublish(req) },
  },
  telemetry: false,
  sharp,
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
});
