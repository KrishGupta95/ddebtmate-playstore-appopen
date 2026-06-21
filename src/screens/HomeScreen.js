import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { useCurrency } from '../context/CurrencyContext';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { TransactionCard } from '../components/TransactionCard';
import { EmptyState } from '../components/EmptyState';
import { formatINR } from '../utils/formatting';


// ─── Compact Stat Pill ───
function StatPill({ icon, value, label, delay, colors, fonts, isDark }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(450).delay(delay).springify()}
      style={[
        styles.statPill,
        {
          backgroundColor: isDark ? colors.cardElevated : colors.card,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      <View style={[styles.statPillIcon, { backgroundColor: colors.accentMuted }]}>
        <Feather name={icon} size={14} color={colors.accent} />
      </View>
      <View style={styles.statPillText}>
        <Text
          style={[
            styles.statPillValue,
            { color: colors.text, fontFamily: fonts.heading.bold },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Text
          style={[
            styles.statPillLabel,
            { color: colors.textMuted, fontFamily: fonts.body.regular },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function HomeScreen({ navigation }) {
  const { colors, fonts, fontSizes, spacing, isDark } = useTheme();
  const { entries, contacts, stats, getContactById } = useData();
  const { currencyCode } = useCurrency(); // Subscribe to currency changes

  const recentEntries = entries.slice(0, 10);

  // Compute quick stats
  const totalRecords = entries.length;
  const pendingCount = entries.filter((e) => e.status === 'pending' || e.status === 'overdue').length;
  const paidCount = entries.filter((e) => e.status === 'paid').length;

  const renderItem = useCallback(
    ({ item, index }) => {
      const contact = getContactById(item.contactId);
      return (
        <TransactionCard
          entry={item}
          contact={contact}
          index={index}
          onPress={() => {
            if (contact) {
              navigation.navigate('ContactDetail', { contactId: contact.id });
            }
          }}
        />
      );
    },
    [getContactById, navigation]
  );

  const ListHeader = useCallback(
    () => (
      <View style={styles.headerSection}>
        {/* ─── Greeting ─── */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.greetingRow}>
          <View>
            <Text
              style={[
                styles.greeting,
                { color: colors.textMuted, fontFamily: fonts.body.medium },
              ]}
            >
              Your lending overview
            </Text>
            <Text
              style={[
                styles.heroTitle,
                { color: colors.text, fontFamily: fonts.heading.bold },
              ]}
            >
              Dashboard
            </Text>
          </View>
        </Animated.View>

        {/* ─── Main Hero Card ─── */}
        <Animated.View
          entering={FadeInDown.duration(500).delay(100).springify()}
          style={styles.heroCardWrapper}
        >
          <LinearGradient
            colors={
              isDark
                ? ['#6B4DE6', '#5038C0', '#3E2A9E']
                : ['#7C5CFC', '#6849E0', '#5538C4']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            {/* Decorative circles */}
            <View style={styles.heroDecoCircle1} />
            <View style={styles.heroDecoCircle2} />

            {/* Top row: Outstanding label */}
            <View style={styles.heroTopRow}>
              <View style={styles.heroLabelBadge}>
                <Feather name="trending-up" size={12} color="rgba(255,255,255,0.9)" />
                <Text
                  style={[
                    styles.heroLabelText,
                    { fontFamily: fonts.body.medium },
                  ]}
                >
                  Total Outstanding
                </Text>
              </View>
            </View>

            {/* Big amount */}
            <Text
              style={[
                styles.heroAmount,
                { fontFamily: fonts.mono.bold },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            >
              {formatINR(stats.pendingRecovery)}
            </Text>

            {/* Divider line */}
            <View style={styles.heroDivider} />

            {/* Bottom row: Total Lent & Contacts */}
            <View style={styles.heroBottomRow}>
              <View style={styles.heroSubStat}>
                <Text
                  style={[
                    styles.heroSubLabel,
                    { fontFamily: fonts.body.regular },
                  ]}
                >
                  Total Lent
                </Text>
                <Text
                  style={[
                    styles.heroSubValue,
                    { fontFamily: fonts.mono.regular },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                >
                  {formatINR(stats.totalLent)}
                </Text>
              </View>
              <View style={styles.heroSubDivider} />
              <View style={styles.heroSubStat}>
                <Text
                  style={[
                    styles.heroSubLabel,
                    { fontFamily: fonts.body.regular },
                  ]}
                >
                  Contacts
                </Text>
                <Text
                  style={[
                    styles.heroSubValue,
                    { fontFamily: fonts.mono.regular },
                  ]}
                >
                  {contacts.length}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* ─── Stat Pills Row ─── */}
        <View style={styles.statRow}>
          <StatPill
            icon="file-text"
            value={String(totalRecords)}
            label="Records"
            delay={250}
            colors={colors}
            fonts={fonts}
            isDark={isDark}
          />
          <StatPill
            icon="clock"
            value={String(pendingCount)}
            label="Pending"
            delay={350}
            colors={colors}
            fonts={fonts}
            isDark={isDark}
          />
          <StatPill
            icon="check-circle"
            value={String(paidCount)}
            label="Paid"
            delay={450}
            colors={colors}
            fonts={fonts}
            isDark={isDark}
          />
        </View>

        {/* ─── Recent Transactions Header ─── */}
        {recentEntries.length > 0 && (
          <Animated.View
            entering={FadeInDown.duration(400).delay(500)}
            style={styles.sectionHeader}
          >
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: fonts.heading.semiBold },
              ]}
            >
              Recent Activity
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('HistoryTab')}
              activeOpacity={0.7}
              style={[styles.seeAllBtn, { backgroundColor: colors.accentMuted }]}
            >
              <Text
                style={[
                  styles.seeAll,
                  { color: colors.accent, fontFamily: fonts.body.semiBold },
                ]}
              >
                See All
              </Text>
              <Feather name="chevron-right" size={14} color={colors.accent} />
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
    ),
    [stats, colors, fonts, isDark, contacts.length, totalRecords, pendingCount, paidCount, recentEntries.length, navigation, currencyCode]
  );

  const ListEmpty = useCallback(
    () => (
      <EmptyState
        icon="dollar-sign"
        title="No transactions yet"
        subtitle="Tap the + button to record your first lending"
        action={
          <TouchableOpacity
            style={[styles.ctaBtn, { backgroundColor: colors.accent }]}
            onPress={() => navigation.navigate('AddLend')}
            activeOpacity={0.85}
          >
            <Feather name="plus" size={18} color="#FFF" />
            <Text
              style={[
                styles.ctaBtnText,
                { fontFamily: fonts.body.semiBold },
              ]}
            >
              Add First Lending
            </Text>
          </TouchableOpacity>
        }
      />
    ),
    [colors, fonts, navigation]
  );

  return (
    <ScreenWrapper noPadding>
      <FlatList
        data={recentEntries}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerSection: {
    paddingBottom: 8,
  },
  greetingRow: {
    marginBottom: 16,
  },
  greeting: {
    fontSize: 13,
    marginBottom: 2,
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 26,
    letterSpacing: -0.5,
  },

  // ─── Hero Card ───
  heroCardWrapper: {
    marginBottom: 16,
  },
  heroCard: {
    borderRadius: 24,
    padding: 22,
    paddingBottom: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  heroDecoCircle1: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -30,
    right: -20,
  },
  heroDecoCircle2: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -20,
    left: -15,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroLabelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  heroLabelText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  heroAmount: {
    fontSize: 34,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  heroDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginBottom: 14,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroSubStat: {
    flex: 1,
  },
  heroSubDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginHorizontal: 16,
  },
  heroSubLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 3,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  heroSubValue: {
    fontSize: 18,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },

  // ─── Stat Pills ───
  statRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 17,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  statPillIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statPillText: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  statPillValue: {
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  statPillLabel: {
    fontSize: 10,
    letterSpacing: 0.2,
    marginTop: 2,
  },

  // ─── Section Header ───
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    letterSpacing: -0.2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  seeAll: {
    fontSize: 12,
  },

  // ─── List ───
  list: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },

  // ─── CTA Button ───
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
  },
  ctaBtnText: {
    color: '#FFF',
    fontSize: 15,
  },
});
