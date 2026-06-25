import React, { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import { AppState, Platform } from 'react-native';
import { useAuth } from './AuthContext';
import { getAppOpenAdService, destroyAppOpenAdService } from '../services/appOpenAdService';
import { getInterstitialAdService, destroyInterstitialAdService } from '../services/interstitialAdService';
import { BACKGROUND_IDLE_THRESHOLD_MS } from '../services/adConfig';

/**
 * AdContext provides ad-related functions to the component tree.
 *
 * Handles:
 * - Cold-start App Open Ad (shown once when user is authenticated)
 * - Background-return App Open Ad (shown when idle > 5 minutes)
 * - Interstitial navigation tracking and trigger functions
 * - Lifecycle cleanup
 */

const AdContext = createContext(undefined);

// Noop context value for when ads are disabled (e.g., unauthenticated)
const NOOP_ADS = Object.freeze({
  recordNavigation: () => {},
  recordAction: () => {},
});

export function AdProvider({ children }) {
  const { user, isLoading: isAuthLoading, isPasswordRecovery } = useAuth();
  const backgroundTimestampRef = useRef(null);
  const coldStartShownRef = useRef(false);
  const servicesInitializedRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  // Only activate ads for authenticated, non-recovery users on Android
  const shouldActivate =
    Platform.OS === 'android' &&
    !isAuthLoading &&
    !!user &&
    !isPasswordRecovery;

  // ─── Initialize / tear down services when activation state changes ───
  useEffect(() => {
    if (!shouldActivate) {
      // If services were initialized but user signed out, clean up
      if (servicesInitializedRef.current) {
        destroyAppOpenAdService();
        destroyInterstitialAdService();
        servicesInitializedRef.current = false;
        coldStartShownRef.current = false;
      }
      return;
    }

    // Initialize services
    const appOpenService = getAppOpenAdService();
    const interstitialService = getInterstitialAdService();
    servicesInitializedRef.current = true;

    // Preload both ad types
    appOpenService.preload();
    interstitialService.preload();

    // ─── Cold-start App Open Ad ───
    // Show once after initial authentication, with a brief delay
    // to let the splash screen and UI fully settle.
    if (!coldStartShownRef.current) {
      coldStartShownRef.current = true;
      const coldStartTimer = setTimeout(() => {
        appOpenService.show();
      }, 1500); // 1.5s delay for splash to fully clear

      return () => {
        clearTimeout(coldStartTimer);
      };
    }
  }, [shouldActivate]);

  // ─── AppState listener for background/foreground transitions ───
  useEffect(() => {
    if (!shouldActivate) return;

    const handleAppStateChange = (nextAppState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextAppState;

      // App going to background
      if (prevState === 'active' && nextAppState.match(/inactive|background/)) {
        backgroundTimestampRef.current = Date.now();
        return;
      }

      // App returning to foreground
      if (prevState.match(/inactive|background/) && nextAppState === 'active') {
        const bgTimestamp = backgroundTimestampRef.current;
        backgroundTimestampRef.current = null;

        if (bgTimestamp) {
          const idleDuration = Date.now() - bgTimestamp;
          if (idleDuration >= BACKGROUND_IDLE_THRESHOLD_MS) {
            // Show App Open Ad after significant idle
            const appOpenService = getAppOpenAdService();
            appOpenService.show();
          }
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [shouldActivate]);

  // ─── Cleanup on unmount ───
  useEffect(() => {
    return () => {
      destroyAppOpenAdService();
      destroyInterstitialAdService();
      servicesInitializedRef.current = false;
    };
  }, []);

  // ─── Context value ───
  const recordNavigation = useCallback(() => {
    if (servicesInitializedRef.current) {
      getInterstitialAdService().recordNavigation();
    }
  }, []);

  const recordAction = useCallback(() => {
    if (servicesInitializedRef.current) {
      getInterstitialAdService().recordAction();
    }
  }, []);

  const contextValue = shouldActivate
    ? { recordNavigation, recordAction }
    : NOOP_ADS;

  return (
    <AdContext.Provider value={contextValue}>
      {children}
    </AdContext.Provider>
  );
}

export function useAds() {
  const context = useContext(AdContext);
  if (!context) {
    throw new Error('useAds must be used within AdProvider');
  }
  return context;
}
