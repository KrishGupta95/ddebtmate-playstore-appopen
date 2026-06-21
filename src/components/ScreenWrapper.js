import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { TopBar } from './TopBar';
import { BannerAd } from './BannerAd';

export function ScreenWrapper({ children, showBack, onBack, noPadding }) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar showBack={showBack} onBack={onBack} />
      <View style={[styles.content, !noPadding && styles.padding]}>
        {children}
      </View>
      <BannerAd />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  padding: {
    paddingHorizontal: 16,
  },
});
