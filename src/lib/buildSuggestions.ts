import { supabase } from '@/integrations/supabase/client';
import { suggestionsSchema, MAX_UPLOAD_BYTES, IMAGE_TYPES, type BuildSuggestions } from '../../supabase/functions/_shared/build-suggestion-schema';
export { parseLabels, MAX_UPLOAD_BYTES, IMAGE_TYPES, MAX_SCREENSHOTS, type BuildSuggestions } from '../../supabase/functions/_shared/build-suggestion-schema';

export async function prepareScreenshot(file: File): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) throw new Error('Use JPEG, PNG, or WebP images up to 10 MB each.');
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not prepare this screenshot.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/jpeg', 0.85);
    if (image.length > 2_000_000) throw new Error('Choose a smaller screenshot.');
    return image;
  } finally { bitmap.close(); }
}

export async function requestBuildSuggestions(files: File[]): Promise<BuildSuggestions> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in again to suggest build details.');
  const images = await Promise.all(files.map(prepareScreenshot));
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/suggest-build`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ images }),
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    throw new Error(failure?.error || 'Suggestions are unavailable. Your details have been kept.');
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Suggestions are unavailable.');
  const decoder = new TextDecoder();
  let buffer = '', result: BuildSuggestions | undefined, failure: string | undefined;
  while (true) {
    const { value, done } = await reader.read();
    buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf('\n\n');
    while (boundary >= 0) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const line = frame.split('\n').find(s => s.startsWith('data: '));
      if (line) {
        const event = JSON.parse(line.slice(6));
        if (event.type === 'result') result = suggestionsSchema.parse(event.suggestions);
        if (event.type === 'error') failure = event.message;
      }
      boundary = buffer.indexOf('\n\n');
    }
    if (done) break;
  }
  if (failure) throw new Error(failure);
  if (!result) throw new Error('Suggestions could not be completed. Please try again.');
  return result;
}