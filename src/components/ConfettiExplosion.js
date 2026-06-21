import React, { useEffect } from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CONFETTI_COLORS = ['#7C5CFC', '#00D4AA', '#FFB547', '#FF4D6D', '#5C9CFC', '#FC5C8A'];

function ConfettiPiece({ index, onFinish }) {
  const x = useSharedValue(SCREEN_WIDTH / 2);
  const y = useSharedValue(SCREEN_HEIGHT / 2);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0);

  const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];
  const targetX = (Math.random() - 0.5) * SCREEN_WIDTH * 1.4;
  const targetY = -(Math.random() * SCREEN_HEIGHT * 0.6 + 100);
  const delay = Math.random() * 200;
  const isWide = Math.random() > 0.5;

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 200 }),
        withDelay(800, withTiming(0, { duration: 400 }))
      )
    );
    x.value = withDelay(
      delay,
      withTiming(SCREEN_WIDTH / 2 + targetX, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      })
    );
    y.value = withDelay(
      delay,
      withSequence(
        withTiming(SCREEN_HEIGHT / 2 + targetY, {
          duration: 600,
          easing: Easing.out(Easing.cubic),
        }),
        withTiming(SCREEN_HEIGHT + 50, {
          duration: 800,
          easing: Easing.in(Easing.quad),
        })
      )
    );
    rotate.value = withDelay(
      delay,
      withTiming(Math.random() * 720 - 360, { duration: 1400 })
    );
    opacity.value = withDelay(1000, withTiming(0, { duration: 400 }, (finished) => {
      if (finished && index === 0 && onFinish) {
        runOnJS(onFinish)();
      }
    }));
  }, []);

  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    left: x.value,
    top: y.value,
    width: isWide ? 12 : 8,
    height: isWide ? 6 : 10,
    borderRadius: 2,
    backgroundColor: color,
    opacity: opacity.value,
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return <Animated.View style={style} />;
}

export function ConfettiExplosion({ visible, onFinish }) {
  if (!visible) return null;

  return (
    <>
      {Array.from({ length: 30 }).map((_, i) => (
        <ConfettiPiece key={i} index={i} onFinish={i === 0 ? onFinish : undefined} />
      ))}
    </>
  );
}
