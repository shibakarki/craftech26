import AdSlot from './AdSlot';
import { AD_SLOTS } from '@/lib/adSlots';

interface AdBannerProps {
  adSlot?: string;
  adFormat?: 'auto' | 'horizontal' | 'vertical' | 'rectangle';
  fullWidth?: boolean;
  className?: string;
}

const AdBanner = ({ adSlot = AD_SLOTS.banner, adFormat = 'auto', fullWidth = true, className = 'mb-8' }: AdBannerProps) => (
  <AdSlot adSlot={adSlot} format={adFormat} fullWidth={fullWidth} className={className} />
);

export default AdBanner;
