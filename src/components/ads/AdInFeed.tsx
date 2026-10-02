import AdSlot from './AdSlot';
import { AD_SLOTS } from '@/lib/adSlots';

const AdInFeed = ({ adSlot = AD_SLOTS.inFeed, adLayoutKey = AD_SLOTS.inFeedLayoutKey, className = '' }: { adSlot?: string; adLayoutKey?: string; className?: string }) => (
  <AdSlot adSlot={adSlot} format="fluid" layoutKey={adLayoutKey || undefined} className={className} />
);

export default AdInFeed;
