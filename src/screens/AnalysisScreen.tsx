import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Text, StyleSheet, ScrollView, Dimensions, Platform, Animated, ActivityIndicator, TouchableOpacity, StatusBar, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, G, Rect, Text as SvgText, Defs, RadialGradient, Stop, LinearGradient } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, storage, STORAGE_KEYS } from '../utils/api';

const { width } = Dimensions.get('window');

const AnalysisScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [moodLogs, setMoodLogs] = useState<any[]>([]);
  const [moodTrends, setMoodTrends] = useState<any>(null);
  const [symptomTrends, setSymptomTrends] = useState<any>(null);
  const [healthScore, setHealthScore] = useState<any>(null);
  const [pcosRisk, setPcosRisk] = useState<any>(null);
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [infoModalContent, setInfoModalContent] = useState({ title: '', text: '' });

  // P0 Analysis Features
  const [dayInCycle, setDayInCycle] = useState(1);
  const [daysUntilNextPeriod, setDaysUntilNextPeriod] = useState(0);
  const [phase, setPhase] = useState('Follicular');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const openInfoModal = (title: string, text: string) => {
    setInfoModalContent({ title, text });
    setInfoModalVisible(true);
  };

  const ChartHeader = ({ title, infoText, isBold = false, style }: { title: string, infoText: string, isBold?: boolean, style?: any }) => (
    <View style={[styles.chartHeaderContainer, style]}>
      <Text style={isBold ? styles.chartCardTitleBold : styles.chartCardTitle}>{title}</Text>
      <TouchableOpacity onPress={() => openInfoModal(title, infoText)} style={styles.infoIconBtn}>
        <Text style={styles.infoIconText}>?</Text>
      </TouchableOpacity>
    </View>
  );

  useFocusEffect(
    useCallback(() => {
      loadAnalysis();
    }, [])
  );

  useEffect(() => {
    if (!loading) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 20,
          friction: 7,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [loading]);

  const loadAnalysis = async () => {
    try {
      setLoading(true);
      setError(null);
      const userId = await storage.getUserId();

      const [analysisData, historyData, moodData, profileData, logsData] = await Promise.all([
        api.getCycleAnalysis(userId || undefined),
        api.getCycleHistory(userId || undefined),
        api.getMoodTrends(userId || undefined),
        api.getProfile(userId || undefined),
        api.getMoodLogs(userId || undefined)
      ]);

      setAnalysis(analysisData);
      setHistory(historyData && historyData.length > 0 ? historyData : []);
      setMoodTrends(moodData);
      setMoodLogs(logsData && Array.isArray(logsData) ? logsData : []);

      // Load new insights in parallel (non-blocking)
      Promise.all([
        api.getSymptomTrends(userId || undefined).catch(() => null),
        api.getHealthScore(userId || undefined).catch(() => null),
        api.getPCOSRisk(userId || undefined).catch(() => null),
      ]).then(([symptomData, scoreData, pcosData]) => {
        setSymptomTrends(symptomData);
        setHealthScore(scoreData);
        setPcosRisk(pcosData);
      });

      // P0 Feature Math: Cycle Prediction & Next Period Countdown
      // Prefer manual profile settings if set, else fallback to historical analysis averages
      const userCycleLength = profileData?.cycleLength;
      const userPeriodLength = profileData?.periodLength;

      const avgCycleLen = userCycleLength || analysisData?.avgCycleLength || 28;
      const avgPeriodLn = userPeriodLength || analysisData?.avgPeriodLength || 5;

      // 1. Get history from backend
      const historyRes = await api.getCycleHistory(userId || undefined);
      // 2. Get local static cycles
      const staticRaw = await AsyncStorage.getItem(STORAGE_KEYS.STATIC_CYCLES);
      const staticCycles = staticRaw ? JSON.parse(staticRaw) : [];

      let latestStart: Date | null = null;

      // Check backend history
      if (historyRes && historyRes.length > 0) {
        const sortedHistory = [...historyRes].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
        latestStart = new Date(sortedHistory[0].startDate);
      }

      // Check static cycles and find if any is more recent
      if (staticCycles && staticCycles.length > 0) {
        const sortedStatic = [...staticCycles].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
        const mostRecentStatic = new Date(sortedStatic[0].startDate);
        if (!latestStart || mostRecentStatic > latestStart) {
          latestStart = mostRecentStatic;
        }
      }

      // 3. Fallback to STATIC_ANCHOR_DATE if no logs exist
      if (!latestStart) {
        const anchorStr = await AsyncStorage.getItem(STORAGE_KEYS.STATIC_ANCHOR_DATE);
        latestStart = anchorStr ? new Date(anchorStr) : new Date();
      }

      latestStart.setHours(0, 0, 0, 0);
      const anchorDate = latestStart;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const diffTime = today.getTime() - anchorDate.getTime();
      let diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1; // Anchor is Day 1

      if (diffDays > avgCycleLen || diffDays < 1) {
        diffDays = ((diffDays - 1) % avgCycleLen + avgCycleLen) % avgCycleLen + 1;
      }

      const currentDay = diffDays;
      const nextPeriodDays = avgCycleLen - currentDay + 1;

      setDayInCycle(currentDay);
      setDaysUntilNextPeriod(nextPeriodDays);

      const ovulDay = avgCycleLen - 14;
      const fertileStart = ovulDay - 5;
      if (currentDay <= avgPeriodLn) {
        setPhase('Menstrual');
      } else if (currentDay >= fertileStart && currentDay <= ovulDay) {
        if (currentDay === ovulDay) setPhase('Ovulation');
        else setPhase('Follicular');
      } else if (currentDay > avgPeriodLn && currentDay < fertileStart) {
        setPhase('Follicular');
      } else if (currentDay > ovulDay && currentDay <= avgCycleLen - 3) {
        setPhase('Luteal');
      } else {
        setPhase('PMS');
      }

      setLoading(false);
    } catch (_err: any) {
      console.error('Error loading analysis:', _err);
      // Don't block UI with error if we can help it, just show empty states
      if (_err.message && _err.message.includes('Network')) {
        setError(t('analysis.err_offline', 'Offline Mode: Some insights may be unavailable.'));
      } else {
        setError(t('analysis.err_unable_load', 'Unable to load latest insights.'));
      }
      setLoading(false);
    }
  };

  const RegularityGauge = ({ status }: { status: string }) => {
    const isTypical = status.toLowerCase().includes('typical');
    const size = 100;
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2;
    const center = size / 2;

    return (
      <View style={styles.gaugeContainer}>
        <Svg width={size} height={size}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="#F0F1F5"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={isTypical ? "#4CAF50" : "#FF9800"}
            strokeWidth={strokeWidth}
            strokeDasharray={`${radius * 2 * Math.PI}`}
            strokeDashoffset={radius * 2 * Math.PI * 0.2}
            strokeLinecap="round"
            fill="none"
            transform={`rotate(-120 ${center} ${center})`}
          />
          <SvgText
            x={center}
            y={center + 5}
            fontSize="14"
            fontWeight="900"
            textAnchor="middle"
            fill={isTypical ? "#4CAF50" : "#FF9800"}
          >
            {status}
          </SvgText>
        </Svg>
      </View>
    );
  };

  // --- Data Aggregation Logic ---

  const { weeklyStats, moodCurveData, flowDistribution } = React.useMemo(() => {
    // 1. Weekly Overview (Last 7 days of logs)
    const today = new Date();
    const last7DaysLogs = history.filter(log => {
      const logDate = new Date(log.date);
      const diffTime = Math.abs(today.getTime() - logDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    });

    let symptomIntensitySum = 0;
    let moodSum = 0;
    let moodCount = 0;

    // Convert text mood to 1-10 scale mapping for charts
    const moodMap: Record<string, number> = {
      'HAPPY': 9, 'CALM': 7, 'SWINGS': 5, 'ANXIOUS': 3, 'SAD': 2, 'IRRITABLE': 3
    };

    const weekMoods: number[] = [];

    last7DaysLogs.forEach((log: any) => {
      // Symptoms are saved as comma strings or array length proxies via notes currently 
      // (Falling back to notes length as proxy for intensity until real array maps exist)
      if (log.notes) symptomIntensitySum += Math.min(10, log.notes.length / 5);

      if (log.mood) {
        const val = moodMap[log.mood] || 5;
        moodSum += val;
        moodCount++;
        weekMoods.push(val);
      }
    });

    const avgSymptom = last7DaysLogs.length > 0 ? Math.round(symptomIntensitySum / last7DaysLogs.length) : 0;
    const avgMood = moodCount > 0 ? Math.round(moodSum / moodCount) : 0;

    // If we have profile data available, prefer it over strict analysis mapping
    // Note: We don't have direct access to 'profileData' in this useMemo so we 
    // grab the values from the analysis overrides or defaults.
    const wStats = [
      { label: t('analysis.chart_cycle_length', 'Cycle\nLength'), value: dayInCycle > 0 ? dayInCycle + daysUntilNextPeriod - 1 : analysis?.avgCycleLength || 28, max: 40, unit: t('home.days', 'days') },
      { label: t('analysis.chart_period_duration', 'Bleed\nDays'), value: analysis?.avgPeriodLength || 5, max: 10, unit: t('home.days', 'days') },
      { label: t('analysis.chart_symptom', 'Symptoms'), value: avgSymptom, max: 10, unit: '' },
      { label: t('analysis.chart_mood', 'Mood'), value: avgMood, max: 10, unit: '' },
      { label: t('analysis.chart_energy', 'Energy'), value: avgMood > 5 ? 7 : 4, max: 10, unit: '' }, // Deduced from mood temporarily
    ];

    // 2. Mood Curve Data (Smoothing logic)
    // Ensure we have 7 points for the SVG curve
    while (weekMoods.length < 7) {
      weekMoods.unshift(5); // Pad with neutral if missing history
    }
    const mCurve = weekMoods.slice(-7);

    // 3. Flow Distribution (All time)
    let h = 0, m = 0, l = 0;
    history.forEach((log: any) => {
      if (log.flow === 'HEAVY') h++;
      else if (log.flow === 'MEDIUM') m++;
      else if (log.flow === 'LIGHT' || log.flow === 'SPOTTING') l++;
    });
    const totalFlows = h + m + l;

    const fDist = totalFlows === 0 ? [
      { percentage: 25, color: '#E2D8F7', label: t('analysis.flow_heavy', 'Heavy') },
      { percentage: 30, color: '#B983FF', label: t('analysis.flow_medium', 'Medium') },
      { percentage: 45, color: '#7B5EA7', label: t('analysis.flow_light', 'Light') },
    ] : [
      { percentage: Math.round((h / totalFlows) * 100), color: '#E2D8F7', label: t('analysis.flow_heavy', 'Heavy') },
      { percentage: Math.round((m / totalFlows) * 100), color: '#B983FF', label: t('analysis.flow_medium', 'Medium') },
      { percentage: Math.round((l / totalFlows) * 100), color: '#7B5EA7', label: t('analysis.flow_light', 'Light') },
    ];

    return { weeklyStats: wStats, moodCurveData: mCurve, flowDistribution: fDist };
  }, [history, analysis]);

  const { moodFreq, energyTrend, topPhysicalSymptoms, phaseCorr } = React.useMemo(() => {
    const moodCounts: Record<string, number> = {};
    const energyByDate: Record<string, number> = {};
    const symptomCounts: Record<string, number> = {};

    let periodMoodSum = 0; let periodMoodCount = 0;
    let cycleMoodSum = 0; let cycleMoodCount = 0;

    const moodMap: Record<string, number> = {
      'happy': 9, 'calm': 7, 'swings': 5, 'anxious': 3, 'sad': 2, 'irritable': 3
    };

    const todayObj = new Date();
    const periodRanges = history.map(h => ({ start: new Date(h.startDate), end: h.endDate ? new Date(h.endDate) : todayObj }));

    moodLogs.forEach(log => {
      if (!log.timestamp) return;
      const logDate = new Date(log.timestamp);
      const ds = logDate.toISOString().split('T')[0];

      let parsed: any = {};
      try {
        parsed = JSON.parse(log.mood);
        if (typeof parsed !== 'object') parsed = { mood: log.mood.toLowerCase() };
      } catch {
        if (log.mood) parsed = { mood: log.mood.toLowerCase() };
      }

      // 1. Mood Freq
      if (parsed.mood) {
        let m = Array.isArray(parsed.mood) ? parsed.mood[0] : parsed.mood;
        m = m.toLowerCase();
        moodCounts[m] = (moodCounts[m] || 0) + 1;

        // 4. Phase Correlation
        const score = moodMap[m] || 5;
        const isPeriod = periodRanges.some(r => logDate >= r.start && logDate <= r.end);
        if (isPeriod) { periodMoodSum += score; periodMoodCount++; }
        else { cycleMoodSum += score; cycleMoodCount++; }
      }

      // 2. Energy Trends
      if (parsed.energy) {
        let e = Array.isArray(parsed.energy) ? parsed.energy[0] : parsed.energy;
        e = e.toLowerCase();
        const eMap: Record<string, number> = { 'high': 4, 'normal': 3, 'low': 2, 'exhausted': 1 };
        energyByDate[ds] = Math.max(energyByDate[ds] || 0, eMap[e] || 2);
      }

      // 3. Symptoms
      if (parsed.symptoms) {
        let syms = Array.isArray(parsed.symptoms) ? parsed.symptoms : [parsed.symptoms];
        syms.forEach((s: string) => {
          symptomCounts[s] = (symptomCounts[s] || 0) + 1;
        });
      }
    });

    const FORMATTED_MOOD_FREQ = Object.keys(moodCounts).map(k => ({ id: k, count: moodCounts[k] })).sort((a, b) => b.count - a.count);
    const FORMATTED_SYMPTOMS = Object.keys(symptomCounts).map(k => ({ id: k, count: symptomCounts[k] })).sort((a, b) => b.count - a.count).slice(0, 5);

    const last7Energy = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      // Day strings roughly (e.g., 'Mon')
      const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
      last7Energy.push({ date: ds, label: dayStr, val: energyByDate[ds] || 0 });
    }

    return {
      moodFreq: FORMATTED_MOOD_FREQ,
      topPhysicalSymptoms: FORMATTED_SYMPTOMS,
      energyTrend: last7Energy,
      phaseCorr: {
        periodAvg: periodMoodCount ? Number((periodMoodSum / periodMoodCount).toFixed(1)) : 0,
        cycleAvg: cycleMoodCount ? Number((cycleMoodSum / cycleMoodCount).toFixed(1)) : 0
      }
    };
  }, [moodLogs, history]);

  // --- New Components based on UI Designs ---

  const WeeklyOverview = () => {
    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title={t('analysis.weekly_overview', 'WEEKLY OVERVIEW')}
          infoText={t('analysis.info_weekly_overview', 'This chart shows your average stats over the past 7 days. It includes cycle metrics, average symptom intensity, and your overall mood and energy levels.')}
        />
        <View style={styles.overviewBarsContainer}>
          {weeklyStats.map((item, index) => {
            const heightPercentage = Math.max(20, (item.value / item.max) * 100);
            return (
              <View key={index} style={styles.overviewBarWrapper}>
                <View style={styles.overviewPillBackground}>
                  <View style={[styles.overviewPillFill, { height: `${heightPercentage}%` }]} />
                  <View style={[styles.overviewCircleBadge, { bottom: `${heightPercentage}%`, marginBottom: -15 }]}>
                    <Text style={styles.overviewCircleValue}>{item.value}</Text>
                    {item.unit ? <Text style={styles.overviewCircleUnit}>{item.unit}</Text> : null}
                  </View>
                </View>
                <Text style={styles.overviewLabel}>{item.label}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const MoodWeeklyChart = () => {
    const chartHeight = 120;
    const chartWidth = width - 130; // Screen padding(40) + card padding(40) + Y-axis approx(50)

    // Translate 1-10 mood scores into Y-coordinates
    // Since 10 is "Awesome" (top) and 1 is "Low" (bottom), we invert the Y-axis calculation.
    const mapY = (val: number) => {
      const inverted = 11 - val; // 10 -> 1, 1 -> 10
      return (inverted / 10) * chartHeight;
    };

    const points = moodCurveData.map((val: any, i: number) => {
      // chartWidth is total width. We have 7 points (0 to 6).
      const x = (i / 6) * chartWidth;
      const y = mapY(val);
      return { x, y };
    });

    // Build SVG path using Catmull-Rom or basic Quadratic curve approximations
    let lineString = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const x_mid = (points[i].x + points[i + 1].x) / 2;
      const y_mid = (points[i].y + points[i + 1].y) / 2;
      const cp_x1 = (points[i].x + x_mid) / 2;
      lineString += ` Q ${cp_x1} ${points[i].y}, ${x_mid} ${y_mid}`;
      const cp_x2 = (x_mid + points[i + 1].x) / 2;
      lineString += ` T ${points[i + 1].x} ${points[i + 1].y}`;
    }

    // Complete shape for the gradient fill (dropping straight down to axis and closing back to start)
    const lastNum = points[points.length - 1].x;
    const pathString = `${lineString} L ${lastNum} ${chartHeight} L 0 ${chartHeight} Z`;

    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title={t('analysis.mood_weekly', 'Mood Weekly')}
          infoText={t('analysis.info_mood_weekly', 'This chart visualizes your mood fluctuations over the last 7 days. Higher points represent positive moods like "Happy" or "Awesome", while lower points represent "Low" or "Sad" moods.')}
          isBold={true}
          style={{ marginBottom: 0 }}
        />

        <View style={styles.moodChartContainer}>
          <View style={styles.moodYAxis}>
            <Text style={styles.moodYLabel}>{t('analysis.mood_awesome', 'Awesome')}</Text>
            <Text style={styles.moodYLabel}>{t('analysis.mood_neutral', 'Neutral')}</Text>
            <Text style={styles.moodYLabel}>{t('analysis.mood_low', 'Low')}</Text>
          </View>

          <View style={styles.moodGraphArea}>
            {/* Grid lines */}
            <View style={[styles.gridLine, { top: '15%' }]} />
            <View style={[styles.gridLine, { top: '50%' }]} />
            <View style={[styles.gridLine, { top: '85%' }]} />

            {/* Set SVG size matching chartWidth/Height precisely and apply overflow: hidden so stroke doesn't bleed */}
            <View style={{ position: 'absolute', top: 0, left: 0, width: chartWidth, height: chartHeight, overflow: 'hidden' }}>
              <Svg width={chartWidth} height={chartHeight}>
                <Defs>
                  <LinearGradient id="grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor="#8A2BE2" stopOpacity="0.4" />
                    <Stop offset="100%" stopColor="#8A2BE2" stopOpacity="0.0" />
                  </LinearGradient>
                </Defs>
                <Path d={pathString} fill="url(#grad)" />
                <Path d={lineString} fill="none" stroke="#8A2BE2" strokeWidth="2" strokeLinecap="round" />
              </Svg>
            </View>
          </View>
        </View>

        <View style={styles.moodXAxis}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
            <Text key={i} style={styles.moodXLabel}>{day}</Text>
          ))}
        </View>
      </View>
    );
  };

  const PainFlowChart = () => {
    const size = 120;
    const strokeWidth = 25;
    const radius = (size - strokeWidth) / 2;
    const center = size / 2;
    const circumference = 2 * Math.PI * radius;

    let currentOffset = circumference * 0.75; // Start near the bottom

    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title={t('analysis.pain_flow', 'Pain & Flow')}
          infoText={t('analysis.info_pain_flow', 'This donut chart displays the distribution of your menstrual flow intensity (Heavy, Medium, Light) based on all your historical logs.')}
          isBold={true}
        />

        <View style={styles.donutContainer}>
          <View style={styles.donutSvgWrapper}>
            <Svg width={size} height={size}>
              {flowDistribution.map((seg: any, i: number) => {
                const strokeDasharray = `${circumference * (seg.percentage / 100)} ${circumference}`;
                const offset = currentOffset;
                currentOffset -= circumference * (seg.percentage / 100);

                return (
                  <Circle
                    key={i}
                    cx={center}
                    cy={center}
                    r={radius}
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    fill="none"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={offset}
                  />
                );
              })}
            </Svg>
          </View>

          <View style={styles.legendContainer}>
            {/* Reversing map to match visual order in screenshot (Light on top) */}
            {[...flowDistribution].reverse().map((seg: any, i: number) => (
              <View key={i} style={styles.legendItemDonut}>
                <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
                <Text style={styles.legendText}>{seg.label} ({seg.percentage}%)</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  };

  const CyclePredictionCard = () => (
    <View style={styles.chartCard}>
      <ChartHeader
        title={t('analysis.cycle_prediction', 'Cycle Prediction')}
        infoText={t('analysis.info_cycle_prediction', 'Shows your current day in the cycle, calculated from your anchor date, and estimates the days remaining until your next predicted period.')}
        isBold={true}
      />
      <View style={styles.predictionRow}>
        <View style={styles.predictionBox}>
          <Text style={styles.predictionVal}>{dayInCycle} / {analysis?.avgCycleLength || 28}</Text>
          <Text style={styles.predictionLabel}>{t('analysis.current_day', 'Day of Cycle')}</Text>
        </View>
        <View style={styles.predictionDivider} />
        <View style={styles.predictionBox}>
          <Text style={styles.predictionVal}>{daysUntilNextPeriod === 0 ? 'Today!' : daysUntilNextPeriod}</Text>
          <Text style={styles.predictionLabel}>{t('analysis.days_to_period', 'Days to Period')}</Text>
        </View>
      </View>
      <View style={styles.phaseBadgeContainer}>
        <Text style={styles.currentPhaseText}>{t('analysis.phase_info', 'Current Phase: ')} <Text style={{ fontWeight: '900', color: '#7B5EA7' }}>{phase.toUpperCase()}</Text></Text>
      </View>
    </View>
  );

  const PhaseInsightsCard = () => {
    if (!analysis?.insights || analysis.insights.length === 0) return null;
    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title={t('analysis.cycle_insights', 'Smart Insights')}
          infoText={t('analysis.info_cycle_insights', 'Personalized health tips and explanations generated dynamically based on your current cycle phase and historical patterns.')}
          isBold={true}
          style={{ marginBottom: 10 }}
        />
        {analysis.insights.map((insight: string, idx: number) => (
          <View key={idx} style={styles.insightRow}>
            <Text style={styles.insightDot}>•</Text>
            <Text style={styles.insightText}>{insight}</Text>
          </View>
        ))}
      </View>
    );
  };

  const FlowTimelineChart = () => {
    if (!analysis?.flowPattern || analysis.flowPattern.length === 0) return null;
    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title={t('analysis.flow_timeline', 'Flow Pattern Timeline')}
          infoText={t('analysis.info_flow_timeline', 'Visualizes your average flow intensity across the days of your period based on all your historical logs.')}
          isBold={true}
        />
        <View style={styles.flowTimelineContainer}>
          {analysis.flowPattern.map((fp: any, idx: number) => {
            const heightFactor = Math.min(100, Math.max(20, (fp.intensity / 3) * 100)); // 3 is max "Heavy" intensity
            return (
              <View key={idx} style={styles.flowTimelineCol}>
                <View style={[styles.flowTimelineBar, { height: `${heightFactor}%` }]} />
                <Text style={styles.flowTimelineDayLabel}>D{fp.day}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.flowTimelineSubtitle}>{t('analysis.flow_timeline_sub', 'Average intensity per period day')}</Text>
      </View>
    );
  };

  const MoodFrequencyChart = () => {
    if (!moodFreq || moodFreq.length === 0) return null;
    const maxCount = Math.max(...moodFreq.map(m => m.count));

    const getMoodColor = (mood: string) => {
      if (mood === 'happy') return '#4CAF50';
      if (mood === 'calm') return '#03A9F4';
      if (mood === 'swings') return '#9C27B0';
      if (mood === 'anxious') return '#FF9800';
      if (mood === 'sad') return '#607D8B';
      if (mood === 'irritable') return '#F44336';
      return '#7B5EA7';
    };

    const getMoodEmoji = (mood: string) => {
      const em: Record<string, string> = { 'happy': '✨', 'calm': '🧘', 'swings': '🌀', 'anxious': '😬', 'sad': '😢', 'irritable': '😤' };
      return em[mood] || '📝';
    };

    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title="Mood Frequency"
          infoText="Visualizes how often you've logged specific moods across all your history."
          isBold={true}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 160, marginTop: 10 }}>
          {moodFreq.map((item, idx) => {
            const h = Math.max(15, (item.count / maxCount) * 100);
            return (
              <View key={idx} style={{ alignItems: 'center', width: 45 }}>
                <Text style={{ fontSize: 13, fontWeight: '900', color: '#7B5EA7', marginBottom: 6 }}>{item.count}</Text>
                <View style={{ height: 100, width: 20, backgroundColor: '#F3EDF9', borderRadius: 10, justifyContent: 'flex-end', overflow: 'hidden' }}>
                  <View style={{ width: '100%', height: `${h}%`, backgroundColor: getMoodColor(item.id), borderRadius: 10 }} />
                </View>
                <Text style={{ fontSize: 20, marginTop: 8 }}>{getMoodEmoji(item.id)}</Text>
                <Text style={{ fontSize: 9, fontWeight: '800', color: '#8B7BAD', marginTop: 4, textTransform: 'capitalize' }}>{item.id}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const EnergyTrendChart = () => {
    if (!energyTrend || energyTrend.length === 0) return null;
    const chartHeight = 120;
    const chartWidth = width - 130; // Screen padding(40) + card padding(40) + Y-axis approx(50)

    const mapY = (val: number) => {
      const inverted = 4 - val;
      return (inverted / 3) * chartHeight;
    };

    const points = energyTrend.map((item, i) => {
      const x = (i / 6) * chartWidth;
      const y = item.val === 0 ? mapY(3) : mapY(item.val);
      return { x, y };
    });

    let lineString = `M ${points[0].x} ${points[0].y}`;
    points.forEach((p, i) => {
      if (i > 0) lineString += ` L ${p.x} ${p.y}`;
    });

    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title="Energy Trend"
          infoText="Tracks your energy levels over the past 7 days. High energy is at the top, exhaustion at the bottom."
          isBold={true}
        />
        <View style={{ flexDirection: 'row', height: 120, marginBottom: 10, marginTop: 10 }}>
          <View style={{ justifyContent: 'space-between', paddingRight: 10, zIndex: 10 }}>
            <Text style={{ fontSize: 11, color: '#333', fontWeight: '600' }}>High</Text>
            <Text style={{ fontSize: 11, color: '#333', fontWeight: '600' }}>Med</Text>
            <Text style={{ fontSize: 11, color: '#333', fontWeight: '600' }}>Low</Text>
            <Text style={{ fontSize: 11, color: '#333', fontWeight: '600' }}>Exh</Text>
          </View>
          <View style={{ flex: 1, position: 'relative' }}>
            <View style={{ position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#F0F1F5', top: '0%' }} />
            <View style={{ position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#F0F1F5', top: '33.3%' }} />
            <View style={{ position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#F0F1F5', top: '66.6%' }} />
            <View style={{ position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#F0F1F5', top: '100%' }} />

            <View style={{ position: 'absolute', width: chartWidth, height: chartHeight, overflow: 'hidden' }}>
              <Svg width={chartWidth} height={chartHeight}>
                <Path d={lineString} fill="none" stroke="#FFC300" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                {points.map((p, i) => (
                  <Circle key={i} cx={p.x} cy={p.y} r={6} fill="#FFC300" stroke="#FFF" strokeWidth="3" />
                ))}
              </Svg>
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 35, marginTop: 5 }}>
          {energyTrend.map((item, i) => (
            <Text key={i} style={{ fontSize: 11, color: '#888', fontWeight: '700' }}>{item.label}</Text>
          ))}
        </View>
      </View>
    );
  };

  const SymptomOccurrenceChart = () => {
    if (!topPhysicalSymptoms || topPhysicalSymptoms.length === 0) return null;
    const maxCount = Math.max(...topPhysicalSymptoms.map((s: any) => s.count));

    const getSymptomEmoji = (sym: string) => {
      const em: Record<string, string> = { 'cramps': '🤕', 'headache': '🤯', 'tender': '🍈', 'backache': '⚡', 'bloating': '🎈' };
      return em[sym] || '🩺';
    };

    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title="Symptom Occurrence"
          infoText="Highlights your most frequent physical symptoms across all time logs."
          isBold={true}
        />
        <View style={{ marginTop: 10 }}>
          {topPhysicalSymptoms.map((item: any, idx: number) => {
            const w = Math.max(10, (item.count / maxCount) * 100);
            return (
              <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                <Text style={{ fontSize: 24, marginRight: 12 }}>{getSymptomEmoji(item.id)}</Text>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#555', textTransform: 'capitalize' }}>{item.id}</Text>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: '#7B5EA7' }}>{item.count}</Text>
                  </View>
                  <View style={{ height: 12, backgroundColor: '#F3EDF9', borderRadius: 6, width: '100%', overflow: 'hidden' }}>
                    <View style={{ height: '100%', width: `${w}%`, backgroundColor: '#FF9F43', borderRadius: 6 }} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const PhaseCorrelationChart = () => {
    if (!phaseCorr || (phaseCorr.periodAvg === 0 && phaseCorr.cycleAvg === 0)) return null;

    const maxScore = 10;
    const periodH = Math.max(15, (phaseCorr.periodAvg / maxScore) * 100);
    const cycleH = Math.max(15, (phaseCorr.cycleAvg / maxScore) * 100);

    return (
      <View style={styles.chartCard}>
        <ChartHeader
          title="Phase Mood Correlation"
          infoText="Compares your average mood score (out of 10) during your Period versus the rest of your Cycle."
          isBold={true}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', height: 160, marginTop: 15 }}>

          <View style={{ alignItems: 'center', width: 80 }}>
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#D4507A', marginBottom: 8 }}>{phaseCorr.periodAvg}</Text>
            <View style={{ height: 100, width: 44, backgroundColor: '#F3EDF9', borderRadius: 12, justifyContent: 'flex-end', overflow: 'hidden' }}>
              <View style={{ width: '100%', height: `${periodH}%`, backgroundColor: '#D4507A', borderRadius: 12 }} />
            </View>
            <Text style={{ fontSize: 13, fontWeight: '900', color: '#333', marginTop: 12 }}>Period</Text>
          </View>

          <View style={{ alignItems: 'center', width: 80 }}>
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#7B5EA7', marginBottom: 8 }}>{phaseCorr.cycleAvg}</Text>
            <View style={{ height: 100, width: 44, backgroundColor: '#F3EDF9', borderRadius: 12, justifyContent: 'flex-end', overflow: 'hidden' }}>
              <View style={{ width: '100%', height: `${cycleH}%`, backgroundColor: '#7B5EA7', borderRadius: 12 }} />
            </View>
            <Text style={{ fontSize: 13, fontWeight: '900', color: '#333', marginTop: 12 }}>Cycle</Text>
          </View>

        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7B5EA7" />
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <Text style={{ textAlign: 'center', color: '#888', marginBottom: 20 }}>
            {t('analysis.err_refresh_desc', "We couldn't refresh your insights. You can try again or check back later.")}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadAnalysis}>
            <Text style={styles.retryButtonText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>{t('analysis.title')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

          <View style={styles.insightHeader}>
            <View>
              <Text style={styles.heroTitle}>{t('analysis.subtitle')}</Text>
            </View>
          </View>

          <CyclePredictionCard />
          <PhaseInsightsCard />
          <WeeklyOverview />
          <MoodWeeklyChart />
          <MoodFrequencyChart />
          <EnergyTrendChart />
          <SymptomOccurrenceChart />
          <PhaseCorrelationChart />
          <FlowTimelineChart />
          <PainFlowChart />

          {/* Health Score */}
          {healthScore && (
            <View style={styles.analyticsSection}>
              <ChartHeader
                title={t('analysis.health_score', 'Health Score')}
                infoText={t('analysis.info_health_score', 'Your Health Score is a composite rating (out of 100) calculated from your cycle regularity, symptom severity, mood positivity, and flow consistency over recent cycles.')}
                isBold={true}
                style={{ marginBottom: 5 }}
              />
              <Text style={styles.sectionSub}>{t('analysis.health_score_sub', 'Composite score based on your cycle data')}</Text>
              <View style={styles.healthScoreContainer}>
                <View style={styles.scoreCircle}>
                  <Text style={styles.scoreValue}>{healthScore.score}</Text>
                  <Text style={styles.scoreMax}>/100</Text>
                </View>
                <View style={styles.scoreBreakdown}>
                  {Object.entries(healthScore.breakdown || {}).map(([key, val]: any) => (
                    <View key={key} style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>{key.charAt(0).toUpperCase() + key.slice(1)}</Text>
                      <View style={styles.breakdownBarBg}>
                        <View style={[styles.breakdownBarFill, { width: `${val}%` }]} />
                      </View>
                      <Text style={styles.breakdownVal}>{val}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* Symptom Trends */}
          {symptomTrends && symptomTrends.topSymptoms && symptomTrends.topSymptoms.length > 0 && (
            <View style={styles.analyticsSection}>
              <ChartHeader
                title={t('analysis.symptom_trends', 'Symptom Trends')}
                infoText={t('analysis.info_symptom_trends', 'This section highlights your top 5 most frequently logged symptoms and identifies which cycle days they are most likely to peak.')}
                isBold={true}
                style={{ marginBottom: 5 }}
              />
              <Text style={styles.sectionSub}>{symptomTrends.totalLogs} {t('analysis.symptoms_analyzed', 'total symptom logs analyzed')}</Text>
              {symptomTrends.topSymptoms.slice(0, 5).map((s: any, i: number) => (
                <View key={i} style={styles.symptomTrendRow}>
                  <View style={styles.symptomRank}>
                    <Text style={styles.symptomRankText}>#{i + 1}</Text>
                  </View>
                  <Text style={styles.symptomTrendName}>{s.symptom}</Text>
                  <View style={styles.symptomCountBadge}>
                    <Text style={styles.symptomCountText}>{s.count}x</Text>
                  </View>
                </View>
              ))}
              {symptomTrends.peakDays && symptomTrends.peakDays.length > 0 && (
                <Text style={styles.peakDaysText}>
                  {t('analysis.peak_symptoms', 'Peak symptom days:')} {symptomTrends.peakDays.map((d: any) => `Day ${d.day}`).join(', ')}
                </Text>
              )}
            </View>
          )}

          {/* PCOS Risk Assessment */}
          {pcosRisk && (
            <View style={styles.analyticsSection}>
              <ChartHeader
                title={t('analysis.pcos_screening', 'PCOS Screening')}
                infoText={t('analysis.info_pcos_screening', 'This is an algorithmic screening tool that looks for common PCOS patterns in your cycle length variations and logged symptoms. It is NOT a medical diagnosis.')}
                isBold={true}
                style={{ marginBottom: 15 }}
              />
              <View style={styles.pcosRiskBadge}>
                <Text style={[
                  styles.pcosRiskLevel,
                  {
                    color: pcosRisk.riskLevel === 'high' ? '#C62828'
                      : pcosRisk.riskLevel === 'moderate' ? '#FF9800' : '#4CAF50'
                  }
                ]}>
                  {pcosRisk.riskLevel === 'high' ? '⚠️ High Risk'
                    : pcosRisk.riskLevel === 'moderate' ? '🟡 Moderate Risk' : '✅ Low Risk'}
                </Text>
              </View>
              {pcosRisk.riskFactors && pcosRisk.riskFactors.length > 0 && (
                <View style={styles.pcosFactors}>
                  {pcosRisk.riskFactors.map((factor: string, i: number) => (
                    <Text key={i} style={styles.pcosFactorItem}>• {factor}</Text>
                  ))}
                </View>
              )}
              <Text style={styles.pcosRecommendation}>{pcosRisk.recommendation}</Text>
              <Text style={styles.pcosDisclaimer}>{pcosRisk.disclaimer}</Text>
            </View>
          )}

        </Animated.View>
      </ScrollView>

      {/* Info Modal */}
      <Modal
        visible={infoModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.modalBackground} activeOpacity={1} onPress={() => setInfoModalVisible(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{infoModalContent.title}</Text>
              <TouchableOpacity onPress={() => setInfoModalVisible(false)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalText}>{infoModalContent.text}</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setInfoModalVisible(false)}>
              <Text style={styles.modalButtonText}>{t('common.got_it', 'Got it')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8ECF5',
  },
  chartHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  infoIconBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  infoIconText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#7B5EA7',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3EDF9',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#7B5EA7',
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#F8ECF5',
  },
  errorText: {
    fontSize: 16,
    color: '#FF3B66',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
    fontWeight: '600',
  },
  retryButton: {
    backgroundColor: '#7B5EA7',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 20,
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  topHeader: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E2D8F7',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#333',
  },
  content: {
    padding: 24,
    paddingBottom: 100,
  },
  insightHeader: {
    marginBottom: 30,
    marginTop: 10,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1a1a1a',
    lineHeight: 34,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 35,
  },
  gridCard: {
    backgroundColor: '#FAFBFD',
    borderRadius: 15,
    padding: 15,
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#F0F1F5',
  },
  gridLabel: {
    fontSize: 10,
    color: '#888',
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  gridValueBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  gridValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#7B5EA7',
  },
  gridUnit: {
    fontSize: 12,
    color: '#999',
    marginLeft: 2,
    fontWeight: '600',
  },
  analyticsSection: {
    marginBottom: 35,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F0F1F5',
  },
  regularityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
  },
  gaugeContainer: {
    marginRight: 20,
  },
  regularityInfo: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#333',
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 13,
    color: '#777',
    lineHeight: 18,
  },
  trendsSection: {
    marginBottom: 35,
  },
  sectionSub: {
    fontSize: 13,
    color: '#999',
    marginBottom: 20,
    fontWeight: '600',
  },
  chartContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 25,
    padding: 25,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 140,
  },
  barColumn: {
    alignItems: 'center',
  },
  barWrap: {
    height: 100,
    width: 35,
    justifyContent: 'flex-end',
    backgroundColor: '#333',
    borderRadius: 17.5,
    overflow: 'hidden',
    marginBottom: 8,
  },
  bar: {
    width: '100%',
    borderRadius: 17.5,
  },
  barLabel: {
    fontSize: 11,
    color: '#888',
    fontWeight: '700',
  },
  barValue: {
    fontSize: 12,
    color: '#FFF',
    fontWeight: '800',
    marginTop: 2,
  },
  flowIntensityBox: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#F0F1F5',
  },
  intensityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  intensityTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#333',
  },
  intensityBadge: {
    backgroundColor: '#FF3B66',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  intensityBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  intensityDesc: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 20,
  },
  flowBarContainer: {
    flexDirection: 'row',
    height: 8,
    width: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
  flowBar: {
    height: '100%',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1a1a1a',
  },
  learnMore: {
    fontSize: 13,
    color: '#7B5EA7',
    fontWeight: '800',
  },
  insightsCard: {
    backgroundColor: '#F3EDF9',
    borderRadius: 20,
    padding: 20,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  insightHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  insightTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#7B5EA7',
  },
  sparkleIcon: {
    fontSize: 18,
  },
  tipRow: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7B5EA7',
    marginTop: 6,
    marginRight: 10,
  },
  tipText: {
    fontSize: 14,
    color: '#5E3F8A',
    lineHeight: 20,
    flex: 1,
    fontWeight: '600',
  },
  flowMapContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 100,
    marginTop: 10,
  },
  flowDayColumn: {
    alignItems: 'center',
    marginRight: 15,
    width: 20,
  },
  flowDayBar: {
    width: 12,
    borderRadius: 6,
    marginBottom: 8,
  },
  flowDayLabel: {
    fontSize: 10,
    color: '#999',
    fontWeight: '800',
  },
  flowMapSub: {
    fontSize: 12,
    color: '#888',
    marginTop: 15,
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 10,
  },
  phaseMoodRow: {
    marginBottom: 15,
  },
  phaseName: {
    fontSize: 13,
    color: '#666',
    fontWeight: '800',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  moodBarContainer: {
    flexDirection: 'row',
    height: 30,
    backgroundColor: '#F8F9FA',
    borderRadius: 15,
    overflow: 'hidden',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  moodSegment: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  moodEmoji: {
    fontSize: 16,
  },
  // Health Score
  healthScoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
  },
  scoreCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
    borderWidth: 3,
    borderColor: '#7B5EA7',
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#7B5EA7',
  },
  scoreMax: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
  },
  scoreBreakdown: {
    flex: 1,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  breakdownLabel: {
    width: 70,
    fontSize: 11,
    color: '#666',
    fontWeight: '700',
  },
  breakdownBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: '#F0F1F5',
    borderRadius: 3,
    marginRight: 8,
  },
  breakdownBarFill: {
    height: '100%',
    backgroundColor: '#7B5EA7',
    borderRadius: 3,
  },
  breakdownVal: {
    width: 24,
    fontSize: 11,
    color: '#333',
    fontWeight: '800',
    textAlign: 'right',
  },
  // Symptom Trends
  symptomTrendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F1F5',
  },
  symptomRank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  symptomRankText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#7B5EA7',
  },
  symptomTrendName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
    textTransform: 'capitalize',
  },
  symptomCountBadge: {
    backgroundColor: '#FF3B66',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  symptomCountText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '900',
  },
  peakDaysText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 12,
  },
  // PCOS
  pcosRiskBadge: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  pcosRiskLevel: {
    fontSize: 20,
    fontWeight: '900',
  },
  pcosFactors: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
  },
  pcosFactorItem: {
    fontSize: 13,
    color: '#5D4037',
    lineHeight: 22,
    fontWeight: '600',
  },
  pcosRecommendation: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginTop: 12,
    fontWeight: '600',
  },
  pcosDisclaimer: {
    fontSize: 11,
    color: '#999',
    marginTop: 8,
    fontStyle: 'italic',
    lineHeight: 15,
  },

  // --- New Chart Styles ---
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 15,
    elevation: 5,
  },
  chartCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8B7BAD',
    letterSpacing: 1.5,
    marginBottom: 20,
    textTransform: 'uppercase',
  },
  chartCardTitleBold: {
    fontSize: 20,
    fontWeight: '800',
    color: '#333',
  },

  // --- Weekly Overview Styles ---
  overviewBarsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 180,
    paddingHorizontal: 5,
  },
  overviewBarWrapper: {
    alignItems: 'center',
    width: 50,
  },
  overviewPillBackground: {
    width: 44,
    height: 140,
    backgroundColor: '#F3EDF9',
    borderRadius: 22,
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  overviewPillFill: {
    width: '100%',
    backgroundColor: '#8A2BE2',
    borderRadius: 22,
    position: 'absolute',
    bottom: 0,
  },
  overviewCircleBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  overviewCircleValue: {
    fontSize: 14,
    fontWeight: '900',
    color: '#7B5EA7',
  },
  overviewCircleUnit: {
    fontSize: 8,
    fontWeight: '700',
    color: '#8B7BAD',
    marginTop: -2,
  },
  overviewLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#555',
    textAlign: 'center',
    lineHeight: 14,
  },

  // --- Mood Chart Styles ---
  moodChartContainer: {
    flexDirection: 'row',
    height: 120,
    marginBottom: 10,
  },
  moodYAxis: {
    justifyContent: 'space-between',
    paddingRight: 10,
    zIndex: 10,
  },
  moodYLabel: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  moodGraphArea: {
    flex: 1,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#F0F1F5',
  },
  moodXAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 55, // Align with graph area
    marginTop: 5,
  },
  moodXLabel: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },

  // --- Donut Chart Styles ---
  donutContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutSvgWrapper: {
    marginRight: 30,
  },
  legendContainer: {
    justifyContent: 'center',
  },
  legendItemDonut: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  legendDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
  },
  legendText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },

  // --- Prediction Card Styles ---
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3EDF9',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
  },
  predictionBox: {
    alignItems: 'center',
    flex: 1,
  },
  predictionDivider: {
    width: 2,
    height: 40,
    backgroundColor: '#E2D8F7',
  },
  predictionVal: {
    fontSize: 32,
    fontWeight: '900',
    color: '#7B5EA7',
  },
  predictionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8B7BAD',
    marginTop: 5,
    textTransform: 'uppercase',
  },
  phaseBadgeContainer: {
    alignItems: 'center',
    marginTop: 5,
  },
  currentPhaseText: {
    fontSize: 15,
    color: '#333',
    fontWeight: '600',
  },

  // --- Insight Styles ---
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  insightDot: {
    fontSize: 18,
    color: '#7B5EA7',
    marginRight: 10,
    marginTop: -2,
  },
  insightText: {
    flex: 1,
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
    fontWeight: '500',
  },

  // --- Flow Timeline Styles ---
  flowTimelineContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 120,
    justifyContent: 'space-between',
    backgroundColor: '#F8ECF5',
    padding: 15,
    borderRadius: 20,
    marginBottom: 10,
  },
  flowTimelineCol: {
    alignItems: 'center',
    width: 30,
    height: '100%',
    justifyContent: 'flex-end',
  },
  flowTimelineBar: {
    width: 14,
    backgroundColor: '#D4507A',
    borderRadius: 7,
    marginBottom: 8,
  },
  flowTimelineDayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8B7BAD',
  },
  flowTimelineSubtitle: {
    textAlign: 'center',
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  modalCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 24,
    width: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#333',
    flex: 1,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    color: '#7B5EA7',
    fontWeight: 'bold',
  },
  modalText: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
    marginBottom: 24,
  },
  modalButton: {
    backgroundColor: '#7B5EA7',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});

export default AnalysisScreen;
