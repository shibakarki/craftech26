// SEO lint: fails CI when sitewide head tags or per-route Helmet
// metadata regress (missing title, description, canonical, og:url).
// Runs against the built index.html + a static scan of route files.

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const errors: string[] = [];

function fail(msg: string) {
  errors.push(msg);
}

// 1. Static index.html checks
const html = readFileSync("dist/index.html", "utf8");
const checks: Array<[RegExp, string]> = [
  [/<title>[^<]{10,70}<\/title>/i, "index.html <title> missing or wrong length (10-70 chars)"],
  [/<meta\s+name=["']description["']\s+content=["'][^"']{50,160}["']/i, "index.html meta description missing or wrong length (50-160 chars)"],
  [/<meta\s+property=["']og:title["']/i, "index.html og:title missing"],
  [/<meta\s+property=["']og:description["']/i, "index.html og:description missing"],
  [/<meta\s+property=["']og:url["']/i, "index.html og:url missing"],
  [/<html[^>]*\slang=/i, "<html> missing lang attribute"],
  [/<meta\s+name=["']viewport["']/i, "viewport meta missing"],
];
for (const [re, msg] of checks) if (!re.test(html)) fail(msg);

// Disallow placeholder titles/descriptions
if (/Lovable (App|Generated Project)/i.test(html)) {
  fail("index.html still contains default Lovable placeholder text");
}

// 2. Per-route Helmet checks — every page under src/pages must own a
//    <Helmet> with title, description, and canonical (except NotFound).
const PAGES_DIR = "src/pages";
const EXEMPT = new Set(["NotFound.tsx", "Auth.tsx", "Admin.tsx", "Profile.tsx", "BuildRequests.tsx", "AdminMaterialListEditor.tsx", "SchematicViewer.tsx"]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

for (const file of walk(PAGES_DIR)) {
  if (!file.endsWith(".tsx")) continue;
  const base = file.split("/").pop()!;
  if (EXEMPT.has(base)) continue;
  const src = readFileSync(file, "utf8");
  if (!/<Helmet[\s>]/.test(src)) {
    fail(`${file}: missing <Helmet> per-route head`);
    continue;
  }
  if (!/<title>/.test(src)) fail(`${file}: <Helmet> missing <title>`);
  if (!/name=["']description["']/.test(src)) fail(`${file}: <Helmet> missing meta description`);
  if (!/rel=["']canonical["']/.test(src)) fail(`${file}: <Helmet> missing canonical link`);
}

if (errors.length) {
  console.error("\n❌ SEO lint failed:\n" + errors.map((e) => "  - " + e).join("\n") + "\n");
  process.exit(1);
}
console.log("✅ SEO lint passed");