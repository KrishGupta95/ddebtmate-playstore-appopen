import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import Animated, { FadeInDown, FadeInRight, Layout } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { useCurrency } from '../context/CurrencyContext';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Avatar } from '../components/Avatar';
import { EmptyState } from '../components/EmptyState';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatINR } from '../utils/formatting';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function ContactsScreen({ navigation }) {
  const { colors, fonts, fontSizes, radii } = useTheme();
  const { contacts, entries, deleteContact } = useData();
  const { currencyCode } = useCurrency(); // Subscribe to currency changes
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const contactsWithStats = useMemo(() => {
    return contacts
      .map(contact => {
        const contactEntries = entries.filter(e => e.contactId === contact.id);
        const activeDebts = contactEntries.filter(e => e.status !== 'paid').length;
        const pendingAmount = contactEntries
          .filter(e => e.status !== 'paid')
          .reduce((sum, e) => sum + (e.amountLent - e.amountReturned), 0);
        return { ...contact, activeDebts, pendingAmount };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, entries]);

  const filtered = useMemo(() => {
    if (!search.trim()) return contactsWithStats;
    const q = search.toLowerCase();
    return contactsWithStats.filter(c => c.name.toLowerCase().includes(q));
  }, [contactsWithStats, search]);

  // Group by first letter
  const sections = useMemo(() => {
    const groups = {};
    filtered.forEach(c => {
      const letter = c.name[0].toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(c);
    });
    const result = [];
    Object.keys(groups).sort().forEach(letter => {
      result.push({ type: 'header', letter });
      groups[letter].forEach((c, idx) => result.push({ type: 'contact', ...c, idx }));
    });
    return result;
  }, [filtered]);

  const handleDelete = (contact) => {
    setDeleteTarget(contact);
    setShowDeleteModal(true);
  };

  const confirmDelete = useCallback(() => {
    if (deleteTarget) {
      deleteContact(deleteTarget.id);
    }
    setShowDeleteModal(false);
    setDeleteTarget(null);
  }, [deleteTarget, deleteContact]);

  const renderItem = useCallback(({ item, index }) => {
    if (item.type === 'header') {
      return (
        <Text
          style={[
            styles.sectionLetter,
            { color: colors.textMuted, fontFamily: fonts.heading.semiBold },
          ]}
        >
          {item.letter}
        </Text>
      );
    }

    return (
      <Animated.View entering={FadeInDown.duration(400).delay(item.idx * 50)}>
        <TouchableOpacity
          style={[styles.contactRow, { borderBottomColor: colors.divider }]}
          onPress={() => navigation.navigate('ContactDetail', { contactId: item.id })}
          onLongPress={() => handleDelete(item)}
          activeOpacity={0.7}
        >
          <Avatar
            name={item.name}
            initials={item.initials}
            avatarColor={item.avatarColor}
            size={44}
          />
          <View style={styles.contactInfo}>
            <Text
              style={[styles.contactName, { color: colors.text, fontFamily: fonts.body.semiBold }]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            <Text style={[styles.contactMeta, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>
              {item.activeDebts} active debt{item.activeDebts !== 1 ? 's' : ''}
            </Text>
          </View>
          {item.pendingAmount > 0 && (
            <Text style={[styles.pendingAmt, { color: colors.warning, fontFamily: fonts.mono.regular }]}>
              {formatINR(item.pendingAmount)}
            </Text>
          )}
          <Feather name="chevron-right" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </Animated.View>
    );
  }, [colors, fonts, navigation, currencyCode]);

  return (
    <ScreenWrapper noPadding>
      <View style={styles.searchRow}>
        <View style={[styles.searchInput, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={[styles.searchText, { color: colors.text, fontFamily: fonts.body.regular }]}
            placeholder="Search contacts..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <FlatList
        data={sections}
        keyExtractor={(item, i) => item.type === 'header' ? `h_${item.letter}` : item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title={search ? 'No matches found' : 'No contacts yet'}
            subtitle={
              search
                ? `No contacts matching "${search}"`
                : 'Add your first lending to create a contact'
            }
          />
        }
      />

      {/* Delete Contact Confirmation Modal */}
      <ConfirmModal
        visible={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        title="Delete Contact"
        description={deleteTarget ? `Remove ${deleteTarget.name} and all their transactions? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        icon="user-x"
        colors={colors}
        fonts={fonts}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  searchRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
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
  searchText: {
    flex: 1,
    fontSize: 15,
    height: '100%',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sectionLetter: {
    fontSize: 13,
    paddingTop: 16,
    paddingBottom: 6,
    paddingLeft: 4,
    letterSpacing: 1,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 15,
    marginBottom: 2,
  },
  contactMeta: {
    fontSize: 12,
  },
  pendingAmt: {
    fontSize: 14,
    marginRight: 4,
  },
});
