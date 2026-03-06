import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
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

    // Get channel ID from request body or use default
    const body = await req.json().catch(() => ({}));
    const channelId = body.channel_id;

    if (!channelId) {
      throw new Error("channel_id is required in the request body");
    }

    // Fetch latest videos from the channel
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=25&order=date&type=video&key=${YOUTUBE_API_KEY}`;
    
    const searchRes = await fetch(searchUrl, {
      headers: { Referer: SUPABASE_URL },
    });

    if (!searchRes.ok) {
      const errText = await searchRes.text();
      throw new Error(`YouTube API search failed: ${searchRes.status} - ${errText}`);
    }

    const searchData = await searchRes.json();
    const videoItems = searchData.items || [];

    if (videoItems.length === 0) {
      return new Response(
        JSON.stringify({ success: true, synced: 0, message: "No videos found" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get video IDs to fetch detailed info
    const videoIds = videoItems.map((v: any) => v.id.videoId).join(",");
    const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${videoIds}&key=${YOUTUBE_API_KEY}`;
    
    const detailsRes = await fetch(detailsUrl, {
      headers: { Referer: SUPABASE_URL },
    });

    if (!detailsRes.ok) {
      throw new Error(`YouTube API details failed: ${detailsRes.status}`);
    }

    const detailsData = await detailsRes.json();
    const videos = detailsData.items || [];

    // Get existing yt_ids to avoid duplicates
    const ytIds = videos.map((v: any) => v.id);
    const { data: existingBuilds } = await supabase
      .from("builds")
      .select("yt_id")
      .in("yt_id", ytIds);

    const existingYtIds = new Set((existingBuilds || []).map((b: any) => b.yt_id));

    // Insert new videos as draft builds
    let synced = 0;
    for (const video of videos) {
      if (existingYtIds.has(video.id)) continue;

      const snippet = video.snippet;
      const youtubeLink = `https://www.youtube.com/watch?v=${video.id}`;
      const thumbnailUrl =
        snippet.thumbnails?.maxres?.url ||
        snippet.thumbnails?.high?.url ||
        snippet.thumbnails?.medium?.url ||
        snippet.thumbnails?.default?.url;

      // Extract tags from YT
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
        is_public: false, // Draft - not visible until admin publishes
        categories: [],
      });

      if (error) {
        console.error(`Failed to insert video ${video.id}:`, error.message);
      } else {
        synced++;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        synced,
        total_checked: videos.length,
        already_exists: videos.length - synced,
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
