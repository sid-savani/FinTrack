import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import AppHeader from '../components/AppHeader';
import ExportDataModal from '../components/ExportDataModal';
import SectionHeader from '../components/SectionHeader';
import SettingsRow from '../components/SettingsRow';
import { exportTransactionsToPDF } from '../data/exportService';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';

export default function SettingsScreen({
  onOpenProfile,
  onOpenSettings,
  allowTimeTravel = false,
  onToggleTimeTravel,
  currency = 'USD',
  onChangeCurrency,
  weekStartDay = 'Monday',
  onUpdateWeekStartDay,
  notificationsEnabled = true,
  onToggleNotifications,
  defaultAccount = 'bank',
  onUpdateDefaultAccount,
  accounts = [],
  categories = [],
  transactions = [],
  incomeSchedule = {},
  onClearAppData,
}) {
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);

  // Export Data Modal state
  const [exportModalVisible, setExportModalVisible] = useState(false);

  // Currency Modal state
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
  const [pendingCurrency, setPendingCurrency] = useState(null);
  const [conversionRateInput, setConversionRateInput] = useState('');

  // Selector Modals
  const [themeModalVisible, setThemeModalVisible] = useState(false);
  const [weekStartModalVisible, setWeekStartModalVisible] = useState(false);
  const [defaultAccountModalVisible, setDefaultAccountModalVisible] = useState(false);

  // Info Modal state (Privacy, Terms, FAQ, Licenses, Support)
  const [infoModalContent, setInfoModalContent] = useState(null);

  // Export Data Handler
  const handleExportPDF = async (options = {}) => {
    await exportTransactionsToPDF({
      transactions,
      accounts,
      categories,
      currency,
      ...options,
    });
  };

  // Currency Selection Handlers
  const handleCurrencySelect = (selectedCode) => {
    if (selectedCode === currency) return;
    setPendingCurrency(selectedCode);
    setConversionRateInput('');
    setCurrencyModalVisible(true);
  };

  const handleConfirmConvert = () => {
    const rateVal = Number(conversionRateInput);
    if (conversionRateInput.trim() !== '' && (isNaN(rateVal) || rateVal <= 0)) {
      Alert.alert(
        'Invalid Rate',
        'Please enter a valid positive number, or leave it blank to switch the symbol only.'
      );
      return;
    }
    onChangeCurrency(pendingCurrency, conversionRateInput.trim());
    setCurrencyModalVisible(false);
    setPendingCurrency(null);
  };

  const handleChangeSymbolOnly = () => {
    onChangeCurrency(pendingCurrency, '');
    setCurrencyModalVisible(false);
    setPendingCurrency(null);
  };

  const handleCancelCurrencyModal = () => {
    setCurrencyModalVisible(false);
    setPendingCurrency(null);
  };

  // Clear App Data Confirmation
  const handleConfirmClearData = () => {
    Alert.alert(
      'Clear App Data',
      'Are you sure you want to reset all app data? This will clear all transactions, custom budget categories, accounts, and saved goals. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset All Data',
          style: 'destructive',
          onPress: () => {
            if (onClearAppData) {
              onClearAppData();
              Alert.alert('Data Cleared', 'FinTrack app data has been restored to default settings.');
            } else {
              Alert.alert('Notice', 'App data reset requested.');
            }
          },
        },
      ]
    );
  };

  // Helper to open information modals
  const openInfoModal = (type) => {
    switch (type) {
      case 'Privacy Policy':
        setInfoModalContent({
          title: 'Privacy Policy',
          subtitle: 'Offline-First & Local Data Storage',
          body: `FinTrack is built with an offline-first architecture. All your financial data—including transactions, budgets, income, account balances, and goals—is stored locally on your device.

• No Cloud Sync: Your financial information is never uploaded to any remote server or third-party cloud service.
• No Tracking: We do not collect analytics, personal identifiers, or usage telemetry.
• Complete Control: You retain full ownership of your data and can reset or wipe it at any time from this Settings screen.`,
        });
        break;

      case 'Terms of Service':
        setInfoModalContent({
          title: 'Terms of Service',
          subtitle: 'Usage Guidelines & Disclaimers',
          body: `Welcome to FinTrack. By using this application, you agree to the following terms:

• Personal Finance Tool: FinTrack is provided for personal budgeting and estimation purposes only and does not constitute financial, legal, or accounting advice.
• Local Storage Responsibility: Because data is kept offline on your device, backing up or preserving your device data is your responsibility.
• As-Is Basis: FinTrack is provided "as is" without warranty of any kind.`,
        });
        break;

      case 'Help & FAQ':
        setInfoModalContent({
          title: 'Help & FAQ',
          subtitle: 'Frequently Asked Questions',
          body: `Q: How does the offline budget cycle work?
A: FinTrack automatically calculates your current cycle based on your income schedule (Monthly, Weekly, etc.).

Q: How do I change my base currency?
A: Tap "Currency" under General settings to switch between USD ($) and INR (₹). You can optionally enter a conversion rate to scale your existing transactions.

Q: What is Clock Testing Mode?
A: Sandbox Clock Testing Mode allows developers to shift device dates for cycle testing without locking the application.`,
        });
        break;

      case 'Contact Support':
        setInfoModalContent({
          title: 'Contact Support',
          subtitle: 'Feedback & Bug Reports',
          body: `Have feedback, feature suggestions, or issue reports?

• Email: support@fintrack.app
• Version: 1.0.0 (Build 104)
• Response Time: We welcome community feedback as we prepare FinTrack for a full Play Store release!`,
        });
        break;

      case 'Open Source Licenses':
        setInfoModalContent({
          title: 'Open Source Licenses',
          subtitle: 'Third-Party Software Notices',
          body: `FinTrack is built with amazing open source software:

• React Native (MIT License) - Meta Platforms, Inc.
• Expo SDK (MIT License) - 650 Industries, Inc.
• @react-native-async-storage/async-storage (MIT License)

We express our gratitude to the open source developer community.`,
        });
        break;

      default:
        break;
    }
  };

  const handleRateApp = () => {
    Alert.alert(
      'Rate FinTrack',
      'Thank you for using FinTrack! Rating options will open directly on the Google Play Store once published.'
    );
  };

  const handleShareApp = () => {
    Alert.alert(
      'Share FinTrack',
      'FinTrack is an offline-first personal budgeting app. Share link will be activated upon Play Store release!'
    );
  };

  const availableAccounts = accounts.length > 0 ? accounts : [
    { id: 'bank', title: 'Bank' },
    { id: 'cash', title: 'Cash' },
    { id: 'ewallet', title: 'E-Wallet' },
  ];

  const getThemeModeLabel = () => {
    if (themeMode === 'light') return 'Light';
    if (themeMode === 'dark') return 'Dark';
    return 'System Default';
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Settings"
        subtitle="App preferences"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* APPEARANCE SECTION */}
        <View style={styles.section}>
          <SectionHeader title="Appearance" />
          <View style={styles.card}>
            <SettingsRow
              icon="🎨"
              iconBg={isDark ? '#2B233D' : '#F3E8FF'}
              title="Theme"
              subtitle="App visual appearance"
              badgeText={getThemeModeLabel()}
              onPress={() => setThemeModalVisible(true)}
            />
          </View>
        </View>

        {/* GENERAL SECTION */}
        <View style={styles.section}>
          <SectionHeader title="General" />
          <View style={styles.card}>
            <SettingsRow
              icon="💱"
              iconBg={isDark ? '#192C3D' : '#E0F2FE'}
              title="Currency"
              subtitle="Primary currency symbol & conversion"
              badgeText={currency === 'USD' ? 'USD ($)' : 'INR (₹)'}
              onPress={() => setCurrencyModalVisible(true)}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="📅"
              iconBg={isDark ? '#332B19' : '#FEF3C7'}
              title="Week Start Day"
              subtitle="First day of the budget calendar"
              badgeText={weekStartDay}
              onPress={() => setWeekStartModalVisible(true)}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="🔔"
              iconBg={isDark ? '#1F2542' : '#E0E7FF'}
              title="Notifications"
              subtitle="Bill reminders and budget alerts"
              isSwitch
              switchValue={Boolean(notificationsEnabled)}
              onSwitchChange={(val) => {
                if (onToggleNotifications) onToggleNotifications(val);
              }}
            />
          </View>
        </View>

        {/* DATA SECTION */}
        <View style={styles.section}>
          <SectionHeader title="Data & Storage" />
          <View style={styles.card}>
            <SettingsRow
              icon="📤"
              iconBg={isDark ? '#192C3D' : '#E0F2FE'}
              title="Export Data"
              subtitle="Export financial report as PDF"
              onPress={() => setExportModalVisible(true)}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="☁️"
              iconBg={isDark ? '#18382B' : '#DCFCE7'}
              title="Backup & Restore"
              subtitle="Cloud backup and cross-device sync"
              isComingSoon
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="🗑️"
              iconBg={isDark ? '#3D1C20' : '#FEE2E2'}
              title="Clear App Data"
              subtitle="Wipe local budgets, transactions & accounts"
              destructive
              onPress={handleConfirmClearData}
            />
          </View>
        </View>

        {/* BUDGETS SECTION */}
        <View style={styles.section}>
          <SectionHeader title="Budgets & Accounts" />
          <View style={styles.card}>
            <SettingsRow
              icon="🔄"
              iconBg={isDark ? '#192C3D' : '#E0F2FE'}
              title="Default Budget Cycle"
              subtitle="Income cycle reset frequency"
              badgeText={incomeSchedule?.frequency || 'Monthly'}
              showChevron={false}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="📆"
              iconBg={isDark ? '#332B19' : '#FEF3C7'}
              title="Budget Reset Preferences"
              subtitle={`Resets on day ${incomeSchedule?.incomeDay || 1} of cycle`}
              showChevron={false}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="🏦"
              iconBg={isDark ? '#18382B' : '#DCFCE7'}
              title="Default Account"
              subtitle="Default payment method for new expenses"
              badgeText={availableAccounts.find((a) => a.id === defaultAccount)?.title || 'Bank'}
              onPress={() => setDefaultAccountModalVisible(true)}
            />
          </View>
        </View>

        {/* PRIVACY & SECURITY SECTION */}
        <View style={styles.section}>
          <SectionHeader title="Privacy & Security" />
          <View style={styles.card}>
            <SettingsRow
              icon="🔒"
              iconBg={isDark ? '#2B233D' : '#F3E8FF'}
              title="App Lock"
              subtitle="Biometric or PIN authentication"
              isComingSoon
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="📜"
              iconBg={isDark ? '#192C3D' : '#E0F2FE'}
              title="Privacy Policy"
              subtitle="Data privacy & offline security policy"
              onPress={() => openInfoModal('Privacy Policy')}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="📋"
              iconBg={isDark ? '#332B19' : '#FEF3C7'}
              title="Terms of Service"
              subtitle="App usage rules & guidelines"
              onPress={() => openInfoModal('Terms of Service')}
            />
          </View>
        </View>

        {/* SUPPORT SECTION */}
        <View style={styles.section}>
          <SectionHeader title="Support & Community" />
          <View style={styles.card}>
            <SettingsRow
              icon="❓"
              iconBg={isDark ? '#1F2542' : '#E0E7FF'}
              title="Help & FAQ"
              subtitle="Common questions & user guides"
              onPress={() => openInfoModal('Help & FAQ')}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="✉️"
              iconBg={isDark ? '#18382B' : '#DCFCE7'}
              title="Contact Support"
              subtitle="Get help or submit feedback"
              onPress={() => openInfoModal('Contact Support')}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="⭐"
              iconBg={isDark ? '#332B19' : '#FEF3C7'}
              title="Rate FinTrack"
              subtitle="Support future development on Play Store"
              onPress={handleRateApp}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="🔗"
              iconBg={isDark ? '#2B233D' : '#F3E8FF'}
              title="Share FinTrack"
              subtitle="Share app with friends & family"
              onPress={handleShareApp}
            />
          </View>
        </View>

        {/* ABOUT SECTION */}
        <View style={styles.section}>
          <SectionHeader title="About" />
          <View style={styles.card}>
            <SettingsRow
              icon="ℹ️"
              iconBg={isDark ? '#192C3D' : '#E0F2FE'}
              title="App Version"
              subtitle="Current release version"
              value="1.0.0"
              showChevron={false}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="🔢"
              iconBg={isDark ? '#1F2542' : '#E0E7FF'}
              title="Build Number"
              subtitle="Internal build identifier"
              value="Build 104"
              showChevron={false}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="📄"
              iconBg={isDark ? '#18382B' : '#DCFCE7'}
              title="Open Source Licenses"
              subtitle="Third-party software notices"
              onPress={() => openInfoModal('Open Source Licenses')}
            />
          </View>
        </View>

        {/* DEVELOPER SECTION */}
        <View style={styles.section}>
          <SectionHeader title="Developer Tools" />
          <View style={styles.card}>
            <SettingsRow
              icon="⏳"
              iconBg={isDark ? '#3D1C20' : '#FEE2E2'}
              title="Sandbox Clock Testing Mode"
              subtitle="Allow date shifts in device settings for cycle testing. If disabled, FinTrack locks if device clock is inaccurate."
              isSwitch
              switchValue={allowTimeTravel}
              onSwitchChange={onToggleTimeTravel}
            />
            <View style={styles.rowDivider} />
            <SettingsRow
              icon="🧪"
              iconBg={isDark ? '#332B19' : '#FEF3C7'}
              title="Experimental Features"
              subtitle="Custom dashboard metrics and cycle breakdown options"
              onPress={() =>
                Alert.alert(
                  'Experiment Active',
                  'This Month filter options will be fully customizable here in a future update.'
                )
              }
            />
          </View>
        </View>

      </ScrollView>

      {/* THEME SELECTION MODAL */}
      <Modal
        animationType="fade"
        transparent
        visible={themeModalVisible}
        onRequestClose={() => setThemeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setThemeModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Theme</Text>
            <Text style={styles.modalSubtitle}>Select your preferred visual appearance</Text>

            <View style={styles.optionsContainer}>
              {[
                { label: 'Light', value: 'light' },
                { label: 'Dark', value: 'dark' },
                { label: 'System Default', value: 'system' },
              ].map((opt) => (
                <Pressable
                  key={opt.value}
                  style={({ pressed }) => [
                    styles.optionRow,
                    themeMode === opt.value && styles.optionRowActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    setThemeMode(opt.value);
                    setThemeModalVisible(false);
                  }}
                >
                  <Text style={[styles.optionText, themeMode === opt.value && styles.optionTextActive]}>
                    {opt.label}
                  </Text>
                  {themeMode === opt.value && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setThemeModalVisible(false)}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Text style={styles.closeBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* CURRENCY SELECTION / CONVERSION MODAL */}
      <Modal
        animationType="fade"
        transparent
        visible={currencyModalVisible}
        onRequestClose={handleCancelCurrencyModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={handleCancelCurrencyModal} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Base Currency</Text>
            <Text style={styles.modalSubtitle}>
              Select primary currency or convert existing amounts.
            </Text>

            <View style={styles.currencySelectorRow}>
              <Pressable
                onPress={() => handleCurrencySelect('USD')}
                style={[
                  styles.currencyOption,
                  currency === 'USD' && !pendingCurrency && styles.currencyOptionActive,
                  pendingCurrency === 'USD' && styles.currencyOptionActive,
                ]}
              >
                <Text
                  style={[
                    styles.currencyOptionText,
                    (currency === 'USD' || pendingCurrency === 'USD') &&
                      styles.currencyOptionTextActive,
                  ]}
                >
                  USD ($)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => handleCurrencySelect('INR')}
                style={[
                  styles.currencyOption,
                  currency === 'INR' && !pendingCurrency && styles.currencyOptionActive,
                  pendingCurrency === 'INR' && styles.currencyOptionActive,
                ]}
              >
                <Text
                  style={[
                    styles.currencyOptionText,
                    (currency === 'INR' || pendingCurrency === 'INR') &&
                      styles.currencyOptionTextActive,
                  ]}
                >
                  INR (₹)
                </Text>
              </Pressable>
            </View>

            {Boolean(pendingCurrency) && (
              <View style={styles.conversionSection}>
                <Text style={styles.modalLabel}>Conversion Rate (Optional)</Text>
                <TextInput
                  value={conversionRateInput}
                  onChangeText={setConversionRateInput}
                  placeholder={pendingCurrency === 'INR' ? 'e.g. 83.5 for USD to INR' : 'e.g. 0.012 for INR to USD'}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={styles.modalInput}
                />
                <Text style={styles.modalHelpText}>
                  Enter a multiplier to convert all existing transactions, budgets, and account balances. Leave empty to update the symbol only.
                </Text>

                <View style={styles.modalFooter}>
                  <Pressable
                    onPress={handleCancelCurrencyModal}
                    style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleChangeSymbolOnly}
                    style={({ pressed }) => [styles.symbolOnlyBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.symbolOnlyBtnText}>Symbol Only</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleConfirmConvert}
                    style={({ pressed }) => [styles.convertBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.convertBtnText}>Convert</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {!pendingCurrency && (
              <Pressable
                onPress={handleCancelCurrencyModal}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <Text style={styles.closeBtnText}>Close</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>

      {/* WEEK START DAY MODAL */}
      <Modal
        animationType="fade"
        transparent
        visible={weekStartModalVisible}
        onRequestClose={() => setWeekStartModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setWeekStartModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Week Start Day</Text>
            <Text style={styles.modalSubtitle}>Select your preferred start of the week</Text>

            <View style={styles.optionsContainer}>
              {['Sunday', 'Monday'].map((day) => (
                <Pressable
                  key={day}
                  style={({ pressed }) => [
                    styles.optionRow,
                    weekStartDay === day && styles.optionRowActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    if (onUpdateWeekStartDay) onUpdateWeekStartDay(day);
                    setWeekStartModalVisible(false);
                  }}
                >
                  <Text style={[styles.optionText, weekStartDay === day && styles.optionTextActive]}>
                    {day}
                  </Text>
                  {weekStartDay === day && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setWeekStartModalVisible(false)}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Text style={styles.closeBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* DEFAULT ACCOUNT MODAL */}
      <Modal
        animationType="fade"
        transparent
        visible={defaultAccountModalVisible}
        onRequestClose={() => setDefaultAccountModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setDefaultAccountModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Default Account</Text>
            <Text style={styles.modalSubtitle}>Select primary payment method for transactions</Text>

            <View style={styles.optionsContainer}>
              {availableAccounts.map((acc) => (
                <Pressable
                  key={acc.id}
                  style={({ pressed }) => [
                    styles.optionRow,
                    defaultAccount === acc.id && styles.optionRowActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    if (onUpdateDefaultAccount) onUpdateDefaultAccount(acc.id);
                    setDefaultAccountModalVisible(false);
                  }}
                >
                  <Text style={[styles.optionText, defaultAccount === acc.id && styles.optionTextActive]}>
                    {acc.title}
                  </Text>
                  {defaultAccount === acc.id && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setDefaultAccountModalVisible(false)}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Text style={styles.closeBtnText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* INFORMATION MODAL (Privacy, Terms, FAQ, Licenses, Support) */}
      <Modal
        animationType="fade"
        transparent
        visible={Boolean(infoModalContent)}
        onRequestClose={() => setInfoModalContent(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setInfoModalContent(null)} />
          <View style={[styles.modalSheet, styles.infoModalSheet]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{infoModalContent?.title}</Text>
            <Text style={styles.modalSubtitle}>{infoModalContent?.subtitle}</Text>

            <ScrollView style={styles.infoScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.infoBodyText}>{infoModalContent?.body}</Text>
            </ScrollView>

            <Pressable
              onPress={() => setInfoModalContent(null)}
              style={({ pressed }) => [styles.closeBtn, { marginTop: spacing.md }, pressed && styles.pressed]}
            >
              <Text style={styles.closeBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* EXPORT DATA MODAL */}
      <ExportDataModal
        visible={exportModalVisible}
        onClose={() => setExportModalVisible(false)}
        onExportPDF={handleExportPDF}
        transactions={transactions}
      />

    </View>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xxl * 2,
      gap: spacing.lg,
    },
    section: {
      gap: spacing.xs,
    },
    card: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: radii.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.card,
    },
    rowDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: spacing.xs,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.7)' : 'rgba(11, 31, 51, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.xl,
    },
    modalBackdrop: {
      ...StyleSheet.absoluteFillObject,
    },
    modalSheet: {
      width: '100%',
      maxWidth: 380,
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.card,
    },
    infoModalSheet: {
      maxHeight: '80%',
    },
    modalHandle: {
      width: 32,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: 'center',
      marginBottom: spacing.md,
    },
    modalTitle: {
      fontSize: 19,
      fontWeight: '800',
      color: colors.navy,
      textAlign: 'center',
      marginBottom: 4,
    },
    modalSubtitle: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    currencySelectorRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginBottom: spacing.md,
    },
    currencyOption: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    currencyOptionActive: {
      borderColor: colors.primary,
      backgroundColor: isDark ? colors.primary + '25' : colors.primary + '15',
    },
    currencyOptionText: {
      fontSize: 14,
      fontWeight: '800',
      color: colors.textMuted,
    },
    currencyOptionTextActive: {
      color: colors.primaryDark,
    },
    conversionSection: {
      marginTop: spacing.sm,
    },
    modalLabel: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    modalInput: {
      height: 48,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: spacing.md,
      fontSize: 14,
      color: colors.text,
      fontWeight: '700',
    },
    modalHelpText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.textMuted,
      lineHeight: 15,
      marginTop: spacing.xs,
      marginBottom: spacing.md,
    },
    modalFooter: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    cancelBtn: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.sm,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.textMuted,
    },
    symbolOnlyBtn: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    symbolOnlyBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: colors.navy,
    },
    convertBtn: {
      flex: 1.2,
      paddingVertical: spacing.md,
      borderRadius: radii.sm,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    convertBtnText: {
      fontSize: 12,
      fontWeight: '800',
      color: '#FFFFFF',
    },
    closeBtn: {
      paddingVertical: spacing.md,
      borderRadius: radii.sm,
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeBtnText: {
      fontSize: 13,
      fontWeight: '800',
      color: colors.primaryDark,
    },
    optionsContainer: {
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: spacing.md,
      borderRadius: radii.sm,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    optionRowActive: {
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.primary,
    },
    optionText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.navy,
    },
    optionTextActive: {
      color: colors.primaryDark,
      fontWeight: '800',
    },
    checkmark: {
      fontSize: 16,
      fontWeight: '900',
      color: colors.primary,
    },
    infoScroll: {
      marginVertical: spacing.xs,
      maxHeight: 280,
    },
    infoBodyText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
      lineHeight: 20,
    },
    pressed: {
      opacity: 0.8,
    },
  });
};
