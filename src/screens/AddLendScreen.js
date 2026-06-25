import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { useCurrency } from '../context/CurrencyContext';
import { Avatar } from '../components/Avatar';
import { AlertModal } from '../components/AlertModal';
import { formatINR } from '../utils/formatting';

export default function AddLendScreen({ navigation }) {
  const { colors, fonts } = useTheme();
  const { contacts, addContact, addEntry } = useData();
  const { currentCurrency } = useCurrency(); // Subscribe to currency changes
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState('contact'); // 'contact' | 'details'
  const [selectedContact, setSelectedContact] = useState(null);
  const [contactSearch, setContactSearch] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  // Modal state
  const [showCreateError, setShowCreateError] = useState(false);
  const [showInvalidAmount, setShowInvalidAmount] = useState(false);
  const [showSaveError, setShowSaveError] = useState(false);

  const filteredContacts = useMemo(() => {
    if (!contactSearch.trim()) return contacts;
    const q = contactSearch.toLowerCase();
    return contacts.filter(c => c.name.toLowerCase().includes(q));
  }, [contacts, contactSearch]);

  const canCreateNew = contactSearch.trim().length > 0 &&
    !contacts.some(c => c.name.toLowerCase() === contactSearch.toLowerCase());

  const handleSelectContact = (contact) => {
    setSelectedContact(contact);
    setStep('details');
  };

  const handleCreateAndSelect = async () => {
    try {
      const newContact = await addContact({ name: contactSearch.trim() });
      setSelectedContact(newContact);
      setStep('details');
    } catch (e) {
      setShowCreateError(true);
    }
  };

  const handleSave = async () => {
    if (!amount || Number(amount) <= 0) {
      setShowInvalidAmount(true);
      return;
    }
    if (savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    try {
      let parsedDueDate = null;
      if (dueDate.trim()) {
        // Parse DD/MM/YYYY format
        const parts = dueDate.split('/');
        if (parts.length === 3) {
          const d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
          if (!isNaN(d.getTime())) parsedDueDate = d.toISOString();
        }
      }

      await addEntry({
        contactId: selectedContact.id,
        amountLent: Number(amount),
        note: note.trim() || null,
        dueDate: parsedDueDate,
      });

      navigation.goBack();
    } catch (e) {
      setShowSaveError(true);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity
          onPress={() => {
            if (step === 'details') {
              setStep('contact');
            } else {
              navigation.goBack();
            }
          }}
          activeOpacity={0.7}
        >
          <Feather name="x" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.heading.semiBold }]}>
          {step === 'contact' ? 'Select Contact' : 'Add Lending'}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      {step === 'contact' ? (
        /* Contact Selection */
        <Animated.View entering={FadeInDown.duration(300)} style={styles.flex}>
          <View style={styles.searchRow}>
            <View style={[styles.searchInput, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Feather name="search" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchText, { color: colors.text, fontFamily: fonts.body.regular }]}
                placeholder="Search or add new contact..."
                placeholderTextColor={colors.textMuted}
                value={contactSearch}
                onChangeText={setContactSearch}
                autoFocus
              />
            </View>
          </View>

          {canCreateNew && (
            <Animated.View entering={FadeInDown.duration(300)}>
              <TouchableOpacity
                style={[styles.createRow, { borderColor: colors.accent }]}
                onPress={handleCreateAndSelect}
                activeOpacity={0.7}
              >
                <View style={[styles.createIcon, { backgroundColor: colors.accentMuted }]}>
                  <Feather name="user-plus" size={18} color={colors.accent} />
                </View>
                <View style={styles.createInfo}>
                  <Text style={[styles.createLabel, { color: colors.accent, fontFamily: fonts.body.semiBold }]}>
                    Add "{contactSearch.trim()}"
                  </Text>
                  <Text style={[styles.createSub, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
                    Create new contact
                  </Text>
                </View>
                <Feather name="plus" size={18} color={colors.accent} />
              </TouchableOpacity>
            </Animated.View>
          )}

          <FlatList
            data={filteredContacts}
            keyExtractor={item => item.id}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.duration(300).delay(index * 40)}>
                <TouchableOpacity
                  style={[styles.contactItem, { borderBottomColor: colors.divider }]}
                  onPress={() => handleSelectContact(item)}
                  activeOpacity={0.7}
                >
                  <Avatar
                    name={item.name}
                    initials={item.initials}
                    avatarColor={item.avatarColor}
                    size={40}
                  />
                  <Text style={[styles.contactName, { color: colors.text, fontFamily: fonts.body.medium }]}>
                    {item.name}
                  </Text>
                  <Feather name="chevron-right" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </Animated.View>
            )}
            contentContainerStyle={styles.contactList}
            showsVerticalScrollIndicator={false}
          />
        </Animated.View>
      ) : (
        /* Entry Details */
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={[styles.detailsScroll, { paddingBottom: insets.bottom + 20 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Selected contact chip */}
            <Animated.View entering={FadeInDown.duration(300)}>
              <TouchableOpacity
                style={[styles.selectedContact, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                onPress={() => setStep('contact')}
                activeOpacity={0.7}
              >
                <Avatar
                  name={selectedContact.name}
                  initials={selectedContact.initials}
                  avatarColor={selectedContact.avatarColor}
                  size={36}
                />
                <Text style={[styles.selectedName, { color: colors.text, fontFamily: fonts.body.semiBold }]}>
                  {selectedContact.name}
                </Text>
                <Feather name="edit-2" size={14} color={colors.textMuted} />
              </TouchableOpacity>
            </Animated.View>

            {/* Amount */}
            <Animated.View entering={FadeInDown.duration(300).delay(100)} style={styles.amountSection}>
              <Text style={[styles.amountLabel, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Amount Lent
              </Text>
              <View style={[styles.amountBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={[styles.rupee, { color: colors.accent, fontFamily: fonts.mono.regular }]}>{currentCurrency.symbol}</Text>
                <TextInput
                  style={[styles.amountInput, { color: colors.text, fontFamily: fonts.mono.regular }]}
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  autoFocus
                />
              </View>
              {!!amount && Number(amount) > 0 && (
                <Text style={[styles.amountPreview, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
                  {formatINR(Number(amount))}
                </Text>
              )}
            </Animated.View>

            {/* Note */}
            <Animated.View entering={FadeInDown.duration(300).delay(200)} style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Note (optional)
              </Text>
              <TextInput
                style={[styles.textInput, { color: colors.text, backgroundColor: colors.card, borderColor: colors.cardBorder, fontFamily: fonts.body.regular }]}
                placeholder="e.g. Dinner at Barbeque Nation"
                placeholderTextColor={colors.textMuted}
                value={note}
                onChangeText={setNote}
              />
            </Animated.View>

            {/* Due Date */}
            <Animated.View entering={FadeInDown.duration(300).delay(300)} style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: fonts.body.medium }]}>
                Due Date (optional)
              </Text>
              <View style={[styles.dateRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Feather name="calendar" size={18} color={colors.textMuted} />
                <TextInput
                  style={[styles.dateInput, { color: colors.text, fontFamily: fonts.body.regular }]}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={colors.textMuted}
                  value={dueDate}
                  onChangeText={setDueDate}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
              <View style={[styles.infoCard, { backgroundColor: colors.accentMuted }]}>
                <Feather name="info" size={14} color={colors.accent} />
                <Text style={[styles.infoCardText, { color: colors.accent, fontFamily: fonts.body.regular }]}>
                  Date & time will be recorded automatically.
                </Text>
              </View>
            </Animated.View>

            {/* Save Button */}
            <Animated.View entering={FadeInUp.duration(400).delay(400)}>
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { backgroundColor: amount && Number(amount) > 0 ? colors.accent : colors.cardBorder },
                ]}
                onPress={handleSave}
                activeOpacity={0.85}
                disabled={saving || !amount || Number(amount) <= 0}
              >
                <Feather name="check" size={20} color="#FFF" />
                <Text style={[styles.saveBtnText, { fontFamily: fonts.body.semiBold }]}>
                  {saving ? 'Saving...' : 'Record Lending'}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Create Contact Error */}
      <AlertModal
        visible={showCreateError}
        onClose={() => setShowCreateError(false)}
        title="Error"
        description="Failed to create contact. Please try again."
        variant="error"
        icon="user-x"
        colors={colors}
        fonts={fonts}
      />

      {/* Invalid Amount */}
      <AlertModal
        visible={showInvalidAmount}
        onClose={() => setShowInvalidAmount(false)}
        title="Invalid Amount"
        description="Please enter a valid amount greater than zero."
        variant="warning"
        icon="alert-triangle"
        colors={colors}
        fonts={fonts}
      />

      {/* Save Entry Error */}
      <AlertModal
        visible={showSaveError}
        onClose={() => setShowSaveError(false)}
        title="Error"
        description="Failed to save entry. Please try again."
        variant="error"
        icon="alert-circle"
        colors={colors}
        fonts={fonts}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 18 },
  searchRow: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  searchText: { flex: 1, fontSize: 15, height: '100%' },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 12,
  },
  createIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createInfo: { flex: 1 },
  createLabel: { fontSize: 15 },
  createSub: { fontSize: 12, marginTop: 1 },
  contactList: {
    paddingHorizontal: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  contactName: { flex: 1, fontSize: 15 },
  detailsScroll: {
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 20,
  },
  selectedContact: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  selectedName: { flex: 1, fontSize: 15 },
  amountSection: { gap: 8 },
  amountLabel: { fontSize: 13, marginLeft: 4 },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 20,
    height: 72,
    gap: 8,
  },
  rupee: { fontSize: 32 },
  amountInput: { flex: 1, fontSize: 36, height: '100%' },
  amountPreview: { fontSize: 13, marginLeft: 4 },
  inputGroup: { gap: 6 },
  inputLabel: { fontSize: 13, marginLeft: 4 },
  textInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  dateInput: { flex: 1, fontSize: 15, height: '100%' },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    marginTop: 4,
    gap: 8,
  },
  infoCardText: {
    fontSize: 12,
    flex: 1,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 56,
    borderRadius: 16,
    marginTop: 8,
  },
  saveBtnText: { color: '#FFF', fontSize: 17 },
});
