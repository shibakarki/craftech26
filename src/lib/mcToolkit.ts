// Loads the MC Toolkit icon engine (public/mc-toolkit: catalog + core) once, on demand.
// The toolkit is the source of truth for item/block icons; see public/mc-toolkit/README.md.

export interface ToolkitAsset { id: string; name: string; status: string }
export interface ToolkitMC {
  byKey: Map<string, ToolkitAsset>;
  makeIcon: (asset: ToolkitAsset | undefined, flatOverride?: boolean) => HTMLElement;
}

declare global {
  interface Window { MC?: ToolkitMC; MC_CATALOG?: unknown }
}

const BASE = "/mc-toolkit";
let loading: Promise<ToolkitMC> | null = null;

function addScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

export function loadToolkit(): Promise<ToolkitMC> {
  if (window.MC) return Promise.resolve(window.MC);
  if (!loading) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${BASE}/css/icons.css`;
    document.head.appendChild(link);
    loading = addScript(`${BASE}/js/data/catalog.js`)
      .then(() => addScript(`${BASE}/js/core.js`))
      .then(() => {
        if (!window.MC) throw new Error("MC Toolkit failed to initialise");
        return window.MC;
      })
      .catch((e) => { loading = null; throw e; });
  }
  return loading;
}

export const toolkitKey = (blockId: string) =>
  blockId.replace(/^minecraft:/, "").replace(/\[.*$/, "").trim().toLowerCase();
