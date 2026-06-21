import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  withRepeat,
  withSequence,
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolateColor,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

function AnimatedMeshOrb({ color, size, x, y, delay }) {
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
          opacity: 0.3,
        },
        animatedStyle,
      ]}
    />
  );
}

export default function LandingScreen({ navigation }) {
  const { colors, fonts, fontSizes } = useTheme();
  const insets = useSafeAreaInsets();
  const cardTranslate = useSharedValue(300);
  const logoScale = useSharedValue(0);

  useEffect(() => {
    logoScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 200 }));
    cardTranslate.value = withDelay(600, withSpring(0, { damping: 20, stiffness: 120 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoScale.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: cardTranslate.value }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: '#0A0A0F' }]}>
      {/* Animated gradient mesh background */}
      <LinearGradient
        colors={['#0A0A0F', '#13131A', '#0A0A0F']}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating mesh orbs */}
      <AnimatedMeshOrb color="#7C5CFC" size={200} x={-40} y={height * 0.15} delay={0} />
      <AnimatedMeshOrb color="#00D4AA" size={160} x={width * 0.5} y={height * 0.1} delay={500} />
      <AnimatedMeshOrb color="#7C5CFC" size={120} x={width * 0.6} y={height * 0.35} delay={300} />
      <AnimatedMeshOrb color="#00D4AA" size={100} x={20} y={height * 0.4} delay={700} />
      <AnimatedMeshOrb color="#5C3FD6" size={180} x={width * 0.3} y={height * 0.25} delay={200} />

      {/* Center Logo */}
      <View style={[styles.centerContent, { paddingTop: insets.top + 60 }]}>
        <Animated.View style={[styles.logoContainer, logoStyle]}>
          <View style={styles.logoIconRow}>
            <View style={[styles.logoDotLarge, { backgroundColor: '#7C5CFC' }]} />
            <View style={[styles.logoDotLarge, { backgroundColor: '#00D4AA', marginLeft: -8 }]} />
          </View>
          <Text style={[styles.logoTextLarge, { fontFamily: fonts.heading.extraBold }]}>
            DebtMate
          </Text>
          <Text
            style={[
              styles.tagline,
              { fontFamily: fonts.body.regular, color: '#8888AA' },
            ]}
          >
            Know who owes you. Always.
          </Text>
        </Animated.View>
      </View>

      {/* Bottom Card */}
      <Animated.View
        style={[
          styles.bottomCard,
          cardStyle,
          { paddingBottom: insets.bottom + 20 },
        ]}
      >
        <LinearGradient
          colors={['#1A1A24', '#13131A']}
          style={[styles.bottomCardGradient, { borderColor: '#1E1E2A' }]}
        >
          <Text
            style={[
              styles.cardTitle,
              { fontFamily: fonts.heading.semiBold, color: '#F0F0FF' },
            ]}
          >
            Sign in to save your data
          </Text>
          <Text
            style={[
              styles.cardSubtitle,
              { fontFamily: fonts.body.regular, color: '#8888AA' },
            ]}
          >
            Your lending records, synced and secure
          </Text>

          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: '#7C5CFC' }]}
            onPress={() => navigation.navigate('SignIn')}
            activeOpacity={0.85}
          >
            <Feather name="mail" size={18} color="#FFF" />
            <Text style={[styles.btnText, { fontFamily: fonts.body.semiBold, color: '#FFF' }]}>
              Continue with Email
            </Text>
          </TouchableOpacity>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: -60,
  },
  logoIconRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  logoDotLarge: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  logoTextLarge: {
    fontSize: 44,
    color: '#F0F0FF',
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    marginTop: 8,
  },
  bottomCard: {
    paddingHorizontal: 20,
  },
  bottomCardGradient: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 20,
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 14,
    marginBottom: 24,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 12,
  },
  btnText: {
    fontSize: 16,
  },
});
