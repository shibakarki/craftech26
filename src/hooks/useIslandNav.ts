import { useEffect, useRef, useState } from "react";

// Dynamic-island nav: hides on scroll down / inactivity, returns on scroll up or pointer near top.
const HIDE_AFTER_MS = 2300;
const STILL_HIDE_AFTER_MS = 6500;
const TOP_HOT_ZONE_PX = 105;
const SCROLL_THRESHOLD = 5;

export function useIslandNav(locked: boolean) {
  const [hidden, setHidden] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let stillTimer: ReturnType<typeof setTimeout> | undefined;
    let lastY = window.scrollY;
    let pinnedUntil = 0;
    let isHidden = false;

    const busy = () =>
      lockedRef.current ||
      Date.now() < pinnedUntil ||
      !!navRef.current?.matches(":hover, :focus-within");

    const setH = (v: boolean) => { isHidden = v; setHidden(v); };
    const hide = () => { if (!busy() && window.scrollY > 100) setH(true); };
    const show = (pointer = false) => {
      setH(false);
      clearTimeout(hideTimer);
      if (pointer) hideTimer = setTimeout(hide, HIDE_AFTER_MS);
    };
    const resetStill = () => {
      clearTimeout(stillTimer);
      stillTimer = setTimeout(hide, STILL_HIDE_AFTER_MS);
    };

    const onScroll = () => {
      const y = window.scrollY;
      const d = y - lastY;
      if (Math.abs(d) > SCROLL_THRESHOLD) {
        if (d > 0 && y > 100) hide();
        else if (d < 0) show();
        lastY = y;
      }
      if (y <= 100) show();
      resetStill();
    };
    const onMove = (e: MouseEvent) => {
      if (e.clientY <= TOP_HOT_ZONE_PX && isHidden) show(true);
      resetStill();
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current?.contains(e.target as Node)) {
        pinnedUntil = Date.now() + 1800;
        show();
        resetStill();
      }
    };
    const onLeave = () => { if (!isHidden) { hideTimer = setTimeout(hide, HIDE_AFTER_MS); resetStill(); } };
    const onEnter = () => { clearTimeout(hideTimer); clearTimeout(stillTimer); };

    const onFocus = () => { onEnter(); show(); };
    const onBlur = () => resetStill();

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("click", onClick);
    const nav = navRef.current;
    nav?.addEventListener("mouseenter", onEnter);
    nav?.addEventListener("mouseleave", onLeave);
    nav?.addEventListener("focusin", onFocus);
    nav?.addEventListener("focusout", onBlur);
    resetStill();
    return () => {
      clearTimeout(hideTimer); clearTimeout(stillTimer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("click", onClick);
      nav?.removeEventListener("mouseenter", onEnter);
      nav?.removeEventListener("mouseleave", onLeave);
      nav?.removeEventListener("focusin", onFocus);
      nav?.removeEventListener("focusout", onBlur);
    };
  }, []);

  return { hidden: hidden && !locked, navRef };
}
