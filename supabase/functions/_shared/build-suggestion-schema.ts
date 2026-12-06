import { z } from 'zod';

export const MAX_SCREENSHOTS = 5;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const label = z.string().trim().min(1).max(40);
export const suggestionsSchema = z.object({
  architectural_styles: z.array(label).max(4),
  tags: z.array(label).max(10),
  description: z.string().trim().max(600),
  note: z.string().trim().max(240),
}).strict();
export type BuildSuggestions = z.infer<typeof suggestionsSchema>;

function hasImageSignature(value: string): boolean {
  try {
    const [header, encoded] = value.split(',');
    const bytes = atob(encoded);
    if (header === 'data:image/jpeg;base64') return bytes.startsWith('\xff\xd8\xff');
    if (header === 'data:image/png;base64') return bytes.startsWith('\x89PNG\r\n\x1a\n');
    return header === 'data:image/webp;base64' && bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP';
  } catch { return false; }
}
export const screenshotRequestSchema = z.object({
  images: z.array(z.string().max(2_000_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
    .refine(hasImageSignature, 'Invalid screenshot image')).min(1).max(MAX_SCREENSHOTS),
}).strict();

export function parseLabels(value: string, maximum: number): string[] {
  const labels = [...new Set(value.split(',').map(s => s.trim()).filter(Boolean))];
  return z.array(label).max(maximum).parse(labels);
}