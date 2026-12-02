export function assetStoragePath(fileUrl: string, projectUrl: string): string | null {
  try {
    const url = new URL(fileUrl);
    const base = new URL(projectUrl);
    const prefix = "/storage/v1/object/public/schematic-files/";
    if (url.origin !== base.origin || !url.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    if (!path || path.split("/").some((part) => part === "." || part === "..")) return null;
    return path;
  } catch { return null; }
}

export function validAssetId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}