import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export function Avatar({ name, initials, avatarColor, size = 44 }) {
  const { fonts } = useTheme();

  const fontSize = size * 0.38;
  const fallbackInitial = name ? name.trim().slice(0, 1).toUpperCase() : '';
  const label = initials || fallbackInitial;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: avatarColor || '#7C5CFC',
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize,
            fontFamily: fonts.heading.bold,
            color: '#FFFFFF',
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    letterSpacing: 0.5,
  },
});
