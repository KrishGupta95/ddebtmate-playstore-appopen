import React, { memo, useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useCurrency, CURRENCIES } from '../context/CurrencyContext';

const CurrencyOption = memo(function CurrencyOption({ item, isSelected, colors, fonts, isDark, onSelect }) {
  const handlePress = useCallback(() => {
    onSelect(item.code);
  }, [item.code, onSelect]);

  return (
    <TouchableOpacity
      style={[
        styles.optionRow,
        {
          backgroundColor: isSelected ? colors.accentMuted : 'transparent',
          borderColor: isSelected ? colors.accent : colors.divider,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.optionSymbol,
          {
            backgroundColor: isSelected
              ? colors.accent
              : isDark
              ? colors.card
              : colors.backgroundSecondary,
          },
        ]}
      >
        <Text
          style={[
            styles.optionSymbolText,
            {
              color: isSelected ? '#FFF' : colors.text,
              fontFamily: fonts.mono.bold,
            },
          ]}
        >
          {item.symbol}
        </Text>
      </View>
      <View style={styles.optionInfo}>
        <Text
          style={[
            styles.optionCode,
            {
              color: colors.text,
              fontFamily: isSelected ? fonts.body.bold : fonts.body.medium,
            },
          ]}
        >
          {item.code}
        </Text>
      </View>
      {isSelected && (
        <Feather name="check-circle" size={20} color={colors.accent} />
      )}
    </TouchableOpacity>
  );
});

export const CurrencySelector = memo(function CurrencySelector() {
  const { colors, fonts, isDark } = useTheme();
  const { currentCurrency, changeCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);

  const openSheet = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeSheet = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSelect = useCallback((code) => {
    changeCurrency(code);
    setIsOpen(false);
  }, [changeCurrency]);

  const renderOption = useCallback(
    ({ item }) => (
      <CurrencyOption
        item={item}
        isSelected={item.code === currentCurrency.code}
        colors={colors}
        fonts={fonts}
        isDark={isDark}
        onSelect={handleSelect}
      />
    ),
    [colors, currentCurrency.code, fonts, handleSelect, isDark]
  );

  return (
    <View>
      {/* Trigger row */}
      <TouchableOpacity
        style={[styles.row, { borderBottomColor: colors.divider }]}
        onPress={openSheet}
        activeOpacity={0.7}
      >
        <View style={[styles.rowIcon, { backgroundColor: colors.accentMuted }]}>
          <Feather name="dollar-sign" size={16} color={colors.accent} />
        </View>
        <View style={styles.rowContent}>
          <Text style={[styles.rowLabel, { color: colors.text, fontFamily: fonts.body.medium }]}>
            Currency
          </Text>
          <Text style={[styles.rowSub, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
            Display & formatting
          </Text>
        </View>
        <View style={styles.selectedBadge}>
          <Text
            style={[
              styles.selectedText,
              { color: colors.accent, fontFamily: fonts.mono.regular },
            ]}
          >
            {currentCurrency.label}
          </Text>
          <Feather name="chevron-down" size={14} color={colors.textMuted} />
        </View>
      </TouchableOpacity>

      {/* Dropdown Modal */}
      <Modal
        visible={isOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeSheet}
      >
        <Animated.View
          entering={FadeIn.duration(140)}
          exiting={FadeOut.duration(100)}
          style={styles.overlay}
        >
          <Pressable style={styles.overlayPress} onPress={closeSheet} />

          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: isDark ? colors.cardElevated : colors.card,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHandle} />
            </View>
            <Text
              style={[
                styles.sheetTitle,
                { color: colors.text, fontFamily: fonts.heading.semiBold },
              ]}
            >
              Select Currency
            </Text>

            {/* Currency List */}
            <FlatList
              data={CURRENCIES}
              keyExtractor={(item) => item.code}
              bounces={false}
              showsVerticalScrollIndicator={false}
              renderItem={renderOption}
            />
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  // ─── Trigger Row (matches SettingsRow) ───
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 15,
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  selectedText: {
    fontSize: 14,
  },

  // ─── Modal / Sheet ───
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  overlayPress: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingBottom: 40,
    maxHeight: '60%',
  },
  sheetHeader: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 4,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(128,128,128,0.3)',
  },
  sheetTitle: {
    fontSize: 18,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },

  // ─── Option Rows ───
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 14,
    marginHorizontal: 12,
    marginBottom: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  optionSymbol: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionSymbolText: {
    fontSize: 16,
  },
  optionInfo: {
    flex: 1,
  },
  optionCode: {
    fontSize: 15,
  },
});
