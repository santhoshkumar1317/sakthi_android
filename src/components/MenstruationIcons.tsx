import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';

export const AnimatedBloodDroplet = ({ size = 100, color = "#FF4D4D" }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
      <Svg height={size} width={size} viewBox="0 0 100 100">
        <Path
          d="M50 5 C50 5 20 45 20 65 C20 81.5 33.5 95 50 95 C66.5 95 80 81.5 80 65 C80 45 50 5 50 5Z"
          fill={color}
        />
        <G transform="translate(30, 55)">
          <Circle cx="10" cy="10" r="2" fill="white" />
          <Circle cx="30" cy="10" r="2" fill="white" />
          <Path
            d="M5 20 Q20 35 35 20"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            fill="transparent"
          />
        </G>
      </Svg>
    </Animated.View>
  );
};

export const AnimatedHappyFace = ({ size = 100, color = "#FFB6C1" }) => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -10,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
      <Svg height={size} width={size} viewBox="0 0 100 100">
        <Circle cx="50" cy="50" r="45" fill={color} />
        <Circle cx="35" cy="40" r="5" fill="#333" />
        <Circle cx="65" cy="40" r="5" fill="#333" />
        <Path
          d="M30 65 Q50 85 70 65"
          stroke="#333"
          strokeWidth="5"
          strokeLinecap="round"
          fill="transparent"
        />
      </Svg>
    </Animated.View>
  );
};

export const BloodDroplet = ({ size = 100, color = "#FF4D4D" }) => (
  <Svg height={size} width={size} viewBox="0 0 100 100">
    <Path
      d="M50 5 C50 5 20 45 20 65 C20 81.5 33.5 95 50 95 C66.5 95 80 81.5 80 65 C80 45 50 5 50 5Z"
      fill={color}
    />
    <G transform="translate(30, 55)">
      {/* Smiling Face */}
      <Circle cx="10" cy="10" r="2" fill="white" />
      <Circle cx="30" cy="10" r="2" fill="white" />
      <Path
        d="M5 20 Q20 35 35 20"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        fill="transparent"
      />
    </G>
  </Svg>
);

export const HappyFace = ({ size = 100, color = "#FFB6C1" }) => (
  <Svg height={size} width={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="45" fill={color} />
    <Circle cx="35" cy="40" r="5" fill="#333" />
    <Circle cx="65" cy="40" r="5" fill="#333" />
    <Path
      d="M30 65 Q50 85 70 65"
      stroke="#333"
      strokeWidth="5"
      strokeLinecap="round"
      fill="transparent"
    />
  </Svg>
);

export const BellIcon = ({ size = 24, color = "#FF1493" }) => (
  <Svg height={size} width={size} viewBox="0 0 24 24">
    <Path
      d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V10a6 6 0 0 0-12 0v6l-2 2v1h16v-1l-2-2z"
      fill={color}
    />
  </Svg>
);

export const AnimatedHeartIcon = ({ size = 60, color = "#FF69B4" }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.2,
          duration: 800,
          easing: Easing.bezier(0.42, 0, 0.58, 1),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.bezier(0.42, 0, 0.58, 1),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Svg height={size} width={size} viewBox="0 0 24 24">
        <Path
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill={color}
        />
      </Svg>
    </Animated.View>
  );
};

export const AnimatedSparkle = ({ size = 20, color = "#FFD700", delay = 0 }) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.out(Easing.back(1.5)),
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 0,
            duration: 800,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={{ 
      width: size, 
      height: size, 
      opacity: opacityAnim,
      transform: [{ scale: scaleAnim }]
    }}>
      <Svg height={size} width={size} viewBox="0 0 24 24">
        <Path
          d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z"
          fill={color}
        />
      </Svg>
    </Animated.View>
  );
};

export const AnimatedFloatingStars = ({ size = 150 }) => {
  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <View style={{ position: 'absolute', top: '10%', left: '20%' }}>
        <AnimatedSparkle size={15} delay={0} />
      </View>
      <View style={{ position: 'absolute', top: '40%', left: '70%' }}>
        <AnimatedSparkle size={10} delay={500} />
      </View>
      <View style={{ position: 'absolute', top: '70%', left: '30%' }}>
        <AnimatedSparkle size={12} delay={1000} />
      </View>
      <View style={{ position: 'absolute', top: '20%', left: '80%' }}>
        <AnimatedSparkle size={8} delay={1500} />
      </View>
    </View>
  );
};
