import { Platform } from 'react-native';
import { getAppOpenAdUnitId, AD_EXPIRY_MS, AD_RETRY_DELAY_MS } from './adConfig';

/**
 * Singleton service managing the Google App Open Ad lifecycle.
 *
 * Responsibilities:
 * - Preload an App Open Ad with duplicate-load prevention
 * - Show the ad if loaded, not expired, and not already showing
 * - Automatically preload the next ad after dismissal
 * - Handle load failures with a single retry after a delay
 * - Clean up all listeners and references on destroy
 */

let _instance = null;

function createAppOpenAdService() {
  // ─── Guard: Android only ───
  if (Platform.OS !== 'android') {
    return {
      preload: () => {},
      show: () => Promise.resolve(false),
      destroy: () => {},
    };
  }

  const adUnitId = getAppOpenAdUnitId();
  if (!adUnitId) {
    return {
      preload: () => {},
      show: () => Promise.resolve(false),
      destroy: () => {},
    };
  }

  // ─── Lazy-load the ads module (same pattern as BannerAd.tsx) ───
  let adsModule = null;
  try {
    adsModule = require('react-native-google-mobile-ads');
  } catch (e) {
    if (__DEV__) console.warn('[AppOpenAd] Failed to load ads module:', e);
    return {
      preload: () => {},
      show: () => Promise.resolve(false),
      destroy: () => {},
    };
  }

  const { AppOpenAd, AdEventType } = adsModule;

  // ─── State ───
  let ad = null;
  let isLoaded = false;
  let isShowing = false;
  let isLoading = false;
  let loadTime = 0;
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

  function isExpired() {
    if (loadTime === 0) return true;
    return Date.now() - loadTime >= AD_EXPIRY_MS;
  }

  // ─── Core ───

  function preload() {
    if (destroyed || isLoaded || isLoading || isShowing) return;

    isLoading = true;
    cleanupListeners();

    try {
      ad = AppOpenAd.createForAdRequest(adUnitId, {
        requestNonPersonalizedAdsOnly: true,
      });
    } catch (e) {
      if (__DEV__) console.warn('[AppOpenAd] createForAdRequest failed:', e);
      isLoading = false;
      return;
    }

    const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      isLoaded = true;
      isLoading = false;
      loadTime = Date.now();
      if (__DEV__) console.log('[AppOpenAd] Loaded');
    });

    const unsubError = ad.addAdEventListener(AdEventType.ERROR, (error) => {
      isLoaded = false;
      isLoading = false;
      if (__DEV__) console.warn('[AppOpenAd] Load failed:', error);

      // Single retry after delay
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
      if (__DEV__) console.log('[AppOpenAd] Opened');
    });

    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      isShowing = false;
      isLoaded = false;
      loadTime = 0;
      if (__DEV__) console.log('[AppOpenAd] Closed — preloading next');

      // Preload the next ad after dismissal
      if (!destroyed) {
        // Brief delay to avoid loading while the ad surface is still closing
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
      if (__DEV__) console.warn('[AppOpenAd] load() threw:', e);
    }
  }

  async function show() {
    if (destroyed || !isLoaded || isShowing || isExpired()) {
      if (isExpired() && isLoaded) {
        // Ad expired — discard and preload fresh
        isLoaded = false;
        loadTime = 0;
        if (__DEV__) console.log('[AppOpenAd] Expired — discarding');
        preload();
      }
      return false;
    }

    try {
      isShowing = true;
      await ad.show();
      return true;
    } catch (e) {
      isShowing = false;
      if (__DEV__) console.warn('[AppOpenAd] show() failed:', e);
      // Attempt to preload a fresh ad
      isLoaded = false;
      loadTime = 0;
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
    loadTime = 0;
    ad = null;
  }

  return { preload, show, destroy };
}

// ─── Singleton Accessor ───

export function getAppOpenAdService() {
  if (!_instance) {
    _instance = createAppOpenAdService();
  }
  return _instance;
}

export function destroyAppOpenAdService() {
  if (_instance) {
    _instance.destroy();
    _instance = null;
  }
}
