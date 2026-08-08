import { forwardRef, useEffect, useMemo, useImperativeHandle, useRef, useState } from 'react';
import { Alert, FlatList, Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import AppHeader from '../components/AppHeader';
import TransactionDetailsModal from '../components/TransactionDetailsModal';
import TransactionItem from '../components/TransactionItem';
import { getShadows, radii, spacing } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { getLocalDateString, parseLocalDate } from '../data/dashboardData';

const incomeCategoryOptions = [
  { id: 'all', title: 'All' },
  { id: 'income', title: 'Income' },
  { id: 'salary', title: 'Salary' },
  { id: 'bonus', title: 'Bonus' },
  { id: 'freelance', title: 'Freelance' },
  { id: 'gift', title: 'Gift' },
  { id: 'other', title: 'Other' },
];

const TransactionsScreen = forwardRef(function TransactionsScreen({
  title,
  transactions,
  categories = [],
  accounts = [],
  onUpdateTransaction,
  onDeleteTransaction,
  onOpenProfile,
  onOpenSettings,
}, ref) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => getStyles(colors, isDark), [colors, isDark]);
  const flatListRef = useRef(null);

  useImperativeHandle(ref, () => ({
    scrollToTop() {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }));
  const [activeTypeFilter, setActiveTypeFilter] = useState('all'); // 'all', 'income', 'expense'
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedTransactionId, setSelectedTransactionId] = useState(null);

  // Selection mode states
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());

  const handleTransactionLongPress = (transaction) => {
    setIsSelectionMode(true);
    setSelectedIds(new Set([transaction.id]));
  };

  const handleTransactionPress = (transaction) => {
    if (isSelectionMode) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(transaction.id)) {
          next.delete(transaction.id);
        } else {
          next.add(transaction.id);
        }
        return next;
      });
    } else {
      setSelectedTransactionId(transaction.id);
    }
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;

    Alert.alert(
      'Delete Selected?',
      `Are you sure you want to delete the ${selectedIds.size} selected transactions? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            const idsToDelete = Array.from(selectedIds);
            onDeleteTransaction(idsToDelete);
            handleCancelSelection();
          },
        },
      ]
    );
  };

  // Search and date filters
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [activeDateFilter, setActiveDateFilter] = useState('all');
  const [isCategoryFiltersExpanded, setIsCategoryFiltersExpanded] = useState(false);

  // Consolidated & Custom Picker modals state
  const [isFiltersModalVisible, setIsFiltersModalVisible] = useState(false);
  const [isCalendarModalVisible, setIsCalendarModalVisible] = useState(false);
  const [selectedCustomDate, setSelectedCustomDate] = useState('');
  const [currentCalendarMonth, setCurrentCalendarMonth] = useState(() => new Date());
  const [pickerMode, setPickerMode] = useState('date'); // 'date' | 'month' | 'year'

  const typeFilters = [
    { id: 'all', title: 'All' },
    { id: 'income', title: 'Income' },
    { id: 'expense', title: 'Expenses' },
  ];

  const dateFilters = [
    { id: 'all', title: 'All Time' },
    { id: 'today', title: 'Today' },
    { id: 'week', title: 'This Week' },
    { id: 'month', title: 'This Month' },
  ];

  const categoryFilters = useMemo(() => {
    if (activeTypeFilter === 'expense') {
      return [{ id: 'all', title: 'All' }, ...categories];
    } else if (activeTypeFilter === 'income') {
      return incomeCategoryOptions;
    } else {
      // combine both
      const combined = [
        { id: 'all', title: 'All' },
        { id: 'income', title: 'Income' },
        { id: 'salary', title: 'Salary' },
        { id: 'bonus', title: 'Bonus' },
        { id: 'freelance', title: 'Freelance' },
        { id: 'gift', title: 'Gift' },
        { id: 'other', title: 'Other' },
        ...categories,
      ];
      return combined;
    }
  }, [activeTypeFilter, categories]);

  // Compute visibleCategoryFilters based on expand state
  const visibleCategoryFilters = useMemo(() => {
    const firstFive = categoryFilters.slice(0, 5);
    if (isCategoryFiltersExpanded) {
      return categoryFilters;
    }
    const isSelectedInFirstFive = firstFive.some((f) => f.id === activeFilter);
    if (activeFilter !== 'all' && !isSelectedInFirstFive) {
      const selectedFilterObj = categoryFilters.find((f) => f.id === activeFilter);
      if (selectedFilterObj) {
        return [...firstFive, selectedFilterObj];
      }
    }
    return firstFive;
  }, [categoryFilters, isCategoryFiltersExpanded, activeFilter]);

  // Count active filters (Type, Date, Category)
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (activeTypeFilter !== 'all') count++;
    if (activeDateFilter !== 'all') count++;
    if (activeFilter !== 'all') count++;
    return count;
  }, [activeTypeFilter, activeDateFilter, activeFilter]);

  // Calendar Day Picker Event Handlers
  const handlePrevMonth = () => {
    setCurrentCalendarMonth((current) => {
      const prev = new Date(current);
      prev.setMonth(prev.getMonth() - 1);
      return prev;
    });
  };

  const handleNextMonth = () => {
    setCurrentCalendarMonth((current) => {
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
    setCurrentCalendarMonth((current) => {
      const next = new Date(current);
      next.setMonth(monthIndex);
      return next;
    });
    setPickerMode('year');
  };

  const handleSelectYear = (year) => {
    setCurrentCalendarMonth((current) => {
      const next = new Date(current);
      next.setFullYear(year);
      return next;
    });
    setPickerMode('date');
  };

  const monthsList = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const renderMonthPicker = () => {
    const today = new Date();
    const isCurrentYear = currentCalendarMonth.getFullYear() === today.getFullYear();
    return (
      <View style={styles.gridContainer}>
        {monthsList.map((m, index) => {
          const isSelected = currentCalendarMonth.getMonth() === index;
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
            const isSelected = currentCalendarMonth.getFullYear() === y;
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
    const year = currentCalendarMonth.getFullYear();
    const month = currentCalendarMonth.getMonth();
    
    // First day of month (0 = Sunday, 1 = Monday...)
    const firstDay = new Date(year, month, 1).getDay();
    // Total days in month
    const totalDays = new Date(year, month + 1, 0).getDate();
    
    const dayElements = [];
    
    // Render blank cells before the first day
    for (let i = 0; i < firstDay; i++) {
      dayElements.push(
        <View key={`empty-${i}`} style={styles.calendarDayEmpty} />
      );
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Render day cells
    for (let day = 1; day <= totalDays; day++) {
      const dayDate = new Date(year, month, day);
      const dateStr = getLocalDateString(dayDate);
      const isSelected = selectedCustomDate === dateStr && activeDateFilter === 'custom';
      const isFutureDay = dayDate.getTime() > today.getTime();
      
      dayElements.push(
        <Pressable
          key={`day-${day}`}
          onPress={() => {
            if (!isFutureDay) {
              setSelectedCustomDate(dateStr);
              setActiveDateFilter('custom');
              setIsCalendarModalVisible(false);
            }
          }}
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

  const categoryLabels = useMemo(() => {
    const baseLabels = {
      income: 'Income',
      salary: 'Salary',
      bonus: 'Bonus',
      freelance: 'Freelance',
      gift: 'Gift',
      other: 'Other',
    };
    return categories.reduce(
      (labels, category) => ({ ...labels, [category.id]: category.title }),
      baseLabels
    );
  }, [categories]);

  const accountLabels = useMemo(() => {
    return accounts.reduce(
      (labels, account) => ({ ...labels, [account.id]: account.title }),
      {}
    );
  }, [accounts]);

  const accountColors = useMemo(() => {
    return accounts.reduce(
      (colorsMap, account) => ({ ...colorsMap, [account.id]: account.color }),
      {}
    );
  }, [accounts]);

  const editCategoryOptions = useMemo(
    () => [{ id: 'income', title: 'Income' }, ...categories],
    [categories]
  );

  const sortedTransactions = useMemo(
    () => [...transactions].sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0)),
    [transactions]
  );

  const filteredTransactions = useMemo(() => {
    return sortedTransactions.filter((transaction) => {
      // 1. Filter by type
      const isIncome = transaction.type === 'income' || transaction.category === 'income';
      if (activeTypeFilter === 'income' && !isIncome) return false;
      if (activeTypeFilter === 'expense' && isIncome) return false;

      // 2. Filter by category
      if (activeFilter !== 'all' && transaction.category !== activeFilter) return false;

      // 3. Search filter
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        if (!transaction.title.toLowerCase().includes(query)) return false;
      }

      // 4. Date filter
      if (activeDateFilter !== 'all') {
        const now = Date.now();
        const txTime = transaction.createdAt ?? now;
        
        if (activeDateFilter === 'today') {
          const today = new Date();
          const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
          if (txTime < startOfToday) return false;
        } else if (activeDateFilter === 'week') {
          const startOfWeek = new Date();
          startOfWeek.setDate(startOfWeek.getDate() - 7);
          const startOfWeekTime = startOfWeek.getTime();
          if (txTime < startOfWeekTime) return false;
        } else if (activeDateFilter === 'month') {
          const today = new Date();
          const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).getTime();
          if (txTime < startOfMonth) return false;
        } else if (activeDateFilter === 'custom' && selectedCustomDate) {
          const txDateStr = getLocalDateString(new Date(txTime));
          if (txDateStr !== selectedCustomDate) return false;
        }
      }

      return true;
    });
  }, [activeFilter, activeTypeFilter, activeDateFilter, searchQuery, selectedCustomDate, sortedTransactions]);

  const selectedTransaction = useMemo(
    () => transactions.find((transaction) => transaction.id === selectedTransactionId) ?? null,
    [selectedTransactionId, transactions]
  );

  // Reset category filter if it becomes invalid under new type filter
  useEffect(() => {
    const filterExists = categoryFilters.some((f) => f.id === activeFilter);
    if (!filterExists) {
      setActiveFilter('all');
    }
  }, [categoryFilters, activeFilter]);

  useEffect(() => {
    if (selectedTransactionId && !selectedTransaction) {
      setSelectedTransactionId(null);
    }
  }, [selectedTransaction, selectedTransactionId]);

  const confirmDeleteTransaction = (transaction) => {
    Alert.alert(
      'Delete transaction?',
      'This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            onDeleteTransaction(transaction.id);
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleTransactionAction = (transaction) => {
    Alert.alert(
      'Transaction Actions',
      `Options for "${transaction.title}"`,
      [
        {
          text: 'Edit',
          onPress: () => {
            setSelectedTransactionId(transaction.id);
          },
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            confirmDeleteTransaction(transaction);
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={title}
        subtitle="Newest transactions first"
        onOpenProfile={onOpenProfile}
        onOpenSettings={onOpenSettings}
      />
      {isSelectionMode && (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionTitle}>{selectedIds.size} Selected</Text>
          <View style={styles.selectionActions}>
            <Pressable
              onPress={handleCancelSelection}
              style={({ pressed }) => [styles.selectionCancelButton, pressed && styles.pressed]}
            >
              <Text style={styles.selectionCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleBulkDelete}
              disabled={selectedIds.size === 0}
              style={({ pressed }) => [
                styles.selectionDeleteButton,
                selectedIds.size === 0 && styles.disabledButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.selectionDeleteText}>Delete ({selectedIds.size})</Text>
            </Pressable>
          </View>
        </View>
      )}
      <FlatList
        ref={flatListRef}
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const accId = item.accountId || 'bank';
          return (
            <TransactionItem
              transaction={item}
              categoryLabel={categoryLabels[item.category] ?? item.category ?? 'Uncategorized'}
              accountLabel={accountLabels[accId] ?? 'Bank'}
              accountColor={accountColors[accId] ?? '#3B82F6'}
              showCategory
              onPress={() => handleTransactionPress(item)}
              onLongPress={handleTransactionLongPress}
              onMenuPress={isSelectionMode ? undefined : handleTransactionAction}
              isSelectionMode={isSelectionMode}
              isSelected={selectedIds.has(item.id)}
            />
          );
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            {/* Search Input Row with Filters Trigger Button */}
            <View style={styles.searchRow}>
              <View style={[
                styles.searchContainer,
                isSearchFocused && styles.searchContainerFocused
              ]}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={isSearchFocused ? colors.primary : colors.textMuted} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" style={styles.searchIcon}>
                  <Path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </Svg>
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search transactions..."
                  placeholderTextColor={colors.textMuted}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  style={styles.searchBarInput}
                />
              </View>
              <Pressable
                onPress={() => setIsFiltersModalVisible(true)}
                style={({ pressed }) => [
                  styles.filterButton,
                  activeFiltersCount > 0 && styles.filterButtonActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[
                  styles.filterButtonText,
                  activeFiltersCount > 0 && styles.filterButtonTextActive
                ]}>
                  Filter{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
                </Text>
              </Pressable>
            </View>

            {/* Active Tags list */}
            {activeFiltersCount > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.activeTagsContainer}
                contentContainerStyle={styles.activeTagsContent}
              >
                {activeTypeFilter !== 'all' && (
                  <Pressable
                    onPress={() => setActiveTypeFilter('all')}
                    style={styles.activeTagChip}
                  >
                    <Text style={styles.activeTagText}>
                      Type: {typeFilters.find((f) => f.id === activeTypeFilter)?.title} ✕
                    </Text>
                  </Pressable>
                )}

                {activeDateFilter !== 'all' && (
                  <Pressable
                    onPress={() => {
                      setActiveDateFilter('all');
                      setSelectedCustomDate('');
                    }}
                    style={styles.activeTagChip}
                  >
                    <Text style={styles.activeTagText}>
                      Date: {activeDateFilter === 'custom' ? selectedCustomDate : dateFilters.find((f) => f.id === activeDateFilter)?.title} ✕
                    </Text>
                  </Pressable>
                )}

                {activeFilter !== 'all' && (
                  <Pressable
                    onPress={() => setActiveFilter('all')}
                    style={styles.activeTagChip}
                  >
                    <Text style={styles.activeTagText}>
                      Category: {categoryLabels[activeFilter] ?? activeFilter} ✕
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    setActiveTypeFilter('all');
                    setActiveDateFilter('all');
                    setSelectedCustomDate('');
                    setActiveFilter('all');
                  }}
                  style={[styles.activeTagChip, styles.clearAllTagChip]}
                >
                  <Text style={[styles.activeTagText, styles.clearAllTagText]}>
                    Clear All
                  </Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptyBody}>Try a different filter combination.</Text>
          </View>
        }
      />

      {/* Consolidated Filters Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isFiltersModalVisible}
        onRequestClose={() => setIsFiltersModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsFiltersModalVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Refine Transactions</Text>
            <Text style={styles.modalSubtitle}>
              Filter your transactions by type, date range, or category.
            </Text>

            <ScrollView
              contentContainerStyle={styles.modalFormScroll}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalForm}>
                {/* Transaction Type */}
                <Text style={styles.modalLabel}>Transaction Type</Text>
                <View style={styles.filters}>
                  {typeFilters.map((filter) => {
                    const isActive = activeTypeFilter === filter.id;
                    return (
                      <Pressable
                        key={filter.id}
                        onPress={() => setActiveTypeFilter(filter.id)}
                        style={({ pressed }) => [
                          styles.filterChip,
                          isActive && styles.filterChipActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                          {filter.title}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Date Filter */}
                <Text style={styles.modalLabel}>Date Range</Text>
                <View style={styles.filters}>
                  {dateFilters.map((filter) => {
                    const isActive = activeDateFilter === filter.id;
                    return (
                      <Pressable
                        key={filter.id}
                        onPress={() => {
                          setActiveDateFilter(filter.id);
                          setSelectedCustomDate('');
                        }}
                        style={({ pressed }) => [
                          styles.filterChip,
                          isActive && styles.filterChipActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                          {filter.title}
                        </Text>
                      </Pressable>
                    );
                  })}

                  <Pressable
                    onPress={() => {
                      setPickerMode('date');
                      setIsCalendarModalVisible(true);
                    }}
                    style={({ pressed }) => [
                      styles.filterChip,
                      activeDateFilter === 'custom' && styles.filterChipActive,
                      styles.customDateChip,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.filterChipContent}>
                      <Text style={[
                        styles.filterText,
                        activeDateFilter === 'custom' && styles.filterTextActive,
                        styles.customDateText,
                      ]}>
                        {activeDateFilter === 'custom' && selectedCustomDate
                          ? `Date: ${selectedCustomDate}`
                          : 'Pick Date... '}
                      </Text>
                      <Image
                        source={require('../../assets/calendarlogo.png')}
                        style={[
                          styles.filterChipIcon,
                          activeDateFilter === 'custom' && styles.filterChipIconActive
                        ]}
                      />
                    </View>
                  </Pressable>
                </View>

                {/* Filter by Category */}
                <Text style={styles.modalLabel}>Filter by Category</Text>
                <View style={styles.filters}>
                  {visibleCategoryFilters.map((filter) => {
                    const isActive = activeFilter === filter.id;
                    return (
                      <Pressable
                        key={filter.id}
                        onPress={() => setActiveFilter(filter.id)}
                        style={({ pressed }) => [
                          styles.filterChip,
                          isActive && styles.filterChipActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={[styles.filterText, isActive && styles.filterTextActive]}>
                          {filter.title}
                        </Text>
                      </Pressable>
                    );
                  })}

                  {categoryFilters.length > 5 && (
                    <Pressable
                      onPress={() => setIsCategoryFiltersExpanded(!isCategoryFiltersExpanded)}
                      style={({ pressed }) => [
                        styles.filterChip,
                        styles.toggleFilterChip,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.filterText, styles.toggleFilterText]}>
                        {isCategoryFiltersExpanded ? 'Less... ▲' : 'More... ▼'}
                      </Text>
                    </Pressable>
                  )}
                </View>

                {/* Footer Buttons */}
                <View style={styles.modalFooter}>
                  <Pressable
                    onPress={() => {
                      setActiveTypeFilter('all');
                      setActiveDateFilter('all');
                      setSelectedCustomDate('');
                      setActiveFilter('all');
                    }}
                    style={({ pressed }) => [
                      styles.modalCancelButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.modalCancelButtonText}>Clear All</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setIsFiltersModalVisible(false)}
                    style={({ pressed }) => [
                      styles.modalSaveButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.modalSaveButtonText}>Apply Filters</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Calendar Date Picker Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isCalendarModalVisible}
        onRequestClose={() => setIsCalendarModalVisible(false)}
      >
        <View style={styles.calendarOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setIsCalendarModalVisible(false)} />
          <View style={styles.calendarSheet}>
            
            {pickerMode === 'date' && (
              <>
                <View style={styles.calendarHeader}>
                  <Pressable onPress={handlePrevMonth} style={styles.navButton}>
                    <Text style={styles.navButtonText}>◀</Text>
                  </Pressable>
                  <Pressable onPress={() => setPickerMode('month')}>
                    <Text style={styles.calendarMonthTitle}>
                      {currentCalendarMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })} ▾
                    </Text>
                  </Pressable>
                  {(() => {
                    const today = new Date();
                    const isNextDisabled = currentCalendarMonth.getFullYear() > today.getFullYear() ||
                      (currentCalendarMonth.getFullYear() === today.getFullYear() && currentCalendarMonth.getMonth() >= today.getMonth());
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
              onPress={() => setIsCalendarModalVisible(false)}
              style={styles.calendarCloseButton}
            >
              <Text style={styles.calendarCloseButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <TransactionDetailsModal
        visible={Boolean(selectedTransaction)}
        transaction={selectedTransaction}
        categoryOptions={editCategoryOptions}
        accounts={accounts}
        onClose={() => setSelectedTransactionId(null)}
        onSaveTransaction={onUpdateTransaction}
        onDeleteTransaction={onDeleteTransaction}
      />
    </View>
  );
});

const getStyles = (colors, isDark) => {
  const shadows = getShadows(colors);
  return StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  headerContent: {
    gap: spacing.xl,
  },
  filtersWrapper: {
    gap: spacing.xs,
  },
  sectionTitle: {
    marginBottom: spacing.xs,
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  filterText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  filterTextActive: {
    color: colors.primaryDark,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '900',
  },
  emptyBody: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.78,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingLeft: spacing.md,
    position: 'relative',
    height: 48,
  },
  searchContainerFocused: {
    borderColor: colors.primary,
  },
  searchIcon: {
    marginRight: spacing.xs,
  },
  searchBarInput: {
    flex: 1,
    height: '100%',
    paddingRight: spacing.md,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  filterButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFEAD8',
  },
  filterButtonText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  filterButtonTextActive: {
    color: colors.primaryDark,
  },
  activeTagsContainer: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    maxHeight: 40,
  },
  activeTagsContent: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
  },
  activeTagChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeTagText: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '700',
  },
  clearAllTagChip: {
    backgroundColor: '#FFE7EB',
    borderColor: '#FDBCC5',
  },
  clearAllTagText: {
    color: '#D62F4C',
  },
  customDateChip: {
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  customDateText: {
    color: colors.primaryDark,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 31, 51, 0.45)',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: '85%',
    paddingBottom: spacing.xl,
  },
  modalHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  modalTitle: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: '900',
    paddingHorizontal: spacing.xl,
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  modalFormScroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  modalForm: {
    gap: spacing.md,
  },
  modalLabel: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '800',
    marginTop: spacing.xs,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  modalSaveButton: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  modalSaveButtonText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900',
  },
  modalCancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalCancelButtonText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '800',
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
  toggleFilterChip: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  toggleFilterText: {
    color: colors.primaryDark,
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...shadows.card,
  },
  selectionTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: '900',
  },
  selectionActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  selectionCancelButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectionCancelText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  selectionDeleteButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
    backgroundColor: isDark ? colors.redSoft : '#FFE7EB',
    borderWidth: 1,
    borderColor: isDark ? colors.redBorder : '#FDBCC5',
  },
  selectionDeleteText: {
    color: isDark ? colors.red : '#D62F4C',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  filterChipContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  filterChipIcon: {
    width: 16,
    height: 16,
    opacity: 0.7,
  },
  filterChipIconActive: {
    opacity: 1,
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
});
};

export default TransactionsScreen;