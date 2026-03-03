import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import Svg, { Rect, Circle, Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const CONFETTI_COUNT = 40;
const COLORS = ['#FF4081', '#7B5EA7', '#FFD740', '#4CAF50', '#03A9F4', '#FF5722'];

const ConfettiPiece = ({ index }: { index: number }) => {
  const fallAnim = useRef(new Animated.Value(-100)).current;
  const currentHorizontal = useRef(Math.random() * width);
  const horizontalAnim = useRef(new Animated.Value(currentHorizontal.current)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Staggered start
    const delay = Math.random() * 3000;
    
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(fallAnim, {
            toValue: height + 100,
            duration: 3000 + Math.random() * 2000,
            useNativeDriver: true,
          }),
          Animated.timing(rotateAnim, {
            toValue: 1,
            duration: 1000 + Math.random() * 1000,
            useNativeDriver: true,
          }),
          Animated.timing(horizontalAnim, {
            toValue: currentHorizontal.current + (Math.random() * 40 - 20),
            duration: 1000,
            useNativeDriver: true,
          })
        ]),
      ])
    ).start();
  }, []);

  const color = COLORS[index % COLORS.length];
  const size = 10 + Math.random() * 10;
  
  const rotateY = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          transform: [
            { translateY: fallAnim },
            { translateX: horizontalAnim },
            { rotateY },
            { rotate: `${Math.random() * 360}deg` },
          ],
        },
      ]}
    >
      <Svg height={size} width={size} viewBox="0 0 20 20">
        {index % 3 === 0 ? (
          <Rect x="2" y="2" width="16" height="16" fill={color} />
        ) : index % 3 === 1 ? (
          <Circle cx="10" cy="10" r="8" fill={color} />
        ) : (
          <Path d="M2 10 L18 10 L10 2 Z" fill={color} />
        )}
      </Svg>
    </Animated.View>
  );
};

export const ConfettiBlast = () => {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {[...Array(CONFETTI_COUNT)].map((_, i) => (
        <ConfettiPiece key={i} index={i} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  piece: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
