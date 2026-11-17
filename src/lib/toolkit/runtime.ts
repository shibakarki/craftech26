// Runs the MC Toolkit tools (schematic, materials, items, mobs) directly inside the site.
// Markup + scoped CSS are generated from public/mc-toolkit by scripts/mc-toolkit/build-site.mjs;
// the tool scripts run once per visit and their view nodes are moved into whichever page shows them.
import "@/styles/mc-toolkit.generated.css";
import { TOOLKIT_VIEWS } from "./views.generated";
import { loadToolkit } from "@/lib/mcToolkit";

export type ToolkitTool = "schem" | "materials" | "items" | "mobs" | "armor" | "trims";

declare global {
  interface Window {
    MCT_SITE?: boolean;
    Hub?: { show: (name: string, arg?: unknown, opts?: { noHash?: boolean }) => void };
    SchemView?: { openFile: (f: File) => Promise<void>; openUrl: (url: string) => Promise<void> };
  }
}

const BASE = "/mc-toolkit/js";
const SCRIPTS = [
  "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js",
  `${BASE}/hub.js`, `${BASE}/materials.js`, `${BASE}/data/world.js`, `${BASE}/items.js`,
  `${BASE}/data/mob-list.js`, `${BASE}/data/mob-geo.js`, `${BASE}/data/mob-anim.js`, `${BASE}/mobs.js`,
  `${BASE}/schematic.js`, `${BASE}/data/armor-data.js`, `${BASE}/armor.js`, `${BASE}/trims.js`,
];

let parking: HTMLDivElement | null = null;
let ready: Promise<void> | null = null;

function syncToolkitTheme(node?: HTMLElement) {
  const dark = document.documentElement.classList.contains("dark");
  const theme = dark ? "dark" : "light";
  const targets = node ? [node] : Array.from(document.querySelectorAll<HTMLElement>(".mct"));
  for (const target of targets) target.setAttribute("data-theme", theme);
}

function addScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(s);
  });
}

function boot() {
  window.MCT_SITE = true;
  const font = document.createElement("link");
  font.rel = "stylesheet";
  font.href = "https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=VT323&display=swap";
  document.head.appendChild(font);
  // Parked views live off-screen (still in the document so the scripts can find their elements).
  parking = document.createElement("div");
  parking.className = "mct";
  parking.setAttribute("aria-hidden", "true");
  parking.style.cssText = "position:fixed;left:-10000px;top:0;width:1024px;height:768px;overflow:hidden;";
  parking.innerHTML = Object.values(TOOLKIT_VIEWS).join("\n");
  document.body.appendChild(parking);
  // The toast is fixed-position and shared by every tool; keep it visible.
  const toast = parking.querySelector("#sv-toast");
  if (toast) { const holder = document.createElement("div"); holder.className = "mct"; holder.appendChild(toast); document.body.appendChild(holder); }
  syncToolkitTheme();
  const observer = new MutationObserver(() => syncToolkitTheme());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return loadToolkit().then(() => SCRIPTS.reduce((p, src) => p.then(() => addScript(src)), Promise.resolve()));
}

export function loadToolkitRuntime() {
  if (!ready) ready = boot().catch((e) => { ready = null; throw e; });
  return ready;
}

// Moves a tool's view into `host`; returns a function that parks it again.
export async function attachTool(tool: ToolkitTool, host: HTMLElement) {
  await loadToolkitRuntime();
  const node = document.getElementById(`v-${tool}`);
  if (!node || !parking) throw new Error(`Toolkit view ${tool} missing`);
  host.appendChild(node);
  syncToolkitTheme(node);
  node.hidden = false;
  window.Hub?.show(tool, undefined, { noHash: true });
  window.dispatchEvent(new Event("resize"));
  return () => {
    node.hidden = true;
    parking?.appendChild(node);
  };
}
