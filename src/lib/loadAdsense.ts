// Lazily inject the AdSense script after first paint so it does not
// block render or inflate LCP. Resolves false even when the request
// 403s, so ad components can degrade gracefully.

let promise: Promise<boolean> | null = null;

export function loadAdsense(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (promise) return promise;
  promise = new Promise<boolean>((resolve) => {
    const inject = () => {
      if (document.querySelector('script[data-adsense="1"]')) {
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
        // 403 / network block — swallow and let ad slots stay hidden.
        resolve(false);
      };
      document.head.appendChild(s);
    };
    const schedule = () => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
      if (ric) ric(inject, { timeout: 3000 });
      else setTimeout(inject, 1500);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
  });
  return promise;
}