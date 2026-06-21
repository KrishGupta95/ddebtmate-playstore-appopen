import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { Avatar } from './Avatar';
import { StatusChip } from './StatusChip';
import { formatINR, formatTimestamp } from '../utils/formatting';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function TransactionCard({ entry, contact, onPress, onDelete, index = 0 }) {
  const { colors, fonts, fontSizes, radii, spacing, isDark } = useTheme();
  const { currencyCode } = useCurrency(); // Subscribe to currency changes
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!contact) return null;

  const remaining = entry.amountLent - entry.amountReturned;

  return (
    <Animated.View entering={FadeInDown.duration(400).delay(index * 60).springify()}>
      <AnimatedTouchable
        style={[
          styles.card,
          animatedStyle,
          {
            backgroundColor: isDark ? colors.card : colors.cardElevated,
            borderColor: colors.cardBorder,
            borderRadius: 20,
          },
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={styles.row}>
          <View style={styles.avatarWrapper}>
            <Avatar
              name={contact.name}
              initials={contact.initials}
              avatarColor={contact.avatarColor}
              size={44}
            />
          </View>
          <View style={styles.info}>
            <Text
              style={[styles.name, { color: colors.text, fontFamily: fonts.body.semiBold }]}
              numberOfLines={1}
            >
              {contact.name}
            </Text>
            <Text
              style={[styles.date, { color: colors.textMuted, fontFamily: fonts.body.regular }]}
            >
              {formatTimestamp(entry.createdAt)}
            </Text>
          </View>
          <View style={styles.right}>
            <Text
              style={[
                styles.amount,
                { color: colors.text, fontFamily: fonts.mono.regular },
              ]}
              numberOfLines={1}
            >
              {formatINR(entry.amountLent)}
            </Text>
            <StatusChip status={entry.status} small />
          </View>
        </View>
        {!!entry.note && (
          <View style={[styles.noteRow, { borderTopColor: colors.divider }]}>
            <Feather name="file-text" size={12} color={colors.textMuted} />
            <Text
              style={[styles.note, { color: colors.textMuted, fontFamily: fonts.body.regular }]}
              numberOfLines={1}
            >
              {entry.note}
            </Text>
          </View>
        )}
      </AnimatedTouchable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  info: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  name: {
    fontSize: 15,
    letterSpacing: -0.1,
  },
  date: {
    fontSize: 12,
    letterSpacing: 0.1,
  },
  right: {
    alignItems: 'flex-end',
    gap: 6,
    flexShrink: 0,
  },
  amount: {
    fontSize: 16,
    letterSpacing: -0.3,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  note: {
    fontSize: 12,
    flex: 1,
  },
});
