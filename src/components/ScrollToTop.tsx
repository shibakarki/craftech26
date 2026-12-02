import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const positions = new Map<string, number>();

/** Route motion, accessible focus, and history-aware scroll without remounting tools. */
const ScrollToTop = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(location.pathname);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const original = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = original; };
  }, []);

  useEffect(() => {
    const changedPage = previousPath.current !== location.pathname;
    previousPath.current = location.pathname;
    const savedY = positions.get(location.key) ?? 0;
    let lastY = savedY;
    let focused = false;
    let restoring = navigationType === "POP" && savedY > 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intersections = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        if (!reduced) entry.target.classList.add("section-arrive");
        intersections.unobserve(entry.target);
      });
    }, { threshold: 0.08 });
    const observed = new WeakSet<Element>();
    const update = () => {
      const heading = document.querySelector<HTMLElement>("h1");
      const main = document.querySelector<HTMLElement>("main") ?? heading?.parentElement;
      if (heading && !focused) {
        focused = true;
        setAnnouncement(heading.textContent ?? "");
        if (changedPage && navigationType !== "POP" && !location.hash) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
          if (main && !reduced) main.classList.add("page-arrive");
        }
      }
      document.querySelectorAll("section").forEach(section => {
        if (!observed.has(section)) { observed.add(section); intersections.observe(section); }
      });
      if (restoring) {
        window.scrollTo({ top: savedY, behavior: "instant" });
        if (document.documentElement.scrollHeight - window.innerHeight >= savedY) restoring = false;
      }
      if (location.hash) {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        target?.scrollIntoView({ behavior: "instant" });
      }
    };
    if (!restoring && changedPage && !location.hash) window.scrollTo({ top: 0, behavior: "instant" });
    const mutation = new MutationObserver(update);
    mutation.observe(document.getElementById("root") ?? document.body, { childList: true, subtree: true });
    const resize = new ResizeObserver(() => { if (restoring) update(); });
    resize.observe(document.body);
    const stopRestore = () => { restoring = false; };
    const onScroll = () => { lastY = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", stopRestore, { passive: true });
    window.addEventListener("touchstart", stopRestore, { passive: true });
    const timeout = window.setTimeout(stopRestore, 5000);
    update();
    return () => {
      positions.set(location.key, lastY);
      mutation.disconnect(); resize.disconnect(); intersections.disconnect();
      window.clearTimeout(timeout);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", stopRestore);
      window.removeEventListener("touchstart", stopRestore);
    };
  }, [location.key, location.pathname, location.hash, navigationType]);

  return <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</div>;
};
export default ScrollToTop;
