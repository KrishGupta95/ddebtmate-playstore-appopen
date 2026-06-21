import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function StatusChip({ status, small }) {
  const { colors, fonts } = useTheme();

  const configs = {
    pending: { label: 'Pending', color: colors.warning, bg: colors.warningMuted },
    partial: { label: 'Partial', color: colors.accent, bg: colors.accentMuted },
    paid: { label: 'Paid', color: colors.mint, bg: colors.mintMuted },
    overdue: { label: 'Overdue', color: colors.danger, bg: colors.dangerMuted },
  };

  const config = configs[status] || configs.pending;

  return (
    <View style={[
      styles.chip,
      small && styles.chipSmall,
      { backgroundColor: config.bg, borderRadius: small ? 8 : 20 },
    ]}>
      <View style={[styles.dot, { backgroundColor: config.color }]} />
      <Text
        style={[
          styles.label,
          small && styles.labelSmall,
          { color: config.color, fontFamily: fonts.body.semiBold },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  chipSmall: {
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  labelSmall: {
    fontSize: 9,
    letterSpacing: 0.1,
  },
});
