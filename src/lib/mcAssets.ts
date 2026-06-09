// Minecraft asset CDN helpers (shibakarki/mc-assets @index branch).
export const MC_ASSETS_BASE =
  "https://cdn.jsdelivr.net/gh/shibakarki/mc-assets@index";

export const mcItemTexture = (name: string): string =>
  `${MC_ASSETS_BASE}/items/${stripNs(name)}.png`;

export const mcBlockTexture = (name: string): string =>
  `${MC_ASSETS_BASE}/blocks/${stripNs(name)}.png`;

function stripNs(id: string): string {
  return id.replace(/^minecraft:/, "").replace(/\[.*$/, "").toLowerCase();
}