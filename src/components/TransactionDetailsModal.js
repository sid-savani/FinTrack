import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import CameraModal from './CameraModal';
import ImageViewerModal from './ImageViewerModal';
import CalculatorModal from './CalculatorModal';
import { savePhotoPermanently } from '../data/photoStorage';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { formatTransactionAmount } from '../data/dashboardData';

const getAmountInputValue = (transaction) => {
  if (!transaction) {
    return '';
  }

  const numericAmount = Number.isFinite(transaction.amountValue) ? transaction.amountValue : 0;
  return numericAmount ? numericAmount.toFixed(2) : '';
};

const incomeCategories = [
  { id: 'income', title: 'Income', color: '#10B981' },
  { id: 'salary', title: 'Salary', color: '#10B981' },
  { id: 'bonus', title: 'Bonus', color: '#8B5CF6' },
  { id: 'freelance', title: 'Freelance', color: '#3B82F6' },
  { id: 'gift', title: 'Gift', color: '#EC4899' },
  { id: 'other', title: 'Other', color: '#64748B' },
];

export default function TransactionDetailsModal({
  transaction,
  visible,
  categoryOptions = [],
  accounts = [],
  onClose,
  onSaveTransaction,
  onDeleteTransaction,
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const activeAccounts = accounts.length > 0 ? accounts : [
    { id: 'bank', title: 'Bank', color: '#3B82F6', icon: 'bank' },
    { id: 'cash', title: 'Cash', color: '#10B981', icon: 'cash' },
    { id: 'ewallet', title: 'E-Wallet', color: '#8B5CF6', icon: 'wallet' },
  ];

  const [form, setForm] = useState(() => ({
    title: '',
    amount: '',
    category: 'income',
    accountId: activeAccounts[0].id,
    date: '',
    photoUri: null,
  }));

  const filteredAccounts = useMemo(() => {
    const isGoalPurchase = (transaction?.type === 'expense' || transaction?.category !== 'income') && transaction?.goalId;
    const isExistingVault = form.accountId === 'goal_vault' || transaction?.accountId === 'goal_vault';
    
    if (isGoalPurchase || isExistingVault) {
      return activeAccounts;
    } else {
      return activeAccounts.filter(acc => acc.id !== 'goal_vault');
    }
  }, [activeAccounts, transaction, form.accountId]);

  // If the currently selected account ID is not in the filtered accounts list, reset it to the first available one
  useEffect(() => {
    const isAvailable = filteredAccounts.some(acc => acc.id === form.accountId);
    if (!isAvailable && filteredAccounts.length > 0) {
      setForm(current => ({
        ...current,
        accountId: filteredAccounts[0].id
      }));
    }
  }, [filteredAccounts, form.accountId]);

  const isTransactionIncome = transaction
    ? (transaction.type === 'income' || transaction.category === 'income')
    : false;

  const activeCategoriesList = isTransactionIncome ? incomeCategories : categoryOptions;

  // Photo & Camera State
  const [isCalculatorVisible, setIsCalculatorVisible] = useState(false);
  const [isPhotoOptionsVisible, setIsPhotoOptionsVisible] = useState(false);
  const [isCameraModalVisible, setIsCameraModalVisible] = useState(false);
  const [cameraMode, setCameraMode] = useState('photo');
  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);

  const handleScanCompleted = ({ photoUri, parsed, categoryMatch, accountMatch, ocrError }) => {
    if (ocrError) {
      Alert.alert(
        'Receipt Scanner Notice',
        `${ocrError}\n\nThe receipt photo has been attached. You can fill in the transaction details manually.`
      );
    }

    setForm((current) => {
      const nextForm = { ...current };

      if (photoUri) {
        nextForm.photoUri = photoUri;
      }

      if (parsed?.merchant?.value) {
        nextForm.title = parsed.merchant.value;
      }

      if (parsed?.amount?.value !== null && parsed?.amount?.value !== undefined && parsed?.amount?.value > 0) {
        nextForm.amount = String(parsed.amount.value);
      }

      if (parsed?.date?.value && parsed?.date?.confidence >= 0.7) {
        nextForm.date = parsed.date.value;
      }

      if (categoryMatch?.categoryId && activeCategoriesList.some((c) => c.id === categoryMatch.categoryId)) {
        nextForm.category = categoryMatch.categoryId;
      }

      if (accountMatch?.accountId && filteredAccounts.some((a) => a.id === accountMatch.accountId)) {
        nextForm.accountId = accountMatch.accountId;
      }

      return nextForm;
    });
  };

  const handlePickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'FinTrack needs gallery access to select photo receipts.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const permUri = await savePhotoPermanently(result.assets[0].uri);
        setForm((current) => ({ ...current, photoUri: permUri }));
      }
    } catch (error) {
      console.error('[FinTrack Gallery Pick] Error:', error);
    }
  };

  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState('date'); // 'date' | 'month' | 'year'
  const [currentCalendarDate, setCurrentCalendarDate] = useState(() => new Date());

  const openCalendar = () => {
    const parsed = Date.parse(form.date);
    const initialDate = Number.isFinite(parsed) ? new Date(parsed) : new Date();
    setCurrentCalendarDate(initialDate);
    setPickerMode('date');
    setIsCalendarVisible(true);
  };

  const handleSelectDate = (dayDate) => {
    const parsed = Date.parse(form.date);
    const existingDate = Number.isFinite(parsed) ? new Date(parsed) : new Date();
    
    const newDate = new Date(dayDate);
    newDate.setHours(existingDate.getHours(), existingDate.getMinutes(), 0, 0);

    const formatted = new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(newDate);

    setForm((current) => ({
      ...current,
      date: formatted,
    }));
    
    setIsCalendarVisible(false);
  };

  const handlePrevMonth = () => {
    setCurrentCalendarDate((current) => {
      const prev = new Date(current);
      prev.setMonth(prev.getMonth() - 1);
      return prev;
    });
  };

  const handleNextMonth = () => {
    setCurrentCalendarDate((current) => {
      const next = new Date(current);
      next.setMonth(next.getMonth() + 1);
      
      const today = new Date();
      if (next.getFullYear() > today.getFullYear() || 
         (next.getFullYear() === today.getFullYear() && next.getMonth() > today.getMonth())) {
        return current;
      }
      return next;
    });
  };

  const handleSelectMonth = (monthIndex) => {
    setCurrentCalendarDate((current) => {
      const next = new Date(current);
      next.setMonth(monthIndex);
      return next;
    });
    setPickerMode('year');
  };

  const handleSelectYear = (year) => {
    setCurrentCalendarDate((current) => {
      const next = new Date(current);
      next.setFullYear(year);
      return next;
    });
    setPickerMode('date');
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const renderMonthPicker = () => {
    const today = new Date();
    const isCurrentYear = currentCalendarDate.getFullYear() === today.getFullYear();
    return (
      <View style={styles.gridContainer}>
        {months.map((m, index) => {
          const isSelected = currentCalendarDate.getMonth() === index;
          const isFutureMonth = isCurrentYear && index > today.getMonth();
          return (
            <Pressable
              key={m}
              onPress={() => !isFutureMonth && handleSelectMonth(index)}
              disabled={isFutureMonth}
              style={({ pressed }) => [
                styles.gridItem,
                isSelected && styles.gridItemSelected,
                isFutureMonth && styles.gridItemDisabled,
                pressed && !isFutureMonth && styles.pressed,
              ]}
            >
              <Text style={[
                styles.gridItemText,
                isSelected && styles.gridItemTextSelected,
                isFutureMonth && styles.disabledText
              ]}>
                {m.slice(0, 3)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  };

  const renderYearPicker = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const years = Array.from({ length: 21 }, (_, i) => currentYear - 20 + i);
    return (
      <ScrollView contentContainerStyle={styles.gridContainerScroll} style={styles.yearScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.gridContainer}>
          {years.map((y) => {
            const isSelected = currentCalendarDate.getFullYear() === y;
            return (
              <Pressable
                key={y}
                onPress={() => handleSelectYear(y)}
                style={({ pressed }) => [
                  styles.gridItem,
                  isSelected && styles.gridItemSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[
                  styles.gridItemText,
                  isSelected && styles.gridItemTextSelected
                ]}>
                  {y}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    );
  };

  const renderCalendarDays = () => {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    
    const dayElements = [];
    
    for (let i = 0; i < firstDay; i++) {
      dayElements.push(
        <View key={`empty-${i}`} style={styles.calendarDayEmpty} />
      );
    }
    
    const parsed = Date.parse(form.date);
    const selectedDate = Number.isFinite(parsed) ? new Date(parsed) : null;
    const isSameDay = (d1, d2) => 
      d1 && d2 && 
      d1.getDate() === d2.getDate() && 
      d1.getMonth() === d2.getMonth() && 
      d1.getFullYear() === d2.getFullYear();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= totalDays; day++) {
      const dayDate = new Date(year, month, day);
      const isSelected = selectedDate && isSameDay(dayDate, selectedDate);
      const isFutureDay = dayDate.getTime() > today.getTime();
      
      dayElements.push(
        <Pressable
          key={`day-${day}`}
          onPress={() => !isFutureDay && handleSelectDate(dayDate)}
          disabled={isFutureDay}
          style={({ pressed }) => [
            styles.calendarDayCell,
            isSelected && styles.calendarDayCellSelected,
            isFutureDay && styles.calendarDayDisabled,
            pressed && !isFutureDay && styles.pressed,
          ]}
        >
          <Text style={[
            styles.calendarDayText,
            isSelected && styles.calendarDayTextSelected,
            isFutureDay && styles.disabledText
          ]}>
            {day}
          </Text>
        </Pressable>
      );
    }
    
    return dayElements;
  };

  const selectedCategory = useMemo(
    () => activeCategoriesList.find((category) => category.id === form.category) ?? activeCategoriesList[0],
    [form.category, activeCategoriesList]
  );

  useEffect(() => {
    if (!transaction) {
      return;
    }

    const defaultCat = isTransactionIncome ? 'income' : (categoryOptions.length > 0 ? categoryOptions[0].id : '');

    setForm({
      title: transaction.title ?? '',
      amount: getAmountInputValue(transaction),
      category: transaction.category ?? defaultCat,
      accountId: transaction.accountId ?? activeAccounts[0].id,
      date: transaction.date ?? '',
      photoUri: transaction.photoUri ?? null,
    });
  }, [transaction, categoryOptions, isTransactionIncome]);

  if (!transaction) {
    return null;
  }

  const handleSave = () => {
    const wasSaved = onSaveTransaction(transaction.id, form);

    if (wasSaved) {
      onClose();
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete transaction?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const wasDeleted = onDeleteTransaction(transaction.id);

          if (wasDeleted) {
            onClose();
          }
        },
      },
    ]);
  };

  return (
    <>
      <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
        <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.title}>Transaction Details</Text>
          <Text style={styles.subtitle}>Edit the transaction and keep your budget in sync.</Text>

          <View style={styles.previewRow}>
            {form.photoUri ? (
              <Pressable onPress={() => setIsImageViewerVisible(true)} style={({ pressed }) => [pressed && styles.pressed]}>
                <Image source={{ uri: form.photoUri }} style={styles.previewPhoto} resizeMode="cover" />
              </Pressable>
            ) : (
              <View style={[styles.previewAvatar, selectedCategory && { backgroundColor: `${selectedCategory.color}22` }]}>
                <Text style={styles.previewAvatarText}>{transaction.title.charAt(0)}</Text>
              </View>
            )}
            <View style={styles.previewCopy}>
              <Text style={styles.previewTitle}>{transaction.title}</Text>
              <Text style={styles.previewMeta}>{transaction.date}</Text>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.previewAmount}>
              {formatTransactionAmount(transaction.amountValue, transaction.category, transaction.type)}
            </Text>
          </View>

          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={styles.formScrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.form}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                value={form.title}
                onChangeText={(value) => setForm((current) => ({ ...current, title: value }))}
                placeholder="Transaction title"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.label}>Amount</Text>
              <View style={styles.amountInputWrapper}>
                <TextInput
                  value={form.amount}
                  onChangeText={(value) => setForm((current) => ({ ...current, amount: value }))}
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.amountInput]}
                />
                <Pressable
                  onPress={() => setIsCalculatorVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Open calculator"
                  style={({ pressed }) => [
                    styles.calculatorBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.calculatorIconText}>🧮</Text>
                </Pressable>
              </View>

              <Text style={styles.label}>Date</Text>
              <View style={styles.dateInputWrapper}>
                <TextInput
                  value={form.date}
                  onChangeText={(value) => setForm((current) => ({ ...current, date: value }))}
                  placeholder="e.g. May 24, 9:30 AM"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.dateInput]}
                />
                <Pressable
                  onPress={openCalendar}
                  style={({ pressed }) => [
                    styles.calendarBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Image
                    source={require('../../assets/calendarlogo.png')}
                    style={styles.calendarIcon}
                    resizeMode="contain"
                  />
                </Pressable>
              </View>

              <Text style={styles.label}>Receipt / Photo (Optional)</Text>
              {form.photoUri ? (
                <View style={styles.photoContainer}>
                  <Pressable onPress={() => setIsImageViewerVisible(true)} style={({ pressed }) => [pressed && styles.pressed]}>
                    <Image source={{ uri: form.photoUri }} style={styles.photoThumbnail} resizeMode="cover" />
                  </Pressable>
                  <View style={styles.photoActions}>
                    <Pressable
                      onPress={() => setIsPhotoOptionsVisible(true)}
                      style={({ pressed }) => [styles.photoBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.photoBtnText}>Replace</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setForm((current) => ({ ...current, photoUri: null }))}
                      style={({ pressed }) => [styles.photoBtn, styles.photoRemoveBtn, pressed && styles.pressed]}
                    >
                      <Text style={[styles.photoBtnText, styles.photoRemoveText]}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={() => setIsPhotoOptionsVisible(true)}
                  style={({ pressed }) => [styles.addPhotoBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.addPhotoBtnText}>📷 Add Photo / Receipt</Text>
                </Pressable>
              )}

              <Text style={styles.label}>Asset / Account</Text>
              <View style={styles.categories}>
                {filteredAccounts.map((account) => {
                  const isSelected = form.accountId === account.id;

                  return (
                    <Pressable
                      key={account.id}
                      onPress={() => setForm((current) => ({ ...current, accountId: account.id }))}
                      style={({ pressed }) => [
                        styles.categoryChip,
                        isSelected && styles.categoryChipSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}>
                        {account.title}{account.id === 'goal_vault' ? ' 🔒' : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Category</Text>
              {transaction.isBaseIncome ? (
                <View style={styles.baseIncomeNote}>
                  <Text style={styles.baseIncomeNoteText}>
                    Base Monthly Income category is locked to Income.
                  </Text>
                </View>
              ) : (
                <View style={styles.categories}>
                  {activeCategoriesList.map((category) => {
                    const isSelected = form.category === category.id;

                    return (
                      <Pressable
                        key={category.id}
                        onPress={() => setForm((current) => ({ ...current, category: category.id }))}
                        style={({ pressed }) => [
                          styles.categoryChip,
                          isSelected && styles.categoryChipSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}>
                          {category.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable onPress={handleDelete} style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
              <Text style={styles.deleteButtonText}>Delete</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
              <Text style={styles.saveButtonText}>Save Details</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>

      {/* Calendar Date Picker Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isCalendarVisible}
        onRequestClose={() => setIsCalendarVisible(false)}
      >
        <View style={styles.calendarOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsCalendarVisible(false)} />
          <View style={styles.calendarSheet}>
            
            {pickerMode === 'date' && (
              <>
                <View style={styles.calendarHeader}>
                  <Pressable onPress={handlePrevMonth} style={styles.navButton}>
                    <Text style={styles.navButtonText}>◀</Text>
                  </Pressable>
                  <Pressable onPress={() => setPickerMode('month')}>
                    <Text style={styles.calendarMonthTitle}>
                      {currentCalendarDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })} ▾
                    </Text>
                  </Pressable>
                  {(() => {
                    const today = new Date();
                    const isNextDisabled = currentCalendarDate.getFullYear() > today.getFullYear() ||
                      (currentCalendarDate.getFullYear() === today.getFullYear() && currentCalendarDate.getMonth() >= today.getMonth());
                    return (
                      <Pressable 
                        onPress={handleNextMonth} 
                        disabled={isNextDisabled}
                        style={({ pressed }) => [
                          styles.navButton,
                          isNextDisabled && styles.disabledButton,
                          pressed && !isNextDisabled && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.navButtonText, isNextDisabled && styles.disabledText]}>▶</Text>
                      </Pressable>
                    );
                  })()}
                </View>

                <View style={styles.calendarDaysGrid}>
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                    <Text key={d} style={styles.calendarDayHeader}>{d}</Text>
                  ))}
                  {renderCalendarDays()}
                </View>
              </>
            )}

            {pickerMode === 'month' && (
              <>
                <View style={styles.calendarHeader}>
                  <Text style={styles.calendarMonthTitle}>Select Month</Text>
                </View>
                {renderMonthPicker()}
              </>
            )}

            {pickerMode === 'year' && (
              <>
                <View style={styles.calendarHeader}>
                  <Text style={styles.calendarMonthTitle}>Select Year</Text>
                </View>
                {renderYearPicker()}
              </>
            )}

            <Pressable
              onPress={() => setIsCalendarVisible(false)}
              style={styles.calendarCloseButton}
            >
              <Text style={styles.calendarCloseButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Photo Options Modern Bottom Sheet Modal */}
      <Modal
        visible={isPhotoOptionsVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsPhotoOptionsVisible(false)}
      >
        <View style={styles.photoOverlay}>
          <Pressable style={styles.photoBackdrop} onPress={() => setIsPhotoOptionsVisible(false)} />
          <View style={styles.photoBottomSheet}>
            {/* Top Center Drag Handle */}
            <View style={styles.photoHandle} />

            {/* Header Title & Subtitle */}
            <View style={styles.photoHeader}>
              <Text style={styles.photoTitle}>Attach receipt or photo</Text>
              <Text style={styles.photoSubtitle}>Add a photo of your receipt or any proof.</Text>
            </View>

            {/* Card 1: Scan Receipt */}
            <Pressable
              style={({ pressed }) => [styles.photoCard, pressed && styles.pressed]}
              onPress={() => {
                setCameraMode('scan');
                setIsPhotoOptionsVisible(false);
                setIsCameraModalVisible(true);
              }}
            >
              <View style={[styles.photoIconSquare, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : '#EFF6FF' }]}>
                <Text style={{ fontSize: 26 }}>🧾</Text>
              </View>
              <View style={styles.photoCardTextContainer}>
                <Text style={styles.photoCardTitle}>Scan Receipt</Text>
                <Text style={styles.photoCardSubtitle}>Auto-read details & attach receipt</Text>
              </View>
              <Text style={styles.photoCardChevron}>›</Text>
            </Pressable>

            {/* Card 2: Take Photo */}
            <Pressable
              style={({ pressed }) => [styles.photoCard, pressed && styles.pressed]}
              onPress={() => {
                setCameraMode('photo');
                setIsPhotoOptionsVisible(false);
                setIsCameraModalVisible(true);
              }}
            >
              <View style={styles.photoIconSquare}>
                <Image source={require('../../assets/camera.png')} style={styles.photoCardPngIcon} resizeMode="contain" />
              </View>
              <View style={styles.photoCardTextContainer}>
                <Text style={styles.photoCardTitle}>Take Photo</Text>
                <Text style={styles.photoCardSubtitle}>Use your camera to take a photo</Text>
              </View>
              <Text style={styles.photoCardChevron}>›</Text>
            </Pressable>

            {/* Card 3: Choose from Gallery */}
            <Pressable
              style={({ pressed }) => [styles.photoCard, pressed && styles.pressed]}
              onPress={() => {
                setIsPhotoOptionsVisible(false);
                handlePickFromGallery();
              }}
            >
              <View style={styles.photoIconSquare}>
                <Image source={require('../../assets/gallery.png')} style={styles.photoCardPngIcon} resizeMode="contain" />
              </View>
              <View style={styles.photoCardTextContainer}>
                <Text style={styles.photoCardTitle}>Choose from Gallery</Text>
                <Text style={styles.photoCardSubtitle}>Pick an image from your gallery</Text>
              </View>
              <Text style={styles.photoCardChevron}>›</Text>
            </Pressable>

            {/* Divider */}
            <View style={styles.photoDivider} />

            {/* Cancel Action */}
            <Pressable
              style={({ pressed }) => [styles.photoCancelBtn, pressed && styles.pressed]}
              onPress={() => setIsPhotoOptionsVisible(false)}
            >
              <Text style={styles.photoCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* In-App Camera Modal */}
      <CameraModal
        visible={isCameraModalVisible}
        mode={cameraMode}
        onClose={() => setIsCameraModalVisible(false)}
        onPhotoCaptured={(uri) => {
          setForm((current) => ({ ...current, photoUri: uri }));
        }}
        onScanCompleted={handleScanCompleted}
        categories={activeCategoriesList}
        accounts={filteredAccounts}
      />

      {/* Calculator Modal */}
      <CalculatorModal
        visible={isCalculatorVisible}
        onClose={() => setIsCalculatorVisible(false)}
        initialValue={form.amount}
        onUseResult={(result) => {
          setForm((current) => ({ ...current, amount: result }));
        }}
      />

      {/* Full-Screen Image Viewer Modal */}
      <ImageViewerModal
        visible={isImageViewerVisible}
        imageUri={form.photoUri}
        title={transaction.title}
        onClose={() => setIsImageViewerVisible(false)}
      />
    </>
  );
}

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: '90%',
    paddingBottom: spacing.xxl,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
    paddingHorizontal: spacing.xl,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.xl,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  previewAvatar: {
    width: 44,
    height: 44,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewAvatarText: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  previewCopy: {
    flex: 1,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  previewMeta: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  previewAmount: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
    maxWidth: 120,
  },
  form: {
    gap: spacing.md,
  },
  formScroll: {
    flexShrink: 1,
    width: '100%',
  },
  formScrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  label: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  input: {
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  amountInputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  amountInput: {
    paddingRight: 48,
  },
  calculatorBtn: {
    position: 'absolute',
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calculatorIconText: {
    fontSize: 18,
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipSelected: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  categoryChipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  categoryChipTextSelected: {
    color: colors.primaryDark,
  },
  baseIncomeNote: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  baseIncomeNoteText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  saveButton: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  deleteButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: isDark ? colors.redSoft : '#FFE7EB',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : '#FDBCC5',
  },
  deleteButtonText: {
    color: isDark ? colors.red : '#D62F4C',
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.8,
  },
  dateInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: '100%',
  },
  dateInput: {
    flex: 1,
  },
  calendarBtn: {
    height: 48,
    width: 48,
    borderRadius: radii.md,
    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarIcon: {
    width: 24,
    height: 24,
    tintColor: isDark ? colors.text : undefined,
  },
  calendarOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  calendarSheet: {
    width: '90%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    ...shadows.card,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  navButton: {
    padding: spacing.sm,
  },
  navButtonText: {
    fontSize: 16,
    color: colors.navy,
    fontWeight: '700',
  },
  calendarMonthTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.navy,
  },
  calendarDaysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },
  calendarDayHeader: {
    width: '14.28%',
    textAlign: 'center',
    fontWeight: '800',
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: spacing.sm,
  },
  calendarDayCell: {
    width: '14.28%',
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
    borderRadius: radii.sm,
  },
  calendarDayCellSelected: {
    backgroundColor: colors.primary,
  },
  calendarDayText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  calendarDayTextSelected: {
    color: colors.surface,
  },
  calendarDayEmpty: {
    width: '14.28%',
    height: 40,
  },
  calendarCloseButton: {
    marginTop: spacing.md,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarCloseButtonText: {
    color: colors.textMuted,
    fontWeight: '800',
    fontSize: 14,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  gridContainerScroll: {
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  gridItem: {
    width: '30%',
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },
  gridItemSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  gridItemText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  gridItemTextSelected: {
    color: '#FFFFFF',
  },
  yearScroll: {
    maxHeight: 280,
  },
  gridItemDisabled: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    opacity: 0.35,
  },
  calendarDayDisabled: {
    opacity: 0.3,
  },
  disabledText: {
    color: colors.textMuted,
  },
  disabledButton: {
    opacity: 0.5,
  },
  previewPhoto: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.border,
  },
  photoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoThumbnail: {
    width: 52,
    height: 52,
    borderRadius: radii.sm,
    backgroundColor: colors.border,
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  photoBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoRemoveBtn: {
    backgroundColor: '#FFE7EB',
    borderColor: '#FCA5A5',
  },
  photoBtnText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  photoRemoveText: {
    color: colors.red,
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  addPhotoBtnText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  photoOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  photoBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  photoBottomSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.xl,
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 10,
  },
  photoHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  photoHeader: {
    marginBottom: spacing.xs,
  },
  photoTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.navy,
  },
  photoSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 3,
  },
  photoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  photoIconSquare: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: isDark ? colors.surfaceMuted : '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCardPngIcon: {
    width: 48,
    height: 48,
  },
  photoCardTextContainer: {
    flex: 1,
  },
  photoCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.navy,
  },
  photoCardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 2,
  },
  photoCardChevron: {
    fontSize: 22,
    fontWeight: '400',
    color: colors.textMuted,
  },
  photoDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  photoCancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  photoCancelText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
});
};