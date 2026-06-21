import React, { useState, useMemo, useEffect } from 'react';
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
  withTiming,
  withDelay,
  withRepeat,
  withSequence,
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
   Floating mesh orb — identical to LandingScreen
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

/* ──────────────────────────────────────────────────────
   Password strength indicator
   ────────────────────────────────────────────────────── */
function PasswordStrength({ password, colors, fonts }) {
  const strength = useMemo(() => {
    if (!password) return { level: 0, label: '', color: colors.textMuted };
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { level: 1, label: 'Weak', color: colors.danger };
    if (score <= 2) return { level: 2, label: 'Fair', color: colors.warning };
    if (score <= 3) return { level: 3, label: 'Good', color: colors.accent };
    return { level: 4, label: 'Strong', color: colors.mint };
  }, [password, colors]);

  if (!password) return null;

  return (
    <View style={pStyles.container}>
      <View style={pStyles.barRow}>
        {[1, 2, 3, 4].map(i => (
          <View
            key={i}
            style={[
              pStyles.barSegment,
              {
                backgroundColor: i <= strength.level ? strength.color : colors.border,
              },
            ]}
          />
        ))}
      </View>
      <Text style={[pStyles.label, { color: strength.color, fontFamily: fonts.body.medium }]}>
        {strength.label}
      </Text>
    </View>
  );
}

function isStrongPassword(password) {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

const pStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barRow: { flexDirection: 'row', gap: 4, flex: 1 },
  barSegment: { flex: 1, height: 4, borderRadius: 2 },
  label: { fontSize: 12 },
});

/* ══════════════════════════════════════════════════════
   SignUpScreen
   ══════════════════════════════════════════════════════ */
export default function SignUpScreen({ navigation }) {
  const { colors, isDark, fonts } = useTheme();
  const { signUp } = useAuth();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Hero logo entrance animation
  const logoScale = useSharedValue(0);
  useEffect(() => {
    logoScale.value = withDelay(150, withSpring(1, { damping: 14, stiffness: 180 }));
  }, []);
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoScale.value,
  }));

  /* ── Auth handler (unchanged) ──────────────────────── */
  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('Password must be at least 8 characters and include uppercase, lowercase, number, and symbol');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await signUp(name, email, password);
      if (result.error) {
        setError(result.error);
      }
    } catch (e) {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  /* ── Password match indicator ──────────────────────── */
  const passwordsMatch = !!confirmPassword && password === confirmPassword;
  const passwordsMismatch = !!confirmPassword && confirmPassword.length >= 3 && password !== confirmPassword;

  /* ── Derived colors for both themes ────────────────── */
  const heroGradient = isDark
    ? ['#0A0A0F', '#13131A', '#0A0A0F']
    : [colors.backgroundSecondary, colors.background, colors.backgroundSecondary];
  const inputBg = isDark ? 'rgba(255,255,255,0.04)' : colors.card;
  const inputBorder = isDark ? 'rgba(255,255,255,0.08)' : colors.cardBorder;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Background gradient ────────────────────────── */}
      <LinearGradient colors={heroGradient} style={StyleSheet.absoluteFill} />

      {/* ── Floating orbs (matching onboarding) ────────── */}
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
          {/* ── Hero / Logo section ──────────────────────── */}
          <Animated.View style={[styles.heroSection, logoStyle]}>
            <View style={styles.logoRow}>
              <View style={[styles.logoDot, { backgroundColor: '#7C5CFC' }]} />
              <View style={[styles.logoDot, { backgroundColor: '#00D4AA', marginLeft: -6 }]} />
            </View>
            <Text style={[styles.logoText, { fontFamily: fonts.heading.extraBold, color: colors.text }]}>
              DebtMate
            </Text>
          </Animated.View>

          {/* ── Heading ───────────────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(200)}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.heading.bold }]}>
              Create Account
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Start tracking who owes you
            </Text>
          </Animated.View>

          {/* ── Form ─────────────────────────────────────── */}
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

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Full Name
              </Text>
              <View style={[styles.inputRow, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <Feather name="user" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: fonts.body.regular }]}
                  placeholder="Your full name"
                  placeholderTextColor={colors.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoComplete="name"
                />
              </View>
            </View>

            {/* Email */}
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
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Password
              </Text>
              <View style={[styles.inputRow, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <Feather name="lock" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: fonts.body.regular }]}
                  placeholder="Min. 8 characters"
                  placeholderTextColor={colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                  <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <PasswordStrength password={password} colors={colors} fonts={fonts} />
            </View>

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Confirm Password
              </Text>
              <View
                style={[
                  styles.inputRow,
                  {
                    backgroundColor: inputBg,
                    borderColor: passwordsMismatch
                      ? colors.danger
                      : passwordsMatch
                      ? colors.mint
                      : inputBorder,
                  },
                ]}
              >
                <Feather name="lock" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.input, { color: colors.text, fontFamily: fonts.body.regular }]}
                  placeholder="Repeat password"
                  placeholderTextColor={colors.textMuted}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} hitSlop={8}>
                  <Feather
                    name={showConfirmPassword ? 'eye-off' : 'eye'}
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
                {passwordsMatch && (
                  <Feather name="check-circle" size={18} color={colors.mint} />
                )}
              </View>
              {/* Password match / mismatch text */}
              {passwordsMismatch && (
                <Text style={[styles.matchHint, { color: colors.danger, fontFamily: fonts.body.regular }]}>
                  Passwords do not match
                </Text>
              )}
              {passwordsMatch && (
                <Text style={[styles.matchHint, { color: colors.mint, fontFamily: fonts.body.regular }]}>
                  Passwords match
                </Text>
              )}
            </View>

            {/* Create Account button — purple gradient */}
            <TouchableOpacity
              onPress={handleSignUp}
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
                    Create Account
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* ── Footer link ──────────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(500)} style={styles.bottomRow}>
            <Text style={[styles.bottomText, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignIn')} activeOpacity={0.7}>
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
   Styles
   ══════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: 24,
  },

  /* Hero / branding */
  heroSection: {
    alignItems: 'center',
    marginBottom: 28,
    marginTop: 8,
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
    marginBottom: 28,
    textAlign: 'center',
    lineHeight: 22,
  },

  /* Form */
  form: {
    gap: 16,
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

  /* Match hint */
  matchHint: {
    fontSize: 12,
    marginLeft: 4,
    marginTop: -2,
  },

  /* Primary button */
  gradientBtnWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 8,
    // Soft glow shadow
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
    marginTop: 32,
    paddingBottom: 8,
  },
  bottomText: { fontSize: 14 },
  linkText: { fontSize: 14 },
});
