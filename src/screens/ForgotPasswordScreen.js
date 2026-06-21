import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const { width, height } = Dimensions.get('window');

/* ──────────────────────────────────────────────────────
   Floating mesh orb — identical to SignInScreen
   ────────────────────────────────────────────────────── */
function FloatingOrb({ color, size, x, y, delay }) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(0.8);

  useEffect(() => {
    translateX.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(30, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(-30, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(20, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
          withTiming(-20, { duration: 2500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.1, { duration: 2000 }),
          withTiming(0.9, { duration: 2000 })
        ),
        -1,
        true
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 0.18,
        },
        animatedStyle,
      ]}
    />
  );
}

/* ══════════════════════════════════════════════════════
   ForgotPasswordScreen
   ══════════════════════════════════════════════════════ */
export default function ForgotPasswordScreen({ navigation }) {
  const { colors, isDark, fonts } = useTheme();
  const { sendPasswordReset } = useAuth();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  // Logo entrance animation
  const logoScale = useSharedValue(0);
  useEffect(() => {
    logoScale.value = withDelay(150, withSpring(1, { damping: 14, stiffness: 180 }));
  }, []);
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoScale.value,
  }));

  /* ── Derived colors ──────────────────────────────────── */
  const heroGradient = isDark
    ? ['#0A0A0F', '#13131A', '#0A0A0F']
    : [colors.backgroundSecondary, colors.background, colors.backgroundSecondary];
  const inputBg = isDark ? 'rgba(255,255,255,0.04)' : colors.card;
  const inputBorder = isDark ? 'rgba(255,255,255,0.08)' : colors.cardBorder;

  /* ── Submit handler ──────────────────────────────────── */
  const handleSubmit = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Please enter your email address');
      return;
    }
    // Basic email format check
    if (!/\S+@\S+\.\S+/.test(trimmed)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await sendPasswordReset(trimmed);
      if (result.error) {
        setError(result.error);
      } else {
        setSent(true);
      }
    } catch (e) {
      setError('Unable to send reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Success state ───────────────────────────────────── */
  if (sent) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <LinearGradient colors={heroGradient} style={StyleSheet.absoluteFill} />

        <FloatingOrb color="#7C5CFC" size={160} x={-50} y={height * 0.02} delay={0} />
        <FloatingOrb color="#00D4AA" size={120} x={width * 0.55} y={height * 0.04} delay={400} />
        <FloatingOrb color="#5C3FD6" size={100} x={width * 0.15} y={height * 0.12} delay={200} />

        <View style={[styles.successContainer, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
          {/* Back button */}
          <TouchableOpacity
            style={[styles.backBtn, { top: insets.top + 16 }]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            hitSlop={12}
          >
            <Feather name="arrow-left" size={22} color={colors.text} />
          </TouchableOpacity>

          <Animated.View entering={FadeInDown.duration(500).delay(100)} style={styles.successContent}>
            {/* Success icon */}
            <View style={styles.successIconWrapper}>
              <LinearGradient
                colors={['#00D4AA', '#00B894']}
                style={styles.successIconCircle}
              >
                <Feather name="check" size={32} color="#FFF" />
              </LinearGradient>
            </View>

            <Text style={[styles.successTitle, { color: colors.text, fontFamily: fonts.heading.bold }]}>
              Password reset link sent
            </Text>
            <Text style={[styles.successSubtitle, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Check your email for instructions to reset your password.
            </Text>

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
              style={styles.gradientBtnWrapper}
            >
              <LinearGradient
                colors={['#7C5CFC', '#5C3FD6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                <Text style={[styles.primaryBtnText, { fontFamily: fonts.body.semiBold }]}>
                  Back to Sign In
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    );
  }

  /* ── Form state ──────────────────────────────────────── */
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Background gradient ────────────────────────── */}
      <LinearGradient colors={heroGradient} style={StyleSheet.absoluteFill} />

      {/* ── Floating orbs ──────────────────────────────── */}
      <FloatingOrb color="#7C5CFC" size={160} x={-50} y={height * 0.02} delay={0} />
      <FloatingOrb color="#00D4AA" size={120} x={width * 0.55} y={height * 0.04} delay={400} />
      <FloatingOrb color="#5C3FD6" size={100} x={width * 0.15} y={height * 0.12} delay={200} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Back button ────────────────────────────── */}
          <TouchableOpacity
            style={styles.backBtnInline}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            hitSlop={12}
          >
            <Feather name="arrow-left" size={22} color={colors.text} />
          </TouchableOpacity>

          {/* ── Logo ───────────────────────────────────── */}
          <Animated.View style={[styles.heroSection, logoStyle]}>
            <View style={styles.logoRow}>
              <View style={[styles.logoDot, { backgroundColor: '#7C5CFC' }]} />
              <View style={[styles.logoDot, { backgroundColor: '#00D4AA', marginLeft: -6 }]} />
            </View>
            <Text style={[styles.logoText, { fontFamily: fonts.heading.extraBold, color: colors.text }]}>
              DebtMate
            </Text>
          </Animated.View>

          {/* ── Heading ────────────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(200)}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.heading.bold }]}>
              Reset Password
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Enter your email and we'll send you a password reset link.
            </Text>
          </Animated.View>

          {/* ── Form ───────────────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(350)} style={styles.form}>
            {/* Error banner */}
            {error ? (
              <View style={[styles.errorBox, { backgroundColor: colors.dangerMuted }]}>
                <Feather name="alert-circle" size={16} color={colors.danger} />
                <Text style={[styles.errorText, { color: colors.danger, fontFamily: fonts.body.medium }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            {/* Email input */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Email
              </Text>
              <View style={[styles.inputRow, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <Feather name="mail" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: fonts.body.regular }]}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (error) setError('');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoFocus
                />
              </View>
            </View>

            {/* Continue button */}
            <TouchableOpacity
              onPress={handleSubmit}
              activeOpacity={0.85}
              disabled={loading}
              style={styles.gradientBtnWrapper}
            >
              <LinearGradient
                colors={['#7C5CFC', '#5C3FD6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.body.semiBold }]}>
                    Continue
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* ── Footer link ────────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(500)} style={styles.bottomRow}>
            <Text style={[styles.bottomText, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Remember your password?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
              <Text style={[styles.linkText, { color: colors.accent, fontFamily: fonts.body.semiBold }]}>
                Sign In
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/* ══════════════════════════════════════════════════════
   Styles — matched to SignInScreen
   ══════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 24,
  },

  /* Back button */
  backBtnInline: {
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  backBtn: {
    position: 'absolute',
    left: 24,
    zIndex: 10,
  },

  /* Hero / branding */
  heroSection: {
    alignItems: 'center',
    marginBottom: 36,
    marginTop: 16,
  },
  logoRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  logoDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  logoText: {
    fontSize: 28,
    letterSpacing: -0.5,
    color: '#F0F0FF',
  },

  /* Headings */
  title: {
    fontSize: 30,
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 22,
  },

  /* Form */
  form: {
    gap: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 16,
  },
  errorText: { fontSize: 13 },
  inputGroup: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    marginLeft: 4,
    letterSpacing: 0.2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },

  /* Primary button */
  gradientBtnWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 4,
    shadowColor: '#7C5CFC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFF',
    fontSize: 16,
    letterSpacing: 0.3,
  },

  /* Footer */
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
    paddingBottom: 8,
  },
  bottomText: { fontSize: 14 },
  linkText: { fontSize: 14 },

  /* Success state */
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  successContent: {
    alignItems: 'center',
    width: '100%',
  },
  successIconWrapper: {
    marginBottom: 28,
  },
  successIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
  successTitle: {
    fontSize: 24,
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 36,
    paddingHorizontal: 16,
  },
});
