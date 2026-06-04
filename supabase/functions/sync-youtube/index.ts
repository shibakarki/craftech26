import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const YOUTUBE_API_KEY = Deno.env.get("YOUTUBE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!YOUTUBE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing required environment variables");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // ── AuthN/AuthZ: require an authenticated admin caller ─────────────
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(JSON.stringify({ success: false, error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ success: false, error: "Invalid or expired token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: isAdmin, error: roleErr } = await supabase.rpc("has_role", {
      _user_id: userData.user.id,
      _role: "admin",
    });
    if (roleErr || isAdmin !== true) {
      return new Response(JSON.stringify({ success: false, error: "Forbidden: admin role required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const channelId = body.channel_id;

    if (!channelId) {
      throw new Error("channel_id is required in the request body");
    }

    // Get all existing yt_ids upfront to avoid duplicates
    const { data: existingBuilds } = await supabase
      .from("builds")
      .select("yt_id")
      .not("yt_id", "is", null);

    const existingYtIds = new Set((existingBuilds || []).map((b: any) => b.yt_id));

    let synced = 0;
    let totalChecked = 0;
    let nextPageToken: string | undefined = undefined;
    let channelName = "";

    // Paginate through ALL videos in the channel
    do {
      const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
      searchUrl.searchParams.set("part", "snippet");
      searchUrl.searchParams.set("channelId", channelId);
      searchUrl.searchParams.set("maxResults", "50");
      searchUrl.searchParams.set("order", "date");
      searchUrl.searchParams.set("type", "video");
      searchUrl.searchParams.set("key", YOUTUBE_API_KEY);
      if (nextPageToken) {
        searchUrl.searchParams.set("pageToken", nextPageToken);
      }

      const searchRes = await fetch(searchUrl.toString());

      if (!searchRes.ok) {
        const errText = await searchRes.text();
        throw new Error(`YouTube API search failed: ${searchRes.status} - ${errText}`);
      }

      const searchData = await searchRes.json();
      const videoItems = searchData.items || [];
      nextPageToken = searchData.nextPageToken;

      if (videoItems.length === 0) break;

      if (!channelName) {
        channelName = videoItems[0]?.snippet?.channelTitle || "";
      }

      // Filter out already-imported videos before fetching details
      const newVideoIds = videoItems
        .map((v: any) => v.id.videoId)
        .filter((id: string) => !existingYtIds.has(id));

      totalChecked += videoItems.length;

      if (newVideoIds.length === 0) continue;

      // Fetch details for new videos only
      const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${newVideoIds.join(",")}&key=${YOUTUBE_API_KEY}`;
      const detailsRes = await fetch(detailsUrl);

      if (!detailsRes.ok) {
        throw new Error(`YouTube API details failed: ${detailsRes.status}`);
      }

      const detailsData = await detailsRes.json();
      const videos = detailsData.items || [];

      for (const video of videos) {
        const snippet = video.snippet;
        const youtubeLink = `https://www.youtube.com/watch?v=${video.id}`;
        const thumbnailUrl =
          snippet.thumbnails?.maxres?.url ||
          snippet.thumbnails?.high?.url ||
          snippet.thumbnails?.medium?.url ||
          snippet.thumbnails?.default?.url;

        const tags = snippet.tags?.slice(0, 10) || [];

        const { error } = await supabase.from("builds").insert({
          title: snippet.title,
          description: snippet.description || null,
          youtube_link: youtubeLink,
          yt_id: video.id,
          yt_published_at: snippet.publishedAt,
          yt_duration: video.contentDetails?.duration || null,
          thumbnail_url: thumbnailUrl || null,
          tags,
          is_public: false,
          categories: [],
          channel_name: snippet.channelTitle || channelName || null,
        });

        if (error) {
          console.error(`Failed to insert video ${video.id}:`, error.message);
        } else {
          synced++;
          existingYtIds.add(video.id);
        }
      }
    } while (nextPageToken);

    return new Response(
      JSON.stringify({
        success: true,
        synced,
        total_checked: totalChecked,
        already_exists: totalChecked - synced,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("sync-youtube error:", error);
    return new Response(
      JSON.stringify({ success: false, error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
