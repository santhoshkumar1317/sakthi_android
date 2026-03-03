import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Dimensions, PixelRatio } from 'react-native';
import Svg, { Path, Circle, G } from 'react-native-svg';

const { width } = Dimensions.get('window');
const guidelineBaseWidth = 375;
const _scale = width / guidelineBaseWidth;
const ms = (size: number, factor = 0.5) => Math.round(PixelRatio.roundToNearestPixel(size + (_scale * size - size) * factor));

const CARD_WIDTH = width - ms(40);
const ARC_SIZE = Math.min(CARD_WIDTH * 0.58, 220);
const STROKE_WIDTH = ms(14);
const RADIUS = (ARC_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = Math.PI * RADIUS;

type ArcViewProps = {
    stateType: 'IN_PERIOD' | 'CYCLE_RUNNING' | 'NO_DATA';
    progress: number;
    currentPeriodDay?: number;
    periodLength?: number;
    cycleDay?: number;
    cycleLength?: number;
    daysUntilNextPeriod?: number;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const ArcView: React.FC<ArcViewProps> = ({
    stateType,
    progress,
    currentPeriodDay,
    periodLength,
    cycleDay,
    cycleLength,
    daysUntilNextPeriod
}) => {
    const animatedProgress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Animate smoothly to the destination progress whenever it changes
        // Cap progress at 1 for animation constraints
        const safeProgress = Math.max(0, Math.min(1, isNaN(progress) ? 0 : progress));

        Animated.timing(animatedProgress, {
            toValue: safeProgress,
            duration: 1000,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [progress, stateType]);

    const strokeDashoffset = animatedProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [CIRCUMFERENCE, 0],
        extrapolate: 'clamp',
    });

    // Dynamic values depending on state
    let strokeColor = '#CCC'; // NO_DATA
    let trackColor = '#EAEAEA';
    let textColor = '#888';
    let line1 = "Let's Start Tracking";
    let line2 = "Track your first period";
    let line3 = "";
    let phaseText = "NO DATA";

    // Dynamic Intensity based on progress percentage
    // 0–25% → Light shade, 26–75% → Medium shade, 76–100% → Deep shade
    const progressPercent = progress * 100;

    // NOTE: Based on exact requirement for Arc View
    if (stateType === 'IN_PERIOD') {
        // 0-25%: Light Pink, 26-75%: Pink, 76-100%: Deep Pink
        strokeColor = progressPercent > 75 ? '#B33D62' : progressPercent > 25 ? '#D4507A' : '#E886A3';
        trackColor = '#F6E1EC'; // Soft Pink
        textColor = '#B33D62'; // Deep Pink

        line1 = `You are on Day`;
        line2 = `${currentPeriodDay || 1} of period`;
        line3 = `${(periodLength || 1) - (currentPeriodDay || 1)} days remaining`;
        phaseText = "MENSTRUAL PHASE";
    } else if (stateType === 'CYCLE_RUNNING') {
        strokeColor = progressPercent > 75 ? '#5D4481' : progressPercent > 25 ? '#7B5EA7' : '#9B7FCF';
        trackColor = '#E2D8F7'; // Lavender
        textColor = '#5D4481'; // Purple

        line1 = `Cycle Day ${cycleDay || 1}`;
        line2 = `${cycleDay || 1} / ${cycleLength || 28} Days Completed`;
        line3 = `Next Period in ${daysUntilNextPeriod || 0} Days`;

        // Approximate phase text purely for aesthetics if cycle running
        const day = cycleDay || 1;
        const len = cycleLength || 28;
        const expectedOvulation = len - 14;

        if (day < expectedOvulation - 5) phaseText = "FOLLICULAR PHASE";
        else if (day >= expectedOvulation - 5 && day <= expectedOvulation + 1) phaseText = "OVULATION PHASE";
        else if (day > expectedOvulation + 1 && day <= len - 3) phaseText = "LUTEAL PHASE";
        else phaseText = "PMS PHASE";
    }

    // Handle NO_DATA rendering manually
    if (stateType === 'NO_DATA') {
        return (
            <View style={[styles.container, { height: ARC_SIZE }]}>
                <Svg width={ARC_SIZE} height={ARC_SIZE}>
                    <Path
                        d={`M ${STROKE_WIDTH / 2} ${ARC_SIZE / 2} A ${RADIUS} ${RADIUS} 0 0 1 ${ARC_SIZE - STROKE_WIDTH / 2} ${ARC_SIZE / 2}`}
                        stroke={strokeColor} strokeWidth={STROKE_WIDTH} fill="none" strokeLinecap="round"
                    />
                </Svg>
                <View style={styles.centerTextContainer}>
                    <Text style={[styles.titleText, { color: textColor }]}>{line1}</Text>
                    <Text style={[styles.subText, { color: textColor }]}>{line2}</Text>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.container, { height: ARC_SIZE }]}>
            <Svg width={ARC_SIZE} height={ARC_SIZE}>
                {/* Background track */}
                <Path
                    d={`M ${STROKE_WIDTH / 2} ${ARC_SIZE / 2} A ${RADIUS} ${RADIUS} 0 0 1 ${ARC_SIZE - STROKE_WIDTH / 2} ${ARC_SIZE / 2}`}
                    stroke={trackColor} strokeWidth={STROKE_WIDTH} fill="none" strokeLinecap="round"
                />
                {/* Animated Progress fill (rotates from bottom left) */}
                <AnimatedCircle
                    cx={ARC_SIZE / 2} cy={ARC_SIZE / 2} r={RADIUS}
                    stroke={strokeColor}
                    strokeWidth={STROKE_WIDTH} fill="none"
                    strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    transform={`rotate(-180, ${ARC_SIZE / 2}, ${ARC_SIZE / 2})`}
                />
            </Svg>

            <View style={styles.centerTextContainer}>
                {stateType === 'IN_PERIOD' ? (
                    <>
                        <Text style={[styles.smallLabel, { color: textColor, opacity: 0.8 }]}>{line1}</Text>
                        <View style={styles.hugeRowContainer}>
                            <Text style={[styles.hugeText, { color: textColor }]}>{currentPeriodDay || 1}</Text>
                            <Text style={[styles.hugeSub, { color: textColor }]}> of period</Text>
                        </View>
                        <Text style={[styles.smallSub, { color: textColor, opacity: 0.8 }]}>{line3}</Text>
                        <View style={[styles.phaseBadge, { borderColor: textColor }]}>
                            <Text style={[styles.phaseBadgeText, { color: textColor }]}>{phaseText}</Text>
                        </View>
                    </>
                ) : (
                    <>
                        <Text style={[styles.smallLabel, { color: textColor, opacity: 0.8 }]}>{line1}</Text>
                        <View style={styles.hugeRowContainer}>
                            <Text style={[styles.hugeText, { color: textColor }]}>{cycleDay || 1}</Text>
                            <Text style={[styles.hugeSub, { color: textColor }]}> / {cycleLength || 28}</Text>
                        </View>
                        <Text style={[styles.smallSub, { color: textColor, opacity: 0.8 }]}>{line2}</Text>
                        <Text style={[styles.smallSub, { color: textColor, marginTop: 4, fontWeight: '700' }]}>{line3}</Text>
                        <View style={[styles.phaseBadge, { borderColor: textColor, marginTop: 8 }]}>
                            <Text style={[styles.phaseBadgeText, { color: textColor }]}>{phaseText}</Text>
                        </View>
                    </>
                )}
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
        bottom: ms(30), // pushes it up to center in half-circle
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: ms(10)
    },
    titleText: {
        fontSize: ms(18),
        fontWeight: '800',
        marginBottom: ms(4),
    },
    subText: {
        fontSize: ms(13),
        fontWeight: '600',
    },
    smallLabel: {
        fontSize: ms(14),
        fontWeight: '600',
        marginBottom: ms(-5),
    },
    hugeRowContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginVertical: ms(5)
    },
    hugeText: {
        fontSize: ms(56),
        fontWeight: '900',
        letterSpacing: -1,
    },
    hugeSub: {
        fontSize: ms(20),
        fontWeight: '800',
        marginLeft: ms(4),
    },
    smallSub: {
        fontSize: ms(13),
        fontWeight: '500',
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
