import type { CollectionConfig } from "payload";
import { ROLES, isAdmin, roleOf } from "../access/roles";

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: { lt: "Naudotojas", en: "User" }, plural: { lt: "Naudotojai", en: "Users" } },
  admin: { useAsTitle: "email", defaultColumns: ["name", "email", "role"] },
  auth: {
    // API keys are for programs, not people: the website build (role "builder") and the one-off content import
    // (an "author" account, which can only create drafts; docs/migration.md).
    useAPIKey: true,
    tokenExpiration: 2 * 60 * 60,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: "Strict", secure: process.env.NODE_ENV === "production" },
  },
  access: {
    // The admin panel is for people. The build account uses the API only.
    admin: ({ req }) => roleOf(req) !== null && roleOf(req) !== "builder",
    read: ({ req }) => (roleOf(req) === "admin" ? true : req.user ? { id: { equals: req.user.id } } : false),
    create: isAdmin,
    delete: isAdmin,
    update: ({ req }) =>
      roleOf(req) === "admin" ? true : req.user ? { id: { equals: req.user.id } } : false,
  },
  fields: [
    { name: "name", type: "text", required: true, label: { lt: "Vardas ir pavardė", en: "Full name" } },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "author",
      // Stored in the session token so access rules need no extra database read.
      saveToJWT: true,
      label: { lt: "Vaidmuo", en: "Role" },
      options: [
        { value: "author", label: { lt: "Autorius (rašo juodraščius)", en: "Author (writes drafts)" } },
        { value: "translator", label: { lt: "Vertėjas (tik anglų kalba)", en: "Translator (English only)" } },
        { value: "approver", label: { lt: "Tvirtintojas (skelbia)", en: "Approver (publishes)" } },
        { value: "admin", label: { lt: "Administratorius", en: "Administrator" } },
        {
          value: "builder",
          label: { lt: "Svetainės generatorius (ne žmogus)", en: "Site builder (not a person)" },
        },
      ] satisfies { value: (typeof ROLES)[number]; label: Record<string, string> }[],
      // Nobody can give themselves a role: only administrators set it.
      access: { create: ({ req }) => roleOf(req) === "admin", update: ({ req }) => roleOf(req) === "admin" },
    },
  ],
};
