import { publicRoutes } from "../src/lib/siteRoutes";
export interface SitemapEntry { path: string; lastmod?: string; }
export const staticEntries: SitemapEntry[] = publicRoutes.map(path => ({ path }));

export async function fetchPublicEntries(url: string, key: string, request = fetch): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];
  for (const [table, prefix] of [["builds", "/build/"], ["assets", "/assets/"]]) {
    for (let offset = 0; ; offset += 1000) {
      const response = await request(`${url}/rest/v1/${table}?select=id,updated_at&is_public=eq.true&order=id.asc&limit=1000&offset=${offset}`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`sitemap: ${table} fetch failed [${response.status}]`);
      const rows = await response.json() as Array<{ id: string; updated_at: string | null }>;
      for (const row of rows) {
        const date = row.updated_at ? new Date(row.updated_at) : null;
        entries.push({ path: `${prefix}${encodeURIComponent(row.id)}`, ...(date && !Number.isNaN(date.getTime()) ? { lastmod: date.toISOString().slice(0, 10) } : {}) });
      }
      if (rows.length < 1000) break;
    }
  }
  return entries;
}
