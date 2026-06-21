import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';

export function EmptyState({ icon, title, subtitle, action }) {
  const { colors, fonts, fontSizes } = useTheme();

  return (
    <Animated.View
      entering={FadeInDown.duration(500).springify()}
      style={styles.container}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.accentMuted }]}>
        <Feather name={icon || 'inbox'} size={32} color={colors.accent} />
      </View>
      <Text
        style={[
          styles.title,
          { color: colors.text, fontFamily: fonts.heading.semiBold, fontSize: fontSizes.lg },
        ]}
      >
        {title}
      </Text>
      {!!subtitle && (
        <Text
          style={[
            styles.subtitle,
            { color: colors.textMuted, fontFamily: fonts.body.regular, fontSize: fontSizes.sm },
          ]}
        >
          {subtitle}
        </Text>
      )}
      {action}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
});
