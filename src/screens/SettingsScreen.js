import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Avatar } from '../components/Avatar';
import { CurrencySelector } from '../components/CurrencySelector';
import { ConfirmModal } from '../components/ConfirmModal';

function SettingsRow({ icon, label, sublabel, onPress, right, colors, fonts, delay = 0 }) {
  return (
    <Animated.View entering={FadeInDown.duration(400).delay(delay)}>
      <TouchableOpacity
        style={[styles.row, { borderBottomColor: colors.divider }]}
        onPress={onPress}
        activeOpacity={onPress ? 0.7 : 1}
        disabled={!onPress}
      >
        <View style={[styles.rowIcon, { backgroundColor: colors.accentMuted }]}>
          <Feather name={icon} size={16} color={colors.accent} />
        </View>
        <View style={styles.rowContent}>
          <Text style={[styles.rowLabel, { color: colors.text, fontFamily: fonts.body.medium }]}>{label}</Text>
          {!!sublabel && <Text style={[styles.rowSub, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>{sublabel}</Text>}
        </View>
        {right || <Feather name="chevron-right" size={18} color={colors.textMuted} />}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function SettingsScreen({ navigation }) {
  const { colors, fonts, isDark, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { clearAllData, entries, contacts } = useData();
  const insets = useSafeAreaInsets();

  // Modal state
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [showClearDataModal, setShowClearDataModal] = useState(false);

  const handleSignOut = useCallback(() => {
    setShowSignOutModal(true);
  }, []);

  const handleClearData = useCallback(() => {
    setShowClearDataModal(true);
  }, []);

  const confirmSignOut = useCallback(() => {
    setShowSignOutModal(false);
    signOut();
  }, [signOut]);

  const confirmClearData = useCallback(() => {
    setShowClearDataModal(false);
    clearAllData();
  }, [clearAllData]);

  return (
    <ScreenWrapper noPadding>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: colors.text, fontFamily: fonts.heading.bold }]}>Settings</Text>

        {/* Account Section */}
        {user ? (
          <Animated.View entering={FadeInDown.duration(400)} style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Avatar name={user.name} size={52} avatarColor={colors.accent} />
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: colors.text, fontFamily: fonts.heading.semiBold }]}>{user.name}</Text>
              <Text style={[styles.profileEmail, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>{user.email}</Text>
            </View>
            <TouchableOpacity onPress={handleSignOut} style={[styles.signOutBtn, { backgroundColor: colors.dangerMuted }]} activeOpacity={0.7}>
              <Feather name="log-out" size={16} color={colors.danger} />
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(400)}>
            <TouchableOpacity
              style={[styles.signInCard, { backgroundColor: colors.card, borderColor: colors.accent }]}
              onPress={() => navigation.navigate('SignIn')}
              activeOpacity={0.7}
            >
              <View style={[styles.signInIcon, { backgroundColor: colors.accentMuted }]}>
                <Feather name="user" size={20} color={colors.accent} />
              </View>
              <View style={styles.signInInfo}>
                <Text style={[styles.signInTitle, { color: colors.text, fontFamily: fonts.body.semiBold }]}>Sign In / Sign Up</Text>
                <Text style={[styles.signInSub, { color: colors.textMuted, fontFamily: fonts.body.regular }]}>Sync your data across devices</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.accent} />
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Appearance */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted, fontFamily: fonts.body.semiBold }]}>APPEARANCE</Text>
        <SettingsRow
          icon="moon"
          label="Dark Mode"
          sublabel={isDark ? 'On' : 'Off'}
          colors={colors}
          fonts={fonts}
          delay={100}
          right={
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.accentMuted }}
              thumbColor={isDark ? colors.accent : colors.textMuted}
            />
          }
        />

        <CurrencySelector />

        {/* Data */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted, fontFamily: fonts.body.semiBold }]}>DATA</Text>
        <SettingsRow icon="download" label="Export Data" sublabel="Coming soon" colors={colors} fonts={fonts} delay={200} />
        <SettingsRow
          icon="trash-2"
          label="Clear All Data"
          sublabel={`${contacts.length} contacts, ${entries.length} entries`}
          onPress={handleClearData}
          colors={colors}
          fonts={fonts}
          delay={250}
        />

        {/* About */}
        <Text style={[styles.sectionTitle, { color: colors.textMuted, fontFamily: fonts.body.semiBold }]}>ABOUT</Text>
        <SettingsRow icon="info" label="Version" sublabel="1.0.0" colors={colors} fonts={fonts} delay={300} right={null} />
        <SettingsRow icon="heart" label="Made with love" sublabel="for Gen Z Indians" colors={colors} fonts={fonts} delay={350} right={null} />

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Sign Out Confirmation Modal */}
      <ConfirmModal
        visible={showSignOutModal}
        onClose={() => setShowSignOutModal(false)}
        onConfirm={confirmSignOut}
        title="Sign Out"
        description="Are you sure you want to sign out? You can always sign back in to sync your data."
        confirmLabel="Sign Out"
        cancelLabel="Cancel"
        variant="default"
        icon="log-out"
        colors={colors}
        fonts={fonts}
      />

      {/* Clear All Data Confirmation Modal */}
      <ConfirmModal
        visible={showClearDataModal}
        onClose={() => setShowClearDataModal(false)}
        onConfirm={confirmClearData}
        title="Clear All Data"
        description={`This will permanently delete ${contacts.length} contacts and ${entries.length} entries. This action cannot be undone.`}
        confirmLabel="Clear Everything"
        cancelLabel="Cancel"
        variant="danger"
        icon="trash-2"
        colors={colors}
        fonts={fonts}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingTop: 16 },
  title: { fontSize: 24, letterSpacing: -0.3, marginBottom: 20 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, gap: 14, marginBottom: 8 },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18 },
  profileEmail: { fontSize: 13, marginTop: 2 },
  signOutBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  signInCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', gap: 14, marginBottom: 8 },
  signInIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  signInInfo: { flex: 1 },
  signInTitle: { fontSize: 16 },
  signInSub: { fontSize: 12, marginTop: 2 },
  sectionTitle: { fontSize: 12, letterSpacing: 1, marginTop: 24, marginBottom: 8, marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, gap: 12 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15 },
  rowSub: { fontSize: 12, marginTop: 1 },
});
