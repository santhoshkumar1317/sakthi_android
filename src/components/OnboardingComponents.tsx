import React from 'react';
import { View, Text, StyleSheet, Dimensions, Platform, TouchableOpacity } from 'react-native';
import Svg, { Circle, Path, G, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { AnimatedSparkle, AnimatedFloatingStars, AnimatedBloodDroplet } from './MenstruationIcons';

const { width } = Dimensions.get('window');

// --- New Layered Visual Components ---
const FloatingGlow = ({ color, size, top, left, bottom, right, opacity = 0.2 }: any) => (
  <View
    style={[
      styles.glowCircle,
      {
        backgroundColor: color,
        width: size,
        height: size,
        borderRadius: size / 2,
        opacity,
        position: 'absolute',
        top, left, bottom, right
      }
    ]}
  />
);

// --- Screen 1: Your Safe Sanctuary ---
export const ConnectingDotsSlide = () => {
  return (
    <View style={styles.slideCentered}>
      <FloatingGlow color="#E2D8F7" size={400} top={-150} right={-100} opacity={0.3} />
      <FloatingGlow color="#7B5EA7" size={200} bottom={100} left={-50} opacity={0.1} />

      <View style={styles.layeredContent}>
        <View style={styles.badgeLabel}>
          <Text style={styles.badgeText}>PRIVACY FIRST</Text>
        </View>
        <Text style={styles.hugeTitle}>SAFE</Text>
        <Text style={styles.descriptionText}>Your sanctuary for health data. Encrypted, private, and yours alone.</Text>
      </View>

      <View style={styles.centerVisual}>
        <Svg height="280" width="280" viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#7B5EA7" stopOpacity="0.8" />
              <Stop offset="1" stopColor="#9B7FCF" stopOpacity="0.4" />
            </LinearGradient>
          </Defs>
          {/* Abstract Sanctuary Shapes */}
          <Path d="M100 20 L160 50 V110 C160 150 100 180 100 180 C100 180 40 150 40 110 V50 L100 20" fill="url(#shieldGrad)" />
          <Circle cx="100" cy="95" r="40" stroke="white" strokeWidth="2" strokeDasharray="5,5" fill="none" />
          <Path d="M85 95 L95 105 L115 85" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
        <View style={{ position: 'absolute', top: 20, right: 20 }}>
          <AnimatedSparkle size={30} color="#E2D8F7" />
        </View>
      </View>
    </View>
  );
};

// --- Screen 2: Intelligent Decoding ---
export const BeyondBleedingSlide = () => {
  return (
    <View style={styles.slideCentered}>
      <FloatingGlow color="#E2D8F7" size={500} top={0} left={-200} opacity={0.4} />

      <View style={styles.layeredContent}>
        <View style={[styles.badgeLabel, { backgroundColor: '#7B5EA7' }]}>
          <Text style={[styles.badgeText, { color: 'white' }]}>AI POWERED</Text>
        </View>
        <Text style={styles.hugeTitle}>SMART</Text>
        <Text style={styles.descriptionText}>Decidedly intelligent patterns. Our AI learns your rhythm to empower your days.</Text>
      </View>

      <View style={styles.centerVisual}>
        <Svg height="300" width="300" viewBox="0 0 200 200">
          <G opacity="0.6">
            <Path d="M40 100 Q70 40 100 100 T160 100" stroke="#7B5EA7" strokeWidth="2" fill="none" />
            <Path d="M40 120 Q70 60 100 120 T160 120" stroke="#9B7FCF" strokeWidth="2" fill="none" />
            <Path d="M40 80 Q70 20 100 80 T160 80" stroke="#E2D8F7" strokeWidth="2" fill="none" />
          </G>
          <Circle cx="70" cy="100" r="6" fill="#7B5EA7" />
          <Circle cx="100" cy="110" r="8" fill="#9B7FCF" />
          <Circle cx="130" cy="90" r="6" fill="#E2D8F7" />
          <Path d="M70 100 L100 110 L130 90" stroke="#7B5EA7" strokeWidth="1" strokeDasharray="4,2" />
        </Svg>
      </View>
    </View>
  );
};

// --- Screen 3: Harmony Sync ---
export const HarmonySyncSlide = () => {
  return (
    <View style={styles.slideCentered}>
      <FloatingGlow color="#FF8A80" size={300} top={20} right={-50} opacity={0.15} />

      <View style={styles.layeredContent}>
        <View style={[styles.badgeLabel, { backgroundColor: '#FF8A8020' }]}>
          <Text style={[styles.badgeText, { color: '#FF5252' }]}>HARMONY SYNC</Text>
        </View>
        <Text style={styles.hugeTitle}>BALANCED</Text>
        <Text style={styles.descriptionText}>Sync your soul with your body. We map your mood shifts to your cycle for total clarity.</Text>
      </View>

      <View style={styles.centerVisual}>
        <Svg height="260" width="260" viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id="heartGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FF5252" stopOpacity="0.8" />
              <Stop offset="1" stopColor="#FF8A80" stopOpacity="0.4" />
            </LinearGradient>
          </Defs>
          <Path d="M100 170 C100 170 20 120 20 70 C20 40 45 20 70 20 C85 20 95 30 100 40 C105 30 115 20 130 20 C155 20 180 40 180 70 C180 120 100 170 100 170" fill="url(#heartGrad)" />
          <Circle cx="100" cy="90" r="50" stroke="white" strokeWidth="1" strokeDasharray="3,3" fill="none" />
          <Path d="M70 90 Q100 60 130 90 T190 90" stroke="white" strokeWidth="2" fill="none" opacity="0.5" />
        </Svg>
        <View style={[styles.glassCardSmall, { bottom: 0 }]}>
          <Text style={styles.sosText}>MOOD MAPPING ACTIVE</Text>
          <View style={[styles.pulseInnerSmall, { backgroundColor: '#FF5252' }]} />
        </View>
      </View>
    </View>
  );
};

// --- Screen 4: Wisdom Pulse ---
export const KnowledgePulseSlide = () => {
  return (
    <View style={styles.slideCentered}>
      <FloatingGlow color="#C4B0E0" size={400} bottom={-100} left={-100} opacity={0.2} />

      <View style={styles.layeredContent}>
        <View style={styles.badgeLabel}>
          <Text style={styles.badgeText}>WISDOM PULSE</Text>
        </View>
        <Text style={styles.hugeTitle}>INSIGHTS</Text>
        <Text style={styles.descriptionText}>Tailored wisdom for your journey. Daily tips curated precisely for your current phase.</Text>
      </View>

      <View style={styles.centerVisual}>
        <View style={styles.insightGlobe}>
          <Svg height="200" width="200" viewBox="0 0 100 100">
            <Circle cx="50" cy="50" r="45" fill="rgba(123, 94, 167, 0.03)" stroke="#7B5EA7" strokeWidth="0.5" />
            <Path d="M30 50 L45 65 L75 35" stroke="#7B5EA7" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
          <View style={styles.floatingTag}>
            <Text style={styles.tagText}>98% ACCURACY</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// --- Screen 5: Empowered Daily ---
export const DataInsightsSlide = () => {
  return (
    <View style={styles.slideCentered}>
      <FloatingGlow color="#E2D8F7" size={300} bottom={-50} right={-50} opacity={0.3} />

      <View style={styles.layeredContent}>
        <View style={styles.badgeLabel}>
          <Text style={styles.badgeText}>CORE SPIRIT</Text>
        </View>
        <Text style={styles.hugeTitle}>POWER</Text>
        <Text style={styles.descriptionText}>Every phase is an opportunity. From daily rituals to life-saving SOS features.</Text>
      </View>

      <View style={styles.centerVisual}>
        <View style={styles.emblemContainer}>
          <View style={styles.emblemOuter}>
            <AnimatedBloodDroplet size={140} color="#7B5EA7" />
          </View>
        </View>
        <View style={styles.glassCardSmall}>
          <Text style={styles.sosText}>SOS FEATURE READY</Text>
          <View style={styles.pulseInnerSmall} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  slideCentered: {
    width: width,
    height: '100%',
    backgroundColor: '#F8ECF5',
    alignItems: 'center',
    paddingTop: 100,
    overflow: 'hidden',
  },
  glowCircle: {
    position: 'absolute',
  },
  layeredContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 10,
  },
  badgeLabel: {
    backgroundColor: '#E2D8F7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 15,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#7B5EA7',
    letterSpacing: 2,
  },
  hugeTitle: {
    fontSize: 72,
    fontWeight: '900',
    color: '#333',
    letterSpacing: -4,
    lineHeight: 72,
  },
  descriptionText: {
    fontSize: 16,
    color: '#8B7BAD',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 20,
    fontWeight: '500',
  },
  centerVisual: {
    marginTop: 40,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  emblemContainer: {
    padding: 20,
    borderRadius: 100,
    backgroundColor: 'rgba(123, 94, 167, 0.05)',
  },
  insightGlobe: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  floatingTag: {
    position: 'absolute',
    top: 0,
    right: -20,
    backgroundColor: '#7B5EA7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  tagText: {
    color: 'white',
    fontSize: 9,
    fontWeight: '900',
  },
  emblemOuter: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: 'rgba(123, 94, 167, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  glassCardSmall: {
    position: 'absolute',
    bottom: -10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2D8F7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  sosText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7B5EA7',
    marginRight: 8,
  },
  pulseInnerSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF3B66',
  }
});
