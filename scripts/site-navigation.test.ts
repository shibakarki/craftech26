import { expect, test } from "bun:test";
import { isPrivateRoute, isActiveRoute, publicRoutes } from "../src/lib/siteRoutes";
import { fetchPublicEntries } from "./sitemap-data";

test("private admin routes are excluded from public discovery", () => {
  expect(isPrivateRoute("/admin/material-builder")).toBe(true);
  expect(publicRoutes.some(path => isPrivateRoute(path))).toBe(false);
});
test("asset and build detail pages keep their parent navigation active", () => {
  expect(isActiveRoute("/assets/abc", "/assets")).toBe(true);
  expect(isActiveRoute("/build/abc", "/builds")).toBe(true);
  expect(isActiveRoute("/armor", "/assets")).toBe(false);
});
test("sitemap includes only explicitly public assets and builds with authoritative dates", async () => {
  const urls: string[] = [];
  const request = async (input: string | URL | Request) => {
    urls.push(String(input));
    return new Response(JSON.stringify([{ id: "abc", updated_at: null }]));
  };
  const entries = await fetchPublicEntries("https://example.test", "test-key", request);
  expect(urls.every(url => url.includes("is_public=eq.true"))).toBe(true);
  expect(entries).toEqual([{ path: "/build/abc" }, { path: "/assets/abc" }]);
});
test("sitemap paginates beyond the first thousand public rows", async () => {
  const request = async (input: string | URL | Request) => {
    const url = String(input);
    const rows = url.includes("/builds?") && url.includes("offset=0") ? Array.from({ length: 1000 }, (_, i) => ({ id: String(i), updated_at: null })) : [{ id: "last", updated_at: "2026-12-02T10:00:00Z" }];
    return new Response(JSON.stringify(rows));
  };
  const entries = await fetchPublicEntries("https://example.test", "test-key", request);
  expect(entries.length).toBe(1002);
  expect(entries).toContainEqual({ path: "/build/last", lastmod: "2026-12-02" });
});
