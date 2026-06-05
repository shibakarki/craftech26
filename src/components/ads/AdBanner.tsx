import { useEffect, useRef, useState } from 'react';
import { useAdminMode } from '@/contexts/AdminModeContext';
import { loadAdsense } from '@/lib/loadAdsense';

interface AdBannerProps {
  adSlot: string;
  adFormat?: 'auto' | 'horizontal' | 'vertical' | 'rectangle';
  fullWidth?: boolean;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

const AdBanner = ({ adSlot, adFormat = 'auto', fullWidth = true, className = '' }: AdBannerProps) => {
  const adRef = useRef<HTMLModElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const { isAdmin } = useAdminMode();

  useEffect(() => {
    if (isAdmin) return;
    let cancelled = false;
    loadAdsense().then((ok) => {
      if (cancelled || !ok) return;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        /* swallow — slot stays hidden */
      }
    });
    return () => { cancelled = true; };
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin || !adRef.current) return;
    
    const checkAdStatus = () => {
      const status = adRef.current?.getAttribute('data-ad-status');
      if (status === 'filled') setIsLoaded(true);
      else if (status === 'unfilled') setIsLoaded(false);
    };

    const timer = setTimeout(checkAdStatus, 1500);
    const observer = new MutationObserver(checkAdStatus);
    observer.observe(adRef.current, { attributes: true, attributeFilter: ['data-ad-status'] });
    
    return () => { clearTimeout(timer); observer.disconnect(); };
  }, [isAdmin]);

  if (isAdmin) return null;

  if (!isLoaded) {
    return (
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'none' }}
        data-ad-client="ca-pub-7687782545042843"
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-full-width-responsive={fullWidth ? 'true' : 'false'}
      />
    );
  }

  return (
    <div className={`mb-8 rounded-lg overflow-hidden bg-muted/30 p-2 ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-7687782545042843"
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-full-width-responsive={fullWidth ? 'true' : 'false'}
      />
    </div>
  );
};

export default AdBanner;
