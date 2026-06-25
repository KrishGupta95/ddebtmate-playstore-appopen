import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { useCurrency } from '../context/CurrencyContext';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Avatar } from '../components/Avatar';
import { StatusChip } from '../components/StatusChip';
import { EmptyState } from '../components/EmptyState';
import { formatINR, formatTimestamp } from '../utils/formatting';

const FILTERS = ['All', 'Pending', 'Partial', 'Paid', 'Overdue'];

export default function HistoryScreen({ navigation }) {
  const { colors, fonts } = useTheme();
  const { entries, getContactById } = useData();
  const { currencyCode } = useCurrency(); // Subscribe to currency changes
  const [activeFilter, setActiveFilter] = useState('All');

  const filteredEntries = useMemo(() => {
    // Pass 1: sum split return amounts by original transaction ID.
    // Built from ALL entries so cross-entry splits are fully aggregated.
    const returnTotals = new Map();
    entries.forEach(entry => {
      entry.returns.forEach(ret => {
        returnTotals.set(ret.id, (returnTotals.get(ret.id) || 0) + ret.amount);
      });
    });

    // Pass 2: build list, one item per unique return transaction
    const items = [];
    const seenReturnIds = new Set();
    entries.forEach(entry => {
      const contact = getContactById(entry.contactId);
      if (!contact) return;
      if (activeFilter !== 'All' && entry.status !== activeFilter.toLowerCase()) return;
      items.push({ id: entry.id, type: 'lent', amount: entry.amountLent, timestamp: entry.createdAt, contact, status: entry.status, note: entry.note, entry });
      entry.returns.forEach(ret => {
        if (seenReturnIds.has(ret.id)) return;
        seenReturnIds.add(ret.id);
        items.push({ id: ret.id, type: 'returned', amount: returnTotals.get(ret.id), timestamp: ret.returnedAt, contact, status: entry.status, note: ret.note, entry });
      });
    });
    items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return items;
  }, [entries, getContactById, activeFilter]);

  const renderItem = useCallback(({ item, index }) => {
    const isLent = item.type === 'lent';
    return (
      <Animated.View entering={FadeInDown.duration(400).delay(Math.min(index, 10) * 50)}>
        <TouchableOpacity
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
          onPress={() => navigation.navigate('ContactDetail', { contactId: item.contact.id })}
          activeOpacity={0.7}
        >
          <View style={styles.cardRow}>
            <Avatar name={item.contact.name} initials={item.contact.initials} avatarColor={item.contact.avatarColor} size={40} />
            <View style={styles.cardInfo}>
              <View style={styles.cardTop}>
                <Text style={[styles.name, { color: colors.text, fontFamily: fonts.body.semiBold }]}>{item.contact.name}</Text>
                <Text style={[styles.amount, { color: isLent ? colors.text : colors.mint, fontFamily: fonts.mono.regular }]}>
                  {isLent ? '' : '+'}{formatINR(item.amount)}
                </Text>
              </View>
              <View style={styles.cardBottom}>
                <View style={styles.meta}>
                  <View style={[styles.badge, { backgroundColor: isLent ? colors.accentMuted : colors.mintMuted }]}>
                    <Feather name={isLent ? 'arrow-up-right' : 'arrow-down-left'} size={10} color={isLent ? colors.accent : colors.mint} />
                    <Text style={[styles.badgeText, { color: isLent ? colors.accent : colors.mint, fontFamily: fonts.body.semiBold }]}>
                      {isLent ? 'Lent' : 'Returned'}
                    </Text>
                  </View>
                  <Text style={[styles.date, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
                    {formatTimestamp(item.timestamp)}
                  </Text>
                </View>
                <StatusChip status={item.status} small />
              </View>
              {item.note ? <Text style={[styles.note, { color: colors.textMuted, fontFamily: fonts.body.regular }]} numberOfLines={1}>{item.note}</Text> : null}
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  }, [colors, fonts, navigation, currencyCode]);

  return (
    <ScreenWrapper noPadding>
      <View style={styles.headerSection}>
        <Text style={[styles.title, { color: colors.text, fontFamily: fonts.heading.bold }]}>History</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map(f => {
            const active = f === activeFilter;
            return (
              <TouchableOpacity key={f} style={[styles.chip, { backgroundColor: active ? colors.accent : colors.card, borderColor: active ? colors.accent : colors.cardBorder }]} onPress={() => setActiveFilter(f)} activeOpacity={0.7}>
                <Text style={[styles.chipText, { color: active ? '#FFF' : colors.textSecondary, fontFamily: fonts.body.semiBold }]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      <FlatList
        data={filteredEntries}
        keyExtractor={(item, i) => `${item.id}_${i}`}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="clock" title={activeFilter !== 'All' ? `No ${activeFilter.toLowerCase()} entries` : 'No history yet'} subtitle="Your transaction history will appear here" />}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerSection: { paddingHorizontal: 16, paddingTop: 16 },
  title: { fontSize: 24, letterSpacing: -0.3, marginBottom: 14 },
  filters: { gap: 8, paddingBottom: 14 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 13 },
  list: { paddingHorizontal: 16, paddingBottom: 16 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  cardRow: { flexDirection: 'row', gap: 12 },
  cardInfo: { flex: 1 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  name: { fontSize: 15 },
  amount: { fontSize: 16 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 10 },
  date: { fontSize: 11 },
  note: { fontSize: 12, marginTop: 6 },
});
