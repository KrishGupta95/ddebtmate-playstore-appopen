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
  Pressable,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  FadeInDown,
  FadeInUp,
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
   Official Google "G" icon (multi-color SVG)
   ────────────────────────────────────────────────────── */
function GoogleIcon({ size = 20 }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Path
          d="M44.5 20H24v8.5h11.8C34.7 33.9 30.1 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 4.1 29.6 2 24 2 11.8 2 2 11.8 2 24s9.8 22 22 22c11 0 21-8 21-22 0-1.3-.2-2.7-.5-4z"
          fill="#FFC107"
        />
        <Path
          d="M5.3 14.7l7.1 5.2C14.1 16 18.6 13 24 13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 6.1 29.6 4 24 4 15.4 4 8.1 8.5 5.3 14.7z"
          fill="#FF3D00"
        />
        <Path
          d="M24 44c5.2 0 10-1.8 13.7-4.8l-6.8-5.5C28.9 35.5 26.6 36.5 24 36.5c-6 0-11.1-4-12.9-9.5l-7 5.4C7 38.4 14.9 44 24 44z"
          fill="#4CAF50"
        />
        <Path
          d="M44.5 20H24v8.5h11.8c-1 3.1-3 5.6-5.6 7.2l6.8 5.5C40.6 37.9 46 31.8 46 24c0-1.3-.2-2.7-.5-4z"
          fill="#1976D2"
        />
      </Svg>
    </View>
  );
}

/* ──────────────────────────────────────────────────────
   Premium Google button with glassmorphism + press animation
   ────────────────────────────────────────────────────── */
function GoogleButton({ fonts, isDark, onPress, disabled, isLoading }) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (disabled) return;
    scale.value = withSpring(0.96, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    if (disabled) return;
    scale.value = withSpring(1, { damping: 12, stiffness: 200 });
  };

  const btnBackground = isDark ? '#131314' : '#FFFFFF';
  const btnBorder = isDark ? '#8E918F' : '#747775';
  const btnTextColor = isDark ? '#E3E3E3' : '#1F1F1F';

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <Animated.View
        style={[
          styles.googleBtn,
          animatedStyle,
          {
            backgroundColor: btnBackground,
            borderColor: btnBorder,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: isDark ? 0.3 : 0.15,
            shadowRadius: 2,
            elevation: 2,
          },
        ]}
      >
        <View style={styles.googleIconWrapper}>
          {isLoading ? <ActivityIndicator size="small" color={btnTextColor} /> : <GoogleIcon size={20} />}
        </View>
        <Text
          style={[
            styles.googleBtnText,
            {
              color: btnTextColor,
              fontFamily: fonts.body.medium,
            },
          ]}
        >
          Continue with Google
        </Text>
      </Animated.View>
    </Pressable>
  );
}

/* ══════════════════════════════════════════════════════
   SignInScreen
   ══════════════════════════════════════════════════════ */
export default function SignInScreen({ navigation }) {
  const { colors, isDark, fonts, fontSizes, radii } = useTheme();
  const { signIn, signInWithGoogle } = useAuth();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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

  /* ── Auth handlers (unchanged) ─────────────────────── */
  const handleSignIn = async () => {
    if (googleLoading) return;
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await signIn(email, password);
      if (result.error) {
        setError(result.error);
      }
    } catch (e) {
      setError('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (loading) return;
    setGoogleLoading(true);
    setError('');
    try {
      const result = await signInWithGoogle();
      if (result?.error) {
        setError(result.error);
      }
    } catch (e) {
      setError('Something went wrong');
    } finally {
      setGoogleLoading(false);
    }
  };



  /* ── Derived colors for both themes ────────────────── */
  const heroBackground = isDark ? '#0A0A0F' : colors.backgroundSecondary;
  const heroGradient = isDark
    ? ['#0A0A0F', '#13131A', '#0A0A0F']
    : [colors.backgroundSecondary, colors.background, colors.backgroundSecondary];
  const inputBg = isDark ? 'rgba(255,255,255,0.04)' : colors.card;
  const inputBorder = isDark ? 'rgba(255,255,255,0.08)' : colors.cardBorder;
  const googleBtnBorder = isDark ? 'rgba(255,255,255,0.12)' : colors.border;
  const googleBtnBg = isDark ? 'rgba(255,255,255,0.03)' : colors.card;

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

          {/* ── Welcome heading ───────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(200)}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.heading.bold }]}>
              Welcome Back
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Sign in to sync your lending records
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
                  placeholder="Enter your password"
                  placeholderTextColor={colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                  <Feather
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Forgot password */}
            <TouchableOpacity
              style={styles.forgotBtn}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text style={[styles.forgotText, { color: colors.accent, fontFamily: fonts.body.medium }]}>
                Forgot password?
              </Text>
            </TouchableOpacity>

            {/* Sign In button — purple gradient */}
            <TouchableOpacity
              onPress={handleSignIn}
              activeOpacity={0.85}
              disabled={loading || googleLoading}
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
                    Sign In
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : colors.border }]} />
              <Text style={[styles.dividerText, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
                or
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : colors.border }]} />
            </View>

            {/* Google button — official styling */}
            <GoogleButton
              fonts={fonts}
              isDark={isDark}
              onPress={handleGoogleSignIn}
              disabled={loading || googleLoading}
              isLoading={googleLoading}
            />
          </Animated.View>

          {/* ── Footer link ──────────────────────────────── */}
          <Animated.View entering={FadeInDown.duration(450).delay(500)} style={styles.bottomRow}>
            <Text style={[styles.bottomText, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('SignUp')} activeOpacity={0.7}>
              <Text style={[styles.linkText, { color: colors.accent, fontFamily: fonts.body.semiBold }]}>
                Sign Up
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

  /* Forgot password */
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -6,
  },
  forgotText: {
    fontSize: 13,
  },

  /* Primary button */
  gradientBtnWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: 4,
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

  /* Divider */
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
  },

  /* Google button */
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  googleIconWrapper: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnText: {
    fontSize: 15,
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
});
