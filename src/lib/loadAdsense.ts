// Lazily inject the AdSense script after first paint so it does not
// block render or inflate LCP. Resolves false even when the request
// 403s, so ad components can degrade gracefully.

let promise: Promise<boolean> | null = null;

const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 1000;

function injectOnce(): Promise<boolean> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-adsense="1"]');
    if (existing) {
      // Already in DOM — assume previous load succeeded (onerror would have removed it).
      resolve(true);
      return;
    }
    const s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.dataset.adsense = "1";
    s.src =
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7687782545042843";
    s.onload = () => resolve(true);
    s.onerror = () => {
      // Remove so the next retry attempt can re-inject.
      s.remove();
      resolve(false);
    };
    document.head.appendChild(s);
  });
}

async function loadWithRetry(): Promise<boolean> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const ok = await injectOnce();
    if (ok) return true;
    if (attempt < MAX_ATTEMPTS - 1) {
      const delay = BASE_DELAY_MS * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  // All attempts failed (403/network block). Hide any rendered ad slots so
  // the layout doesn't show empty reserved boxes.
  if (typeof document !== "undefined") {
    document.querySelectorAll<HTMLElement>("ins.adsbygoogle").forEach((el) => {
      el.style.display = "none";
    });
  }
  return false;
}

export function loadAdsense(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (promise) return promise;
  promise = new Promise<boolean>((resolve) => {
    const schedule = () => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
      const run = () => { loadWithRetry().then(resolve); };
      if (ric) ric(run, { timeout: 3000 });
      else setTimeout(run, 1500);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
  });
  return promise;
}