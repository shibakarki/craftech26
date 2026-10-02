export const AD_CLIENT = 'ca-pub-7687782545042843';

/**
 * AdSense ad-unit IDs (numeric strings from AdSense → Ads → By ad unit).
 * Empty entries render nothing, so unconfigured placements never show blank boxes.
 */
export const AD_SLOTS = {
  banner: '',
  sidebar: '',
  inFeed: '',
  inFeedLayoutKey: '',
  downloadGate: '',
};

export const isRealSlot = (slot?: string) => !!slot && /^\d+$/.test(slot);
