import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.astro/**",
      "**/node_modules/**",
      "prototypes/**",
      "docs/**",
      "apps/web/public/**",
      "**/.next/**",
      "apps/cms/src/payload-types.ts",
      "apps/cms/src/migrations/**",
      "apps/cms/src/app/(payload)/**",
      "apps/cms/next-env.d.ts",
    ],
  },
  ...tseslint.configs.strict,
  ...astro.configs.recommended,
  ...astro.configs["jsx-a11y-recommended"],
  {
    // Tests assert on values they have just checked exist.
    files: ["**/*.test.ts"],
    rules: { "@typescript-eslint/no-non-null-assertion": "off" },
  },
);
