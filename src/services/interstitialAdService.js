import { Platform } from 'react-native';
import {
  getInterstitialAdUnitId,
  INTERSTITIAL_COOLDOWN_MS,
  LAUNCH_GRACE_PERIOD_MS,
  NAV_THRESHOLD,
  MAX_ADS_PER_SESSION,
  AD_RETRY_DELAY_MS,
} from './adConfig';

/**
 * Singleton service managing Interstitial Ad lifecycle with smart gating.
 *
 * Gating rules (ALL must pass for an ad to show):
 * 1. Platform is Android
 * 2. Ad is loaded
 * 3. Not currently showing another ad
 * 4. Launch grace period has elapsed (60s after session start)
 * 5. Cooldown has elapsed since last interstitial (120s)
 * 6. Navigation threshold met (≥5 screen transitions)
 * 7. Max ads per session not exceeded (3)
 */

let _instance = null;

function createInterstitialAdService() {
  // ─── Guard: Android only ───
  if (Platform.OS !== 'android') {
    return {
      preload: () => {},
      tryShow: () => false,
      recordNavigation: () => {},
      recordAction: () => {},
      destroy: () => {},
    };
  }

  const adUnitId = getInterstitialAdUnitId();
  if (!adUnitId) {
    return {
      preload: () => {},
      tryShow: () => false,
      recordNavigation: () => {},
      recordAction: () => {},
      destroy: () => {},
    };
  }

  // ─── Lazy-load the ads module ───
  let adsModule = null;
  try {
    adsModule = require('react-native-google-mobile-ads');
  } catch (e) {
    if (__DEV__) console.warn('[InterstitialAd] Failed to load ads module:', e);
    return {
      preload: () => {},
      tryShow: () => false,
      recordNavigation: () => {},
      recordAction: () => {},
      destroy: () => {},
    };
  }

  const { InterstitialAd, AdEventType } = adsModule;

  // ─── State ───
  let ad = null;
  let isLoaded = false;
  let isShowing = false;
  let isLoading = false;
  let lastShownTime = 0;
  let sessionAdCount = 0;
  let navigationCount = 0;
  let actionCount = 0;
  const sessionStartTime = Date.now();
  let retryTimer = null;
  let destroyed = false;
  let unsubscribers = [];

  // ─── Helpers ───

  function cleanupListeners() {
    unsubscribers.forEach((unsub) => {
      try { unsub(); } catch (_) {}
    });
    unsubscribers = [];
  }

  function clearRetryTimer() {
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  // ─── Core ───

  function preload() {
    if (destroyed || isLoaded || isLoading || isShowing) return;
    if (sessionAdCount >= MAX_ADS_PER_SESSION) return; // No point preloading

    isLoading = true;
    cleanupListeners();

    try {
      ad = InterstitialAd.createForAdRequest(adUnitId, {
        requestNonPersonalizedAdsOnly: true,
      });
    } catch (e) {
      if (__DEV__) console.warn('[InterstitialAd] createForAdRequest failed:', e);
      isLoading = false;
      return;
    }

    const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      isLoaded = true;
      isLoading = false;
      if (__DEV__) console.log('[InterstitialAd] Loaded');
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, (error) => {
      isLoaded = false;
      isLoading = false;
      if (__DEV__) console.warn('[InterstitialAd] Load failed:', error);

      clearRetryTimer();
      if (!destroyed) {
        retryTimer = setTimeout(() => {
          retryTimer = null;
          preload();
        }, AD_RETRY_DELAY_MS);
      }
    });

    const unsubOpened = ad.addAdEventListener(AdEventType.OPENED, () => {
      isShowing = true;
      if (__DEV__) console.log('[InterstitialAd] Opened');
    });

    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      isShowing = false;
      isLoaded = false;
      if (__DEV__) console.log('[InterstitialAd] Closed — preloading next');

      // Preload the next ad after dismissal
      if (!destroyed) {
        setTimeout(() => {
          if (!destroyed) preload();
        }, 1000);
      }
    });

    unsubscribers = [unsubLoaded, unsubError, unsubOpened, unsubClosed];

    try {
      ad.load();
    } catch (e) {
      isLoading = false;
      if (__DEV__) console.warn('[InterstitialAd] load() threw:', e);
    }
  }

  function recordNavigation() {
    navigationCount += 1;
  }

  function recordAction() {
    actionCount += 1;
    tryShow();
  }

  /**
   * Evaluates all gating rules and shows the interstitial if eligible.
   * Returns true if the ad was shown, false otherwise.
   */
  function tryShow() {
    if (destroyed || !isLoaded || isShowing) {
      if (__DEV__ && !isLoaded && !isLoading) {
        console.log('[InterstitialAd] tryShow — no ad loaded');
      }
      return false;
    }

    const now = Date.now();

    // Gate 1: Launch grace period
    if (now - sessionStartTime < LAUNCH_GRACE_PERIOD_MS) {
      if (__DEV__) console.log('[InterstitialAd] tryShow — launch grace period');
      return false;
    }

    // Gate 2: Cooldown since last show
    if (lastShownTime > 0 && now - lastShownTime < INTERSTITIAL_COOLDOWN_MS) {
      if (__DEV__) console.log('[InterstitialAd] tryShow — cooldown active');
      return false;
    }

    // Gate 3: Navigation threshold
    if (navigationCount < NAV_THRESHOLD) {
      if (__DEV__) console.log(`[InterstitialAd] tryShow — nav count ${navigationCount}/${NAV_THRESHOLD}`);
      return false;
    }

    // Gate 4: Max ads per session
    if (sessionAdCount >= MAX_ADS_PER_SESSION) {
      if (__DEV__) console.log('[InterstitialAd] tryShow — session cap reached');
      return false;
    }

    // All gates passed — show the ad
    try {
      isShowing = true;
      lastShownTime = now;
      sessionAdCount += 1;
      navigationCount = 0; // Reset after showing
      ad.show();
      if (__DEV__) console.log(`[InterstitialAd] Shown (${sessionAdCount}/${MAX_ADS_PER_SESSION} this session)`);
      return true;
    } catch (e) {
      isShowing = false;
      if (__DEV__) console.warn('[InterstitialAd] show() failed:', e);
      isLoaded = false;
      preload();
      return false;
    }
  }

  function destroy() {
    destroyed = true;
    clearRetryTimer();
    cleanupListeners();
    isLoaded = false;
    isLoading = false;
    isShowing = false;
    ad = null;
  }

  return { preload, tryShow, recordNavigation, recordAction, destroy };
}

// ─── Singleton Accessor ───

export function getInterstitialAdService() {
  if (!_instance) {
    _instance = createInterstitialAdService();
  }
  return _instance;
}

export function destroyInterstitialAdService() {
  if (_instance) {
    _instance.destroy();
    _instance = null;
  }
}
