import { supabase } from "@/integrations/supabase/client";

export function fetchPublicAsset(id: string, client = supabase) {
  return client.from("assets").select("*").eq("id", id).eq("is_public", true).maybeSingle();
}