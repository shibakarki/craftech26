import { useCallback, useEffect, type RefObject } from "react";
import { useTheme } from "next-themes";

const TOKENS = ["background", "card", "muted", "border", "foreground", "muted-foreground", "primary", "primary-foreground"];

// Sends the site's resolved color tokens into an embedded MC Toolkit iframe (see public/mc-toolkit/js/embed-theme.js).
export function useToolkitTheme(frameRef: RefObject<HTMLIFrameElement>) {
  const { resolvedTheme } = useTheme();
  const send = useCallback(() => {
    const cs = getComputedStyle(document.documentElement);
    const tokens = Object.fromEntries(TOKENS.map((t) => [t, cs.getPropertyValue(`--${t}`).trim()]));
    frameRef.current?.contentWindow?.postMessage(
      { type: "mc-toolkit:theme", tokens, dark: document.documentElement.classList.contains("dark") },
      window.location.origin,
    );
  }, [frameRef]);

  useEffect(() => { const id = setTimeout(send, 50); return () => clearTimeout(id); }, [resolvedTheme, send]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && ["mc-toolkit:ready", "mc-toolkit:loaded"].includes(e.data?.type)) send();
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [send]);
  return send;
}
