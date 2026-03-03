import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions, PixelRatio } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const _scale = width / guidelineBaseWidth;
const ms = (size: number, factor = 0.5) => Math.round(PixelRatio.roundToNearestPixel(size + (_scale * size - size) * factor));

const CARD_WIDTH = width - ms(40);
const ARC_SIZE = Math.min(CARD_WIDTH * 0.58, 220);
const STROKE_WIDTH = ms(14);
const RADIUS = (ARC_SIZE - STROKE_WIDTH) / 2;
const FULL_CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type RingViewProps = {
    stateType: 'IN_PERIOD' | 'CYCLE_RUNNING' | 'NO_DATA';
    progress: number;
    currentPeriodDay?: number;
    periodLength?: number;
    cycleDay?: number;
    cycleLength?: number;
    daysUntilNextPeriod?: number;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const RingView: React.FC<RingViewProps> = ({
    stateType,
    progress,
    currentPeriodDay = 1,
    periodLength = 5,
    cycleDay = 1,
    cycleLength = 28,
    daysUntilNextPeriod = 0
}) => {
    const animatedProgress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const safeProgress = Math.max(0, Math.min(1, isNaN(progress) ? 0 : progress));
        Animated.timing(animatedProgress, {
            toValue: safeProgress,
            duration: 1000,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [progress, stateType]);

    const strokeDashoffsetSolid = animatedProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [FULL_CIRCUMFERENCE, 0],
        extrapolate: 'clamp',
    });

    if (stateType === 'NO_DATA') {
        return (
            <View style={[styles.container, { height: ARC_SIZE }]}>
                <Svg width={ARC_SIZE} height={ARC_SIZE}>
                    <Circle
                        cx={ARC_SIZE / 2} cy={ARC_SIZE / 2} r={RADIUS}
                        stroke="#CCC" strokeWidth={STROKE_WIDTH} fill="none"
                    />
                </Svg>
                <View style={styles.centerTextContainer}>
                    <Text style={[styles.subText, { color: '#888' }]}>Start Tracking</Text>
                </View>
            </View>
        );
    }

    // Dynamic colors & intensities based on progress percent
    const progressPercent = progress * 100;
    let textColor = '#B33D62';

    if (stateType === 'IN_PERIOD') {
        textColor = progressPercent > 75 ? '#B33D62' : progressPercent > 25 ? '#D4507A' : '#E886A3';
        return (
            <View style={[styles.container, { height: ARC_SIZE }]}>
                <Svg width={ARC_SIZE} height={ARC_SIZE}>
                    {/* Base Track */}
                    <Circle cx={ARC_SIZE / 2} cy={ARC_SIZE / 2} r={RADIUS} stroke="#E2D8F7" strokeWidth={STROKE_WIDTH} fill="none" />

                    {/* Completed Period Segment */}
                    <AnimatedCircle
                        cx={ARC_SIZE / 2} cy={ARC_SIZE / 2} r={RADIUS}
                        stroke="#D4507A" strokeWidth={STROKE_WIDTH} fill="none"
                        strokeDasharray={`${FULL_CIRCUMFERENCE} ${FULL_CIRCUMFERENCE}`}
                        strokeDashoffset={strokeDashoffsetSolid}
                        strokeLinecap="round"
                        transform={`rotate(-90, ${ARC_SIZE / 2}, ${ARC_SIZE / 2})`}
                    />
                </Svg>
                <View style={[styles.centerTextContainer, { justifyContent: 'center' }]}>
                    <Text style={[styles.hugeText, { color: textColor }]}>Day {currentPeriodDay}</Text>
                    <Text style={[styles.smallSub, { color: textColor, opacity: 0.8 }]}>of {periodLength}</Text>
                    <View style={[styles.phaseBadge, { borderColor: textColor }]}>
                        <Text style={[styles.phaseBadgeText, { color: textColor }]}>PERIOD</Text>
                    </View>
                </View>
            </View>
        );
    }

    // CYCLE_RUNNING state
    textColor = progressPercent > 75 ? '#5D4481' : progressPercent > 25 ? '#7B5EA7' : '#9B7FCF';
    return (
        <View style={[styles.container, { height: ARC_SIZE }]}>
            <Svg width={ARC_SIZE} height={ARC_SIZE}>
                {/* Base Track - Dark Purple (Remaining Days) */}
                <Circle cx={ARC_SIZE / 2} cy={ARC_SIZE / 2} r={RADIUS} stroke="#4B316A" strokeWidth={STROKE_WIDTH} fill="none" opacity={0.15} />

                {/* Active Track - Light Purple (Completed Days) */}
                <AnimatedCircle
                    cx={ARC_SIZE / 2} cy={ARC_SIZE / 2} r={RADIUS}
                    stroke="#9B7FCF" strokeWidth={STROKE_WIDTH} fill="none"
                    strokeDasharray={`${FULL_CIRCUMFERENCE} ${FULL_CIRCUMFERENCE}`}
                    strokeDashoffset={strokeDashoffsetSolid}
                    strokeLinecap="round"
                    transform={`rotate(-90, ${ARC_SIZE / 2}, ${ARC_SIZE / 2})`}
                />
            </Svg>
            <View style={[styles.centerTextContainer, { justifyContent: 'center' }]}>
                <Text style={[styles.hugeText, { color: textColor, fontSize: ms(36) }]}>{cycleDay} / {cycleLength}</Text>
                <Text style={[styles.smallSub, { color: textColor, opacity: 0.8 }]}>Cycle Progress</Text>
                <Text style={[styles.smallSub, { color: textColor, marginTop: ms(8), fontWeight: '700' }]}>Next in {daysUntilNextPeriod} days</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        marginTop: ms(10),
    },
    centerTextContainer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    titleText: {
        fontSize: ms(18),
        fontWeight: '800',
        marginBottom: ms(4),
    },
    subText: {
        fontSize: ms(16),
        fontWeight: '700',
    },
    hugeText: {
        fontSize: ms(44),
        fontWeight: '900',
        letterSpacing: -1,
    },
    smallSub: {
        fontSize: ms(14),
        fontWeight: '600',
    },
    phaseBadge: {
        marginTop: ms(12),
        paddingHorizontal: ms(12),
        paddingVertical: ms(4),
        borderRadius: ms(12),
        borderWidth: 1.5,
        backgroundColor: 'rgba(255,255,255,0.5)',
    },
    phaseBadgeText: {
        fontSize: ms(11),
        fontWeight: '800',
        textTransform: 'uppercase',
    },
});
