import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { GatewayError } from 'npm:@lovable.dev/ai-gateway@0.1.22';
import { analyzeBuild } from './analyze.ts';
import { screenshotRequestSchema } from '../_shared/build-suggestion-schema.ts';

const json = (status: number, error: string) => new Response(JSON.stringify({ error }), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json(405, 'Use a screenshot suggestion request.');
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!url || !key) return json(503, 'Suggestions are temporarily unavailable.');
  if (!token) return json(401, 'Sign in to suggest build details.');
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return json(401, 'Sign in to suggest build details.');

  // Read a bounded body; never fetch a caller-provided URL or publish screenshots for analysis.
  const reader = request.body?.getReader();
  if (!reader) return json(400, 'Choose at least one screenshot.');
  const decoder = new TextDecoder();
  let body = '', bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 10_100_000) { await reader.cancel(); return json(413, 'Screenshots are too large.'); }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
  } catch { return json(400, 'Could not read screenshots.'); }
  let input;
  try { input = screenshotRequestSchema.safeParse(JSON.parse(body)); }
  catch { return json(400, 'Choose valid JPEG, PNG, or WebP screenshots.'); }
  if (!input.success) return json(400, 'Choose 1–5 valid JPEG, PNG, or WebP screenshots.');
  const images = input.data.images;
  const encoder = new TextEncoder();
  let connected = true;
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: unknown) => {
        if (!connected) return;
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)); }
        catch { connected = false; }
      };
      emit({ type: 'status', message: 'Studying your screenshots…' });
      try {
        const result = await analyzeBuild(images);
        emit({ type: 'result', suggestions: result });
      } catch (failure) {
        const code = failure instanceof GatewayError ? failure.code : 'invalid_response';
        console.error('Build suggestions failed', code);
        const message = code === 'payment_required' ? 'AI suggestions need workspace credits. You can still submit manually.'
          : code === 'rate_limited' ? 'AI suggestions are busy. Try again later or submit manually.'
          : 'Suggestions could not be completed. Your screenshots and details are still here.';
        emit({ type: 'error', message });
      } finally {
        if (connected) controller.close();
      }
    },
    cancel() { connected = false; },
  });
  return new Response(stream, { headers: { ...corsHeaders, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
});