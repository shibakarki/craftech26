import { useEffect, useRef, useState } from 'react';
import { useAdminMode } from '@/contexts/AdminModeContext';
import { loadAdsense } from '@/lib/loadAdsense';
import { AD_CLIENT, isRealSlot } from '@/lib/adSlots';

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

interface AdSlotProps {
  adSlot: string;
  format?: 'auto' | 'horizontal' | 'vertical' | 'rectangle' | 'fluid';
  layoutKey?: string;
  fullWidth?: boolean;
  /** Wrapper classes applied once the ad has filled. */
  className?: string;
  /** Load immediately instead of waiting until the slot nears the viewport. */
  eager?: boolean;
}

/**
 * Single AdSense unit. Renders one persistent <ins> (never display:none, which
 * AdSense refuses to fill), pushes it only once it approaches the viewport,
 * and stays collapsed until AdSense reports it filled. Admins and
 * unconfigured slot IDs render nothing.
 */
const AdSlot = ({ adSlot, format = 'auto', layoutKey, fullWidth = true, className = '', eager = false }: AdSlotProps) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);
  const [filled, setFilled] = useState(false);
  const { isAdmin } = useAdminMode();
  const enabled = !isAdmin && isRealSlot(adSlot);

  useEffect(() => {
    if (!enabled || !wrapRef.current) return;
    const push = () => {
      if (pushed.current) return;
      pushed.current = true;
      loadAdsense().then((ok) => {
        if (!ok || !insRef.current || insRef.current.getAttribute('data-adsbygoogle-status')) return;
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* slot stays collapsed */ }
      });
    };
    if (eager || typeof IntersectionObserver === 'undefined') { push(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { push(); io.disconnect(); }
    }, { rootMargin: '300px 0px' });
    io.observe(wrapRef.current);
    return () => io.disconnect();
  }, [enabled, eager]);

  useEffect(() => {
    if (!enabled || !insRef.current) return;
    const el = insRef.current;
    const check = () => setFilled(el.getAttribute('data-ad-status') === 'filled');
    const mo = new MutationObserver(check);
    mo.observe(el, { attributes: true, attributeFilter: ['data-ad-status'] });
    return () => mo.disconnect();
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={wrapRef}
      className={filled ? `rounded-lg overflow-hidden bg-muted/30 p-2 ${className}` : 'overflow-hidden'}
      style={filled ? undefined : { height: 0 }}
      aria-hidden={!filled}
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CLIENT}
        data-ad-slot={adSlot}
        data-ad-format={format}
        data-ad-layout-key={layoutKey}
        data-full-width-responsive={fullWidth ? 'true' : 'false'}
      />
    </div>
  );
};

export default AdSlot;
