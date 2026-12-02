import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { assetStoragePath, validAssetId } from "./validation.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const fail = (status: number) => new Response(JSON.stringify({ error: "Download unavailable" }), {
  status, headers: { ...cors, "Content-Type": "application/json" },
});

// Intentionally public: only published assets are served, never caller-supplied URLs.
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return fail(405);
  try {
    const projectUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!projectUrl || !serviceKey) return fail(503);
    const { assetId } = await request.json();
    if (!validAssetId(assetId)) return fail(400);
    const admin = createClient(projectUrl, serviceKey, { auth: { persistSession: false } });
    const { data: asset, error } = await admin.from("assets")
      .select("schematic_file_url").eq("id", assetId).eq("is_public", true).maybeSingle();
    if (error || !asset?.schematic_file_url) return fail(404);
    const path = assetStoragePath(asset.schematic_file_url, projectUrl);
    // Preserve existing external downloads without fetching arbitrary hosts or counting them.
    if (!path) return new Response(JSON.stringify({ url: asset.schematic_file_url }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
    const { data: file, error: fileError } = await admin.storage.from("schematic-files").download(path);
    if (fileError || !file) return fail(404);

    // Count only verified identities; anonymous downloads stay available but uncounted.
    // Proxy addresses and browser-supplied IDs are not stable, trustworthy identities.
    const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    const { data: identity } = token ? await admin.auth.getUser(token) : { data: { user: null } };
    if (identity.user) {
      const day = new Date().toISOString().slice(0, 10);
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(serviceKey),
        { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${day}:${identity.user.id}`));
      const fingerprint = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
      const { error: countError } = await admin.rpc("record_asset_download", {
        _asset_id: assetId, _fingerprint: fingerprint,
      });
      if (countError) console.error("Download receipt could not be recorded");
    }
    return new Response(file, { headers: { ...cors, "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
  } catch { return fail(400); }
});