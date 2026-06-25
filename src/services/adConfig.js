import { Platform } from 'react-native';

// ─── Google AdMob Test Ad Unit IDs ───
// https://developers.google.com/admob/android/test-ads
const TEST_APP_OPEN_AD_UNIT_ID = 'ca-app-pub-3940256099942544/9257395921';
const TEST_INTERSTITIAL_AD_UNIT_ID = 'ca-app-pub-3940256099942544/1033173712';

// ─── Production Ad Unit IDs ───
// Replace these with your actual AdMob ad unit IDs
const PRODUCTION_APP_OPEN_AD_UNIT_ID = 'ca-app-pub-7377460650757160/1847428548';
const PRODUCTION_INTERSTITIAL_AD_UNIT_ID = 'ca-app-pub-7377460650757160/6908183530';

// ─── Helpers ───

export function getAppOpenAdUnitId() {
  if (Platform.OS !== 'android') return null;
  return __DEV__ ? TEST_APP_OPEN_AD_UNIT_ID : PRODUCTION_APP_OPEN_AD_UNIT_ID;
}

export function getInterstitialAdUnitId() {
  if (Platform.OS !== 'android') return null;
  return __DEV__ ? TEST_INTERSTITIAL_AD_UNIT_ID : PRODUCTION_INTERSTITIAL_AD_UNIT_ID;
}

// ─── Timing Constants ───

/** How long the app must be backgrounded before showing an App Open Ad on return (ms). */
export const BACKGROUND_IDLE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

/** Minimum time between interstitial ads (ms). */
export const INTERSTITIAL_COOLDOWN_MS = 120 * 1000; // 2 minutes

/** Grace period after app launch before any interstitial can show (ms). */
export const LAUNCH_GRACE_PERIOD_MS = 60 * 1000; // 1 minute

/** Google recommends not showing App Open Ads older than 4 hours. */
export const AD_EXPIRY_MS = 4 * 60 * 60 * 1000; // 4 hours

/** Delay before retrying a failed ad load (ms). */
export const AD_RETRY_DELAY_MS = 30 * 1000; // 30 seconds

// ─── Threshold Constants ───

/** Number of screen transitions required before an interstitial is eligible. */
export const NAV_THRESHOLD = 5;

/** Maximum interstitial ads shown per app session. */
export const MAX_ADS_PER_SESSION = 3;
