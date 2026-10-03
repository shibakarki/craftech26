import AdSlot from './AdSlot';
import { AD_SLOTS } from '@/lib/adSlots';
import { useIsMobile } from '@/hooks/use-mobile';

/**
 * In-feed fluid ad. Pairs each viewport size with its own ad unit and
 * layout key: the desktop in-feed unit on desktop and the manual mobile
 * in-feed unit under 768px.
 */
const AdInFeed = ({ adSlot, adLayoutKey, className = '' }: { adSlot?: string; adLayoutKey?: string; className?: string }) => {
  const isMobile = useIsMobile();
  const slot = adSlot || (isMobile ? AD_SLOTS.inFeedMobile : AD_SLOTS.inFeed);
  const layoutKey = adLayoutKey || (isMobile ? AD_SLOTS.inFeedMobileLayoutKey : AD_SLOTS.inFeedLayoutKey);

  return (
    <AdSlot
      key={slot}
      adSlot={slot}
      format="fluid"
      layoutKey={layoutKey || undefined}
      className={className}
    />
  );
};

export default AdInFeed;
