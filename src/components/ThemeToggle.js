import React, { memo, useCallback, useEffect, useRef } from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  withTiming,
  useSharedValue,
} from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

const shouldLogThemeToggle = typeof __DEV__ !== 'undefined' && __DEV__;

function logThemeToggle(...args) {
  if (shouldLogThemeToggle) {
    console.log('[ThemeToggle]', ...args);
  }
}

export const ThemeToggle = memo(function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  const progress = useSharedValue(isDark ? 1 : 0);
  const targetRef = useRef(isDark ? 1 : 0);
  const pendingTargetRef = useRef(null);
  const isAnimatingRef = useRef(false);
  const pendingTimeoutRef = useRef(null);
  const animationTimeoutRef = useRef(null);
  const renderCountRef = useRef(0);
  const animationStartCountRef = useRef(0);

  renderCountRef.current += 1;
  logThemeToggle('render', renderCountRef.current, { isDark });

  useEffect(() => () => {
    if (pendingTimeoutRef.current) {
      clearTimeout(pendingTimeoutRef.current);
    }
    if (animationTimeoutRef.current) {
      clearTimeout(animationTimeoutRef.current);
    }
  }, []);

  useEffect(() => {
    const nextTarget = isDark ? 1 : 0;

    logThemeToggle('theme state update', {
      isDark,
      currentTarget: targetRef.current,
      nextTarget,
    });

    if (targetRef.current === nextTarget) {
      logThemeToggle('sync ignored: target unchanged', nextTarget);
      pendingTargetRef.current = null;
      if (pendingTimeoutRef.current) {
        clearTimeout(pendingTimeoutRef.current);
        pendingTimeoutRef.current = null;
      }
      return;
    }

    targetRef.current = nextTarget;
    if (pendingTargetRef.current === nextTarget) {
      pendingTargetRef.current = null;
      if (pendingTimeoutRef.current) {
        clearTimeout(pendingTimeoutRef.current);
        pendingTimeoutRef.current = null;
      }
      isAnimatingRef.current = true;
      animationStartCountRef.current += 1;
      logThemeToggle('animation start', animationStartCountRef.current, {
        target: nextTarget,
      });

      cancelAnimation(progress);
      progress.value = withTiming(nextTarget, {
        duration: 160,
      });
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current);
      }
      animationTimeoutRef.current = setTimeout(() => {
        isAnimatingRef.current = false;
        animationTimeoutRef.current = null;
        logThemeToggle('animation complete', { target: nextTarget });
      }, 180);
      return;
    }

    isAnimatingRef.current = false;
    cancelAnimation(progress);
    progress.value = nextTarget;
    logThemeToggle('external sync without animation', { target: nextTarget });
  }, [isDark]);

  const handleToggle = useCallback(() => {
    const nextIsDark = !isDark;
    const nextTarget = nextIsDark ? 1 : 0;

    logThemeToggle('press', { isDark, nextIsDark });
    if (isAnimatingRef.current || pendingTargetRef.current !== null) {
      logThemeToggle('press ignored: transition already active', {
        pendingTarget: pendingTargetRef.current,
        nextTarget,
      });
      return;
    }

    pendingTargetRef.current = nextTarget;
    pendingTimeoutRef.current = setTimeout(() => {
      if (pendingTargetRef.current === nextTarget) {
        pendingTargetRef.current = null;
        logThemeToggle('pending cleared: no theme state update', nextTarget);
      }
    }, 250);
    toggleTheme();
  }, [isDark, toggleTheme]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: progress.value > 0.5 ? '#1A1A2E' : '#E8E6F0',
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: progress.value * 22,
      },
    ],
    backgroundColor: progress.value > 0.5 ? '#7C5CFC' : '#FFB547',
  }));

  return (
    <TouchableOpacity onPress={handleToggle} activeOpacity={0.8}>
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.thumb, thumbStyle]}>
          <Feather
            name={isDark ? 'moon' : 'sun'}
            size={12}
            color="#FFF"
          />
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  track: {
    width: 50,
    height: 28,
    borderRadius: 14,
    padding: 3,
    justifyContent: 'center',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
