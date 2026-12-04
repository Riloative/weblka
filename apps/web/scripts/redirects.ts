// Checks deploy/redirects.tsv and writes the web server's table, deploy/caddy/redirects.caddy.
//   pnpm redirects            check and write
//   pnpm redirects --built    also check that every target exists in the built site (run `pnpm build` first)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseRedirects, renderCaddy } from "../src/lib/redirects.ts";

const deploy = new URL("../../../deploy/", import.meta.url);
const dist = fileURLToPath(new URL("../dist", import.meta.url));
const { redirects, problems } = parseRedirects(readFileSync(new URL("redirects.tsv", deploy), "utf8"));

if (process.argv.includes("--built")) {
  if (!existsSync(dist)) problems.push({ line: 0, message: "the site is not built: run `pnpm build` first" });
  else
    for (const r of redirects) {
      const path = (r.to.split(/[?#]/)[0] ?? r.to).replace(/\/$/, "/index.html");
      if (!existsSync(dist + path))
        problems.push({ line: r.line, message: `${r.to} does not exist in the built site` });
    }
}

if (problems.length > 0) {
  for (const p of problems) console.error(`deploy/redirects.tsv:${p.line}: ${p.message}`);
  process.exit(1);
}
writeFileSync(new URL("caddy/redirects.caddy", deploy), renderCaddy(redirects));
console.log(`${redirects.length} redirects written to deploy/caddy/redirects.caddy`);
