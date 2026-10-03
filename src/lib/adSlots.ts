export const AD_CLIENT = 'ca-pub-7687782545042843';

/**
 * AdSense ad-unit IDs (numeric strings from AdSense → Ads → By ad unit).
 * Empty entries render nothing, so unconfigured placements never show blank boxes.
 */
export const AD_SLOTS = {
  banner: '7521950069',
  sidebar: '7199439878',
  inFeed: '4517261206',
  inFeedLayoutKey: '-6p+cu+2g-1u+65',
  inFeedMobile: '1376267559',
  inFeedMobileLayoutKey: '-fb+5w+4e-db+86',
  downloadGate: '8970763100',
};

export const isRealSlot = (slot?: string) => !!slot && /^\d+$/.test(slot);
