import { test, expect } from "bun:test";
import { createClient } from "@supabase/supabase-js";
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("Supabase test configuration is missing");
const client = createClient(url, key, { auth: { persistSession: false } });
for (const bucket of ["world-files", "schematic-files", "build-thumbnails", "community-images"]) {
  test(`anonymous visitors cannot enumerate ${bucket}`, async () => {
    const { data, error } = await client.storage.from(bucket).list("", { limit: 5 });
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
}
test("a public asset thumbnail still loads by its published URL", async () => {
  const { data, error } = await client.from("assets").select("thumbnail_url").eq("is_public", true).not("thumbnail_url", "is", null).limit(1000);
  expect(error).toBeNull();
  const thumbnail = data?.find(row => row.thumbnail_url?.includes("/storage/v1/object/public/build-thumbnails/"))?.thumbnail_url;
  expect(thumbnail).toBeTruthy();
  if (!thumbnail) throw new Error("No published storage thumbnail available for regression check");
  const response = await fetch(thumbnail);
  expect(response.ok).toBe(true);
  expect(response.headers.get("content-type")).toMatch(/^image\//);
  expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
});
