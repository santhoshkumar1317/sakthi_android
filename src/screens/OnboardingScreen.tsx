import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { storage } from '../utils/api';
import { ConnectingDotsSlide, BeyondBleedingSlide, HarmonySyncSlide, KnowledgePulseSlide, DataInsightsSlide } from '../components/OnboardingComponents';

const { width } = Dimensions.get('window');

interface OnboardingScreenProps {
  navigation: any;
}

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ navigation }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef<ScrollView>(null);

  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false }
  );

  const onMomentumScrollEnd = (event: any) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffset / width);
    setCurrentIndex(index);
  };

  const handleGetStarted = async () => {
    await storage.setOnboardingComplete();
    navigation.replace('Login');
  };

  const slides = [
    <ConnectingDotsSlide key="1" />,
    <BeyondBleedingSlide key="2" />,
    <HarmonySyncSlide key="3" />,
    <KnowledgePulseSlide key="4" />,
    <DataInsightsSlide key="5" />,
  ];

  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Paging indicator at the top - moved higher */}
      <View style={styles.topIndicatorContainer}>
        {slides.map((_, index) => (
          <View
            key={index}
            style={[
              styles.topIndicator,
              {
                backgroundColor: index === currentIndex ? '#7B5EA7' : '#E2D8F7',
                width: index === currentIndex ? 45 : 8,
                borderRadius: 5,
                height: 8,
                marginHorizontal: 3,
                opacity: index === currentIndex ? 1 : 0.6,
              },
            ]}
          />
        ))}
      </View>

      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
      >
        {slides}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginText}>I have an account</Text>
        </TouchableOpacity>

        {isLastSlide && (
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleGetStarted}
            activeOpacity={0.8}
          >
            <Text style={styles.createButtonText}>Create account</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8ECF5',
  },
  topIndicatorContainer: {
    flexDirection: 'row',
    justifyContent: 'center', // Back to center for Harmony layout
    paddingVertical: 10,
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  topIndicator: {
    height: 10,
    marginHorizontal: 4,
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  footer: {
    paddingHorizontal: 30,
    paddingBottom: 40,
    alignItems: 'center',
    backgroundColor: 'transparent',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    minHeight: 120, // Ensure space for one or two elements
    justifyContent: 'flex-end',
  },
  loginText: {
    fontSize: 17,
    color: '#7B5EA7',
    fontWeight: '800',
    marginBottom: 25,
    textDecorationLine: 'underline',
  },
  createButton: {
    backgroundColor: '#7B5EA7',
    width: '100%',
    paddingVertical: 22, // Slightly larger
    borderRadius: 50,
    alignItems: 'center',
    shadowColor: '#7B5EA7',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 10,
  },
  createButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});

export default OnboardingScreen;
