import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function extractVideoId(url: string): string | null {
  try {
    const u = new URL(url);
    // youtube.com/watch?v=ID
    if (
      (u.hostname === "www.youtube.com" || u.hostname === "youtube.com") &&
      u.pathname === "/watch"
    ) {
      return u.searchParams.get("v");
    }
    // youtube.com/shorts/ID
    if (
      (u.hostname === "www.youtube.com" || u.hostname === "youtube.com") &&
      u.pathname.startsWith("/shorts/")
    ) {
      return u.pathname.split("/shorts/")[1]?.split(/[?&#]/)[0] || null;
    }
    // youtu.be/ID
    if (u.hostname === "youtu.be") {
      return u.pathname.slice(1).split(/[?&#]/)[0] || null;
    }
  } catch {
    // not a valid URL
  }
  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url || typeof url !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'url' field" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      return new Response(
        JSON.stringify({ error: "Could not extract video ID from URL" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiKey = Deno.env.get("YOUTUBE_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "YouTube API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiUrl = `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,contentDetails&key=${apiKey}`;
    const apiRes = await fetch(apiUrl, {
      headers: {
        "Referer": "https://craftech26.lovable.app",
      },
    });
    const apiData = await apiRes.json();

    if (!apiRes.ok) {
      return new Response(
        JSON.stringify({ error: "YouTube API error", details: apiData }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!apiData.items || apiData.items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Video not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const item = apiData.items[0];
    const snippet = item.snippet;
    const contentDetails = item.contentDetails;

    // Try maxresdefault, fall back to hqdefault
    const maxres = snippet.thumbnails?.maxres?.url;
    const hq = snippet.thumbnails?.high?.url || snippet.thumbnails?.default?.url;
    const thumbnailUrl = maxres || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

    const result = {
      yt_id: videoId,
      title: snippet.title || "",
      description: snippet.description || "",
      thumbnail_url: thumbnailUrl,
      tags: snippet.tags || [],
      yt_duration: contentDetails.duration || "",
      yt_published_at: snippet.publishedAt || "",
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Internal error", message: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
