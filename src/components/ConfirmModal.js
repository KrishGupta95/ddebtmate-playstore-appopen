// ConfirmModal — Premium branded confirmation dialog
// Replaces all native Alert.alert() confirmation popups throughout the app.
// Supports variants: 'default' | 'danger' | 'success'
// Includes: icon, title, description, gradient primary button, outlined cancel,
// smooth fade + scale animation, haptic feedback, backdrop dim overlay.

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
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// Optional haptics — safe no-op if not installed
let triggerHaptic = () => {};
try {
  const Haptics = require('expo-haptics');
  triggerHaptic = (style) => {
    try {
      Haptics.impactAsync(style || Haptics.ImpactFeedbackStyle.Medium);
    } catch (_) {}
  };
} catch (_) {}

const ANIM_DURATION = 250;

// ─── Variant Config ─────────────────────────────────────────────────────────
function getVariantConfig(variant, colors) {
  switch (variant) {
    case 'danger':
      return {
        icon: 'alert-triangle',
        iconBg: colors.dangerMuted,
        iconColor: colors.danger,
        gradientColors: [colors.danger, colors.dangerDark],
        confirmText: 'Confirm',
      };
    case 'success':
      return {
        icon: 'check-circle',
        iconBg: colors.mintMuted,
        iconColor: colors.mint,
        gradientColors: [colors.mint, colors.mintDark],
        confirmText: 'Confirm',
      };
    default:
      return {
        icon: 'info',
        iconBg: colors.accentMuted,
        iconColor: colors.accent,
        gradientColors: [colors.accent, colors.accentDark],
        confirmText: 'Confirm',
      };
  }
}

/**
 * ConfirmModal
 *
 * @param {boolean}  visible        — Show/hide
 * @param {function} onClose        — Called on cancel / backdrop tap
 * @param {function} onConfirm      — Called on primary button tap
 * @param {string}   title          — Modal title
 * @param {string}   description    — Body text
 * @param {string}   confirmLabel   — Primary button label (overrides variant default)
 * @param {string}   cancelLabel    — Secondary button label (default "Cancel")
 * @param {string}   variant        — 'default' | 'danger' | 'success'
 * @param {string}   icon           — Feather icon name override
 * @param {object}   colors         — Theme colors
 * @param {object}   fonts          — Theme fonts
 */
export function ConfirmModal({
  visible,
  onClose,
  onConfirm,
  title = 'Confirm',
  description = '',
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'default',
  icon: iconOverride,
  colors,
  fonts,
}) {
  const vc = getVariantConfig(variant, colors);
  const displayIcon = iconOverride || vc.icon;
  const displayConfirmLabel = confirmLabel || vc.confirmText;

  // ─── Animation values ───
  const backdropOpacity = useSharedValue(0);
  const modalScale = useSharedValue(0.92);
  const modalOpacity = useSharedValue(0);
  const btnScale = useSharedValue(1);
  const cancelBtnScale = useSharedValue(1);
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

  const handleCancel = useCallback(() => {
    triggerHaptic();
    animateClose(() => onClose?.());
  }, [onClose, animateClose]);

  const handleConfirm = useCallback(() => {
    triggerHaptic();
    animateClose(() => onConfirm?.());
  }, [onConfirm, animateClose]);

  // ─── Animated styles ───
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const modalStyle = useAnimatedStyle(() => ({
    opacity: modalOpacity.value,
    transform: [{ scale: modalScale.value }],
  }));

  const confirmBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  const cancelBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cancelBtnScale.value }],
  }));

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={handleCancel}
    >
      <View style={styles.container}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCancel} />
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
          <View style={[styles.iconContainer, { backgroundColor: vc.iconBg }]}>
            <Feather name={displayIcon} size={28} color={vc.iconColor} />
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

          {/* Buttons */}
          <View style={styles.buttonRow}>
            {/* Cancel */}
            <Animated.View style={[styles.buttonWrapper, cancelBtnStyle]}>
              <Pressable
                style={[styles.cancelButton, { borderColor: colors.border }]}
                onPress={handleCancel}
                onPressIn={() => {
                  cancelBtnScale.value = withTiming(0.96, { duration: 80 });
                }}
                onPressOut={() => {
                  cancelBtnScale.value = withTiming(1, { duration: 120 });
                }}
              >
                <Text style={[styles.cancelText, { color: colors.textSecondary, fontFamily: fonts.body.semiBold }]}>
                  {cancelLabel}
                </Text>
              </Pressable>
            </Animated.View>

            {/* Confirm — gradient */}
            <Animated.View style={[styles.buttonWrapper, confirmBtnStyle]}>
              <Pressable
                onPress={handleConfirm}
                onPressIn={() => {
                  btnScale.value = withTiming(0.96, { duration: 80 });
                }}
                onPressOut={() => {
                  btnScale.value = withTiming(1, { duration: 120 });
                }}
                style={styles.confirmPressable}
              >
                <LinearGradient
                  colors={vc.gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.confirmGradient}
                >
                  <Text style={[styles.confirmText, { fontFamily: fonts.body.semiBold }]}>
                    {displayConfirmLabel}
                  </Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>
          </View>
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
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    width: '100%',
  },
  buttonWrapper: {
    flex: 1,
  },
  cancelButton: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 15,
  },
  confirmPressable: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  confirmGradient: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
