import React, { memo, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
} from 'react-native';
import Animated, { FadeInDown, FadeIn, FadeOut } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { useCurrency } from '../context/CurrencyContext';
import { TopBar } from '../components/TopBar';
import { BannerAd } from '../components/BannerAd';
import { Avatar } from '../components/Avatar';
import { StatusChip } from '../components/StatusChip';
import { EmptyState } from '../components/EmptyState';
import { ConfettiExplosion } from '../components/ConfettiExplosion';
import { ConfirmModal } from '../components/ConfirmModal';
import { AlertModal } from '../components/AlertModal';
import { formatINR, formatTimestamp, formatDate, daysUntilDue } from '../utils/formatting';
import { useAds } from '../context/AdContext';

const RecordReturnModal = memo(function RecordReturnModal({
  visible,
  onClose,
  onSubmit,
  contact,
  stats,
  currentCurrency,
  colors,
  fonts,
  insets,
}) {
  const scrollRef = useRef(null);
  const focusedFieldRef = useRef(null);
  const isSubmittingRef = useRef(false);
  const [returnAmount, setReturnAmount] = useState('');
  const [returnNote, setReturnNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setReturnAmount('');
      setReturnNote('');
    }
  }, [visible]);

  const scrollFocusedInputIntoView = useCallback(() => {
    requestAnimationFrame(() => {
      if (focusedFieldRef.current === 'note') {
        scrollRef.current?.scrollToEnd({ animated: true });
        return;
      }

      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    const showSubscription = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      scrollFocusedInputIntoView
    );

    return () => {
      showSubscription.remove();
    };
  }, [scrollFocusedInputIntoView, visible]);

  const [showTooMuchAlert, setShowTooMuchAlert] = useState(false);

  const amount = Number(returnAmount);
  const hasValidAmount = !!returnAmount && amount > 0;
  const remainingAfterReturn = Math.max(0, stats.pending - (hasValidAmount ? amount : 0));

  const handleSubmit = useCallback(async () => {
    if (!hasValidAmount || isSubmittingRef.current) return;
    if (amount > stats.pending) {
      setShowTooMuchAlert(true);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit({
        amount,
        note: returnNote,
      });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [amount, hasValidAmount, onSubmit, returnNote, stats.pending]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        enabled
        keyboardVerticalOffset={0}
        style={styles.modalContainer}
      >
        <Animated.View
          entering={FadeIn.duration(140)}
          exiting={FadeOut.duration(100)}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalDismissArea} onPress={onClose} />
          <Animated.View
            entering={FadeIn.duration(120)}
            exiting={FadeOut.duration(90)}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.cardBorder,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: colors.text, fontFamily: fonts.heading.semiBold }]}>
                  Record Return
                </Text>
                <Text style={[styles.sheetSubtitle, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
                  Add a repayment from {contact.name}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={[styles.sheetCloseBtn, { backgroundColor: colors.backgroundSecondary }]}
                activeOpacity={0.7}
              >
                <Feather name="x" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>

            {stats.pending > 0 && (
              <View style={[styles.sheetInfo, { backgroundColor: colors.backgroundSecondary }]}>
                <Text style={[styles.sheetInfoText, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
                  Total Outstanding: {formatINR(stats.pending)}
                </Text>
              </View>
            )}

            <ScrollView
              ref={scrollRef}
              style={styles.sheetScroll}
              contentContainerStyle={styles.sheetScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.sheetInputGroup}>
                <Text style={[styles.sheetLabel, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                  Return Amount
                </Text>
                <View style={[styles.amountInputRow, { backgroundColor: colors.backgroundSecondary, borderColor: colors.cardBorder }]}>
                  <Text style={[styles.rupeeSymbol, { color: colors.accent, fontFamily: fonts.mono.regular }]}>{currentCurrency.symbol}</Text>
                  <TextInput
                    style={[styles.amountInput, { color: colors.text, fontFamily: fonts.mono.regular }]}
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                    value={returnAmount}
                    onChangeText={setReturnAmount}
                    onFocus={() => {
                      focusedFieldRef.current = 'amount';
                      scrollFocusedInputIntoView();
                    }}
                    keyboardType="numeric"
                  />
                </View>
                <Text
                  style={[
                    styles.afterText,
                    {
                      color: colors.textMuted,
                      fontFamily: fonts.body.regular,
                      opacity: hasValidAmount ? 1 : 0,
                    },
                  ]}
                >
                  After this: {formatINR(remainingAfterReturn)} remaining
                </Text>
              </View>

              <View style={styles.sheetInputGroup}>
                <Text style={[styles.sheetLabel, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                  Note (optional)
                </Text>
                <TextInput
                  style={[styles.noteInput, { color: colors.text, backgroundColor: colors.backgroundSecondary, borderColor: colors.cardBorder, fontFamily: fonts.body.regular }]}
                  placeholder="e.g. GPay transfer"
                  placeholderTextColor={colors.textMuted}
                  value={returnNote}
                  onChangeText={setReturnNote}
                  onFocus={() => {
                    focusedFieldRef.current = 'note';
                    scrollFocusedInputIntoView();
                  }}
                />
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[
                styles.sheetBtn,
	                {
	                  backgroundColor:
	                    hasValidAmount && !isSubmitting ? colors.accent : colors.cardBorder,
	                },
	              ]}
	              onPress={handleSubmit}
	              activeOpacity={0.85}
	              disabled={!hasValidAmount || isSubmitting}
	            >
              <Text style={[styles.sheetBtnText, { fontFamily: fonts.body.semiBold }]}>
                Record Return
              </Text>
            </TouchableOpacity>

            {/* Too Much Alert */}
            <AlertModal
              visible={showTooMuchAlert}
              onClose={() => setShowTooMuchAlert(false)}
              title="Too Much"
              description={`Outstanding is only ${formatINR(stats.pending)}`}
              variant="warning"
              icon="alert-triangle"
              colors={colors}
              fonts={fonts}
            />
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

export default function ContactDetailScreen({ route, navigation }) {
  const { contactId } = route.params;
  const { colors, fonts } = useTheme();
  const { getContactById, getContactEntries, recordContactReturn, markContactFullyPaid } = useData();
  const { currentCurrency } = useCurrency();
  const insets = useSafeAreaInsets();
  const ads = useAds();

  const contact = getContactById(contactId);
  const entries = getContactEntries(contactId);

  const [showConfetti, setShowConfetti] = useState(false);
  const [isReturnModalVisible, setIsReturnModalVisible] = useState(false);
  const [showMarkAllPaidModal, setShowMarkAllPaidModal] = useState(false);
  const [showRecordReturnError, setShowRecordReturnError] = useState(false);
  const isMutatingRef = useRef(false);

  // ─── Computed Stats ───
  const stats = useMemo(() => {
    const totalLent = entries.reduce((sum, e) => sum + e.amountLent, 0);
    const totalReturned = entries.reduce((sum, e) => sum + e.amountReturned, 0);
    const pending = totalLent - totalReturned;
    const activeCount = entries.filter(e => e.status !== 'paid').length;
    return { totalLent, totalReturned, pending, activeCount };
  }, [entries]);

  // ─── Unified Timeline ───
  // Merge lent entries and return records into one chronological list.
  // buildEntries() may split a single return across multiple lent entries
  // (waterfall allocation). We aggregate the splits back into one timeline
  // item per original payment by summing amounts keyed on ret.id.
  const timeline = useMemo(() => {
    // Pass 1: sum split amounts by original transaction ID
    const returnTotals = new Map();
    entries.forEach(entry => {
      entry.returns.forEach(ret => {
        returnTotals.set(ret.id, (returnTotals.get(ret.id) || 0) + ret.amount);
      });
    });

    // Pass 2: build timeline, one item per unique return transaction
    const items = [];
    const seenReturnIds = new Set();

    entries.forEach(entry => {
      // Lent item — unchanged
      items.push({
        id: `lent_${entry.id}`,
        type: 'lent',
        amount: entry.amountLent,
        timestamp: entry.createdAt,
        note: entry.note,
        status: entry.status,
        dueDate: entry.dueDate,
      });

      // Return items — deduplicate splits from the same original transaction
      entry.returns.forEach(ret => {
        if (seenReturnIds.has(ret.id)) return;
        seenReturnIds.add(ret.id);
        items.push({
          id: `ret_${ret.id}`,
          type: 'returned',
          amount: returnTotals.get(ret.id),
          timestamp: ret.returnedAt,
          note: ret.note,
        });
      });
    });

    // Sort newest first
    items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return items;
  }, [entries]);

  // ─── Handlers ───
  const openReturnModal = useCallback(() => {
    setIsReturnModalVisible(true);
  }, []);

  const closeReturnModal = useCallback(() => {
    setIsReturnModalVisible(false);
  }, []);

  const handleRecordReturn = useCallback(async ({ amount, note }) => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    try {
      await recordContactReturn(contactId, {
        amount,
        note,
      });
      closeReturnModal();
      const newPending = stats.pending - amount;
      if (newPending <= 0) {
        setShowConfetti(true);
      }
      // Notify ad manager of meaningful completed action
      ads.recordAction();
    } catch (e) {
      setShowRecordReturnError(true);
    } finally {
      isMutatingRef.current = false;
    }
  }, [ads, closeReturnModal, contactId, recordContactReturn, stats.pending]);

  const handleMarkAllPaid = useCallback(() => {
    if (stats.pending <= 0) return;
    setShowMarkAllPaidModal(true);
  }, [stats.pending]);

  const confirmMarkAllPaid = useCallback(async () => {
    if (isMutatingRef.current) return;
    isMutatingRef.current = true;
    try {
      setShowMarkAllPaidModal(false);
      await markContactFullyPaid(contactId);
      setShowConfetti(true);
      // Notify ad manager of meaningful completed action
      ads.recordAction();
    } finally {
      isMutatingRef.current = false;
    }
  }, [ads, contactId, markContactFullyPaid]);

  // ─── Timeline Item Renderer ───
  const renderTimelineItem = useCallback(({ item, index }) => {
    const isLent = item.type === 'lent';
    const days = isLent ? daysUntilDue(item.dueDate) : null;

    return (
      <Animated.View
        entering={FadeInDown.duration(400).delay(Math.min(index, 12) * 60)}
        style={[
          styles.timelineItem,
          {
            backgroundColor: colors.card,
            borderColor: colors.cardBorder,
          },
        ]}
      >
        {/* Left accent strip */}
        <View
          style={[
            styles.timelineStrip,
            { backgroundColor: isLent ? colors.accent : colors.mint },
          ]}
        />

        <View style={styles.timelineBody}>
          {/* Top row: type badge + amount */}
          <View style={styles.timelineTopRow}>
            <View style={styles.timelineTypeRow}>
              <View
                style={[
                  styles.typeBadge,
                  {
                    backgroundColor: isLent ? colors.accentMuted : colors.mintMuted,
                  },
                ]}
              >
                <Feather
                  name={isLent ? 'arrow-up-right' : 'arrow-down-left'}
                  size={12}
                  color={isLent ? colors.accent : colors.mint}
                />
                <Text
                  style={[
                    styles.typeBadgeText,
                    {
                      color: isLent ? colors.accent : colors.mint,
                      fontFamily: fonts.body.semiBold,
                    },
                  ]}
                >
                  {isLent ? 'Lent' : 'Returned'}
                </Text>
              </View>
              {isLent && !!item.status && (
                <StatusChip status={item.status} small />
              )}
            </View>
            <Text
              style={[
                styles.timelineAmount,
                {
                  color: isLent ? colors.text : colors.mint,
                  fontFamily: fonts.mono.regular,
                },
              ]}
            >
              {isLent ? '' : '+'}{formatINR(item.amount)}
            </Text>
          </View>

          {/* Date */}
          <Text
            style={[
              styles.timelineDate,
              { color: colors.textMuted, fontFamily: fonts.body.regular },
            ]}
          >
            {formatTimestamp(item.timestamp)}
          </Text>

          {/* Note */}
          {!!item.note && (
            <Text
              style={[
                styles.timelineNote,
                { color: colors.textMuted, fontFamily: fonts.body.regular },
              ]}
              numberOfLines={2}
            >
              {item.note}
            </Text>
          )}

          {/* Due date badge (lent only) */}
          {isLent && !!item.dueDate && (
            <View
              style={[
                styles.dueRow,
                {
                  backgroundColor:
                    days && days < 0 ? colors.dangerMuted : colors.accentMuted,
                },
              ]}
            >
              <Feather
                name="calendar"
                size={11}
                color={days && days < 0 ? colors.danger : colors.accent}
              />
              <Text
                style={[
                  styles.dueText,
                  {
                    color: days && days < 0 ? colors.danger : colors.accent,
                    fontFamily: fonts.body.medium,
                  },
                ]}
              >
                Due {formatDate(item.dueDate)}
                {days !== null &&
                  ` (${days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`})`}
              </Text>
            </View>
          )}
        </View>
      </Animated.View>
    );
  }, [colors, fonts, currentCurrency]);

  if (!contact) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <TopBar showBack onBack={() => navigation.goBack()} />
        <EmptyState icon="user-x" title="Contact not found" />
        <BannerAd />
      </View>
    );
  }

  // ─── List Header: Profile + Stats + Global Actions + Timeline Title ───
  const ListHeader = (
    <View style={styles.profileHeader}>
      {/* Profile */}
      <Animated.View entering={FadeIn.duration(400)} style={styles.profileRow}>
        <Avatar
          name={contact.name}
          initials={contact.initials}
          avatarColor={contact.avatarColor}
          size={64}
        />
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.text, fontFamily: fonts.heading.bold }]}>
            {contact.name}
          </Text>
          <Text style={[styles.profileMeta, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
            {stats.activeCount} active • {entries.length} total
          </Text>
        </View>
      </Animated.View>

      {/* Stats Row */}
      <Animated.View entering={FadeInDown.duration(400).delay(200)} style={styles.statsRow}>
        <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: fonts.body.medium }]}>
            Total Lent
          </Text>
          <Text style={[styles.statValue, { color: colors.accent, fontFamily: fonts.mono.regular }]}>
            {formatINR(stats.totalLent)}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: fonts.body.medium }]}>
            Returned
          </Text>
          <Text style={[styles.statValue, { color: colors.mint, fontFamily: fonts.mono.regular }]}>
            {formatINR(stats.totalReturned)}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted, fontFamily: fonts.body.medium }]}>
            Pending
          </Text>
          <Text style={[styles.statValue, { color: colors.warning, fontFamily: fonts.mono.regular }]}>
            {formatINR(stats.pending)}
          </Text>
        </View>
      </Animated.View>

      {/* ─── Global Action Buttons ─── */}
      {stats.pending > 0 && (
        <Animated.View entering={FadeInDown.duration(400).delay(300)} style={styles.globalActions}>
          <TouchableOpacity
            style={[styles.globalBtn, { backgroundColor: colors.accent }]}
            onPress={openReturnModal}
            activeOpacity={0.85}
          >
            <Feather name="corner-down-left" size={16} color="#FFF" />
            <Text style={[styles.globalBtnText, { fontFamily: fonts.body.semiBold }]}>
              Record Return
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.globalBtnOutline, { borderColor: colors.mint }]}
            onPress={handleMarkAllPaid}
            activeOpacity={0.7}
          >
            <Feather name="check-circle" size={16} color={colors.mint} />
            <Text style={[styles.globalBtnOutlineText, { color: colors.mint, fontFamily: fonts.body.semiBold }]}>
              Mark All Paid
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Timeline Title */}
      <Animated.View entering={FadeInDown.duration(400).delay(400)}>
        <Text style={[styles.timelineTitle, { color: colors.text, fontFamily: fonts.heading.semiBold }]}>
          Transaction History
        </Text>
      </Animated.View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TopBar showBack onBack={() => navigation.goBack()} />

      <FlatList
        data={timeline}
        keyExtractor={item => item.id}
        renderItem={renderTimelineItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <EmptyState
            icon="file-text"
            title="No transactions"
            subtitle={`No lending records with ${contact.name}`}
          />
        }
      />

      <BannerAd />

      <RecordReturnModal
        visible={isReturnModalVisible}
        onClose={closeReturnModal}
        onSubmit={handleRecordReturn}
        contact={contact}
        stats={stats}
        currentCurrency={currentCurrency}
        colors={colors}
        fonts={fonts}
        insets={insets}
      />

      {/* Mark All Paid Confirmation */}
      <ConfirmModal
        visible={showMarkAllPaidModal}
        onClose={() => setShowMarkAllPaidModal(false)}
        onConfirm={confirmMarkAllPaid}
        title="Mark All Paid"
        description={`This will mark all outstanding (${formatINR(stats.pending)}) as returned for ${contact.name}.`}
        confirmLabel="Confirm"
        cancelLabel="Cancel"
        variant="success"
        icon="check-circle"
        colors={colors}
        fonts={fonts}
      />

      {/* Record Return Error Alert */}
      <AlertModal
        visible={showRecordReturnError}
        onClose={() => setShowRecordReturnError(false)}
        title="Error"
        description="Failed to record return. Please try again."
        variant="error"
        icon="alert-circle"
        colors={colors}
        fonts={fonts}
      />

      <ConfettiExplosion visible={showConfetti} onFinish={() => setShowConfetti(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  // ─── Profile ───
  profileHeader: {
    paddingTop: 16,
    paddingBottom: 8,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 24, letterSpacing: -0.3 },
  profileMeta: { fontSize: 13, marginTop: 2 },

  // ─── Stats ───
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
  },
  statLabel: { fontSize: 11, marginBottom: 4 },
  statValue: { fontSize: 15 },

  // ─── Global Actions ───
  globalActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  globalBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 14,
  },
  globalBtnText: {
    color: '#FFF',
    fontSize: 14,
  },
  globalBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  globalBtnOutlineText: {
    fontSize: 14,
  },

  // ─── Timeline ───
  timelineTitle: { fontSize: 18, marginBottom: 14 },
  timelineItem: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 16,
    marginBottom: 10,
    overflow: 'hidden',
  },
  timelineStrip: {
    width: 4,
  },
  timelineBody: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  timelineTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timelineTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeBadgeText: {
    fontSize: 11,
  },
  timelineAmount: { fontSize: 17 },
  timelineDate: { fontSize: 12, marginTop: 2 },
  timelineNote: { fontSize: 12, marginTop: 4 },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  dueText: { fontSize: 11 },

  // ─── Return Modal ───
  modalContainer: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalDismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 24,
    paddingTop: 18,
    gap: 16,
    maxHeight: '92%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  sheetTitle: { fontSize: 20 },
  sheetSubtitle: { fontSize: 12, marginTop: 3 },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetInfo: {
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  sheetInfoText: { fontSize: 13 },
  sheetScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  sheetScrollContent: {
    gap: 16,
    paddingBottom: 2,
  },
  sheetInputGroup: { gap: 6 },
  sheetLabel: { fontSize: 13, marginLeft: 4 },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 56,
    gap: 8,
  },
  rupeeSymbol: { fontSize: 22 },
  amountInput: { flex: 1, fontSize: 28, height: '100%' },
  afterText: { fontSize: 12, marginLeft: 4 },
  noteInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 15,
  },
  sheetBtn: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBtnText: { color: '#FFF', fontSize: 16 },
});
