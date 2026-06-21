import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { AD_BANNER_HEIGHT } from '../theme/spacing';

const ANDROID_TEST_BANNER_AD_UNIT_ID = 'ca-app-pub-3940256099942544/6300978111';
const ANDROID_PRODUCTION_BANNER_AD_UNIT_ID = 'ca-app-pub-7377460650757160/9194867309';
const AD_RELOAD_DELAY_MS = 30000;

type GoogleMobileAdsModule = typeof import('react-native-google-mobile-ads');

export function BannerAd() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const bannerRef = useRef<React.ComponentRef<GoogleMobileAdsModule['BannerAd']> | null>(null);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [adsModule, setAdsModule] = useState<GoogleMobileAdsModule | null>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [renderKey, setRenderKey] = useState(0);
  const [loadedAdKey, setLoadedAdKey] = useState<string | null>(null);

  const horizontalPadding = useMemo(
    () => ({
      paddingLeft: Math.max(16, insets.left + 16),
      paddingRight: Math.max(16, insets.right + 16),
    }),
    [insets.left, insets.right]
  );

  const adWidth = useMemo(() => {
    if (availableWidth > 0) return Math.floor(availableWidth);

    return Math.max(
      0,
      Math.floor(windowWidth - horizontalPadding.paddingLeft - horizontalPadding.paddingRight)
    );
  }, [availableWidth, horizontalPadding.paddingLeft, horizontalPadding.paddingRight, windowWidth]);

  const clearReloadTimer = useCallback(() => {
    if (reloadTimerRef.current) {
      clearTimeout(reloadTimerRef.current);
      reloadTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    try {
      setAdsModule(require('react-native-google-mobile-ads'));
    } catch (error) {
      setAdsModule(null);
    }
  }, []);

  useEffect(() => clearReloadTimer, [clearReloadTimer]);

  const currentAdKey = `${renderKey}-${adWidth}`;
  const isAdLoaded = loadedAdKey === currentAdKey;

  const handleAdLoaded = useCallback(() => {
    clearReloadTimer();
    setLoadedAdKey(currentAdKey);
  }, [clearReloadTimer, currentAdKey]);

  const handleAdFailedToLoad = useCallback(() => {
    clearReloadTimer();
    setLoadedAdKey(null);

    reloadTimerRef.current = setTimeout(() => {
      try {
        bannerRef.current?.load();
      } catch (error) {
        setRenderKey(currentKey => currentKey + 1);
      }
    }, AD_RELOAD_DELAY_MS);
  }, [clearReloadTimer]);

  const NativeBannerAd = adsModule?.BannerAd;
  const nativeBannerSize = adsModule?.BannerAdSize.ANCHORED_ADAPTIVE_BANNER;
  const bannerAdUnitId = __DEV__
    ? ANDROID_TEST_BANNER_AD_UNIT_ID
    : ANDROID_PRODUCTION_BANNER_AD_UNIT_ID;

  return (
    <View
      style={[
        styles.container,
        isAdLoaded ? styles.visibleContainer : styles.hiddenContainer,
        horizontalPadding,
        { backgroundColor: colors.card, borderTopColor: colors.divider },
      ]}
    >
      <View
        style={styles.adSlot}
        onLayout={({ nativeEvent }) => {
          setAvailableWidth(nativeEvent.layout.width);
        }}
      >
        {NativeBannerAd && nativeBannerSize && adWidth > 0 && (
          <NativeBannerAd
            key={`${renderKey}-${adWidth}`}
            ref={bannerRef}
            unitId={bannerAdUnitId}
            size={nativeBannerSize}
            width={adWidth}
            requestOptions={{
              requestNonPersonalizedAdsOnly: true,
            }}
            onAdLoaded={handleAdLoaded}
            onAdFailedToLoad={handleAdFailedToLoad}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  visibleContainer: {
    height: AD_BANNER_HEIGHT,
    borderTopWidth: 1,
  },
  hiddenContainer: {
    height: 0,
    borderTopWidth: 0,
  },
  adSlot: {
    width: '100%',
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
