import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions, TouchableOpacity, Animated, Platform, ActivityIndicator, RefreshControl, PixelRatio, Image, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnimatedHeartIcon, AnimatedSparkle } from '../components/MenstruationIcons';
import { useTranslation } from 'react-i18next';
const PHASE_TIPS: Record<string, string[]> = {
  Menstrual: [
    "Iron-rich foods like spinach & lentils help maintain energy levels. 🥗",
    "Warm compress on your lower abdomen can ease cramps. 🔥",
    "Light walks or yoga — your body needs gentle movement today. 🧘",
  ],
  Follicular: [
    "Energy is rising! Great day for high-intensity workouts. 💪",
    "Your creativity peaks now — tackle big projects! ✨",
    "Estrogen is climbing — you may feel more social & outgoing. 🌟",
  ],
  Ovulation: [
    "Peak fertility window — your skin may look glowing today! ✨",
    "Highest energy of your cycle — enjoy it! 🏃‍♀️",
    "You might feel more confident and communicative today. 💬",
  ],
  Luteal: [
    "Progesterone rises — you may crave comfort foods. Choose wisely! 🍫",
    "Prioritize rest & gentle movement like stretching. 🧘",
    "Magnesium-rich foods (dark chocolate, nuts) can help mood. 🌰",
  ],
  PMS: [
    "PMS is normal — reduce salt & caffeine to ease bloating. 💧",
    "Self-care is essential now. Take a warm bath & rest. 🛁",
    "Gentle yoga & deep breathing can significantly help. 🌸",
  ],
};


import { api, storage, STORAGE_KEYS } from '../utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Circle, Path, G, Rect, Text as SvgText } from 'react-native-svg';
import auth from '@react-native-firebase/auth';
import { ConfettiBlast } from '../components/ConfettiBlast';
import { ArcView } from '../components/ArcView';
import { RingView } from '../components/RingView';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const _scale = width / guidelineBaseWidth;
const ms = (size: number, factor = 0.5) => Math.round(PixelRatio.roundToNearestPixel(size + (_scale * size - size) * factor));

const CARD_WIDTH = width - ms(40);
const ARC_SIZE = Math.min(CARD_WIDTH * 0.58, 220); // bounded to prevent vertical overflow
const STROKE_WIDTH = ms(14);
const RADIUS = (ARC_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = Math.PI * RADIUS; // Half-circle
const FULL_CIRCUMFERENCE = 2 * Math.PI * RADIUS; // Full-circle

const HomeScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const user = auth().currentUser;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Core State Management
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [cycleLength, setCycleLength] = useState<number>(28);
  const [periodLength, setPeriodLength] = useState<number>(5);
  const [lastPeriodStart, setLastPeriodStart] = useState<Date | null>(null);
  const [phase, setPhase] = useState('Follicular');
  const [isBirthday, setIsBirthday] = useState(false);
  const [showBirthdayModal, setShowBirthdayModal] = useState(false);
  const [showBirthdayWish, setShowBirthdayWish] = useState(false);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [fertilityStatus, setFertilityStatus] = useState<string>('low');

  const [ringType, setRingType] = useState<'solid' | 'segmented'>('solid');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // React-time Derivations
  let stateType: 'IN_PERIOD' | 'CYCLE_RUNNING' | 'NO_DATA' = 'NO_DATA';
  let daysSincePeriodStart = 0;

  if (lastPeriodStart && cycleLength && periodLength) {
    const today = selectedDate || new Date();
    today.setHours(0, 0, 0, 0);
    const lpStart = new Date(lastPeriodStart);
    lpStart.setHours(0, 0, 0, 0);

    const diffMs = today.getTime() - lpStart.getTime();
    daysSincePeriodStart = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;

    // Wrap around for subsequent cycles
    if (daysSincePeriodStart > cycleLength || daysSincePeriodStart < 1) {
      daysSincePeriodStart = ((daysSincePeriodStart - 1) % cycleLength + cycleLength) % cycleLength + 1;
    }

    if (daysSincePeriodStart <= periodLength) {
      stateType = 'IN_PERIOD';
    } else {
      stateType = 'CYCLE_RUNNING';
    }
  }

  // Calculate shared derived values
  let currentPeriodDay = 1, completedDays = 0, remainingCycleDays = 0, progress = 0, cycleDay = 1, daysUntilNextPeriod = 0;

  if (stateType === 'IN_PERIOD') {
    currentPeriodDay = daysSincePeriodStart;
    completedDays = daysSincePeriodStart;
    remainingCycleDays = cycleLength - daysSincePeriodStart;
    progress = currentPeriodDay / periodLength;
    cycleDay = daysSincePeriodStart;
  } else if (stateType === 'CYCLE_RUNNING') {
    cycleDay = daysSincePeriodStart;
    daysUntilNextPeriod = cycleLength - cycleDay;
    completedDays = cycleDay;
    progress = cycleDay / cycleLength;
  }

  // Edge case capping
  if (daysSincePeriodStart > cycleLength) {
    completedDays = cycleLength;
    daysUntilNextPeriod = 0;
    progress = 1;
  }

  // Compute textual phase
  useEffect(() => {
    if (stateType === 'NO_DATA') return;
    
    // Medical Phase Logic:
    // 1. Menstrual: Days 1 to periodLength (usually 1-5)
    // 2. Follicular: After period ends until fertile window starts
    // 3. Ovulation: Specifically on the average ovulation day (cycleLength - 14)
    // 4. PMS: Final 7 days of the cycle
    // 5. Luteal: Rest of the time after ovulation until PMS starts

    const ovulationDay = cycleLength - 14;
    const pmsStart = cycleLength - 6;

    if (cycleDay <= periodLength) {
      setPhase('Menstrual');
    } else if (cycleDay === ovulationDay) {
      setPhase('Ovulation');
    } else if (cycleDay > ovulationDay && cycleDay < pmsStart) {
      setPhase('Luteal');
    } else if (cycleDay >= pmsStart) {
      setPhase('PMS');
    } else {
      setPhase('Follicular');
    }
  }, [cycleDay, cycleLength, periodLength, stateType]);

  useFocusEffect(
    useCallback(() => {
      loadCycleData();
    }, [selectedDate])
  );

  useEffect(() => {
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

  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    let key = 'home.good_evening';
    if (hour < 12) key = 'home.good_morning';
    else if (hour < 17) key = 'home.good_afternoon';

    const greeting = t(key);
    if (greeting === key) {
      if (hour < 12) return 'Good morning';
      if (hour < 17) return 'Good afternoon';
      return 'Good evening';
    }
    return greeting;
  };

  const loadCycleData = async () => {
    try {
      setError(null);
      const userId = await storage.getUserId();

      // Fetch profile for pic and name
      if (userId) {
        api.getProfile(userId).then(data => {
          if (data) {
            setProfilePic(data.profilePic);
            setUserName(data.name);
            if (data.cycleLength) setCycleLength(data.cycleLength);
            if (data.periodLength) setPeriodLength(data.periodLength);
          }
        }).catch(err => console.error('Error fetching profile in Home:', err));
      }

      // Fetch cycle analysis from API (returns null if failed)
      const analysis = await api.getCycleAnalysis(userId || undefined);

      if (!analysis) {
        setLastPeriodStart(null);
        setLoading(false);
        return;
      }

      // ──────────────────────────────────────────────
      // Dashboard Dynamic Math Calculation
      // ──────────────────────────────────────────────
      const profileInfo = await api.getProfile(userId || undefined);
      const avgCycleLen = profileInfo?.cycleLength || analysis?.avgCycleLength || 28;
      const avgPeriodLn = profileInfo?.periodLength || analysis?.avgPeriodLength || 5;

      setCycleLength(avgCycleLen);
      setPeriodLength(avgPeriodLn);

      // 1. Get history from backend
      const history = await api.getCycleHistory(userId || undefined);
      // 2. Get local static cycles
      const staticRaw = await AsyncStorage.getItem(STORAGE_KEYS.STATIC_CYCLES);
      const staticCycles = staticRaw ? JSON.parse(staticRaw) : [];

      let latestStart: Date | null = null;

      // Check backend history
      if (history && history.length > 0) {
        const sortedHistory = [...history].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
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
      setLastPeriodStart(latestStart);

      // Load fertility info
      try {
        const fertility = await api.getFertilityWindow(userId || undefined);
        if (fertility && fertility.todayStatus) {
          setFertilityStatus(fertility.todayStatus);
        }
      } catch (e) {
        console.log('Fertility data not available yet');
      }

      setLoading(false);
      checkBirthday();
    } catch (err: any) {
      console.error('Error loading cycle data:', err);
      setError('Unable to load data. Please check connection.');
      setLoading(false);
    }
  };






  const getPhaseTip = () => {
    const tips = PHASE_TIPS[phase] || PHASE_TIPS['Follicular'];
    const dayIndex = new Date().getDate() % tips.length;
    return tips[dayIndex];
  };

  const getFertilityLabel = () => {
    switch (fertilityStatus) {
      case 'peak': return { text: '🥚 Ovulation Day', color: '#FF6B6B' };
      case 'fertile': return { text: '🟢 Fertile Window', color: '#4CAF50' };
      default: return { text: '🔴 Low Fertility', color: '#999' };
    }
  };

  const checkBirthday = async () => {
    try {
      const userData = await storage.getUser();
      if (userData && userData.dob) {
        const birthday = new Date(userData.dob);
        const today = new Date();
        const currentYear = today.getFullYear().toString();

        if (
          birthday.getMonth() === today.getMonth() &&
          birthday.getDate() === today.getDate()
        ) {
          const celebratedYear = await storage.getBirthdayCelebratedYear();

          if (celebratedYear === currentYear) {
            // Already celebrated this year, just show the wish message
            setShowBirthdayWish(true);
            setIsBirthday(false); // Stop confetti for returning visits
          } else {
            // First time opening today, show full celebration
            setIsBirthday(true);
            setShowBirthdayModal(true);
          }
        }
      }
    } catch (err) {
      console.error('Error checking birthday:', err);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCycleData();
    setRefreshing(false);

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7B5EA7" />
          <Text style={styles.loadingText}>Loading your cycle data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <Text style={styles.errorSubText}>The app works best when online, but you can still view your history if it happened to be cached.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadCycleData}>
            <Text style={styles.retryButtonText}>Retry Connection</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7B5EA7']} />
        }
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {showBirthdayWish && (
            <View style={styles.birthdayWishBanner}>
              <AnimatedSparkle size={18} color="#FFD740" />
              <Text style={styles.birthdayWishText}>Happy Birthday, {userName || 'User'}! 🎂✨</Text>
              <AnimatedSparkle size={18} color="#FFD740" />
            </View>
          )}

          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: ms(15) }}>
              <Text style={styles.headerSubtitle}>{getGreeting()},</Text>
              <Text style={styles.headerTitle} numberOfLines={1} ellipsizeMode="tail">
                {userName || 'User'}
              </Text>
            </View>
            <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')}>
              {profilePic || user?.photoURL ? (
                <Image source={{ uri: profilePic || user?.photoURL || undefined }} style={styles.profileImage} />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Text style={styles.profileInitials}>
                    {userName ? userName[0] : (user?.displayName ? user.displayName[0] : 'S')}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Period Countdown Card (Arc/Ring) renders for ALL states including NO_DATA */}
          <View style={styles.countdownCard}>
            <View style={styles.countdownCardHeader}>
              {stateType !== 'NO_DATA' ? (
                <Text style={styles.countdownCardTitle}>DAY {stateType === 'IN_PERIOD' ? currentPeriodDay : cycleDay} OF {cycleLength}</Text>
              ) : (
                <Text style={styles.countdownCardTitle}>WELCOME</Text>
              )}
              <TouchableOpacity style={styles.ringToggleBtn} onPress={() => setRingType(prev => prev === 'solid' ? 'segmented' : 'solid')} activeOpacity={0.7}>
                <Text style={styles.ringToggleIcon}>{ringType === 'solid' ? 'ARC VIEW  ◐' : 'RING VIEW  ◯'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.countdownArcWrap}>
              {ringType === 'solid' ? (
                <RingView
                  stateType={stateType}
                  progress={progress}
                  cycleDay={cycleDay}
                  cycleLength={cycleLength}
                  currentPeriodDay={currentPeriodDay}
                  periodLength={periodLength}
                  daysUntilNextPeriod={daysUntilNextPeriod}
                />
              ) : (
                <ArcView
                  stateType={stateType}
                  progress={progress}
                  cycleDay={cycleDay}
                  cycleLength={cycleLength}
                  currentPeriodDay={currentPeriodDay}
                  periodLength={periodLength}
                  daysUntilNextPeriod={daysUntilNextPeriod}
                />
              )}
            </View>

            {/* Display Auxiliary content only if there is cycle data */}
            {stateType !== 'NO_DATA' && (
              <>
                {/* Phase Legend Row */}
                <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', marginTop: ms(10), paddingHorizontal: ms(10), gap: ms(8) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: ms(10), height: ms(10), borderRadius: ms(5), backgroundColor: '#D4507A', marginRight: ms(4) }} />
                    <Text style={{ fontSize: ms(10), color: '#666', fontWeight: '600' }}>Period</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: ms(10), height: ms(10), borderRadius: ms(5), backgroundColor: '#B0C4DE', marginRight: ms(4) }} />
                    <Text style={{ fontSize: ms(10), color: '#666', fontWeight: '600' }}>Follicular</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: ms(10), height: ms(10), borderRadius: ms(5), backgroundColor: '#7B5EA7', marginRight: ms(4) }} />
                    <Text style={{ fontSize: ms(10), color: '#666', fontWeight: '600' }}>Ovulation</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: ms(10), height: ms(10), borderRadius: ms(5), backgroundColor: '#C8A8D8', marginRight: ms(4) }} />
                    <Text style={{ fontSize: ms(10), color: '#666', fontWeight: '600' }}>Luteal</Text>
                  </View>
                </View>

                {/* Daily Health Log Shortcut */}
                <TouchableOpacity
                  style={styles.healthLogShortcut}
                  onPress={() => navigation.navigate('Moods')}
                  activeOpacity={0.8}
                >
                  <View style={styles.healthLogShortcutContent}>
                    <View>
                      <Text style={styles.healthLogTitle}>{t('home.check_in_daily_health', 'Check-in: Daily Health')}</Text>
                      <Text style={styles.healthLogSubtitle}>{t('home.check_in_subtitle', 'Log Flow, Mood & Energy')}</Text>
                    </View>
                    <View style={styles.healthLogArrowBtn}>
                      <Text style={styles.healthLogArrow}>→</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </>
            )}

            {/* If NO_DATA, present the button instead */}
            {stateType === 'NO_DATA' && (
              <TouchableOpacity
                style={[styles.healthLogShortcut, { backgroundColor: '#7B5EA7', marginTop: ms(20) }]}
                onPress={() => navigation.navigate('Calendar')}
                activeOpacity={0.8}
              >
                <View style={[styles.healthLogShortcutContent, { justifyContent: 'center' }]}>
                  <Text style={[styles.healthLogTitle, { color: '#FFF', textAlign: 'center' }]}>{t('home.start_tracking_btn', 'Start Tracking →')}</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* Render extra stats only if data is present */}
          {stateType !== 'NO_DATA' && (
            <>

              {/* Irregular Cycle Alert */}
              {cycleLength > 35 || cycleLength < 21 ? (
                <View style={styles.alertBanner}>
                  <Text style={styles.alertText}>⚠️ Your cycle length ({cycleLength}d) is outside the typical range (21-35d). Consider consulting a doctor.</Text>
                </View>
              ) : null}

              {/* Stats Row */}
              <View style={styles.statsRow}>
                <View style={[styles.miniCard, { backgroundColor: '#F3EDF9' }]}>
                  <Text style={styles.miniVal}>{cycleLength}d</Text>
                  <Text style={styles.miniLab}>{t('home.avg_cycle_length')}</Text>
                </View>
                <View style={[styles.miniCard, { backgroundColor: '#F6E1EC' }]}>
                  <Text style={styles.miniVal}>{periodLength}d</Text>
                  <Text style={styles.miniLab}>{t('home.avg_period_length')}</Text>
                </View>
                <View style={[styles.miniCard, { backgroundColor: '#E2D8F7' }]}>
                  <Text style={[styles.miniVal, { color: '#7B5EA7', fontSize: ms(14) }]}>Typical</Text>
                  <Text style={styles.miniLab}>{t('home.status')}</Text>
                </View>
              </View>

              {/* Ad-Hoc Redirect to Moods Logging */}
              {/* <TouchableOpacity
                style={[styles.healthLogShortcut, { backgroundColor: '#F6E1EC', marginBottom: ms(20) }]}
                onPress={() => navigation.navigate('Moods')}
                activeOpacity={0.8}
              >
                <View style={styles.healthLogShortcutContent}>
                  <View>
                    <Text style={[styles.healthLogTitle, { color: '#9B4D7D' }]}>{t('home.log_moods', 'Log Mood & Symptoms')}</Text>
                    <Text style={[styles.healthLogSubtitle, { color: '#B36B95' }]}>Track your daily health data</Text>
                  </View>
                  <View style={[styles.healthLogArrowBtn, { backgroundColor: '#FFF' }]}>
                    <Text style={[styles.healthLogArrow, { color: '#9B4D7D' }]}>→</Text>
                  </View>
                </View>
              </TouchableOpacity> */}
            </>
          )}





          {/* Phase-Based Health Tip */}
          <View style={styles.quoteSection}>
            <Text style={styles.sectionHeading}>{phase} Phase Tip</Text>
            <View style={styles.quoteCard}>
              <Text style={styles.quoteText}>{getPhaseTip()}</Text>
              <View style={styles.quoteFooter}>
                <AnimatedSparkle size={14} color="#7B5EA7" />
              </View>
            </View>
          </View>

          <View style={styles.footerPrivacy}>
            <Text style={styles.privacyTxt}>🔒 {t('home.privacy_banner')}</Text>
          </View>

        </Animated.View>
      </ScrollView>

      {isBirthday && <ConfettiBlast />}

      <Modal
        visible={showBirthdayModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowBirthdayModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.birthdayCard}>
            <View style={styles.celebrationIcons}>
              <AnimatedSparkle size={40} color="#FFD740" />
              <Text style={styles.emoji}>🎂</Text>
              <AnimatedSparkle size={40} color="#FFD740" />
            </View>
            <Text style={styles.birthdayTitle}>Happy Birthday!</Text>
            <Text style={styles.birthdaySubtitle}>
              You are amazing, strong, and beautiful. Wishing you a day full of joy and health. ✨
            </Text>
            <TouchableOpacity
              style={styles.closeCelebrateButton}
              onPress={async () => {
                const today = new Date();
                await storage.setBirthdayCelebratedYear(today.getFullYear().toString());
                setShowBirthdayModal(false);
                setIsBirthday(false);
                setShowBirthdayWish(true);
              }}
            >
              <Text style={styles.closeCelebrateButtonText}>Let's Celebrate! 🌸</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView >
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8ECF5',
  },
  content: {
    padding: ms(20),
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8ECF5',
  },
  loadingText: {
    marginTop: ms(15),
    fontSize: ms(16),
    color: '#666',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(30),
  },
  errorText: {
    fontSize: ms(16),
    color: '#9B4D7D',
    textAlign: 'center',
    marginBottom: ms(10),
    lineHeight: ms(24),
  },
  errorSubText: {
    fontSize: ms(13),
    color: '#888',
    textAlign: 'center',
    marginBottom: ms(20),
    lineHeight: ms(20),
  },
  retryButton: {
    backgroundColor: '#7B5EA7',
    paddingHorizontal: ms(30),
    paddingVertical: ms(12),
    borderRadius: ms(20),
  },
  retryButtonText: {
    color: '#FFF',
    fontSize: ms(16),
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(30),
  },
  headerTitle: {
    fontSize: ms(26),
    fontWeight: '800',
    color: '#000',
    fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif-medium',
  },
  headerSubtitle: {
    fontSize: ms(15),
    color: '#666',
    marginTop: ms(2),
  },
  profileButton: {
    width: ms(45),
    height: ms(45),
    borderRadius: ms(22.5),
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
    borderWidth: ms(2),
    borderColor: '#FFF',
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  profileImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#7B5EA7', // Match the project theme
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitials: {
    color: '#FFF',
    fontSize: ms(18),
    fontWeight: '700',
  },
  mainDashCard: {
    backgroundColor: '#FFF',
    borderRadius: ms(30),
    padding: ms(24),
    width: '100%',
    alignItems: 'center',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: ms(10) },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: ms(20),
  },
  arcContainer: {
    width: ARC_SIZE,
    height: ARC_SIZE / 1.8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: ms(10),
  },
  svg: {
    position: 'absolute',
    top: 0,
  },
  centerContent: {
    alignItems: 'center',
    marginTop: ms(20),
  },
  dayValue: {
    fontSize: ms(56),
    fontWeight: '900',
    color: '#7B5EA7',
  },
  dayLabel: {
    fontSize: ms(14),
    color: '#999',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginTop: -5,
  },
  dashInfo: {
    width: '100%',
    alignItems: 'center',
    marginTop: ms(20),
  },
  dashStatusBox: {
    alignItems: 'center',
    marginBottom: ms(15),
  },
  statusMain: {
    fontSize: ms(20),
    fontWeight: '800',
    color: '#333',
  },
  statusSub: {
    fontSize: ms(14),
    color: '#666',
    marginTop: ms(2),
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: ms(30),
  },
  miniCard: {
    flex: 1,
    marginHorizontal: ms(3),
    paddingVertical: ms(12),
    paddingHorizontal: ms(6),
    borderRadius: ms(16),
    alignItems: 'center',
  },
  miniVal: {
    fontSize: ms(16),
    fontWeight: '800',
    color: '#333',
    marginBottom: ms(4),
    textAlign: 'center',
  },
  miniLab: {
    fontSize: ms(9),
    color: '#888',
    fontWeight: '700',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  quoteSection: {
    marginBottom: ms(30),
  },
  sectionHeading: {
    fontSize: ms(18),
    fontWeight: '800',
    color: '#333',
    marginBottom: ms(15),
    marginLeft: ms(5),
  },
  quoteCard: {
    backgroundColor: '#F3EDF9',
    padding: ms(20),
    borderRadius: ms(25),
    borderLeftWidth: 5,
    borderLeftColor: '#7B5EA7',
  },
  quoteText: {
    fontSize: ms(16),
    color: '#555',
    lineHeight: ms(24),
    fontStyle: 'italic',
  },
  quoteFooter: {
    alignItems: 'flex-end',
    marginTop: ms(10),
  },
  fertilityBadge: {
    alignItems: 'center',
    marginBottom: ms(15),
  },
  fertilityText: {
    fontSize: ms(14),
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  alertBanner: {
    backgroundColor: '#FFF3E0',
    padding: ms(14),
    borderRadius: ms(15),
    marginBottom: ms(15),
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  alertText: {
    fontSize: ms(13),
    color: '#E65100',
    lineHeight: ms(18),
    fontWeight: '600',
  },

  flowLogSection: {
    marginBottom: ms(25),
  },
  flowLogBtn: {
    backgroundColor: '#F6E1EC',
    padding: ms(16),
    borderRadius: ms(20),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8C8DA',
  },
  flowLogBtnText: {
    fontSize: ms(15),
    fontWeight: '700',
    color: '#9B4D7D',
  },
  flowPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flowOption: {
    flex: 1,
    marginHorizontal: ms(3),
    padding: ms(12),
    borderRadius: ms(15),
    backgroundColor: '#F6E1EC',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8C8DA',
  },
  flowOptionEmoji: {
    fontSize: ms(16),
    marginBottom: ms(4),
  },
  flowOptionLabel: {
    fontSize: ms(10),
    fontWeight: '700',
    color: '#9B4D7D',
  },
  footerPrivacy: {
    alignItems: 'center',
    paddingVertical: ms(20),
    opacity: 0.5,
  },
  privacyTxt: {
    fontSize: ms(12),
    color: '#999',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  birthdayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(30),
    padding: ms(30),
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: ms(10) },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  celebrationIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ms(20),
  },
  emoji: {
    fontSize: ms(60),
    marginHorizontal: ms(15),
  },
  birthdayTitle: {
    fontSize: ms(28),
    fontWeight: '900',
    color: '#7B5EA7',
    marginBottom: ms(15),
    textAlign: 'center',
  },
  birthdaySubtitle: {
    fontSize: ms(16),
    color: '#8B7BAD',
    textAlign: 'center',
    lineHeight: ms(24),
    marginBottom: ms(30),
    fontWeight: '600',
  },
  closeCelebrateButton: {
    backgroundColor: '#7B5EA7',
    paddingVertical: ms(18),
    paddingHorizontal: ms(40),
    borderRadius: ms(30),
    width: '100%',
    alignItems: 'center',
  },
  closeCelebrateButtonText: {
    color: '#FFF',
    fontSize: ms(16),
    fontWeight: '800',
  },
  birthdayWishBanner: {
    backgroundColor: '#F3EDF9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ms(12),
    borderRadius: ms(20),
    marginBottom: ms(25),
    borderWidth: 1,
    borderColor: '#FFE0E0',
    elevation: 3,
    shadowColor: '#FFD740',
    shadowOffset: { width: 0, height: ms(4) },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  birthdayWishText: {
    fontSize: ms(15),
    fontWeight: '800',
    color: '#7B5EA7',
    marginHorizontal: ms(10),
  },

  // ===== Start Tracking Card =====
  startTrackingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(28),
    padding: ms(30),
    marginBottom: ms(20),
    alignItems: 'center',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: ms(8) },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  startTrackingContent: {
    alignItems: 'center',
  },
  startTrackingIconWrap: {
    width: ms(80),
    height: ms(80),
    borderRadius: ms(40),
    backgroundColor: '#F3EDF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: ms(20),
  },
  startTrackingEmoji: {
    fontSize: ms(36),
  },
  startTrackingTitle: {
    fontSize: ms(22),
    fontWeight: '900',
    color: '#5E3F8A',
    marginBottom: ms(10),
    textAlign: 'center',
  },
  startTrackingSubtitle: {
    fontSize: ms(14),
    color: '#8B7BAD',
    textAlign: 'center',
    lineHeight: ms(22),
    marginBottom: ms(20),
    paddingHorizontal: ms(10),
    fontWeight: '500',
  },
  startTrackingBtn: {
    backgroundColor: '#7B5EA7',
    paddingVertical: ms(16),
    paddingHorizontal: ms(40),
    borderRadius: ms(25),
  },
  startTrackingBtnText: {
    color: '#FFFFFF',
    fontSize: ms(16),
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // ===== Countdown Card =====
  countdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(28),
    padding: ms(24),
    marginBottom: ms(20),
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: ms(8) },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  countdownCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: ms(10),
  },
  countdownCardTitle: {
    fontSize: ms(14),
    fontWeight: '800',
    color: '#5E3F8A',
    letterSpacing: 1,
  },
  ringToggleBtn: {
    backgroundColor: '#F3EDF9',
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    borderWidth: 1,
    borderColor: '#E2D8F7',
    flexDirection: 'row',
    alignItems: 'center',
  },
  ringToggleIcon: {
    fontSize: ms(11),
    fontWeight: '800',
    color: '#7B5EA7',
    letterSpacing: 0.5,
  },
  countdownArcWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: ms(10),
  },
  countdownCenter: {
    position: 'absolute',
    alignItems: 'center',
    bottom: 0,
  },
  countdownCenterSolid: {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  countdownLabel: {
    fontSize: ms(13),
    fontWeight: '600',
    color: '#8B7BAD',
    marginBottom: ms(4),
  },
  countdownValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  countdownValue: {
    fontSize: ms(48),
    fontWeight: '900',
    color: '#5E3F8A',
  },
  countdownUnit: {
    fontSize: ms(22),
    fontWeight: '700',
    color: '#8B7BAD',
    marginBottom: ms(8),
    marginLeft: ms(2),
  },
  phaseBadge: {
    backgroundColor: '#F3EDF9',
    paddingHorizontal: ms(14),
    paddingVertical: ms(5),
    borderRadius: ms(12),
    marginTop: ms(6),
  },
  phaseText: {
    fontSize: ms(11),
    fontWeight: '800',
    color: '#7B5EA7',
    letterSpacing: 1,
  },

  // ===== Health Log Shortcut =====
  healthLogShortcut: {
    marginTop: ms(25),
    backgroundColor: '#FFF',
    borderRadius: ms(20),
    padding: ms(16),
    width: '100%',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3EDF9',
  },
  healthLogShortcutContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  healthLogTitle: {
    fontSize: ms(16),
    fontWeight: '800',
    color: '#333',
    marginBottom: ms(4),
  },
  healthLogSubtitle: {
    fontSize: ms(12),
    color: '#8B7BAD',
    fontWeight: '600',
  },
  healthLogArrowBtn: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#E2D8F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  healthLogArrow: {
    fontSize: ms(18),
    color: '#7B5EA7',
    fontWeight: '900',
  },

  // ===== Charts Section =====
  chartsSection: {
    marginBottom: ms(20),
  },
  chartToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3EDF9',
    borderRadius: ms(16),
    padding: ms(4),
    marginBottom: ms(15),
  },
  chartToggleBtn: {
    flex: 1,
    paddingVertical: ms(12),
    borderRadius: ms(14),
    alignItems: 'center',
  },
  chartToggleBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },
  chartToggleText: {
    fontSize: ms(14),
    fontWeight: '700',
    color: '#8B7BAD',
  },
  chartToggleTextActive: {
    color: '#7B5EA7',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: ms(24),
    padding: ms(20),
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: ms(4) },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E2D8F7',
  },
  chartTitle: {
    fontSize: ms(16),
    fontWeight: '800',
    color: '#5E3F8A',
    marginBottom: ms(15),
  },
  moodChartContainer: {
    position: 'relative',
  },
  moodLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: ms(5),
    marginTop: ms(8),
  },
  moodDayLabel: {
    fontSize: ms(11),
    fontWeight: '700',
    color: '#8B7BAD',
  },
  moodLevelLabels: {
    position: 'absolute',
    right: -5,
    top: ms(10),
    height: ms(120),
    justifyContent: 'space-between',
  },
  moodLevelText: {
    fontSize: ms(9),
    fontWeight: '700',
    color: '#C4B0E0',
    textAlign: 'right',
  },
  donutChartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: ms(10),
    flexWrap: 'wrap',
  },
  donutLegend: {
    justifyContent: 'center',
    marginLeft: ms(15),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ms(10),
  },
  legendDot: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    marginRight: ms(8),
  },
  legendText: {
    fontSize: ms(13),
    fontWeight: '700',
    color: '#5E3F8A',
  },
});


export default HomeScreen;
