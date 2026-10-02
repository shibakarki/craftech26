import AdSlot from './AdSlot';
import { AD_SLOTS } from '@/lib/adSlots';

const AdSidebar = ({ adSlot = AD_SLOTS.sidebar, className = '' }: { adSlot?: string; className?: string }) => (
  <AdSlot adSlot={adSlot} format="vertical" fullWidth={false} className={className} />
);

export default AdSidebar;
