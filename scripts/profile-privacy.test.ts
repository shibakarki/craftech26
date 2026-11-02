import { test, expect } from 'bun:test';
import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Supabase test configuration is missing');
const client = createClient(url, key, { auth: { persistSession: false } });

test('anonymous visitors cannot enumerate full profiles', async () => {
  const { data, error } = await client.from('profiles').select('*');
  expect(error).toBeNull();
  expect(data).toEqual([]);
});

test('author names remain visible on existing approved builds', async () => {
  const { data, error } = await client.from('community_submissions_public').select('id,username').limit(10);
  expect(error).toBeNull();
  expect(data?.length).toBeGreaterThan(0);
  for (const row of data ?? []) expect(row.username?.length).toBeGreaterThan(0);
});

test('public attribution lookup denies unknown content', async () => {
  const { data, error } = await client.rpc('public_content_author_name', {
    _kind: 'submission', _content_id: '00000000-0000-0000-0000-000000000000',
  });
  expect(error).toBeNull();
  expect(data).toBeNull();
});

test('community totals remain available without profile records', async () => {
  const { data, error } = await client.rpc('community_member_count');
  expect(error).toBeNull();
  expect(typeof data).toBe('number');
  expect(data).toBeGreaterThan(0);
});