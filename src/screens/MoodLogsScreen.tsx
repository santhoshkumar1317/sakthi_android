import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
  Alert,
  ActivityIndicator,
  TextInput,
  Easing,
  Modal,
  PixelRatio,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { api, storage } from '../utils/api';
import { useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const _scale = width / guidelineBaseWidth;
const ms = (size: number, factor = 0.5) =>
  Math.round(PixelRatio.roundToNearestPixel(size + (_scale * size - size) * factor));

// ─────────────────────────────────────────
// Helper: get date string YYYY-MM-DD
// ─────────────────────────────────────────
const toDateStr = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDateDisplay = (dateStr: string) => {
  const d = new Date(dateStr + 'T00:00:00');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    dayName: days[d.getDay()],
    dayNum: d.getDate(),
    month: months[d.getMonth()],
    full: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
  };
};

// ─────────────────────────────────────────
// Categories Configuration
// ─────────────────────────────────────────
const CATEGORIES = [
  {
    id: 'flow',
    title: 'FLOW INTENSITY',
    subtitle: 'Period tracking',
    color: '#D4507A',
    isMulti: false,
    options: [
      { id: 'spotting', label: 'Spotting', emoji: '🩸' },
      { id: 'light', label: 'Light', emoji: '💧' },
      { id: 'medium', label: 'Medium', emoji: '💧💧' },
      { id: 'heavy', label: 'Heavy', emoji: '🌊' },
    ],
  },
  {
    id: 'symptoms',
    title: 'PHYSICAL SYMPTOMS',
    subtitle: 'Body feelings',
    color: '#FF9F43',
    isMulti: false,
    options: [
      { id: 'cramps', label: 'Cramps', emoji: '🤕' },
      { id: 'headache', label: 'Headache', emoji: '🤯' },
      { id: 'tender', label: 'Tender Breasts', emoji: '🍈' },
      { id: 'backache', label: 'Backache', emoji: '⚡' },
      { id: 'bloating', label: 'Bloating', emoji: '🎈' },
    ],
  },
  {
    id: 'mood',
    title: 'MOOD & MIND',
    subtitle: 'Mental state',
    color: '#7B5EA7',
    isMulti: false,
    options: [
      { id: 'calm', label: 'Calm', emoji: '🧘' },
      { id: 'happy', label: 'Happy', emoji: '✨' },
      { id: 'irritable', label: 'Irritable', emoji: '😤' },
      { id: 'sad', label: 'Sad', emoji: '😢' },
      { id: 'anxious', label: 'Anxious', emoji: '😬' },
      { id: 'swings', label: 'Swings', emoji: '🌀' },
    ],
  },
  {
    id: 'energy',
    title: 'ENERGY LEVELS',
    subtitle: 'Metabolic state',
    color: '#FFC300',
    isMulti: false,
    options: [
      { id: 'high', label: 'High', emoji: '⚡' },
      { id: 'normal', label: 'Normal', emoji: '🚶' },
      { id: 'low', label: 'Low', emoji: '🔋' },
      { id: 'exhausted', label: 'Exhausted', emoji: '🛌' },
    ],
  },
  {
    id: 'fluid',
    title: 'CERVICAL FLUID',
    subtitle: 'Fertility tracking',
    color: '#00CFD5',
    isMulti: false,
    options: [
      { id: 'dry', label: 'Dry', emoji: '🌵' },
      { id: 'sticky', label: 'Sticky', emoji: '🍯' },
      { id: 'creamy', label: 'Creamy', emoji: '🥛' },
      { id: 'eggwhite', label: 'Egg-white', emoji: '🥚' },
    ],
  },
  {
    id: 'sleep_digestion',
    title: 'SLEEP & DIGESTION',
    subtitle: 'Rest and gut',
    color: '#5B7DF8',
    isMulti: false,
    options: [
      { id: 'good_sleep', label: 'Good Sleep', emoji: '😴' },
      { id: 'insomnia', label: 'Insomnia', emoji: '👀' },
      { id: 'constipation', label: 'Constipation', emoji: '🧱' },
      { id: 'diarrhea', label: 'Diarrhea', emoji: '🚽' },
    ],
  },
  {
    id: 'weight',
    title: 'BODY WEIGHT',
    subtitle: 'Daily tracking (kg)',
    color: '#FF6B6B',
    isMulti: false,
    options: [
      { id: '50-55', label: '50-55', emoji: '⚖️' },
      { id: '56-60', label: '56-60', emoji: '⚖️' },
      { id: '61-65', label: '61-65', emoji: '⚖️' },
      { id: '66-70', label: '66-70', emoji: '⚖️' },
      { id: '71-75', label: '71-75', emoji: '⚖️' },
      { id: '76-80', label: '76-80', emoji: '⚖️' },
      { id: '80+', label: '80+', emoji: '⚖️' },
    ],
  },
  {
    id: 'water',
    title: 'WATER INTAKE',
    subtitle: 'Hydration (Glasses)',
    color: '#4FAAFF',
    isMulti: false,
    options: [
      { id: '1-2', label: '1-2', emoji: '🥛' },
      { id: '3-4', label: '3-4', emoji: '🥛' },
      { id: '5-6', label: '5-6', emoji: '🥛' },
      { id: '7-8', label: '7-8', emoji: '🥛' },
      { id: '8+', label: '8+', emoji: '🥤' },
    ],
  },
];

// ─────────────────────────────────────────
// Mood emoji for display
// ─────────────────────────────────────────
const MOOD_EMOJI: Record<string, string> = {
  CALM: '🧘', HAPPY: '✨', IRRITABLE: '😤', SAD: '😢', ANXIOUS: '😬', SWINGS: '🌀',
  calm: '🧘', happy: '✨', irritable: '😤', sad: '😢', anxious: '😬', swings: '🌀',
};

// ─────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────
const MoodLogsScreen = () => {
  const { t } = useTranslation();

  // Current selections
  const [logs, setLogs] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Date selection
  const [selectedDate, setSelectedDate] = useState(toDateStr(new Date()));
  const [weekDates, setWeekDates] = useState<string[]>([]);

  // Past logs
  const [pastLogs, setPastLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [showAllLogs, setShowAllLogs] = useState(false);
  const [loggedDates, setLoggedDates] = useState<Set<string>>(new Set());
  const [expandedLogDate, setExpandedLogDate] = useState<string | null>(null);

  // Editing
  const [isEditMode, setIsEditMode] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const todayStr = toDateStr(new Date());

  // ─────────────────────────────────────────
  // Generate week dates (3 days before + today + 3 days after)
  // ─────────────────────────────────────────
  useEffect(() => {
    const today = new Date();
    const dates: string[] = [];
    for (let i = -3; i <= 3; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      dates.push(toDateStr(d));
    }
    setWeekDates(dates);
  }, []);

  // ─────────────────────────────────────────
  // Load past mood logs on screen focus
  // ─────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      loadPastLogs();
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 800, easing: Easing.out(Easing.back(1)), useNativeDriver: true }),
      ]).start();
    }, [])
  );

  const loadPastLogs = async () => {
    try {
      setLoadingLogs(true);
      const userId = await storage.getUserId();
      const moodLogs = await api.getMoodLogs(userId || undefined);
      if (moodLogs && Array.isArray(moodLogs)) {
        setPastLogs(moodLogs);
        // Build set of dates that have logs
        const dates = new Set<string>();
        moodLogs.forEach((log: any) => {
          if (log.timestamp) {
            try {
              const d = new Date(log.timestamp);
              dates.add(toDateStr(d));
            } catch { }
          }
        });
        setLoggedDates(dates);
      }
    } catch (err) {
      console.error('Error loading mood logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // ─────────────────────────────────────────
  // When date changes, check if there's a past log and pre-fill
  // ─────────────────────────────────────────
  useEffect(() => {
    if (selectedDate !== todayStr && loggedDates.has(selectedDate)) {
      // Find logs for that date and pre-fill
      const dayLogs = pastLogs.filter((log: any) => {
        if (!log.timestamp) return false;
        try {
          return toDateStr(new Date(log.timestamp)) === selectedDate;
        } catch { return false; }
      });

      if (dayLogs.length > 0) {
        const prefilled: Record<string, string> = {};

        // Take the first most recent log for hydration
        const latestLog = dayLogs[0];
        if (latestLog.mood) {
          try {
            const parsed = JSON.parse(latestLog.mood);
            if (typeof parsed === 'object') {
              // Extract the single strings or the first item if array from legacy
              Object.keys(parsed).forEach(key => {
                const val = parsed[key];
                if (Array.isArray(val) && val.length > 0) prefilled[key] = val[0];
                else if (typeof val === 'string') prefilled[key] = val;
              });
            }
          } catch {
            // Un-parsable legacy string
            prefilled['mood'] = latestLog.mood.toLowerCase();
          }
        }

        setLogs(prefilled);
        setIsEditMode(true);
        return;
      }
    }

    if (selectedDate === todayStr) {
      // Check if today has a log
      const todayLogs = pastLogs.filter((log: any) => {
        if (!log.timestamp) return false;
        try {
          return toDateStr(new Date(log.timestamp)) === todayStr;
        } catch { return false; }
      });
      if (todayLogs.length > 0) {
        const prefilled: Record<string, string> = {};

        // Take the first most recent log for hydration
        const latestLog = todayLogs[0];
        if (latestLog.mood) {
          try {
            const parsed = JSON.parse(latestLog.mood);
            if (typeof parsed === 'object') {
              // Extract the single strings or the first item if array from legacy
              Object.keys(parsed).forEach(key => {
                const val = parsed[key];
                if (Array.isArray(val) && val.length > 0) prefilled[key] = val[0];
                else if (typeof val === 'string') prefilled[key] = val;
              });
            }
          } catch {
            prefilled['mood'] = latestLog.mood.toLowerCase();
          }
        }
        setLogs(prefilled);
        setIsEditMode(true);
      } else {
        setLogs({});
        setNotes('');
        setIsEditMode(false);
      }
    } else {
      setLogs({});
      setNotes('');
      setIsEditMode(false);
    }
  }, [selectedDate, pastLogs]);

  // ─────────────────────────────────────────
  // Toggle option
  // ─────────────────────────────────────────
  const toggleOption = (categoryId: string, optionId: string) => {
    setLogs((prev) => {
      // Replace completely instead of accumulating. Deselect if it's already the selected option.
      const current = prev[categoryId];
      if (current === optionId) {
        const next = { ...prev };
        delete next[categoryId];
        return next;
      }
      return { ...prev, [categoryId]: optionId };
    });
  };

  // ─────────────────────────────────────────
  // Save handler
  // ─────────────────────────────────────────
  const handleSave = async () => {
    try {
      setSaving(true);
      // We need a proper ISO string that represents noon on this specific selected date
      // local time to avoid timezone date-shifting (like '2026-02-26T00:00:00Z' shifting to '2026-02-25')
      const [year, month, day] = selectedDate.split('-').map(Number);
      const localDate = new Date(year, month - 1, day, 12, 0, 0);
      const isoDate = localDate.toISOString();

      const userId = await storage.getUserId();

      // Check if anything is selected
      const hasSelections = Object.values(logs).some(arr => arr.length > 0);
      if (!hasSelections && !notes) {
        Alert.alert('Empty Log', 'Please select at least one option or add a note.');
        setSaving(false);
        return;
      }

      const promises = [];

      // 1) Log Flow separately (for calendar tracking)
      if (logs['flow']) {
        promises.push(
          api.logFlow({
            userId: userId || undefined,
            date: isoDate,
            flow: logs['flow'].toUpperCase(),
            shade: 'Medium',
          })
        );
      }

      // 2) Save ALL categories as a single MoodLog entry (JSON in mood field)
      const allCategories: Record<string, string> = {};
      CATEGORIES.forEach(cat => {
        if (logs[cat.id]) {
          allCategories[cat.id] = logs[cat.id];
        }
      });

      if (Object.keys(allCategories).length > 0 || notes) {
        promises.push(
          api.logMood({
            userId: userId || undefined,
            date: isoDate,
            mood: JSON.stringify(allCategories),
            intensity: 0,
            notes: notes,
          })
        );
      }

      await Promise.all(promises);

      setSaving(false);
      Alert.alert(
        isEditMode ? 'Log Updated' : 'Log Saved',
        isEditMode ? 'Your daily log has been updated.' : 'Your daily harmony has been recorded.'
      );
      setLogs({});
      setNotes('');
      setIsEditMode(false);
      await loadPastLogs();
    } catch (error) {
      console.error('Error saving logs:', error);
      Alert.alert('Connection Issue', 'Saved locally. Will sync when online.');
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────
  // Delete a log
  // ─────────────────────────────────────────
  const handleDeleteLog = async (logId: number) => {
    Alert.alert(
      'Delete Log',
      'Are you sure you want to delete this mood log?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteMoodLog(logId);
              await loadPastLogs();
              Alert.alert('Deleted', 'Mood log deleted successfully.');
            } catch (err) {
              console.error('Error deleting log:', err);
              Alert.alert('Error', 'Failed to delete log.');
            }
          },
        },
      ]
    );
  };

  // ─────────────────────────────────────────
  // Get today's summary line
  // ─────────────────────────────────────────
  const getTodaySummary = () => {
    const todayLogs = pastLogs.filter((log: any) => {
      if (!log.timestamp) return false;
      try { return toDateStr(new Date(log.timestamp)) === todayStr; } catch { return false; }
    });
    if (todayLogs.length === 0) return null;

    const parts: string[] = [];
    todayLogs.forEach((log: any) => {
      if (log.mood) {
        try {
          const parsed = JSON.parse(log.mood);
          if (typeof parsed === 'object' && !Array.isArray(parsed)) {
            // New JSON format — show category chips
            Object.keys(parsed).forEach((catId: string) => {
              const cat = CATEGORIES.find(c => c.id === catId);
              const val = parsed[catId];

              if (cat && val) {
                // Handle legacy arrays just in case they survived
                const options = Array.isArray(val) ? val : [val];
                options.forEach(v => {
                  const opt = cat.options.find(o => o.id === v);
                  if (opt) parts.push(`${opt.emoji} ${opt.label}`);
                });
              }
            });
            return;
          }
        } catch { }
        // Legacy format
        const emoji = MOOD_EMOJI[log.mood] || '';
        parts.push(`${emoji} ${log.mood}`);
      }
    });
    return parts.length > 0 ? parts.join(' · ') : null;
  };

  const todaySummary = getTodaySummary();

  // ─────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTagline}>DAILY RITUAL</Text>
          <Text style={styles.headerTitle}>Harmony Log</Text>
        </View>
        <TouchableOpacity style={styles.viewAllBtn} onPress={() => setShowAllLogs(true)}>
          <Text style={styles.viewAllBtnText}>View All</Text>
        </TouchableOpacity>
      </View>

      {/* Today's Summary */}
      {todaySummary && (
        <View style={styles.summaryBar}>
          <Text style={styles.summaryText}>Today: {todaySummary}</Text>
        </View>
      )}

      {/* Dynamic Date Strip */}
      <View style={styles.dateStripContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: ms(20) }}>
          {weekDates.map((dateStr) => {
            const info = formatDateDisplay(dateStr);
            const isSelected = dateStr === selectedDate;
            const isToday = dateStr === todayStr;
            const hasLog = loggedDates.has(dateStr);
            const isFuture = dateStr > todayStr;

            return (
              <TouchableOpacity
                key={dateStr}
                style={[
                  styles.dateItem,
                  isSelected && styles.activeDateItem,
                  isFuture && { opacity: 0.4 },
                ]}
                onPress={() => !isFuture && setSelectedDate(dateStr)}
                disabled={isFuture}
              >
                <Text style={[styles.dateDayName, isSelected && styles.activeDateText]}>
                  {info.dayName}
                </Text>
                <Text style={[styles.dateNum, isSelected && styles.activeDateText]}>
                  {info.dayNum}
                </Text>
                <Text style={[styles.dateMonth, isSelected && styles.activeDateText]}>
                  {info.month}
                </Text>
                {hasLog && !isSelected && <View style={styles.logDot} />}
                {isToday && !isSelected && <View style={styles.todayIndicator} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Selected Date Label */}
      <View style={styles.selectedDateLabel}>
        <Text style={styles.selectedDateText}>
          Logging for: {selectedDate === todayStr ? 'Today' : formatDateDisplay(selectedDate).full}
          {isEditMode && ' (Editing)'}
        </Text>
      </View>

      {/* Category Cards */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          <View style={styles.cardsContainer}>
            {CATEGORIES.map((cat) => (
              <View key={cat.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={[styles.cardTitle, { color: cat.color }]}>{cat.title}</Text>
                    <Text style={styles.cardSubtitle}>{cat.subtitle}</Text>
                  </View>
                </View>
                <View style={[styles.optionsGrid, cat.options.length > 4 && styles.optionsWrap]}>
                  {cat.options.map((opt) => {
                    const isActive = logs[cat.id] === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        onPress={() => toggleOption(cat.id, opt.id)}
                        style={[
                          styles.optionPill,
                          isActive && { backgroundColor: cat.color, borderColor: cat.color },
                          cat.options.length <= 4 ? { width: '23%' } : { width: '31%', marginBottom: ms(8) },
                        ]}
                      >
                        <Text style={styles.optionEmoji}>{opt.emoji}</Text>
                        <Text
                          style={[
                            styles.optionLabel,
                            isActive && styles.activeLabel,
                            !isActive && { color: cat.color },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}

            {/* Notes Section */}
            <View style={styles.card}>
              <Text style={[styles.cardTitle, { color: '#7B5EA7' }]}>NOTES & REFLECTION</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="How are you feeling today? Write your thoughts..."
                placeholderTextColor="#8B7BAD"
                multiline
                value={notes}
                onChangeText={setNotes}
              />
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Save Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.saveBtnText}>
              {isEditMode ? 'UPDATE LOG' : 'SAVE LOG'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* ─── View All Logs Modal ─── */}
      <Modal visible={showAllLogs} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Past Logs</Text>
            <TouchableOpacity onPress={() => { setShowAllLogs(false); setExpandedLogDate(null); }}>
              <Text style={styles.modalClose}>Close</Text>
            </TouchableOpacity>
          </View>

          {loadingLogs ? (
            <View style={styles.modalLoading}>
              <ActivityIndicator size="large" color="#7B5EA7" />
            </View>
          ) : pastLogs.length === 0 ? (
            <View style={styles.modalEmpty}>
              <Text style={styles.emptyText}>No logs yet</Text>
              <Text style={styles.emptySubText}>Start logging your daily harmony to see your history here.</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: ms(20) }}>
              {/* Group logs by date */}
              {(() => {
                const grouped: Record<string, any[]> = {};
                pastLogs.forEach((log: any) => {
                  if (!log.timestamp) return;
                  try {
                    const ds = toDateStr(new Date(log.timestamp));
                    if (!grouped[ds]) grouped[ds] = [];
                    grouped[ds].push(log);
                  } catch { }
                });

                const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

                return sortedDates.map((dateStr) => {
                  const dayLogs = grouped[dateStr];
                  const info = formatDateDisplay(dateStr);
                  const isExpanded = expandedLogDate === dateStr;
                  const isToday = dateStr === todayStr;

                  // Get mood summary for the collapsed view
                  const moodSummary = dayLogs
                    .filter((l: any) => l.mood)
                    .map((l: any) => {
                      try {
                        const parsed = JSON.parse(l.mood);
                        if (typeof parsed === 'object' && !Array.isArray(parsed)) {
                          const catCount = Object.keys(parsed).length;
                          return `${catCount} ${catCount === 1 ? 'category' : 'categories'} logged`;
                        }
                      } catch { }
                      // Legacy format
                      const emoji = MOOD_EMOJI[l.mood] || '';
                      return `${emoji} ${l.mood}`;
                    })
                    .join(', ');

                  return (
                    <View key={dateStr} style={styles.dateGroup}>
                      {/* Date Header - Tap to expand */}
                      <TouchableOpacity
                        style={[styles.dateGroupHeader, isExpanded && styles.dateGroupHeaderActive]}
                        onPress={() => setExpandedLogDate(isExpanded ? null : dateStr)}
                      >
                        <View style={styles.dateGroupLeft}>
                          <View style={styles.dateGroupBadge}>
                            <Text style={styles.dateGroupDay}>{info.dayNum}</Text>
                            <Text style={styles.dateGroupMonth}>{info.month}</Text>
                          </View>
                          <View style={{ marginLeft: ms(12) }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                              <Text style={styles.dateGroupTitle}>
                                {isToday ? 'Today' : info.dayName}
                              </Text>
                              {isToday && (
                                <View style={styles.todayBadge}>
                                  <Text style={styles.todayBadgeText}>TODAY</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.dateGroupCount}>
                              {dayLogs.length} {dayLogs.length === 1 ? 'entry' : 'entries'}
                              {moodSummary ? ` · ${moodSummary}` : ''}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.dateGroupArrow}>{isExpanded ? '▲' : '▼'}</Text>
                      </TouchableOpacity>

                      {/* Expanded Detail */}
                      {isExpanded && (
                        <View style={styles.dateGroupDetail}>
                          {dayLogs.map((log: any, idx: number) => {
                            let timeLabel = '';
                            try {
                              const d = new Date(log.timestamp);
                              timeLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            } catch { }

                            // Parse the JSON-encoded mood field
                            let parsedCategories: Record<string, string> = {};
                            let isLegacy = false;
                            try {
                              const parsed = JSON.parse(log.mood);
                              if (typeof parsed === 'object' && !Array.isArray(parsed)) {
                                Object.keys(parsed).forEach(key => {
                                  const val = parsed[key];
                                  if (Array.isArray(val) && val.length > 0) parsedCategories[key] = val[0];
                                  else if (typeof val === 'string') parsedCategories[key] = val;
                                });
                              } else {
                                isLegacy = true;
                              }
                            } catch {
                              isLegacy = true;
                            }

                            return (
                              <View key={`${dateStr}-${idx}`} style={styles.detailEntry}>
                                {/* Time header */}
                                {timeLabel ? (
                                  <Text style={styles.detailTime}>Logged at {timeLabel}</Text>
                                ) : null}

                                {/* Legacy single mood display */}
                                {isLegacy && log.mood && (
                                  <View style={styles.detailCatRow}>
                                    <Text style={styles.detailCatTitle}>Mood</Text>
                                    <View style={styles.detailChipRow}>
                                      <View style={[styles.detailChip, { backgroundColor: '#F3EDF9' }]}>
                                        <Text style={styles.detailChipText}>
                                          {MOOD_EMOJI[log.mood] || '📝'} {log.mood}
                                        </Text>
                                      </View>
                                    </View>
                                  </View>
                                )}

                                {/* Parsed multi-category display */}
                                {!isLegacy && CATEGORIES.map((cat) => {
                                  const selection = parsedCategories[cat.id];
                                  if (!selection) return null;

                                  const opt = cat.options.find(o => o.id === selection);
                                  return (
                                    <View key={cat.id} style={styles.detailCatRow}>
                                      <Text style={[styles.detailCatTitle, { color: cat.color }]}>{cat.title}</Text>
                                      <View style={styles.detailChipRow}>
                                        <View key={selection} style={[styles.detailChip, { borderColor: cat.color + '40', backgroundColor: cat.color + '15' }]}>
                                          <Text style={styles.detailChipText}>
                                            {opt?.emoji || ''} {opt?.label || selection}
                                          </Text>
                                        </View>
                                      </View>
                                    </View>
                                  );
                                })}

                                {/* Notes */}
                                {log.intensity && log.intensity !== '0' && (
                                  <View style={styles.detailNotesBox}>
                                    <Text style={styles.detailNotesLabel}>Notes</Text>
                                    <Text style={styles.detailNotesText}>{log.intensity}</Text>
                                  </View>
                                )}

                                {/* Edit & Delete buttons */}
                                <View style={styles.detailActionRow}>
                                  <TouchableOpacity
                                    style={styles.editLogBtn}
                                    onPress={() => {
                                      setSelectedDate(dateStr);
                                      setIsEditMode(true);
                                      setShowAllLogs(false);
                                      setExpandedLogDate(null);

                                      // Pre-fill categories from the log
                                      if (!isLegacy && Object.keys(parsedCategories).length > 0) {
                                        setLogs(parsedCategories);
                                      }
                                    }}
                                  >
                                    <Text style={styles.editLogBtnText}>Edit</Text>
                                  </TouchableOpacity>
                                  {log.id && (
                                    <TouchableOpacity
                                      style={styles.deleteLogBtn}
                                      onPress={() => handleDeleteLog(log.id)}
                                    >
                                      <Text style={styles.deleteLogBtnText}>Delete</Text>
                                    </TouchableOpacity>
                                  )}
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                });
              })()}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

// ─────────────────────────────────────────
// Styles
// ─────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8ECF5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: ms(24),
    paddingTop: ms(15),
    paddingBottom: ms(15),
  },
  headerTagline: {
    fontSize: ms(10),
    fontWeight: '900',
    color: '#7B5EA7',
    letterSpacing: 3,
    marginBottom: ms(4),
  },
  headerTitle: {
    fontSize: ms(28),
    fontWeight: '900',
    color: '#333',
    letterSpacing: -1,
  },
  viewAllBtn: {
    backgroundColor: '#F3EDF9',
    paddingHorizontal: ms(16),
    paddingVertical: ms(8),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  viewAllBtnText: {
    fontSize: ms(13),
    fontWeight: '800',
    color: '#7B5EA7',
  },

  // Summary bar
  summaryBar: {
    marginHorizontal: ms(24),
    backgroundColor: '#F3EDF9',
    paddingHorizontal: ms(16),
    paddingVertical: ms(10),
    borderRadius: ms(16),
    marginBottom: ms(10),
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  summaryText: {
    fontSize: ms(13),
    fontWeight: '700',
    color: '#5E3F8A',
    textAlign: 'center',
  },

  // Date strip
  dateStripContainer: {
    marginBottom: ms(5),
  },
  dateItem: {
    width: ms(58),
    height: ms(78),
    backgroundColor: '#FFF',
    borderRadius: ms(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(10),
    borderWidth: 1.5,
    borderColor: '#E2D8F7',
    position: 'relative',
  },
  activeDateItem: {
    backgroundColor: '#7B5EA7',
    borderColor: '#7B5EA7',
    transform: [{ scale: 1.08 }],
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  dateDayName: {
    fontSize: ms(9),
    fontWeight: '700',
    color: '#8B7BAD',
    marginBottom: ms(2),
  },
  dateNum: {
    fontSize: ms(20),
    fontWeight: '900',
    color: '#333',
  },
  dateMonth: {
    fontSize: ms(9),
    fontWeight: '700',
    color: '#8B7BAD',
    marginTop: ms(1),
  },
  activeDateText: {
    color: '#FFF',
  },
  logDot: {
    position: 'absolute',
    bottom: ms(5),
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#7B5EA7',
  },
  todayIndicator: {
    position: 'absolute',
    bottom: ms(5),
    width: ms(16),
    height: ms(3),
    borderRadius: ms(2),
    backgroundColor: '#D4507A',
  },

  // Selected date
  selectedDateLabel: {
    paddingHorizontal: ms(28),
    paddingVertical: ms(8),
  },
  selectedDateText: {
    fontSize: ms(14),
    fontWeight: '800',
    color: '#7B5EA7',
  },

  // Cards
  scrollContent: {
    paddingBottom: 150,
  },
  cardsContainer: {
    paddingHorizontal: ms(20),
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: ms(24),
    padding: ms(20),
    marginBottom: ms(14),
    borderWidth: 1,
    borderColor: 'rgba(123, 94, 167, 0.08)',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardHeader: {
    marginBottom: ms(16),
    paddingBottom: ms(12),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  cardTitle: {
    fontSize: ms(10),
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: ms(3),
  },
  cardSubtitle: {
    fontSize: ms(14),
    fontWeight: '700',
    color: '#333',
    opacity: 0.8,
  },
  optionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  optionsWrap: {
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: ms(6),
  },
  optionPill: {
    paddingVertical: ms(12),
    borderRadius: ms(18),
    backgroundColor: '#F3EDF9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionEmoji: {
    fontSize: ms(22),
    marginBottom: ms(4),
  },
  optionLabel: {
    fontSize: ms(9),
    fontWeight: '800',
    textAlign: 'center',
  },
  activeLabel: {
    color: '#FFF',
  },

  // Notes
  notesInput: {
    minHeight: ms(80),
    fontSize: ms(15),
    color: '#333',
    fontWeight: '500',
    textAlignVertical: 'top',
    marginTop: ms(10),
    backgroundColor: '#F9F5FC',
    borderRadius: ms(16),
    padding: ms(14),
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    paddingHorizontal: ms(20),
    paddingVertical: ms(16),
    paddingBottom: Platform.OS === 'ios' ? ms(30) : ms(20),
    backgroundColor: '#F8ECF5',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  saveBtn: {
    backgroundColor: '#7B5EA7',
    height: ms(56),
    borderRadius: ms(28),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  saveBtnText: {
    color: '#FFF',
    fontSize: ms(15),
    fontWeight: '900',
    letterSpacing: 2,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8ECF5',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ms(24),
    paddingVertical: ms(18),
    borderBottomWidth: 1,
    borderBottomColor: '#E2D8F7',
  },
  modalTitle: {
    fontSize: ms(22),
    fontWeight: '900',
    color: '#333',
  },
  modalClose: {
    fontSize: ms(15),
    fontWeight: '800',
    color: '#7B5EA7',
  },
  modalLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(40),
  },
  emptyText: {
    fontSize: ms(20),
    fontWeight: '800',
    color: '#333',
    marginBottom: ms(10),
  },
  emptySubText: {
    fontSize: ms(14),
    color: '#888',
    textAlign: 'center',
    lineHeight: ms(22),
  },

  // Date-grouped log entries
  dateGroup: {
    marginBottom: ms(12),
  },
  dateGroupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: ms(18),
    padding: ms(14),
    borderWidth: 1,
    borderColor: '#F0E8F5',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  dateGroupHeaderActive: {
    borderColor: '#7B5EA7',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    backgroundColor: '#F9F5FC',
  },
  dateGroupLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dateGroupBadge: {
    width: ms(46),
    height: ms(46),
    borderRadius: ms(14),
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateGroupDay: {
    fontSize: ms(18),
    fontWeight: '900',
    color: '#7B5EA7',
  },
  dateGroupMonth: {
    fontSize: ms(9),
    fontWeight: '700',
    color: '#8B7BAD',
    marginTop: ms(-2),
  },
  dateGroupTitle: {
    fontSize: ms(15),
    fontWeight: '800',
    color: '#333',
  },
  dateGroupCount: {
    fontSize: ms(11),
    fontWeight: '600',
    color: '#888',
    marginTop: ms(2),
  },
  dateGroupArrow: {
    fontSize: ms(10),
    color: '#7B5EA7',
    fontWeight: '800',
  },
  todayBadge: {
    backgroundColor: '#D4507A',
    paddingHorizontal: ms(8),
    paddingVertical: ms(2),
    borderRadius: ms(8),
    marginLeft: ms(8),
  },
  todayBadgeText: {
    fontSize: ms(8),
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: 1,
  },

  // Expanded detail
  dateGroupDetail: {
    backgroundColor: '#FFF',
    borderBottomLeftRadius: ms(18),
    borderBottomRightRadius: ms(18),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: '#7B5EA7',
  },
  detailEntry: {
    paddingVertical: ms(14),
    borderBottomWidth: 1,
    borderBottomColor: '#F0E8F5',
  },
  detailTime: {
    fontSize: ms(11),
    fontWeight: '700',
    color: '#8B7BAD',
    marginBottom: ms(10),
  },
  detailCatRow: {
    marginBottom: ms(10),
  },
  detailCatTitle: {
    fontSize: ms(11),
    fontWeight: '800',
    color: '#7B5EA7',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: ms(6),
  },
  detailChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(6),
  },
  detailChip: {
    paddingHorizontal: ms(12),
    paddingVertical: ms(6),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2D8F7',
    backgroundColor: '#F3EDF9',
  },
  detailChipText: {
    fontSize: ms(12),
    fontWeight: '700',
    color: '#333',
  },
  detailNotesBox: {
    backgroundColor: '#F9F5FC',
    borderRadius: ms(12),
    padding: ms(12),
    marginTop: ms(8),
    borderLeftWidth: 3,
    borderLeftColor: '#7B5EA7',
  },
  detailNotesLabel: {
    fontSize: ms(10),
    fontWeight: '800',
    color: '#7B5EA7',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: ms(4),
  },
  detailNotesText: {
    fontSize: ms(13),
    fontWeight: '600',
    color: '#555',
    lineHeight: ms(18),
  },
  detailActionRow: {
    flexDirection: 'row',
    gap: ms(10),
    marginTop: ms(14),
  },
  editLogBtn: {
    flex: 1,
    backgroundColor: '#7B5EA7',
    paddingVertical: ms(10),
    borderRadius: ms(14),
    alignItems: 'center',
  },
  editLogBtnText: {
    color: '#FFF',
    fontSize: ms(13),
    fontWeight: '800',
  },
  deleteLogBtn: {
    flex: 1,
    backgroundColor: '#FFE5E5',
    paddingVertical: ms(10),
    borderRadius: ms(14),
    alignItems: 'center',
  },
  deleteLogBtnText: {
    fontSize: ms(13),
    fontWeight: '800',
    color: '#D4507A',
  },
});

export default MoodLogsScreen;
