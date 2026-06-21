// AlertModal — Premium branded info/error alert
// Replaces simple Alert.alert('Title', 'Message') that only have a dismiss action.
// Single button, centered modal with icon, smooth animations.

import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Optional haptics
let triggerHaptic = () => {};
try {
  const Haptics = require('expo-haptics');
  triggerHaptic = (style) => {
    try {
      Haptics.impactAsync(style || Haptics.ImpactFeedbackStyle.Light);
    } catch (_) {}
  };
} catch (_) {}

const ANIM_DURATION = 250;

// ─── Variant Config ─────────────────────────────────────────────────────────
function getAlertConfig(variant, colors) {
  switch (variant) {
    case 'error':
      return {
        icon: 'alert-circle',
        iconBg: colors.dangerMuted,
        iconColor: colors.danger,
        gradientColors: [colors.danger, colors.dangerDark],
      };
    case 'warning':
      return {
        icon: 'alert-triangle',
        iconBg: colors.warningMuted,
        iconColor: colors.warning,
        gradientColors: [colors.warning, colors.warningDark],
      };
    case 'success':
      return {
        icon: 'check-circle',
        iconBg: colors.mintMuted,
        iconColor: colors.mint,
        gradientColors: [colors.mint, colors.mintDark],
      };
    default:
      return {
        icon: 'info',
        iconBg: colors.accentMuted,
        iconColor: colors.accent,
        gradientColors: [colors.accent, colors.accentDark],
      };
  }
}

/**
 * AlertModal
 *
 * @param {boolean}  visible       — Show/hide
 * @param {function} onClose       — Dismiss callback
 * @param {string}   title         — Alert title
 * @param {string}   description   — Alert body
 * @param {string}   buttonLabel   — Button text (default "OK")
 * @param {string}   variant       — 'info' | 'error' | 'warning' | 'success'
 * @param {string}   icon          — Feather icon name override
 * @param {object}   colors        — Theme colors
 * @param {object}   fonts         — Theme fonts
 */
export function AlertModal({
  visible,
  onClose,
  title = 'Alert',
  description = '',
  buttonLabel = 'OK',
  variant = 'info',
  icon: iconOverride,
  colors,
  fonts,
}) {
  const config = getAlertConfig(variant, colors);
  const displayIcon = iconOverride || config.icon;

  // ─── Animation values ───
  const backdropOpacity = useSharedValue(0);
  const modalScale = useSharedValue(0.92);
  const modalOpacity = useSharedValue(0);
  const btnScale = useSharedValue(1);
  const isClosing = useRef(false);

  useEffect(() => {
    if (visible) {
      isClosing.current = false;
      backdropOpacity.value = withTiming(1, { duration: ANIM_DURATION, easing: Easing.out(Easing.quad) });
      modalScale.value = withTiming(1, { duration: ANIM_DURATION, easing: Easing.out(Easing.back(1.5)) });
      modalOpacity.value = withTiming(1, { duration: ANIM_DURATION - 50, easing: Easing.out(Easing.quad) });
    }
  }, [visible]);

  const animateClose = useCallback((callback) => {
    if (isClosing.current) return;
    isClosing.current = true;
    backdropOpacity.value = withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) });
    modalScale.value = withTiming(0.92, { duration: 180, easing: Easing.in(Easing.quad) });
    modalOpacity.value = withTiming(0, { duration: 150, easing: Easing.in(Easing.quad) }, () => {
      runOnJS(callback)();
    });
  }, []);

  const handleDismiss = useCallback(() => {
    triggerHaptic();
    animateClose(() => onClose?.());
  }, [onClose, animateClose]);

  // ─── Animated styles ───
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const modalStyle = useAnimatedStyle(() => ({
    opacity: modalOpacity.value,
    transform: [{ scale: modalScale.value }],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={handleDismiss}
    >
      <View style={styles.container}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleDismiss} />
        </Animated.View>

        {/* Modal card */}
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.cardBorder,
              ...Platform.select({
                ios: {
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 16 },
                  shadowOpacity: 0.3,
                  shadowRadius: 32,
                },
                android: { elevation: 24 },
              }),
            },
            modalStyle,
          ]}
        >
          {/* Icon */}
          <View style={[styles.iconContainer, { backgroundColor: config.iconBg }]}>
            <Feather name={displayIcon} size={28} color={config.iconColor} />
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: colors.text, fontFamily: fonts.heading.semiBold }]}>
            {title}
          </Text>

          {/* Description */}
          {!!description && (
            <Text style={[styles.description, { color: colors.textSecondary, fontFamily: fonts.body.regular }]}>
              {description}
            </Text>
          )}

          {/* Dismiss Button */}
          <Animated.View style={[styles.buttonFull, buttonStyle]}>
            <Pressable
              onPress={handleDismiss}
              onPressIn={() => {
                btnScale.value = withTiming(0.96, { duration: 80 });
              }}
              onPressOut={() => {
                btnScale.value = withTiming(1, { duration: 120 });
              }}
              style={styles.buttonPressable}
            >
              <LinearGradient
                colors={config.gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.buttonGradient}
              >
                <Text style={[styles.buttonText, { fontFamily: fonts.body.semiBold }]}>
                  {buttonLabel}
                </Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 4,
    paddingHorizontal: 8,
  },
  buttonFull: {
    width: '100%',
    marginTop: 20,
  },
  buttonPressable: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  buttonGradient: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
