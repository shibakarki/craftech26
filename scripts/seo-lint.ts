// Checks deployed head defaults and the metadata owners of actual public routes.
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { publicRoutes, SITE_URL } from "../src/lib/siteRoutes";

const errors: string[] = [];
const source = process.argv.includes("--source") ? "index.html" : "dist/index.html";
const html = readFileSync(source, "utf8");
const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
const attrs = (tag: string) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(match => [match[1].toLowerCase(), match[2]]));
const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map(match => attrs(match[0]));
const meta = (name: string) => metas.filter(tag => tag.name === name || tag.property === name);
const requireMeta = (name: string) => {
  const matches = meta(name);
  if (matches.length !== 1 || !matches[0]?.content?.trim()) errors.push(`${source}: expected exactly one nonempty ${name}`);
};
const titles = [...head.matchAll(/<title>([^<]*)<\/title>/gi)];
const title = titles[0]?.[1].replace(/&amp;/g, "&") ?? "";
if (titles.length !== 1 || title.length < 10 || title.length > 60) errors.push(`${source}: expected one title of 10–60 characters`);
for (const name of ["description", "viewport", "og:title", "og:description", "og:type", "og:url", "twitter:card"]) requireMeta(name);
const description = meta("description")[0]?.content?.replace(/&amp;/g, "&") ?? "";
if (description.length < 50 || description.length > 160) errors.push(`${source}: description must be 50–160 characters`);
if (/Lovable (App|Generated Project)/i.test(head)) errors.push(`${source}: default placeholder metadata`);
if (!/<html\b[^>]*\slang=["'][^"']+["']/i.test(html)) errors.push(`${source}: document language missing`);
if (meta("og:url")[0]?.content !== `${SITE_URL}/`) errors.push(`${source}: sitewide og:url must use the published home URL`);
if (meta("robots").some(tag => /noindex/i.test(tag.content ?? ""))) errors.push(`${source}: sitewide noindex blocks public content`);
if (/<link\b[^>]*rel=["']canonical["']/i.test(head)) errors.push(`${source}: canonical must be owned by route metadata, not duplicated in the static head`);
for (const tag of [...meta("og:image"), ...meta("twitter:image")]) {
  if (!tag.content?.startsWith("https://")) errors.push(`${source}: social image must use an absolute HTTPS URL`);
}

const app = readFileSync("src/App.tsx", "utf8");
const imports = new Map<string, string>();
for (const match of app.matchAll(/import\s+(\w+)\s+from\s+["'](\.\/[^"']+)["']/g)) imports.set(match[1], match[2]);
for (const match of app.matchAll(/const\s+(\w+)\s*=\s*lazy\(\(\)\s*=>\s*import\(["'](\.\/[^"']+)["']\)/g)) imports.set(match[1], match[2]);
const routes = new Map([...app.matchAll(/<Route\s+path=["']([^"']+)["']\s+element=\{<(\w+)/g)].map(match => [match[1], match[2]]));
const publicPaths = [...publicRoutes, "/build/:id", "/assets/:id"];
for (const path of publicPaths) {
  const component = routes.get(path);
  const imported = component ? imports.get(component) : undefined;
  if (!imported) { errors.push(`${path}: public route has no identifiable metadata owner`); continue; }
  const file = resolve(dirname("src/App.tsx"), `${imported}.tsx`);
  const page = readFileSync(file, "utf8");
  const sharedSeo = page.match(/<Seo\b([\s\S]*?)\/>/);
  if (sharedSeo) {
    for (const prop of ["title", "description", "path"]) if (!new RegExp(`\\b${prop}=`).test(sharedSeo[1])) errors.push(`${path}: Seo missing ${prop}`);
    if (!sharedSeo[1].includes(`path="${path}"`)) errors.push(`${path}: Seo path is not self-referencing`);
  } else {
    for (const [pattern, name] of [[/<Helmet[\s>]/, "Helmet"], [/<title>/, "title"], [/name=["']description["']/, "description"], [/rel=["']canonical["']/, "canonical"], [/property=["']og:url["']/, "og:url"]] as const) {
      if (!pattern.test(page)) errors.push(`${path}: route metadata missing ${name}`);
    }
  }
}
const sitemap = readFileSync("public/sitemap.xml", "utf8");
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
for (const path of publicRoutes) if (!locations.includes(`${SITE_URL}${path}`)) errors.push(`sitemap: missing ${path}`);
for (const url of locations) {
  if (!url.startsWith(`${SITE_URL}/`)) errors.push(`sitemap: unexpected origin ${url}`);
  if (/\/(admin|auth|profile|build-requests|block-test|mc-demo)(\/|$)/.test(url)) errors.push(`sitemap: private URL ${url}`);
}
if (new Set(locations).size !== locations.length) errors.push("sitemap: duplicate URLs");
if (errors.length) { console.error("SEO quality gate failed:\n" + errors.map(error => `- ${error}`).join("\n")); process.exit(1); }
console.log(`SEO quality gate passed: sitewide metadata, ${publicPaths.length} public routes, and ${locations.length} sitemap URLs (${source}).`);
