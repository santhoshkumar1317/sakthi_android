import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  Modal,
  FlatList,
  Alert,
  StatusBar,
  Platform,
  PixelRatio
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Calendar } from 'react-native-calendars';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { api, storage, STORAGE_KEYS } from '../utils/api';
import Svg, { Path, Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const _scale = width / guidelineBaseWidth;
const ms = (size: number, factor = 0.5) => Math.round(PixelRatio.roundToNearestPixel(size + (_scale * size - size) * factor));

// ──────────────────────────────────────────────
// Purple → Light Pink flow gradient (5 period days)
// ──────────────────────────────────────────────
const FLOW_COLORS = [
  '#5C1A6B', // Day 1 – Deep Purple
  '#8B3A9E', // Day 2 – Dark Purple
  '#B56DB5', // Day 3 – Medium Purple-Pink
  '#D8A0D0', // Day 4 – Soft Rose-Pink
  '#F0C8E8', // Day 5 – Light Blush Pink
];

// ── Intensity → exact calendar color ──
// When user logs Heavy on any day → gets darkest purple;
// Light → lightest pink; Medium → mid purple
const INTENSITY_COLORS: Record<string, string> = {
  Heavy: '#5C1A6B', // deep purple (same as Day 1)
  Medium: '#8B3A9E', // dark purple (same as Day 2)
  Light: '#F0C8E8', // light blush (same as Day 5)
  None: '#E8E8E8', // grey - no bleed
};
const INTENSITY_TEXT_COLORS: Record<string, string> = {
  Heavy: '#FFF',
  Medium: '#FFF',
  Light: '#5C1A6B',
  None: '#999',
};

const OVULATION_COLOR = '#7B5EA7';
const FERTILE_COLOR = '#D4BBF5';
const PREDICTED_PERIOD_COLOR = '#E8D0F0';
const PREDICTED_OVULATION_COLOR = '#9B79C7';
const THEME_PURPLE = '#7B5EA7';
const THEME_BG = '#F8ECF5';

// ──────────────────────────────────────────────
// Helper: add days to a date string (null-safe)
// ──────────────────────────────────────────────
const isValidDate = (d: Date) => d instanceof Date && !isNaN(d.getTime());

const addDays = (dateStr: string | null | undefined, days: number): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (!isValidDate(d)) return '';
  d.setDate(d.getDate() + days);
  try { return d.toISOString().split('T')[0]; } catch { return ''; }
};

const toDateStr = (d: Date): string => {
  try { return isValidDate(d) ? d.toISOString().split('T')[0] : ''; } catch { return ''; }
};
const today = (): string => new Date().toISOString().split('T')[0];

// Safe parse any date string → YYYY-MM-DD or empty string
const safeDateStr = (raw: any): string => {
  if (!raw) return '';
  const d = new Date(raw);
  return toDateStr(d);
};

// ──────────────────────────────────────────────
// SVG Icons (no emojis)
// ──────────────────────────────────────────────
const PencilIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#7B5EA7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
  </Svg>
);

const TrashIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#E9546A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
  </Svg>
);

const ChevronDownIcon = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={THEME_PURPLE} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6 9l6 6 6-6" />
  </Svg>
);

const ChevronLeftIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={THEME_PURPLE} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 18l-6-6 6-6" />
  </Svg>
);

// ──────────────────────────────────────────────
// Component
// ──────────────────────────────────────────────
const CalendarScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [currentMonth, setCurrentMonth] = useState(today().substring(0, 7) + '-01');
  const [cycles, setCycles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flowLogs, setFlowLogs] = useState<any[]>([]);
  const [fertileWindow, setFertileWindow] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  // ── Tap-on-day detail panel ──
  const [selectedDate, setSelectedDate] = useState<string | null>(null); // Track which sub-panel to show when tapping a date
  const [selectedDateType, setSelectedDateType] = useState<'manual' | 'predicted' | 'ovulation' | 'none'>('none');
  const [selectedCycle, setSelectedCycle] = useState<any>(null);
  const [showDetailPanel, setShowDetailPanel] = useState(false);

  // ── Log / Edit Modal ──
  const [showLogModal, setShowLogModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [logStartDate, setLogStartDate] = useState('');
  const [saving, setSaving] = useState(false);

  // ──────────────────────────────────────────────
  // Toggles for Dual-Mode Calendar
  // ──────────────────────────────────────────────
  const [calendarMode, setCalendarMode] = useState<'predicted' | 'static'>('static');
  const [staticAnchorDate, setStaticAnchorDate] = useState<string | null>(null);

  // Per-day intensities: key = day index 0..4
  type Intensity = 'Light' | 'Medium' | 'Heavy' | 'None';
  const DEFAULT_INTENSITIES: Record<number, Intensity> = { 0: 'Medium', 1: 'Medium', 2: 'Medium', 3: 'Medium', 4: 'Light' };
  const [dayIntensities, setDayIntensities] = useState<Record<number, Intensity>>(DEFAULT_INTENSITIES);

  // Heavy-day pattern memory
  const [heavyPatterns, setHeavyPatterns] = useState<Record<number, Intensity>>(DEFAULT_INTENSITIES);
  const [heavyPatternDetected, setHeavyPatternDetected] = useState(false);

  // Per-date intensity override map: { 'YYYY-MM-DD': 'Heavy' | 'Medium' | 'Light' | 'None' }
  // This is what drives the actual calendar COLORS.
  const [dailyFlowMap, setDailyFlowMap] = useState<Record<string, Intensity>>({});

  // ──────────────────────────────────────────────
  // Static Mode: Multiple Cycle Entries
  // ──────────────────────────────────────────────
  type StaticCycleEntry = {
    id: string;
    startDate: string;
    dailyFlow: Record<string, Intensity>;
  };
  const [staticCycles, setStaticCycles] = useState<StaticCycleEntry[]>([]);
  const [showStaticDetailPanel, setShowStaticDetailPanel] = useState(false);
  const [staticSelectedDate, setStaticSelectedDate] = useState<string | null>(null);
  const [staticSelectedCycle, setStaticSelectedCycle] = useState<StaticCycleEntry | null>(null);
  const [staticSelectedDayType, setStaticSelectedDayType] = useState<'bleed' | 'ovulation' | 'cycleEnd' | 'nextStart' | 'nextOvulation' | 'none'>('none');
  const [showStaticLogModal, setShowStaticLogModal] = useState(false);
  const [staticEditMode, setStaticEditMode] = useState(false);
  const [staticLogStartDate, setStaticLogStartDate] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // ── Load heavy-day patterns from storage ──
  const loadHeavyPatterns = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.CACHE_HEAVY_DAY_PATTERNS);
      if (!raw) return;
      const allPatterns: Record<string, Record<number, Intensity>> = JSON.parse(raw);
      // Build average pattern over all saved cycles
      const counts: Record<number, Record<string, number>> = {};
      Object.values(allPatterns).forEach(pat => {
        Object.entries(pat).forEach(([idx, level]) => {
          const i = Number(idx);
          if (!counts[i]) counts[i] = { Light: 0, Medium: 0, Heavy: 0 };
          counts[i][level] = (counts[i][level] || 0) + 1;
        });
      });
      const avg: Record<number, Intensity> = {};
      let anyHeavy = false;
      for (let i = 0; i < 5; i++) {
        const c = counts[i] || { Light: 0, Medium: 0, Heavy: 0 };
        avg[i] = (c.Heavy >= c.Medium && c.Heavy >= c.Light ? 'Heavy'
          : c.Medium >= c.Light ? 'Medium' : 'Light') as Intensity;
        if (avg[i] === 'Heavy') anyHeavy = true;
      }
      setHeavyPatterns(avg);
      setHeavyPatternDetected(anyHeavy);
    } catch (_) { }
  }, []);

  // ── Save heavy-day pattern after a log ──
  const saveHeavyPattern = useCallback(async (startDate: string, intensities: Record<number, Intensity>) => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.CACHE_HEAVY_DAY_PATTERNS);
      const allPatterns: Record<string, Record<number, Intensity>> = raw ? JSON.parse(raw) : {};
      allPatterns[startDate] = intensities;
      // Keep only last 6 cycles
      const keys = Object.keys(allPatterns).sort().reverse().slice(0, 6);
      const trimmed: typeof allPatterns = {};
      keys.forEach(k => { trimmed[k] = allPatterns[k]; });
      await AsyncStorage.setItem(STORAGE_KEYS.CACHE_HEAVY_DAY_PATTERNS, JSON.stringify(trimmed));
    } catch (_) { }
  }, []);

  // ── Load per-date flow map from AsyncStorage ──
  const loadDailyFlowMap = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.CACHE_DAILY_FLOW);
      if (raw) setDailyFlowMap(JSON.parse(raw));
    } catch (_) { }
  }, []);

  // ── Save per-date flow map to AsyncStorage ──
  const saveDailyFlowMap = useCallback(async (map: Record<string, Intensity>) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHE_DAILY_FLOW, JSON.stringify(map));
    } catch (_) { }
  }, []);

  // ── Override intensity for one date (tap to fix) ──
  const updateDateIntensity = useCallback(async (date: string, intensity: Intensity) => {
    setDailyFlowMap(prev => {
      const next = { ...prev, [date]: intensity };
      saveDailyFlowMap(next);
      return next;
    });
    // Also push to backend flow log
    try {
      const userId = await storage.getUserId();
      await api.logFlow({ date, flow: intensity.toUpperCase(), userId: userId || undefined });
    } catch (_) { }
  }, [saveDailyFlowMap]);

  // ── Load static cycles from AsyncStorage ──
  const loadStaticCycles = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.STATIC_CYCLES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setStaticCycles(parsed);
      }
    } catch (_) { }
  }, []);

  // ── Save static cycles to AsyncStorage ──
  const saveStaticCycles = useCallback(async (entries: StaticCycleEntry[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.STATIC_CYCLES, JSON.stringify(entries));
    } catch (_) { }
  }, []);

  // ── Add a new static cycle entry ──
  const addStaticCycle = useCallback((startDate: string, dailyFlow?: Record<string, Intensity>) => {
    const defaultFlow: Record<string, Intensity> = {};
    for (let i = 0; i < 5; i++) {
      const d = addDays(startDate, i);
      if (d) defaultFlow[d] = i === 0 ? 'Heavy' : i < 3 ? 'Medium' : 'Light';
    }
    const entry: StaticCycleEntry = {
      id: Date.now().toString(),
      startDate,
      dailyFlow: dailyFlow || defaultFlow,
    };
    setStaticCycles(prev => {
      // Remove any existing cycle with the same start date
      const filtered = prev.filter(c => c.startDate !== startDate);
      const next = [...filtered, entry].sort((a, b) => a.startDate.localeCompare(b.startDate));
      saveStaticCycles(next);
      return next;
    });
    return entry;
  }, [saveStaticCycles]);

  // ── Delete a static cycle entry ──
  const deleteStaticCycle = useCallback((cycleId: string) => {
    setStaticCycles(prev => {
      const next = prev.filter(c => c.id !== cycleId);
      saveStaticCycles(next);
      return next;
    });
    setShowStaticDetailPanel(false);
    setStaticSelectedCycle(null);
    setStaticSelectedDate(null);
  }, [saveStaticCycles]);

  // ── Update flow for a day within a static cycle ──
  const updateStaticCycleFlow = useCallback((cycleId: string, date: string, flow: Intensity) => {
    setStaticCycles(prev => {
      const next = prev.map(c => {
        if (c.id !== cycleId) return c;
        return { ...c, dailyFlow: { ...c.dailyFlow, [date]: flow } };
      });
      saveStaticCycles(next);
      return next;
    });
  }, [saveStaticCycles]);

  useFocusEffect(
    useCallback(() => {
      loadData();
      loadHeavyPatterns();
      loadDailyFlowMap();
      loadStaticCycles();
    }, [])
  );

  useEffect(() => {
    if (!loading) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 20, friction: 7, useNativeDriver: true }),
      ]).start();
    }
  }, [loading]);

  // ──────────────────────────────────────────────
  // Data Loading
  // ──────────────────────────────────────────────
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const userId = await storage.getUserId();

      const [cycleData, analysisData, flowData, profileData, anchorData] = await Promise.all([
        api.getCycleHistory(userId || undefined),
        api.getCycleAnalysis(userId || undefined),
        api.getFlowLogs(userId || undefined),
        api.getProfile(userId || undefined),
        AsyncStorage.getItem(STORAGE_KEYS.STATIC_ANCHOR_DATE),
      ]);

      setCycles(cycleData || []);
      setAnalysis(analysisData);
      setFlowLogs(flowData || []);
      setProfile(profileData);
      if (anchorData) {
        setStaticAnchorDate(anchorData);
      } else {
        // Fallback to today if never set
        setStaticAnchorDate(toDateStr(new Date()));
      }

      api.getFertilityWindow(userId || undefined)
        .then(f => setFertileWindow(f))
        .catch(() => { });
    } catch (err: any) {
      setError(err.message || 'Unable to load calendar data');
    } finally {
      setLoading(false);
    }
  };

  // ──────────────────────────────────────────────
  // Derived: next period & ovulation predictions
  // ──────────────────────────────────────────────
  const avgCycleLen = profile?.cycleLength || analysis?.avgCycleLength || 28;
  const avgPeriodLen = profile?.periodLength || 5;

  const nextPeriodDate: string | null = useMemo(() => {
    if (!cycles.length) return null;
    // Find the most recent cycle start date
    const sortedCycles = [...cycles].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    const latestStart = safeDateStr(sortedCycles[0].startDate);
    if (!latestStart) return null;

    // Calculate next period
    let predictedDate = addDays(latestStart, avgCycleLen);

    // If we've already passed that predicted date, keep adding cycle lengths to predict the *upcoming* one
    const todayStr = today();
    while (predictedDate && predictedDate < todayStr) {
      predictedDate = addDays(predictedDate, avgCycleLen);
    }

    return predictedDate || null;
  }, [cycles, avgCycleLen]);

  const nextOvulationDate: string | null = useMemo(() => {
    if (!nextPeriodDate) return null;
    // For a typical cycle, ovulation happens roughly 14 days *before* the next period.
    // So nextPeriodDate - 14 days.
    return addDays(nextPeriodDate, -14);
  }, [nextPeriodDate]);

  // Set of dates that are inside manually-logged periods
  const manualPeriodDates = useMemo(() => {
    const map: Record<string, { cycleId: any; dayIndex: number; cycleStart: string }> = {};
    cycles.forEach(cycle => {
      const start = safeDateStr(cycle.startDate);
      if (!start) return;
      for (let i = 0; i < 5; i++) {
        const ds = addDays(start, i);
        if (!ds) continue;
        map[ds] = { cycleId: cycle.id, dayIndex: i, cycleStart: start };
      }
    });
    return map;
  }, [cycles]);

  // ──────────────────────────────────────────────
  // Marked Dates
  // ──────────────────────────────────────────────
  const markedDates = useMemo(() => {
    const marked: any = {};

    // 1. Fertile window (light lavender)
    if (fertileWindow?.fertileStart && fertileWindow?.fertileEnd) {
      const fStart = safeDateStr(fertileWindow.fertileStart);
      const fEnd = safeDateStr(fertileWindow.fertileEnd);
      if (fStart && fEnd && fStart <= fEnd) {
        let cursor = fStart;
        let safety = 0;
        while (cursor && cursor <= fEnd && safety < 60) {
          marked[cursor] = {
            color: FERTILE_COLOR,
            textColor: '#5C1A6B',
            startingDay: cursor === fStart,
            endingDay: cursor === fEnd,
          };
          cursor = addDays(cursor, 1);
          safety++;
        }
      }
    }

    // 2. Manual period entries — colored by ACTUAL logged intensity, not day index
    cycles.forEach(cycle => {
      const start = safeDateStr(cycle.startDate);
      if (!start) return;
      // Determine total days: use endDate if available, else default 5
      const rawEnd = cycle.endDate ? safeDateStr(cycle.endDate) : addDays(start, 4);
      let cursor = start;
      let dayIdx = 0;
      let safety = 0;
      const endDs = rawEnd || addDays(start, 4);
      while (cursor && cursor <= endDs && safety < 60) {
        // Prefer user-overridden intensity for this specific date
        const intensity: string = dailyFlowMap[cursor] || (dayIdx === 0 ? 'Heavy' : dayIdx < 3 ? 'Medium' : 'Light');
        const color = INTENSITY_COLORS[intensity] || FLOW_COLORS[Math.min(dayIdx, 4)];
        const textColor = INTENSITY_TEXT_COLORS[intensity] || '#FFF';
        marked[cursor] = {
          color,
          textColor,
          startingDay: cursor === start,
          endingDay: cursor === endDs,
        };
        cursor = addDays(cursor, 1);
        dayIdx++;
        safety++;
      }

      // 2b. Compute and highlight ovulation day for this past/logged cycle (~ day 14 from start)
      const pastOvulation = addDays(start, 13); // Start day + 13 days = Day 14
      if (pastOvulation && (!marked[pastOvulation] || !marked[pastOvulation].color)) {
        marked[pastOvulation] = {
          ...marked[pastOvulation],
          color: OVULATION_COLOR,
          textColor: '#FFF',
          startingDay: true,
          endingDay: true,
        };
      }
    });

    // 3. Ovulation from fertility window (solid dot override)
    if (fertileWindow?.ovulationDate) {
      const ov = safeDateStr(fertileWindow.ovulationDate);
      if (ov) {
        marked[ov] = {
          ...marked[ov],
          color: OVULATION_COLOR,
          textColor: '#FFF',
          startingDay: true,
          endingDay: true,
        };
      }
    }

    // 4. PREDICTED next period (dashed/lighter strip)
    if (nextPeriodDate && nextPeriodDate > today()) {
      for (let i = 0; i < 5; i++) {
        const ds = addDays(nextPeriodDate, i);
        if (!marked[ds]) {
          marked[ds] = {
            color: PREDICTED_PERIOD_COLOR,
            textColor: '#8B3A9E',
            startingDay: i === 0,
            endingDay: i === 4,
          };
        }
      }
    }

    // 5. PREDICTED ovulation dot
    if (nextOvulationDate && nextOvulationDate > today()) {
      if (!marked[nextOvulationDate] || marked[nextOvulationDate].color === PREDICTED_PERIOD_COLOR) {
        marked[nextOvulationDate] = {
          color: PREDICTED_OVULATION_COLOR,
          textColor: '#FFF',
          startingDay: true,
          endingDay: true,
        };
      }
    }

    // 6. Selected date highlight
    if (selectedDate) {
      marked[selectedDate] = {
        ...marked[selectedDate],
        selected: true,
        selectedColor: marked[selectedDate]?.color || THEME_PURPLE,
        selectedTextColor: marked[selectedDate]?.textColor || '#FFF',
      };
    }

    return marked;
  }, [cycles, fertileWindow, selectedDate, nextPeriodDate, nextOvulationDate, dailyFlowMap]);

  // ──────────────────────────────────────────────
  // Calculate STATIC Marked Dates from all static cycle entries
  // ──────────────────────────────────────────────
  const NONE_COLOR = '#E8E8E8';

  // Helper: find which static cycle a date belongs to and what type of day it is
  const findStaticDayInfo = useCallback((ds: string): { cycle: StaticCycleEntry | null; dayType: 'bleed' | 'ovulation' | 'cycleEnd' | 'nextStart' | 'nextOvulation' | 'fertile' | 'none'; dayIndex?: number } => {
    for (const cycle of staticCycles) {
      const s = cycle.startDate;
      // Bleed days (0..avgPeriodLen-1)
      for (let i = 0; i < avgPeriodLen; i++) {
        if (addDays(s, i) === ds) {
          const flow = cycle.dailyFlow[ds];
          if (flow === 'None') return { cycle, dayType: 'none', dayIndex: i };
          return { cycle, dayType: 'bleed', dayIndex: i };
        }
      }
      // Ovulation (start + avgCycleLen - 14) -> day 14 for 28-day cycle
      const ovulIdx = avgCycleLen - 14;
      if (addDays(s, ovulIdx) === ds) return { cycle, dayType: 'ovulation' };
      // Cycle end (avgCycleLen - 1)
      if (addDays(s, avgCycleLen - 1) === ds) return { cycle, dayType: 'cycleEnd' };
      // Next cycle start (avgCycleLen)
      if (addDays(s, avgCycleLen) === ds) return { cycle, dayType: 'nextStart' };
      // Next cycle ovulation (avgCycleLen + ovulIdx)
      if (addDays(s, avgCycleLen + ovulIdx) === ds) return { cycle, dayType: 'nextOvulation' };
      // Fertile window (5 days before ovulation)
      for (let i = ovulIdx - 5; i < ovulIdx; i++) {
        if (i >= 0 && addDays(s, i) === ds) return { cycle, dayType: 'fertile' };
      }
    }
    return { cycle: null, dayType: 'none' };
  }, [staticCycles, avgCycleLen, avgPeriodLen]);

  const staticMarkedDates = useMemo(() => {
    if (staticCycles.length === 0) return {};

    const dates: any = {};

    // Helper: check if a cycle is superseded (a newer cycle starts before this cycle's natural end)
    const isSupersededCycle = (cycle: StaticCycleEntry) => {
      const cycleEnd = addDays(cycle.startDate, avgCycleLen - 1);
      if (!cycleEnd) return false;
      return staticCycles.some(other =>
        other.startDate > cycle.startDate && other.startDate <= cycleEnd
      );
    };

    staticCycles.forEach(cycle => {
      const start = cycle.startDate;
      const superseded = isSupersededCycle(cycle);

      // 1. Bleed days with flow-based colors (always show)
      for (let i = 0; i < avgPeriodLen; i++) {
        const d = addDays(start, i);
        if (!d) continue;
        const flow = cycle.dailyFlow[d] || (i === 0 ? 'Heavy' : i < 3 ? 'Medium' : 'Light');
        if (flow === 'None') {
          // No bleed — show faded/grey
          dates[d] = {
            selected: true,
            selectedColor: NONE_COLOR,
            selectedTextColor: '#999',
          };
          continue;
        }
        const color = INTENSITY_COLORS[flow] || FLOW_COLORS[Math.min(i, 4)];
        const textColor = INTENSITY_TEXT_COLORS[flow] || '#FFF';
        dates[d] = {
          selected: true,
          selectedColor: color,
          selectedTextColor: textColor,
        };
      }

      // Skip predictions for superseded cycles
      if (superseded) return;

      // 2. Ovulation day
      const ovulIdx = avgCycleLen - 14;  // Day 14 for 28-day cycle = start + 14 - 1 = start + 13
      const ovulDate = addDays(start, ovulIdx);
      if (ovulDate) {
        dates[ovulDate] = {
          ...(dates[ovulDate] || {}),
          selected: true,
          selectedColor: OVULATION_COLOR,
          selectedTextColor: '#FFF',
        };
      }

      // 3. Fertile window (5 days before ovulation)
      for (let i = ovulIdx - 5; i < ovulIdx; i++) {
        if (i < 0) continue;
        const fertD = addDays(start, i);
        if (!fertD || dates[fertD]?.selectedColor === OVULATION_COLOR) continue;
        dates[fertD] = {
          ...(dates[fertD] || {}),
          selected: true,
          selectedColor: FERTILE_COLOR,
          selectedTextColor: '#5C1A6B',
        };
      }

      // 4. Cycle end day
      const cycleEndDate = addDays(start, avgCycleLen - 1);
      if (cycleEndDate) {
        dates[cycleEndDate] = {
          ...(dates[cycleEndDate] || {}),
          selected: true,
          selectedColor: dates[cycleEndDate]?.selectedColor || '#F3EDF9',
          selectedTextColor: dates[cycleEndDate]?.selectedTextColor || '#8B3A9E',
          customStyles: {
            container: { borderWidth: 2, borderColor: '#C8A8D8' },
          },
        };
      }

      // 5. Next cycle start
      const nextStartDate = addDays(start, avgCycleLen);
      if (nextStartDate) {
        dates[nextStartDate] = {
          ...(dates[nextStartDate] || {}),
          selected: true,
          selectedColor: dates[nextStartDate]?.selectedColor || PREDICTED_PERIOD_COLOR,
          selectedTextColor: dates[nextStartDate]?.selectedTextColor || '#8B3A9E',
          customStyles: {
            container: { borderWidth: 2, borderColor: '#8B3A9E', borderStyle: 'dashed' },
            text: { fontWeight: 'bold' },
          },
        };
      }

      // 6. Next cycle ovulation
      const nextOvul = addDays(start, avgCycleLen + ovulIdx);
      if (nextOvul && !dates[nextOvul]) {
        dates[nextOvul] = {
          selected: true,
          selectedColor: PREDICTED_OVULATION_COLOR,
          selectedTextColor: '#FFF',
        };
      }
    });

    // Highlight currently selected date
    if (staticSelectedDate && dates[staticSelectedDate]) {
      dates[staticSelectedDate] = {
        ...dates[staticSelectedDate],
        selected: true,
        selectedColor: dates[staticSelectedDate].selectedColor || THEME_PURPLE,
        selectedTextColor: '#FFF',
      };
    } else if (staticSelectedDate) {
      dates[staticSelectedDate] = {
        selected: true,
        selectedColor: THEME_PURPLE,
        selectedTextColor: '#FFF',
      };
    }

    return dates;
  }, [staticCycles, staticSelectedDate, avgCycleLen, avgPeriodLen]);

  // ──────────────────────────────────────────────
  // Day Press Handler
  // ──────────────────────────────────────────────
  const onDayPress = (day: { dateString: string }) => {
    const ds = day.dateString;
    setSelectedDate(ds);

    if (calendarMode === 'static') {
      // ── STATIC MODE: Restrict to current + past months only ──
      const selectedMonth = ds.substring(0, 7);
      const currentMonthStr = today().substring(0, 7);
      if (selectedMonth > currentMonthStr) {
        Alert.alert(
          t('calendar.not_allowed_title', 'Not Allowed'),
          t('calendar.not_allowed_msg', 'You can only log periods for the current or past months.')
        );
        return;
      }

      // Check if tapped date belongs to an existing static cycle
      const info = findStaticDayInfo(ds);
      setStaticSelectedDate(ds);

      if (info.cycle) {
        // Tapped on an existing cycle's date → show detail panel
        setStaticSelectedCycle(info.cycle);
        setStaticSelectedDayType(info.dayType === 'fertile' ? 'ovulation' : info.dayType);
        setShowStaticDetailPanel(true);
      } else {
        // Tapped on an empty date → offer to log new period
        setStaticSelectedCycle(null);
        setStaticSelectedDayType('none');
        setShowStaticDetailPanel(true);
      }
      return;
    }

    const isPredictedPeriod = nextPeriodDate && ds >= nextPeriodDate && ds <= addDays(nextPeriodDate, 4);
    const isPredictedOvulation = ds === nextOvulationDate;
    const isManual = !!manualPeriodDates[ds];

    let type: 'manual' | 'predicted' | 'ovulation' | 'none' = 'none';
    let cycle = null;

    if (isManual) {
      type = 'manual';
      const info = manualPeriodDates[ds];
      cycle = cycles.find(c => toDateStr(new Date(c.startDate)) === info.cycleStart) || null;
    } else if (isPredictedOvulation) {
      type = 'ovulation';
    } else if (isPredictedPeriod) {
      type = 'predicted';
    }

    setSelectedDateType(type);
    setSelectedCycle(cycle);
    setShowDetailPanel(true);
  };

  // ──────────────────────────────────────────────
  // Open log/edit modal
  // ──────────────────────────────────────────────
  const openNewLog = (startDate: string) => {
    setEditMode(false);
    setLogStartDate(startDate);
    // Pre-fill from heavy pattern memory
    setDayIntensities({ ...heavyPatterns });
    setShowLogModal(true);
    setShowDetailPanel(false);
  };

  const openEditLog = () => {
    if (!selectedCycle) return;
    const start = toDateStr(new Date(selectedCycle.startDate));
    // Pre-fill day intensities from ACTUAL logged dailyFlowMap for this cycle's dates
    const preIntensities: Record<number, Intensity> = {};
    for (let i = 0; i < 5; i++) {
      const dayDate = addDays(start, i);
      if (dayDate && dailyFlowMap[dayDate]) {
        preIntensities[i] = dailyFlowMap[dayDate] as Intensity;
      } else {
        preIntensities[i] = i === 0 ? 'Heavy' : i < 3 ? 'Medium' : 'Light';
      }
    }
    setEditMode(true);
    setLogStartDate(start);
    setDayIntensities(preIntensities);
    setShowLogModal(true);
    setShowDetailPanel(false);
  };

  // ──────────────────────────────────────────────
  // Save
  // ──────────────────────────────────────────────
  const handleSave = async () => {
    if (!logStartDate) {
      Alert.alert('Missing Info', 'Please choose a start date.');
      return;
    }
    try {
      setSaving(true);
      const userId = await storage.getUserId();
      const endDate = addDays(logStartDate, 4);
      // Use Day 1 intensity as the overall period intensity
      const overallIntensity = dayIntensities[0] || 'Medium';

      await api.logPeriod({
        startDate: logStartDate,
        endDate,
        intensity: overallIntensity,
        userId: userId || undefined,
      });

      // Log flow for each day individually AND populate dailyFlowMap
      const newFlowEntries: Record<string, Intensity> = {};
      for (let i = 0; i < 5; i++) {
        const dayDate = addDays(logStartDate, i);
        if (!dayDate) continue;
        const dayFlow = dayIntensities[i] || 'Medium';
        newFlowEntries[dayDate] = dayFlow;
        await api.logFlow({
          date: dayDate,
          flow: dayFlow.toUpperCase(),
          userId: userId || undefined,
        });
      }
      // Merge into dailyFlowMap so calendar colors update immediately
      setDailyFlowMap(prev => {
        const next = { ...prev, ...newFlowEntries };
        saveDailyFlowMap(next);
        return next;
      });

      // Save the heavy-day pattern
      await saveHeavyPattern(logStartDate, dayIntensities);
      
      // Update STATIC_ANCHOR_DATE so other screens (Home/Analysis) sync immediately
      await AsyncStorage.setItem(STORAGE_KEYS.STATIC_ANCHOR_DATE, logStartDate);
      
      // Reload patterns so next open pre-fills correctly
      await loadHeavyPatterns();

      setShowLogModal(false);
      await loadData();
    } catch (err: any) {
      Alert.alert('Error', 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ──────────────────────────────────────────────
  // Delete
  // ──────────────────────────────────────────────
  const handleDelete = () => {
    if (!selectedCycle?.id) {
      // No cycle selected — just close the panel
      setShowDetailPanel(false);
      setSelectedDate(null);
      return;
    }
    Alert.alert(
      'Delete Period Log',
      'This will permanently remove this period. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Delete',
          style: 'destructive',
          onPress: async () => {
            const cycleToDelete = selectedCycle; // capture before state change
            // 1. Immediately remove from UI (instant feedback)
            setCycles(prev => prev.filter(c => String(c.id) !== String(cycleToDelete.id)));
            // 2. Clear flow map entries for this cycle's dates
            const start = toDateStr(new Date(cycleToDelete.startDate));
            setDailyFlowMap(prev => {
              const next = { ...prev };
              for (let i = 0; i < 10; i++) {
                const d = addDays(start, i);
                if (d) delete next[d];
              }
              saveDailyFlowMap(next);
              return next;
            });
            // 3. Close panel immediately
            setShowDetailPanel(false);
            setSelectedDate(null);
            // 4. Purge cache + call backend, then reload data to update predictions
            api.deleteCycle(cycleToDelete.id).finally(() => {
              loadData();
            });
          },
        },
      ]
    );
  };

  // ──────────────────────────────────────────────
  // Month picker data
  // ──────────────────────────────────────────────
  const monthPickerData = useMemo(() => {
    const months: { label: string; value: string }[] = [];
    const now = new Date();
    for (let i = -3; i <= 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString('default', { month: 'long', year: 'numeric' }),
        value: toDateStr(d),
      });
    }
    return months;
  }, []);

  // ──────────────────────────────────────────────
  // Formatting helpers
  // ──────────────────────────────────────────────
  const formatDate = (ds: string | null) => {
    if (!ds) return '---';
    return new Date(ds).toLocaleDateString('default', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const dayLabel = (ds: string) => {
    const info = manualPeriodDates[ds];
    if (!info) return ds;
    return `Day ${info.dayIndex + 1} of Period`;
  };

  // ──────────────────────────────────────────────
  // Render: Loading / Error
  // ──────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME_PURPLE} />
          <Text style={styles.loadingText}>Loading calendar...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ──────────────────────────────────────────────
  // MAIN RENDER
  // ──────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME_BG} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>
              {new Date(currentMonth).toLocaleString('default', { month: 'long', year: 'numeric' })}
            </Text>
            <Text style={styles.headerSubTitle}>Period Logging Calendar</Text>
          </View>
          {/* Mark Period Button */}
          <TouchableOpacity style={styles.logBtn} onPress={() => {
            if (calendarMode === 'static') {
              // In static mode, open the static log modal with today as start date
              const todayStr = today();
              setStaticEditMode(false);
              setStaticLogStartDate(todayStr);
              setDayIntensities({ ...DEFAULT_INTENSITIES });
              setShowStaticLogModal(true);
            } else {
              openNewLog(today());
            }
          }}>
            <Text style={styles.logBtnText}>{t('calendar.log_period_btn', 'Log Period')}</Text>
          </TouchableOpacity>
        </View>

        {/* ── Prediction Summary Card ── */}
        <Animated.View style={[styles.predictionCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.predictionItem}>
            <View style={[styles.predictionDot, { backgroundColor: FLOW_COLORS[0] }]} />
            <View>
              <Text style={styles.predictionLabel}>{t('calendar.next_period_label', 'Next Period')}</Text>
              <Text style={styles.predictionValue}>{formatDate(nextPeriodDate)}</Text>
            </View>
          </View>
          <View style={styles.predictionDivider} />
          <View style={styles.predictionItem}>
            <View style={[styles.predictionDot, { backgroundColor: OVULATION_COLOR }]} />
            <View>
              <Text style={styles.predictionLabel}>{t('calendar.fertile_day_label', 'Fertile Day')}</Text>
              <Text style={styles.predictionValue}>{formatDate(nextOvulationDate)}</Text>
            </View>
          </View>
          <View style={styles.predictionDivider} />
          <View style={styles.predictionItem}>
            <View>
              <Text style={styles.predictionLabel}>{t('calendar.cycle_length_label', 'Cycle Length')}</Text>
              <Text style={styles.predictionValue}>{avgCycleLen} {t('home.days', 'days')}</Text>
            </View>
          </View>
        </Animated.View>

        {/* ── CALENDAR COMPONENT ── */}
        <Animated.View style={[styles.calendarCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Calendar
            current={currentMonth}
            onMonthChange={(month: any) => setCurrentMonth(month.dateString)}
            onDayPress={onDayPress}
            markedDates={staticMarkedDates}
            markingType={'custom'}
            enableSwipeMonths
            theme={{
              backgroundColor: '#FFF',
              calendarBackground: '#FFF',
              textSectionTitleColor: THEME_PURPLE,
              monthTextColor: '#1a1a1a',
              textMonthFontWeight: '800',
              textDayFontSize: 15,
              textMonthFontSize: 17,
              textDayHeaderFontSize: 12,
              todayTextColor: THEME_PURPLE,
              dayTextColor: '#2d4150',
              arrowColor: THEME_PURPLE,
              selectedDayBackgroundColor: THEME_PURPLE,
              selectedDayTextColor: '#FFF',
            }}
          />

        </Animated.View>

        {/* ── Cycle Phase Explanation Chart ── */}
        <Animated.View style={[styles.phaseCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.phaseCardTitle}>{t('calendar.phase_chart_title', 'Your Cycle Phases')}</Text>
          <Text style={styles.phaseCardSub}>{t('calendar.phase_chart_subtitle', 'Based on a {{length}}-day average cycle', { length: avgCycleLen })}</Text>

          {/* Phase timeline bar */}
          <View style={styles.phaseBar}>
            {/* Background Flex Segments */}
            <View style={{ flexDirection: 'row', height: '100%', width: '100%', borderRadius: 12, overflow: 'hidden' }}>
              <View style={{ flex: avgPeriodLen, backgroundColor: '#D4507A' }} />
              <View style={{ flex: 13 - avgPeriodLen, backgroundColor: '#B0C4DE' }} />
              <View style={{ flex: 3, backgroundColor: OVULATION_COLOR }} />
              <View style={{ flex: Math.max(1, avgCycleLen - 16), backgroundColor: '#C8A8D8' }} />
            </View>

            {/* Absolute Text Overlay to prevent clipping */}
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: avgPeriodLen, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={styles.phaseSegLabel} adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={2}>Period{'\n'}1–{avgPeriodLen}</Text>
              </View>
              <View style={{ flex: 13 - avgPeriodLen, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={styles.phaseSegLabel} adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={2}>Follicular{'\n'}6–13</Text>
              </View>
              <View style={{ flex: 3, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={[styles.phaseSegLabel, { color: '#FFF' }]} adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={2}>Ov.{'\n'}~14</Text>
              </View>
              <View style={{ flex: Math.max(1, avgCycleLen - 16), alignItems: 'center', justifyContent: 'center' }}>
                <Text style={styles.phaseSegLabel} adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={2}>{`Luteal\n15–${avgCycleLen}`}</Text>
              </View>
            </View>
          </View>

          {/* Phase color key */}
          <View style={styles.phaseKeyRow}>
            {[
              { color: '#D4507A', label: t('calendar.phase_period', 'Period') },
              { color: '#B0C4DE', label: t('calendar.phase_follicular', 'Follicular') },
              { color: OVULATION_COLOR, label: t('calendar.phase_ovulation', 'Ovulation') },
              { color: '#C8A8D8', label: t('calendar.phase_luteal', 'Luteal') },
            ].map(item => (
              <View key={item.label} style={styles.phaseKeyItem}>
                <View style={[styles.phaseKeyDot, { backgroundColor: item.color }]} />
                <Text style={styles.phaseKeyText}>{item.label}</Text>
              </View>
            ))}
          </View>

          {/* Description rows */}
          <View style={styles.phaseDescList}>
            <PhaseDescRow color={FLOW_COLORS[0]} title={t('calendar.desc_period_title', 'Period (Days 1–5)')} desc={t('calendar.desc_period_text', 'The uterine lining sheds. Flow is heavier at the start and lightens by Day 5.')} />
            <PhaseDescRow color={FERTILE_COLOR} title={t('calendar.desc_fertile_title', 'Fertile Days (Days 8–13)')} desc={t('calendar.desc_fertile_text', 'Chances of getting pregnant are highest during these days.')} />
            <PhaseDescRow color={OVULATION_COLOR} title={t('calendar.desc_ovulation_title', 'Egg Release Day (~Day 14)')} desc={t('calendar.desc_ovulation_text', 'An egg is released. Your body temperature may rise slightly.')} />
            <PhaseDescRow color="#C8A8D8" title={t('calendar.desc_luteal_title', 'Rest Phase (Days 15–{{length}})', { length: avgCycleLen })} desc={t('calendar.desc_luteal_text', 'You may feel tired or have cramps 3–7 days before your next period.')} />
          </View>
        </Animated.View>

      </ScrollView>

      {/* ──────────────────────────────────────────────
          Detail Panel Modal (tapping a day)
      ────────────────────────────────────────────── */}
      <Modal visible={showDetailPanel} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDetailPanel(false)}
        >
          <View style={styles.detailPanel} onStartShouldSetResponder={() => true}>
            <View style={styles.panelHandle} />

            {/* Date header */}
            <Text style={styles.detailDateTitle}>
              {selectedDate ? new Date(selectedDate).toLocaleDateString('default', { weekday: 'long', day: 'numeric', month: 'long' }) : ''}
            </Text>

            {selectedDateType === 'manual' && selectedCycle && selectedDate && (() => {
              const dayIdx = manualPeriodDates[selectedDate]?.dayIndex ?? 0;
              const currentIntensity: Intensity = dailyFlowMap[selectedDate] || (dayIdx === 0 ? 'Heavy' : dayIdx < 3 ? 'Medium' : 'Light');
              const intensityColor = INTENSITY_COLORS[currentIntensity] || THEME_PURPLE;
              return (
                <>
                  <View style={styles.detailBadgeRow}>
                    <View style={[styles.detailBadge, { backgroundColor: intensityColor }]}>
                      <Text style={styles.detailBadgeText}>Day {dayIdx + 1} of {avgCycleLen}</Text>
                    </View>
                    <View style={[styles.detailBadge, { backgroundColor: intensityColor }]}>
                      <Text style={styles.detailBadgeText}>{currentIntensity} Flow</Text>
                    </View>
                    <View style={[styles.detailBadge, { backgroundColor: '#F3EDF9' }]}>
                      <Text style={[styles.detailBadgeText, { color: THEME_PURPLE }]}>{t('calendar.you_logged_this', 'You Logged This')}</Text>
                    </View>
                  </View>
                  <Text style={styles.detailInfoText}>
                    {t('calendar.period_started_on', 'Period started:')} {formatDate(toDateStr(new Date(selectedCycle.startDate)))}
                  </Text>
                  <Text style={[styles.detailInfoText, { color: '#888', fontSize: ms(12) }]}>
                    {t('calendar.today_is_day', 'Today is Day {{day}} of {{total}} of your cycle.', { day: dayIdx + 1, total: avgCycleLen })}
                  </Text>
                  {/* Inline intensity quick-picker */}
                  <View style={styles.quickPickerWrap}>
                    <Text style={styles.quickPickerLabel}>{t('calendar.fix_flow', "Fix this day's flow:")}</Text>
                    <View style={styles.quickPickerRow}>
                      {(['Light', 'Medium', 'Heavy'] as const).map(level => {
                        const isActive = currentIntensity === level;
                        const btnColor = INTENSITY_COLORS[level];
                        return (
                          <TouchableOpacity
                            key={level}
                            style={[styles.quickPickerBtn, isActive && { backgroundColor: btnColor, borderColor: btnColor }]}
                            onPress={() => updateDateIntensity(selectedDate, level)}
                          >
                            <View style={[styles.quickPickerSwatch, { backgroundColor: btnColor }]} />
                            <Text style={[styles.quickPickerBtnText, isActive && { color: '#FFF', fontWeight: '800' }]}>{level}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                  <View style={styles.detailActionRow}>
                    <TouchableOpacity style={styles.detailEditBtn} onPress={openEditLog}>
                      <PencilIcon />
                      <Text style={styles.detailEditBtnText}>{t('common.edit', 'Edit')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.detailDeleteBtn} onPress={handleDelete}>
                      <TrashIcon />
                      <Text style={styles.detailDeleteBtnText}>{t('common.delete', 'Delete')}</Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}

            {selectedDateType === 'predicted' && selectedDate && (
              <>
                <View style={styles.detailBadgeRow}>
                  <View style={[styles.detailBadge, { backgroundColor: PREDICTED_PERIOD_COLOR, borderWidth: 1, borderColor: '#8B3A9E' }]}>
                    <Text style={[styles.detailBadgeText, { color: '#8B3A9E' }]}>{t('calendar.period_coming_soon', 'Period Coming Soon')}</Text>
                  </View>
                </View>
                <Text style={styles.detailInfoText}>
                  {t('calendar.next_period_around', 'Your next period may start around')} {formatDate(nextPeriodDate)}.
                </Text>
                {/* Mark actual flow for this predicted day inline */}
                <View style={styles.quickPickerWrap}>
                  <Text style={styles.quickPickerLabel}>{t('calendar.did_it_start_flow', "Did it start? Mark today's flow:")}</Text>
                  <View style={styles.quickPickerRow}>
                    {(['Light', 'Medium', 'Heavy'] as const).map(level => {
                      const cur = dailyFlowMap[selectedDate] as Intensity | undefined;
                      const isActive = cur === level;
                      const btnColor = INTENSITY_COLORS[level];
                      return (
                        <TouchableOpacity
                          key={level}
                          style={[styles.quickPickerBtn, isActive && { backgroundColor: btnColor, borderColor: btnColor }]}
                          onPress={() => updateDateIntensity(selectedDate, level)}
                        >
                          <View style={[styles.quickPickerSwatch, { backgroundColor: btnColor }]} />
                          <Text style={[styles.quickPickerBtnText, isActive && { color: '#FFF', fontWeight: '800' }]}>{level}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
                <Text style={[styles.detailInfoText, { marginTop: ms(4) }]}>
                  {t('calendar.log_different_day_hint', 'If it starts on a different day, log that day — it will update your cycle.')}
                </Text>
                <TouchableOpacity style={styles.confirmPredBtn} onPress={() => openNewLog(nextPeriodDate || today())}>
                  <Text style={styles.confirmPredBtnText}>{t('calendar.started_today_log_it', 'It Started Today — Log It')}</Text>
                </TouchableOpacity>
              </>
            )}

            {selectedDateType === 'ovulation' && (
              <>
                <View style={styles.detailBadgeRow}>
                  <View style={[styles.detailBadge, { backgroundColor: OVULATION_COLOR }]}>
                    <Text style={[styles.detailBadgeText, { color: '#FFF' }]}>{t('calendar.fertile_day_predicted', 'Fertile Day (Predicted)')}</Text>
                  </View>
                </View>
                <Text style={styles.detailInfoText}>
                  {t('calendar.egg_released_around', 'Your egg may be released around')} {formatDate(nextOvulationDate)}.
                </Text>
                <Text style={[styles.detailInfoText, { marginTop: ms(4) }]}>
                  {t('calendar.fertile_window_hint', 'The 5 days before this are also good days to get pregnant.')}
                </Text>
              </>
            )}

            {selectedDateType === 'none' && (
              <>
                <Text style={styles.detailInfoText}>{t('calendar.no_logs_for_date', 'No logs for this date.')}</Text>
                {selectedDate && selectedDate <= today() && (
                  <TouchableOpacity style={styles.confirmPredBtn} onPress={() => openNewLog(selectedDate)}>
                    <Text style={styles.confirmPredBtnText}>{t('calendar.period_started_this_day', 'Period Started This Day — Log It')}</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            <TouchableOpacity style={styles.panelCloseBtn} onPress={() => setShowDetailPanel(false)}>
              <Text style={styles.panelCloseBtnText}>{t('common.close', 'Close')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ──────────────────────────────────────────────
          Log / Edit Modal
      ────────────────────────────────────────────── */}
      <Modal visible={showLogModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.logModalContent}>
              <View style={styles.panelHandle} />
              <Text style={styles.logModalTitle}>
                {editMode ? t('calendar.edit_period_log', 'Edit Period Log') : t('calendar.log_my_period', 'Log My Period')}
              </Text>
              <Text style={styles.logModalSub}>
                {editMode
                  ? t('calendar.update_details', 'Update the details for this entry.')
                  : `${t('common.starts', 'Starts')}: ${formatDate(logStartDate)}`}
              </Text>

              {/* Start date display */}
              <View style={styles.logSection}>
                <Text style={styles.logSectionLabel}>START DATE</Text>
                <View style={styles.logDateDisplay}>
                  <Text style={styles.logDateDisplayText}>{formatDate(logStartDate)}</Text>
                </View>
                <Text style={styles.logHint}>5 days will be marked automatically</Text>
              </View>

              {/* Past Log Warning */}
              {logStartDate < today() && (
                <View style={styles.pastLogWarningWrap}>
                  <Text style={styles.pastLogWarningIcon}>⚠️</Text>
                  <Text style={styles.pastLogWarningText}>
                    Logging periods in the past affects your future predictions. Please ensure the dates are accurate.
                  </Text>
                </View>
              )}

              {/* Heavy pattern banner */}
              {heavyPatternDetected && (
                <View style={styles.heavyPatternBanner}>
                  <View style={[styles.heavyPatternDot, { backgroundColor: '#E9546A' }]} />
                  <Text style={styles.heavyPatternText}>
                    We noticed your heavy days. We have auto-filled them for you!
                  </Text>
                </View>
              )}

              {/* Per-day intensity rows */}
              <View style={styles.logSection}>
                <Text style={styles.logSectionLabel}>HOW MUCH BLEEDING EACH DAY?</Text>
                {[0, 1, 2, 3, 4].map(dayIdx => {
                  const dayDate = addDays(logStartDate, dayIdx);
                  const dayLabel = dayDate
                    ? new Date(dayDate).toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' })
                    : `Day ${dayIdx + 1}`;
                  return (
                    <View key={dayIdx} style={styles.dayIntensityRow}>
                      <View style={[styles.dayFlowCircle, { backgroundColor: FLOW_COLORS[dayIdx] }]}>
                        <Text style={styles.dayFlowCircleText}>{dayIdx + 1}</Text>
                      </View>
                      <Text style={styles.dayIntensityLabel}>{dayLabel}</Text>
                      <View style={styles.dayIntensityBtns}>
                        {(['Light', 'Medium', 'Heavy'] as const).map(level => {
                          const simpleLabel = level === 'Light' ? 'Light' : level === 'Medium' ? 'Medium' : 'Heavy';
                          const isActive = dayIntensities[dayIdx] === level;
                          return (
                            <TouchableOpacity
                              key={level}
                              style={[
                                styles.dayIntensityBtn,
                                isActive && {
                                  backgroundColor:
                                    level === 'Heavy' ? '#E9546A'
                                      : level === 'Medium' ? THEME_PURPLE
                                        : '#9B79C7',
                                  borderColor: 'transparent',
                                },
                              ]}
                              onPress={() => setDayIntensities(prev => ({ ...prev, [dayIdx]: level }))}
                            >
                              <Text style={[styles.dayIntensityBtnText, isActive && { color: '#FFF' }]}>
                                {simpleLabel}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Prediction preview */}
              <View style={styles.predPreview}>
                <View style={[styles.predPreviewDot, { backgroundColor: FLOW_COLORS[0] }]} />
                <Text style={styles.predPreviewText}>
                  Period: {formatDate(logStartDate)} – {formatDate(addDays(logStartDate, 4))}
                </Text>
              </View>
              <View style={[styles.predPreview, { marginTop: ms(6), marginBottom: ms(20) }]}>
                <View style={[styles.predPreviewDot, { backgroundColor: PREDICTED_PERIOD_COLOR, borderWidth: 1, borderColor: '#8B3A9E' }]} />
                <Text style={styles.predPreviewText}>
                  Next period may come: ~{formatDate(addDays(logStartDate, avgCycleLen))}
                </Text>
              </View>

              {/* Actions */}
              <View style={styles.logActionRow}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowLogModal(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]} onPress={handleSave} disabled={saving}>
                  {saving
                    ? <ActivityIndicator color="#FFF" />
                    : <Text style={styles.saveBtnText}>{editMode ? 'Update' : 'Save'}</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ──────────────────────────────────────────────
          STATIC MODE: Detail Panel (tapping a day)
      ────────────────────────────────────────────── */}
      <Modal visible={showStaticDetailPanel} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowStaticDetailPanel(false)}
        >
          <View style={styles.detailPanel} onStartShouldSetResponder={() => true}>
            <View style={styles.panelHandle} />

            {/* Date header */}
            <Text style={styles.detailDateTitle}>
              {staticSelectedDate ? new Date(staticSelectedDate).toLocaleDateString('default', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''}
            </Text>

            {/* ── Existing cycle tapped ── */}
            {staticSelectedCycle && staticSelectedDate && (() => {
              const info = findStaticDayInfo(staticSelectedDate);
              const dayIdx = info.dayIndex ?? -1;
              const start = staticSelectedCycle.startDate;
              const ovulIdx = avgCycleLen - 14;
              const ovulDay = addDays(start, ovulIdx);
              const cycleEnd = addDays(start, avgCycleLen - 1);
              const nextStart = addDays(start, avgCycleLen);
              const nextOvul = addDays(start, avgCycleLen + ovulIdx);
              const currentFlow = staticSelectedCycle.dailyFlow[staticSelectedDate] || 'Medium';

              return (
                <>
                  {/* Day type badges */}
                  <View style={styles.detailBadgeRow}>
                    {staticSelectedDayType === 'bleed' && (
                      <>
                        <View style={[styles.detailBadge, { backgroundColor: INTENSITY_COLORS[currentFlow] || THEME_PURPLE }]}>
                          <Text style={styles.detailBadgeText}>Day {dayIdx + 1} of {avgCycleLen}</Text>
                        </View>
                        <View style={[styles.detailBadge, { backgroundColor: INTENSITY_COLORS[currentFlow] || THEME_PURPLE }]}>
                          <Text style={styles.detailBadgeText}>{currentFlow} Flow</Text>
                        </View>
                      </>
                    )}
                    {staticSelectedDayType === 'ovulation' && (
                      <View style={[styles.detailBadge, { backgroundColor: OVULATION_COLOR }]}>
                        <Text style={[styles.detailBadgeText, { color: '#FFF' }]}>Ovulation Day</Text>
                      </View>
                    )}
                    {staticSelectedDayType === 'cycleEnd' && (
                      <View style={[styles.detailBadge, { backgroundColor: '#C8A8D8' }]}>
                        <Text style={styles.detailBadgeText}>Cycle End (Day {avgCycleLen})</Text>
                      </View>
                    )}
                    {staticSelectedDayType === 'nextStart' && (
                      <View style={[styles.detailBadge, { backgroundColor: PREDICTED_PERIOD_COLOR, borderWidth: 1, borderColor: '#8B3A9E' }]}>
                        <Text style={[styles.detailBadgeText, { color: '#8B3A9E' }]}>Next Cycle Starts</Text>
                      </View>
                    )}
                    {staticSelectedDayType === 'nextOvulation' && (
                      <View style={[styles.detailBadge, { backgroundColor: PREDICTED_OVULATION_COLOR }]}>
                        <Text style={[styles.detailBadgeText, { color: '#FFF' }]}>Next Ovulation (Predicted)</Text>
                      </View>
                    )}
                  </View>

                  {/* Cycle summary info */}
                  <Text style={styles.detailInfoText}>
                    Period started: {formatDate(start)}
                  </Text>
                  <View style={styles.staticSummaryWrap}>
                    <View style={styles.staticSummaryRow}>
                      <View style={[styles.staticSummaryDot, { backgroundColor: FLOW_COLORS[0] }]} />
                      <Text style={styles.staticSummaryText}>Bleed: {formatDate(start)} – {formatDate(addDays(start, avgPeriodLen - 1))}</Text>
                    </View>
                    <View style={styles.staticSummaryRow}>
                      <View style={[styles.staticSummaryDot, { backgroundColor: OVULATION_COLOR }]} />
                      <Text style={styles.staticSummaryText}>Ovulation: {formatDate(ovulDay)}</Text>
                    </View>
                    <View style={styles.staticSummaryRow}>
                      <View style={[styles.staticSummaryDot, { backgroundColor: '#C8A8D8' }]} />
                      <Text style={styles.staticSummaryText}>Cycle End: {formatDate(cycleEnd)}</Text>
                    </View>
                    <View style={styles.staticSummaryRow}>
                      <View style={[styles.staticSummaryDot, { backgroundColor: PREDICTED_PERIOD_COLOR, borderWidth: 1, borderColor: '#8B3A9E' }]} />
                      <Text style={styles.staticSummaryText}>Next Cycle: {formatDate(nextStart)}</Text>
                    </View>
                    <View style={styles.staticSummaryRow}>
                      <View style={[styles.staticSummaryDot, { backgroundColor: PREDICTED_OVULATION_COLOR }]} />
                      <Text style={styles.staticSummaryText}>Next Ovulation: {formatDate(nextOvul)}</Text>
                    </View>
                  </View>

                  {/* Flow quick-picker for bleed days */}
                  {dayIdx >= 0 && dayIdx < avgPeriodLen && (
                    <View style={styles.quickPickerWrap}>
                      <Text style={styles.quickPickerLabel}>Change this day's flow:</Text>
                      <View style={styles.quickPickerRow}>
                        {(['Heavy', 'Medium', 'Light', 'None'] as Intensity[]).map(level => {
                          const isActive = currentFlow === level;
                          const btnColor = level === 'None' ? NONE_COLOR : (INTENSITY_COLORS[level] || THEME_PURPLE);
                          return (
                            <TouchableOpacity
                              key={level}
                              style={[styles.quickPickerBtn, isActive && { backgroundColor: btnColor, borderColor: btnColor }]}
                              onPress={() => {
                                updateStaticCycleFlow(staticSelectedCycle!.id, staticSelectedDate, level);
                              }}
                            >
                              <View style={[styles.quickPickerSwatch, { backgroundColor: btnColor }]} />
                              <Text style={[styles.quickPickerBtnText, isActive && { color: level === 'None' ? '#333' : '#FFF', fontWeight: '800' }]}>
                                {level === 'None' ? 'No Bleed' : level}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {/* Edit / Delete */}
                  <View style={styles.detailActionRow}>
                    <TouchableOpacity
                      style={styles.detailEditBtn}
                      onPress={() => {
                        // Open static log modal in edit mode
                        setStaticEditMode(true);
                        setStaticLogStartDate(staticSelectedCycle!.startDate);
                        // Pre-fill intensities from cycle's dailyFlow
                        const preIntensities: Record<number, Intensity> = {};
                        for (let i = 0; i < avgPeriodLen; i++) {
                          const dayDate = addDays(staticSelectedCycle!.startDate, i);
                          if (dayDate && staticSelectedCycle!.dailyFlow[dayDate]) {
                            preIntensities[i] = staticSelectedCycle!.dailyFlow[dayDate];
                          } else {
                            preIntensities[i] = i === 0 ? 'Heavy' : i < 3 ? 'Medium' : 'Light';
                          }
                        }
                        setDayIntensities(preIntensities);
                        setShowStaticDetailPanel(false);
                        setShowStaticLogModal(true);
                      }}
                    >
                      <PencilIcon />
                      <Text style={styles.detailEditBtnText}>{t('common.edit', 'Edit')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.detailDeleteBtn}
                      onPress={() => {
                        Alert.alert(
                          'Delete Period Log',
                          'This will permanently remove this period entry. Are you sure?',
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Yes, Delete',
                              style: 'destructive',
                              onPress: () => deleteStaticCycle(staticSelectedCycle!.id),
                            },
                          ]
                        );
                      }}
                    >
                      <TrashIcon />
                      <Text style={styles.detailDeleteBtnText}>{t('common.delete', 'Delete')}</Text>
                    </TouchableOpacity>
                  </View>
                </>
              );
            })()}

            {/* ── No existing cycle — offer to log ── */}
            {!staticSelectedCycle && staticSelectedDate && (
              <>
                <Text style={styles.detailInfoText}>No period logged for this date.</Text>
                <TouchableOpacity
                  style={styles.confirmPredBtn}
                  onPress={() => {
                    setStaticEditMode(false);
                    setStaticLogStartDate(staticSelectedDate);
                    setDayIntensities({ ...DEFAULT_INTENSITIES });
                    setShowStaticDetailPanel(false);
                    setShowStaticLogModal(true);
                  }}
                >
                  <Text style={styles.confirmPredBtnText}>Period Started This Day — Log It</Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity style={styles.panelCloseBtn} onPress={() => setShowStaticDetailPanel(false)}>
              <Text style={styles.panelCloseBtnText}>{t('common.close', 'Close')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ──────────────────────────────────────────────
          STATIC MODE: Log / Edit Modal
      ────────────────────────────────────────────── */}
      <Modal visible={showStaticLogModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end' }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.logModalContent}>
              <View style={styles.panelHandle} />
              <Text style={styles.logModalTitle}>
                {staticEditMode ? 'Edit Period Log' : 'Log My Period'}
              </Text>
              <Text style={styles.logModalSub}>
                {staticEditMode
                  ? 'Update the flow details for this entry.'
                  : `Starts: ${formatDate(staticLogStartDate)}`}
              </Text>

              {/* Start date display */}
              <View style={styles.logSection}>
                <Text style={styles.logSectionLabel}>START DATE</Text>
                <View style={styles.logDateDisplay}>
                  <Text style={styles.logDateDisplayText}>{formatDate(staticLogStartDate)}</Text>
                </View>
                <Text style={styles.logHint}>{avgPeriodLen} bleed days will be marked automatically</Text>
              </View>

              {/* Per-day intensity rows */}
              <View style={styles.logSection}>
                <Text style={styles.logSectionLabel}>HOW MUCH BLEEDING EACH DAY?</Text>
                {Array.from({ length: avgPeriodLen }).map((_, dayIdx) => {
                  const dayDate = addDays(staticLogStartDate, dayIdx);
                  const dayLbl = dayDate
                    ? new Date(dayDate).toLocaleDateString('default', { weekday: 'short', day: 'numeric', month: 'short' })
                    : `Day ${dayIdx + 1}`;
                  return (
                    <View key={dayIdx} style={styles.dayIntensityRow}>
                      <View style={[styles.dayFlowCircle, { backgroundColor: FLOW_COLORS[dayIdx % FLOW_COLORS.length] }]}>
                        <Text style={styles.dayFlowCircleText}>{dayIdx + 1}</Text>
                      </View>
                      <Text style={styles.dayIntensityLabel}>{dayLbl}</Text>
                      <View style={styles.dayIntensityBtns}>
                        {(['Heavy', 'Medium', 'Light', 'None'] as Intensity[]).map(level => {
                          const isActive = dayIntensities[dayIdx] === level;
                          return (
                            <TouchableOpacity
                              key={level}
                              style={[
                                styles.dayIntensityBtn,
                                isActive && {
                                  backgroundColor:
                                    level === 'Heavy' ? '#E9546A'
                                      : level === 'Medium' ? THEME_PURPLE
                                        : level === 'Light' ? '#9B79C7'
                                          : '#999',
                                  borderColor: 'transparent',
                                },
                              ]}
                              onPress={() => setDayIntensities(prev => ({ ...prev, [dayIdx]: level }))}
                            >
                              <Text style={[styles.dayIntensityBtnText, isActive && { color: '#FFF' }]}>
                                {level === 'None' ? 'No' : level}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Prediction preview */}
              <View style={styles.staticSummaryWrap}>
                <Text style={[styles.logSectionLabel, { marginBottom: ms(10) }]}>CYCLE PREDICTIONS</Text>
                <View style={styles.staticSummaryRow}>
                  <View style={[styles.staticSummaryDot, { backgroundColor: FLOW_COLORS[0] }]} />
                  <Text style={styles.staticSummaryText}>
                    Bleed: {formatDate(staticLogStartDate)} – {formatDate(addDays(staticLogStartDate, avgPeriodLen - 1))}
                  </Text>
                </View>
                <View style={styles.staticSummaryRow}>
                  <View style={[styles.staticSummaryDot, { backgroundColor: OVULATION_COLOR }]} />
                  <Text style={styles.staticSummaryText}>
                    Ovulation (Day {avgCycleLen - 14 + 1}): {formatDate(addDays(staticLogStartDate, avgCycleLen - 14))}
                  </Text>
                </View>
                <View style={styles.staticSummaryRow}>
                  <View style={[styles.staticSummaryDot, { backgroundColor: '#C8A8D8' }]} />
                  <Text style={styles.staticSummaryText}>
                    Cycle End: {formatDate(addDays(staticLogStartDate, avgCycleLen - 1))}
                  </Text>
                </View>
                <View style={styles.staticSummaryRow}>
                  <View style={[styles.staticSummaryDot, { backgroundColor: PREDICTED_PERIOD_COLOR, borderWidth: 1, borderColor: '#8B3A9E' }]} />
                  <Text style={styles.staticSummaryText}>
                    Next Cycle: {formatDate(addDays(staticLogStartDate, avgCycleLen))}
                  </Text>
                </View>
                <View style={styles.staticSummaryRow}>
                  <View style={[styles.staticSummaryDot, { backgroundColor: PREDICTED_OVULATION_COLOR }]} />
                  <Text style={styles.staticSummaryText}>
                    Next Ovulation: {formatDate(addDays(staticLogStartDate, avgCycleLen + (avgCycleLen - 14)))}
                  </Text>
                </View>
              </View>

              {/* Actions */}
              <View style={[styles.logActionRow, { marginTop: ms(20) }]}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowStaticLogModal(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={() => {
                    // Build dailyFlow from dayIntensities
                    const flow: Record<string, Intensity> = {};
                    for (let i = 0; i < avgPeriodLen; i++) {
                      const d = addDays(staticLogStartDate, i);
                      if (d) flow[d] = dayIntensities[i] || 'Medium';
                    }
                    if (staticEditMode && staticSelectedCycle) {
                      // Update existing cycle
                      setStaticCycles(prev => {
                        const next = prev.map(c => {
                          if (c.id !== staticSelectedCycle.id) return c;
                          return { ...c, startDate: staticLogStartDate, dailyFlow: flow };
                        });
                        saveStaticCycles(next);
                        return next;
                      });
                      setShowStaticLogModal(false);
                    } else {
                      // Check for cycle overlap before adding
                      const overlappingCycle = staticCycles.find(c => {
                        const cycleEnd = addDays(c.startDate, avgCycleLen - 1);
                        return staticLogStartDate > c.startDate && cycleEnd && staticLogStartDate <= cycleEnd;
                      });

                      if (overlappingCycle) {
                        const overlapStart = formatDate(overlappingCycle.startDate);
                        const overlapEnd = formatDate(addDays(overlappingCycle.startDate, avgCycleLen - 1));
                        const newStart = formatDate(staticLogStartDate);
                        Alert.alert(
                          'Cycle Overlap Detected',
                          `You already have a cycle that started on ${overlapStart} (expected to end ${overlapEnd}).\n\nStarting a new cycle on ${newStart} will end the current cycle early.\n\nAre you sure?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Yes, Start New Cycle',
                              style: 'destructive',
                              onPress: () => {
                                addStaticCycle(staticLogStartDate, flow);
                                // Update STATIC_ANCHOR_DATE for sync
                                AsyncStorage.setItem(STORAGE_KEYS.STATIC_ANCHOR_DATE, staticLogStartDate);
                                setShowStaticLogModal(false);
                              },
                            },
                          ]
                        );
                      } else {
                        addStaticCycle(staticLogStartDate, flow);
                        // Update STATIC_ANCHOR_DATE for sync
                        AsyncStorage.setItem(STORAGE_KEYS.STATIC_ANCHOR_DATE, staticLogStartDate);
                        setShowStaticLogModal(false);
                      }
                    }
                  }}
                >
                  <Text style={styles.saveBtnText}>{staticEditMode ? 'Update' : 'Save'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ──────────────────────────────────────────────
          Month Picker Modal
      ────────────────────────────────────────────── */}
      <Modal visible={showMonthPicker} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowMonthPicker(false)}>
          <View style={styles.pickerContent}>
            <Text style={styles.pickerTitle}>Select Month</Text>
            <FlatList
              data={monthPickerData}
              keyExtractor={item => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.pickerItem}
                  onPress={() => {
                    setCurrentMonth(item.value);
                    setShowMonthPicker(false);
                  }}
                >
                  <Text style={[
                    styles.pickerItemText,
                    currentMonth.substring(0, 7) === item.value.substring(0, 7) && styles.pickerItemTextActive,
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

// ──────────────────────────────────────────────
// Phase Description Row component
// ──────────────────────────────────────────────
const PhaseDescRow = ({ color, title, desc }: { color: string; title: string; desc: string }) => (
  <View style={styles.phaseDescRow}>
    <View style={[styles.phaseDescDot, { backgroundColor: color }]} />
    <View style={{ flex: 1 }}>
      <Text style={styles.phaseDescTitle}>{title}</Text>
      <Text style={styles.phaseDescText}>{desc}</Text>
    </View>
  </View>
);

// ──────────────────────────────────────────────
// Styles
// ──────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME_BG },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: ms(30) },
  loadingText: { marginTop: ms(12), fontSize: ms(15), color: '#666', fontWeight: '500' },
  errorText: { fontSize: ms(16), color: '#E9546A', textAlign: 'center', marginBottom: ms(20) },
  retryBtn: { backgroundColor: THEME_PURPLE, paddingHorizontal: ms(30), paddingVertical: ms(12), borderRadius: ms(20) },
  retryBtnText: { color: '#FFF', fontSize: ms(16), fontWeight: '700' },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: ms(24), paddingVertical: ms(18),
    backgroundColor: '#FFF',
    borderBottomWidth: 1, borderBottomColor: '#F0E8F5',
  },
  headerTitle: { fontSize: ms(22), fontWeight: '900', color: THEME_PURPLE },
  headerSubTitle: { fontSize: ms(13), color: '#7B5EA7', fontWeight: '600', opacity: 0.8 },
  monthHeaderRow: { flexDirection: 'row', alignItems: 'center', marginTop: ms(4) },
  monthSelectorText: { fontSize: ms(13), color: THEME_PURPLE, fontWeight: '700', marginRight: ms(4) },
  logBtn: {
    backgroundColor: THEME_PURPLE, paddingHorizontal: ms(18), paddingVertical: ms(10),
    borderRadius: ms(16),
    shadowColor: THEME_PURPLE, shadowOffset: { width: 0, height: ms(4) }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  logBtnText: { color: '#FFF', fontSize: ms(14), fontWeight: '800' },

  // Prediction Card
  predictionCard: {
    marginHorizontal: ms(20), marginTop: ms(16),
    backgroundColor: '#FFF',
    borderRadius: ms(20), padding: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: THEME_PURPLE, shadowOffset: { width: 0, height: ms(6) }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4,
  },
  predictionItem: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  predictionDot: { width: ms(12), height: ms(12), borderRadius: ms(6), marginRight: ms(10) },
  predictionLabel: { fontSize: ms(10), color: '#999', fontWeight: '700', textTransform: 'uppercase' },
  predictionValue: { fontSize: ms(13), fontWeight: '800', color: '#1a1a1a', marginTop: ms(2) },
  predictionDivider: { width: 1, height: ms(40), backgroundColor: '#F0E8F5', marginHorizontal: ms(8) },

  // Calendar Card
  calendarCard: {
    marginHorizontal: ms(20), marginTop: ms(16),
    backgroundColor: '#FFF',
    borderRadius: ms(24), overflow: 'hidden',
    shadowColor: THEME_PURPLE, shadowOffset: { width: 0, height: ms(8) }, shadowOpacity: 0.07, shadowRadius: 20, elevation: 5,
  },

  // Legend
  legend: { padding: ms(16), borderTopWidth: 1, borderTopColor: '#F0E8F5' },
  legendTitle: { fontSize: ms(11), fontWeight: '800', color: '#999', textTransform: 'uppercase', marginBottom: ms(12) },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', width: '33.33%', marginBottom: ms(10) },
  legendSwatch: { width: ms(14), height: ms(14), borderRadius: ms(4), marginRight: ms(6) },
  legendText: { fontSize: ms(11), color: '#666', fontWeight: '600' },

  // Phase Chart Card
  phaseCard: {
    marginHorizontal: ms(20), marginTop: ms(16),
    backgroundColor: '#FFF',
    borderRadius: ms(24), padding: ms(20),
    shadowColor: THEME_PURPLE, shadowOffset: { width: 0, height: ms(8) }, shadowOpacity: 0.07, shadowRadius: 20, elevation: 5,
  },
  phaseCardTitle: { fontSize: ms(17), fontWeight: '900', color: '#1a1a1a', marginBottom: ms(4) },
  phaseCardSub: { fontSize: ms(12), color: '#999', fontWeight: '600', marginBottom: ms(16) },
  phaseBar: { flexDirection: 'row', height: ms(44), borderRadius: ms(12), overflow: 'hidden', marginBottom: ms(14) },
  phaseSegment: { justifyContent: 'center', alignItems: 'center' },
  phaseSegLabel: {
    color: '#333',
    fontWeight: '800',
    fontSize: ms(10), // slightly smaller default size
    textAlign: 'center',
    lineHeight: ms(12),
  },
  phaseKeyRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: ms(20) },
  phaseKeyItem: { flexDirection: 'row', alignItems: 'center' },
  phaseKeyDot: { width: ms(10), height: ms(10), borderRadius: ms(3), marginRight: ms(5) },
  phaseKeyText: { fontSize: ms(11), color: '#666', fontWeight: '600' },
  phaseDescList: { gap: ms(14) },
  phaseDescRow: { flexDirection: 'row', alignItems: 'flex-start' },
  phaseDescDot: { width: ms(10), height: ms(10), borderRadius: ms(5), marginTop: ms(4), marginRight: ms(12), flexShrink: 0 },
  phaseDescTitle: { fontSize: ms(13), fontWeight: '800', color: '#1a1a1a', marginBottom: ms(3) },
  phaseDescText: { fontSize: ms(12), color: '#777', lineHeight: ms(17), fontWeight: '500' },

  // Modal overlay
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end',
  },

  // Detail Panel
  detailPanel: {
    backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    padding: ms(24), paddingTop: ms(12),
    shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 20,
  },
  panelHandle: { width: ms(44), height: ms(5), backgroundColor: '#E0D5EC', borderRadius: ms(5), alignSelf: 'center', marginBottom: ms(20) },
  detailDateTitle: { fontSize: ms(20), fontWeight: '900', color: '#1a1a1a', marginBottom: ms(14) },
  detailBadgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: ms(8), marginBottom: ms(14) },
  detailBadge: { paddingHorizontal: ms(12), paddingVertical: ms(6), borderRadius: ms(20) },
  detailBadgeText: { fontSize: ms(12), fontWeight: '800', color: '#FFF' },
  detailInfoText: { fontSize: ms(14), color: '#555', lineHeight: ms(20), fontWeight: '500', marginBottom: ms(4) },
  detailActionRow: { flexDirection: 'row', gap: ms(12), marginTop: ms(20) },
  detailEditBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: ms(2), borderColor: THEME_PURPLE, borderRadius: ms(16), paddingVertical: ms(13), gap: ms(8),
  },
  detailEditBtnText: { color: THEME_PURPLE, fontSize: ms(15), fontWeight: '800' },
  detailDeleteBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: ms(2), borderColor: '#E9546A', borderRadius: ms(16), paddingVertical: ms(13), gap: ms(8),
  },
  detailDeleteBtnText: { color: '#E9546A', fontSize: ms(15), fontWeight: '800' },
  confirmPredBtn: {
    marginTop: ms(18), backgroundColor: THEME_PURPLE, borderRadius: ms(16), paddingVertical: ms(15),
    alignItems: 'center',
    shadowColor: THEME_PURPLE, shadowOffset: { width: 0, height: ms(4) }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  confirmPredBtnText: { color: '#FFF', fontSize: ms(15), fontWeight: '800' },
  panelCloseBtn: { marginTop: ms(16), alignItems: 'center', paddingVertical: ms(12) },
  panelCloseBtnText: { color: '#999', fontSize: ms(15), fontWeight: '700' },

  // Log Modal
  logModalContent: {
    backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32,
    padding: ms(24), paddingTop: ms(12),
    shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 20,
  },
  logModalTitle: { fontSize: ms(22), fontWeight: '900', color: '#1a1a1a', textAlign: 'center', marginBottom: ms(6) },
  logModalSub: { fontSize: ms(13), color: '#888', textAlign: 'center', fontWeight: '500', marginBottom: ms(22) },
  logSection: { marginBottom: ms(18) },
  logSectionLabel: { fontSize: ms(11), fontWeight: '800', color: '#999', textTransform: 'uppercase', marginBottom: ms(10), letterSpacing: 0.5 },
  logDateDisplay: { backgroundColor: '#F3EDF9', borderRadius: ms(14), padding: ms(14), borderWidth: 1, borderColor: '#E2D8F7' },
  logDateDisplayText: { fontSize: ms(16), fontWeight: '800', color: THEME_PURPLE },
  logHint: { fontSize: ms(11), color: '#999', marginTop: ms(6), fontWeight: '600' },
  intensityRow: { flexDirection: 'row', gap: ms(10) },
  intensityBtn: {
    flex: 1, paddingVertical: ms(12), borderRadius: ms(14), alignItems: 'center',
    backgroundColor: '#F3EDF9', borderWidth: 1, borderColor: '#E2D8F7',
  },
  intensityBtnActive: { backgroundColor: THEME_PURPLE, borderColor: THEME_PURPLE },
  intensityText: { fontSize: ms(14), fontWeight: '700', color: '#666' },
  intensityTextActive: { color: '#FFF' },
  colorRow: { flexDirection: 'row', gap: ms(12), paddingVertical: ms(4) },
  colorDot: {
    width: ms(36), height: ms(36), borderRadius: ms(18),
    borderWidth: ms(2), borderColor: 'transparent',
  },
  colorDotSelected: { borderColor: THEME_PURPLE, transform: [{ scale: 1.15 }] },
  predPreview: {
    flexDirection: 'row', alignItems: 'center', gap: ms(10),
    backgroundColor: '#F9F5FF', borderRadius: ms(12), padding: ms(12),
  },
  predPreviewDot: { width: ms(12), height: ms(12), borderRadius: ms(6) },
  predPreviewText: { fontSize: ms(13), color: '#555', fontWeight: '600' },
  logActionRow: { flexDirection: 'row', gap: ms(14), marginTop: ms(20) },
  cancelBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: ms(15), borderRadius: ms(16), backgroundColor: '#F0E8F5' },
  cancelBtnText: { color: '#888', fontSize: ms(15), fontWeight: '700' },
  saveBtn: {
    flex: 2, alignItems: 'center', justifyContent: 'center', paddingVertical: ms(15), borderRadius: ms(16),
    backgroundColor: THEME_PURPLE,
    shadowColor: THEME_PURPLE, shadowOffset: { width: 0, height: ms(4) }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 8,
  },
  saveBtnText: { color: '#FFF', fontSize: ms(16), fontWeight: '800' },

  // Month Picker
  pickerContent: {
    backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30,
    padding: ms(24), maxHeight: '60%',
  },
  pickerTitle: { fontSize: ms(20), fontWeight: '900', color: '#1a1a1a', marginBottom: ms(16), textAlign: 'center' },
  pickerItem: { paddingVertical: ms(14), borderBottomWidth: 1, borderBottomColor: '#F0E8F5' },
  pickerItemText: { fontSize: ms(16), color: '#666', textAlign: 'center', fontWeight: '600' },
  pickerItemTextActive: { color: THEME_PURPLE, fontWeight: '800' },

  // Past log warning banner
  pastLogWarningWrap: {
    flexDirection: 'row', alignItems: 'center', gap: ms(10),
    backgroundColor: '#FFF8E1', borderRadius: ms(14), padding: ms(12),
    marginBottom: ms(14), borderWidth: 1, borderColor: '#FFD54F',
  },
  pastLogWarningIcon: { fontSize: ms(16) },
  pastLogWarningText: { flex: 1, fontSize: ms(12), color: '#B38E00', fontWeight: '700', lineHeight: ms(18) },

  // Heavy pattern banner
  heavyPatternBanner: {
    flexDirection: 'row', alignItems: 'center', gap: ms(10),
    backgroundColor: '#FFF0F3', borderRadius: ms(14), padding: ms(12),
    marginBottom: ms(14), borderWidth: 1, borderColor: '#F9A8B8',
  },
  heavyPatternDot: { width: ms(10), height: ms(10), borderRadius: ms(5), flexShrink: 0 },
  heavyPatternText: { flex: 1, fontSize: ms(12), color: '#B03050', fontWeight: '700', lineHeight: ms(18) },

  // Per-day intensity rows
  dayIntensityRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: ms(10),
    paddingVertical: ms(6), gap: ms(8),
  },
  dayFlowCircle: {
    width: ms(28), height: ms(28), borderRadius: ms(14),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  dayFlowCircleText: { fontSize: ms(12), fontWeight: '900', color: '#FFF' },
  dayIntensityLabel: { flex: 1, fontSize: ms(12), color: '#666', fontWeight: '600' },
  dayIntensityBtns: { flexDirection: 'row', gap: ms(6) },
  dayIntensityBtn: {
    paddingHorizontal: ms(10), paddingVertical: ms(7), borderRadius: ms(10),
    borderWidth: ms(1.5), borderColor: '#D8CBF0', backgroundColor: '#F7F2FF',
  },
  dayIntensityBtnText: { fontSize: ms(11), fontWeight: '700', color: '#7B5EA7' },

  // Inline intensity quick-picker (detail panel)
  quickPickerWrap: {
    marginTop: ms(12), marginBottom: ms(4),
    backgroundColor: '#F7F2FF', borderRadius: ms(14), padding: ms(12),
  },
  quickPickerLabel: { fontSize: ms(11), color: '#888', fontWeight: '700', marginBottom: ms(8), textTransform: 'uppercase', letterSpacing: 0.5 },
  quickPickerRow: { flexDirection: 'row', gap: ms(8) },
  quickPickerBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: ms(6),
    paddingVertical: ms(9), borderRadius: ms(12),
    borderWidth: ms(1.5), borderColor: '#D8CBF0', backgroundColor: '#FFF',
  },
  quickPickerSwatch: { width: ms(10), height: ms(10), borderRadius: ms(5) },
  quickPickerBtnText: { fontSize: ms(12), fontWeight: '700', color: '#7B5EA7' },

  // Static cycle summary info
  staticSummaryWrap: {
    backgroundColor: '#F9F5FF', borderRadius: ms(14), padding: ms(14),
    marginTop: ms(12), marginBottom: ms(8),
  },
  staticSummaryRow: {
    flexDirection: 'row', alignItems: 'center', gap: ms(10),
    marginBottom: ms(8),
  },
  staticSummaryDot: {
    width: ms(12), height: ms(12), borderRadius: ms(6), flexShrink: 0,
  },
  staticSummaryText: {
    fontSize: ms(13), color: '#555', fontWeight: '600', flex: 1,
  },
});

export default CalendarScreen;
