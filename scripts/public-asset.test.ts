import { expect, test } from "bun:test";
import { fetchPublicAsset } from "../src/lib/publicAsset";

test("public asset details explicitly exclude hidden assets", async () => {
  const filters: Record<string, unknown> = {};
  const query = {
    select() { return query; },
    eq(column: string, value: unknown) { filters[column] = value; return query; },
    async maybeSingle() { return { data: null, error: null }; },
  };
  const client = { from: () => query } as unknown as Parameters<typeof fetchPublicAsset>[1];
  await fetchPublicAsset("hidden-asset", client);
  expect(filters.id).toBe("hidden-asset");
  expect(filters.is_public).toBe(true);
});