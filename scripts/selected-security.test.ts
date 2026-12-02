import { test, expect } from "bun:test";
import { createClient } from "@supabase/supabase-js";
import { assetStoragePath, validAssetId } from "../supabase/functions/download-asset/validation";
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error("Supabase test configuration is missing");
const client = createClient(url, key, { auth: { persistSession: false } });

test("anonymous callers cannot probe another account's role", async () => {
  // Existing admin fixture: the old unrestricted function returned true here.
  const { data, error } = await client.rpc("has_role", { _user_id: "326992a0-6d3c-4c6d-8818-e61ea274b876", _role: "admin" });
  expect(error).toBeNull();
  expect(data).toBe(false);
});
test("anonymous callers cannot increment an asset counter", async () => {
  const { error } = await client.rpc("increment_asset_download", { _asset_id: "00000000-0000-0000-0000-000000000000" });
  expect(error?.code).toBe("42501");
});
test("anonymous callers cannot create trusted download receipts", async () => {
  const { error } = await client.rpc("record_asset_download", { _asset_id: "00000000-0000-0000-0000-000000000000", _fingerprint: "a".repeat(64) });
  expect(error?.code).toBe("42501");
});
test("anonymous private schematic reads require current authorization", async () => {
  const { data, error } = await client.storage.from("schematic-viewer").download("other-user/private.schematic");
  expect(data).toBeNull();
  expect(error).not.toBeNull();
});
test("download delivery cannot fetch arbitrary hosts or private buckets", () => {
  expect(assetStoragePath(`${url}/storage/v1/object/public/schematic-files/assets/demo.schem`, url)).toBe("assets/demo.schem");
  expect(assetStoragePath("http://127.0.0.1/private", url)).toBeNull();
  expect(assetStoragePath(`${url}/storage/v1/object/authenticated/schematic-viewer/private`, url)).toBeNull();
  expect(validAssetId("../../private")).toBe(false);
});