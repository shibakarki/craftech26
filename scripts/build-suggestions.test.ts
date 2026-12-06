import { test, expect } from 'bun:test';
import { createClient } from '@supabase/supabase-js';
import { screenshotRequestSchema, suggestionsSchema, parseLabels } from '../supabase/functions/_shared/build-suggestion-schema';

const image = 'data:image/jpeg;base64,' + btoa('\xff\xd8\xff\xe0screenshot');
test('screenshot suggestions require one to five images', () => {
  expect(screenshotRequestSchema.safeParse({ images: [] }).success).toBe(false);
  expect(screenshotRequestSchema.safeParse({ images: [image] }).success).toBe(true);
  expect(screenshotRequestSchema.safeParse({ images: Array(5).fill(image) }).success).toBe(true);
  expect(screenshotRequestSchema.safeParse({ images: Array(6).fill(image) }).success).toBe(false);
});
test('remote URLs and fake image payloads are rejected before model calls', () => {
  for (const value of ['https://example.com/image.jpg', 'data:image/jpeg;base64,' + btoa('<script>bad</script>'), 'data:image/svg+xml;base64,' + btoa('<svg/>')]) {
    expect(screenshotRequestSchema.safeParse({ images: [value] }).success).toBe(false);
  }
});
test('suggestions contain styles, tags and a short description, not publication instructions', () => {
  const value = { architectural_styles: ['Medieval'], tags: ['castle'], description: 'A stone castle with towers.', note: '' };
  expect(suggestionsSchema.parse(value)).toEqual(value);
  expect(suggestionsSchema.safeParse({ ...value, status: 'approved' }).success).toBe(false);
});
test('short descriptions and small style/tag lists are bounded', () => {
  const value = { architectural_styles: [], tags: [], description: '', note: '' };
  expect(suggestionsSchema.safeParse({ ...value, description: 'a'.repeat(601) }).success).toBe(false);
  expect(suggestionsSchema.safeParse({ ...value, architectural_styles: Array(5).fill('Modern') }).success).toBe(false);
  expect(suggestionsSchema.safeParse({ ...value, tags: Array(11).fill('stone') }).success).toBe(false);
});
test('edited styles and tags normalize duplicate labels but reject oversized labels', () => {
  expect(parseLabels(' Medieval, Castle, Medieval, ', 4)).toEqual(['Medieval', 'Castle']);
  expect(() => parseLabels('a'.repeat(41), 10)).toThrow();
  expect(() => parseLabels('one,two,three,four,five', 4)).toThrow();
});
test('unrelated screenshots can return a clear note without invented details', () => {
  expect(suggestionsSchema.parse({ architectural_styles: [], tags: [], description: '', note: 'Please choose a clearer Minecraft build screenshot.' }).description).toBe('');
});
test('deployed screenshot analysis rejects signed-out requests before spending credits', async () => {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Supabase test configuration is missing');
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await client.functions.invoke('suggest-build', { body: { images: [image] } });
  expect(data).toBeNull();
  expect(error?.context.status).toBe(401);
});