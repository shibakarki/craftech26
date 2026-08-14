// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.
// Includes every static public route plus one entry per public build (/build/:id).

import { writeFileSync, readFileSync, existsSync } from "fs";
import { resolve } from "path";

const BASE_URL = "https://craftech26.lovable.app";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const staticEntries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/builds", changefreq: "daily", priority: "0.9" },
  { path: "/community-builds", changefreq: "weekly", priority: "0.8" },
  { path: "/litematica-guide", changefreq: "monthly", priority: "0.8" },
  { path: "/3d-view", changefreq: "monthly", priority: "0.7" },
  { path: "/build-requests", changefreq: "weekly", priority: "0.5" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
];

function readEnv(): Record<string, string> {
  const env: Record<string, string> = { ...process.env } as Record<string, string>;
  const envPath = resolve(".env");
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
      if (match) env[match[1]] = match[2];
    }
  }
  return env;
}

async function fetchBuildEntries(): Promise<SitemapEntry[]> {
  const env = readEnv();
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    console.warn("sitemap: Supabase env missing — writing static routes only");
    return [];
  }

  try {
    // Mirrors the /builds loader: public builds only.
    const response = await fetch(
      `${url}/rest/v1/builds?select=id,updated_at&is_public=eq.true&order=updated_at.desc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    );
    if (!response.ok) {
      console.warn(`sitemap: builds fetch failed [${response.status}] — static routes only`);
      return [];
    }
    const rows = (await response.json()) as Array<{ id: string; updated_at: string | null }>;
    return rows.map((row) => ({
      path: `/build/${row.id}`,
      // Authoritative per-row timestamp of the last content change.
      lastmod: row.updated_at ? new Date(row.updated_at).toISOString().slice(0, 10) : undefined,
      changefreq: "monthly" as const,
      priority: "0.7",
    }));
  } catch (error) {
    console.warn("sitemap: builds fetch errored — static routes only", error);
    return [];
  }
}

function generateSitemap(entries: SitemapEntry[]) {
  const urls = entries.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}

const entries = [...staticEntries, ...(await fetchBuildEntries())];
writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries));
console.log(`sitemap.xml written (${entries.length} entries)`);