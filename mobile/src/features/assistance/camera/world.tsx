import React, { useEffect, useRef, useState } from 'react';
import { Animated as RNAnimated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Ionicons, type IconName } from '../../../components/ui/icon';
import { radius } from '../../../theme/campus';
import { makeStyles } from '../../../theme/theme';
import type { PanelTransform } from './pose';

export function WorldPanel({
  place,
  width,
  height,
  style,
  children,
}: {
  place: SharedValue<PanelTransform>;
  width: number;
  height: number;
  style?: object;
  children: React.ReactNode;
}) {
  const animated = useAnimatedStyle(() => {
    const p = place.value;
    return {
      opacity: p.visible ? 1 : 0,
      transform: [
        { translateX: p.x - width / 2 },
        { translateY: p.y - height / 2 },
        { perspective: 900 },
        { rotateZ: `${p.rotateZ}rad` },
        { rotateY: `${p.rotateY}rad` },
        { rotateX: `${p.rotateX}rad` },
        { scale: p.scale },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[{ position: 'absolute', left: 0, top: 0, width, height }, style, animated]}
    >
      {children}
    </Animated.View>
  );
}

export function Pop({ children }: { children: React.ReactNode }) {
  const scale = useRef(new RNAnimated.Value(0.3)).current;
  useEffect(() => {
    RNAnimated.spring(scale, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
  }, [scale]);
  return <RNAnimated.View pointerEvents="box-none" style={{ transform: [{ scale }] }}>{children}</RNAnimated.View>;
}

export function BouncingArrow({ color }: { color: string }) {
  const styles = useStyles();
  const y = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const move = (toValue: number) =>
      RNAnimated.timing(y, { toValue, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = RNAnimated.loop(RNAnimated.sequence([move(8), move(0)]));
    loop.start();
    return () => loop.stop();
  }, [y]);
  return (
    <RNAnimated.View pointerEvents="none" style={[styles.arrow, { transform: [{ translateY: y }] }]}>
      <Ionicons name="caret-down" size={30} color={color} />
    </RNAnimated.View>
  );
}

const KEEP_PRESSED = { top: 60, bottom: 60, left: 60, right: 60 };
const SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

interface WorldButtonProps {
  label: string;
  icon: IconName;
  tone?: 'primary' | 'success' | 'light';
  pulse?: boolean;
  onPress: () => void;
  testID?: string;
}

export function WorldButton({ label, icon, tone = 'primary', pulse = false, onPress, testID }: WorldButtonProps) {
  const styles = useStyles();
  const scale = useRef(new RNAnimated.Value(1)).current;
  useEffect(() => {
    if (!pulse) return undefined;
    const to = (toValue: number) => RNAnimated.timing(scale, { toValue, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const loop = RNAnimated.loop(RNAnimated.sequence([to(1.05), to(1)]));
    loop.start();
    return () => {
      loop.stop();
      scale.setValue(1);
    };
  }, [pulse, scale]);
  const dark = tone !== 'success';
  return (
    <RNAnimated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        hitSlop={SLOP}
        pressRetentionOffset={KEEP_PRESSED}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.button, styles[tone], pressed && styles.buttonPressed]}
        testID={testID}
      >
        <Ionicons name={icon} size={20} color={dark ? '#13263F' : '#FFFFFF'} />
        <Text style={[styles.buttonText, !dark && styles.white]}>{label}</Text>
      </Pressable>
    </RNAnimated.View>
  );
}

export function WorldTool({ icon, text, label, onPress, testID }: { icon: IconName; text: string; label: string; onPress: () => void; testID?: string }) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={SLOP}
      pressRetentionOffset={KEEP_PRESSED}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.tool, pressed && styles.toolPressed]}
      testID={testID}
    >
      <View style={styles.toolIcon}>
        <Ionicons name={icon} size={22} color="#FFFFFF" />
      </View>
      <Text style={styles.toolText} numberOfLines={1}>
        {text}
      </Text>
    </Pressable>
  );
}

export function Ripple({ color }: { color: string }) {
  const styles = useStyles();
  const progress = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const loop = RNAnimated.loop(RNAnimated.timing(progress, { toValue: 1, duration: 1000, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [progress]);
  return (
    <RNAnimated.View
      pointerEvents="none"
      style={[
        styles.ripple,
        {
          borderColor: color,
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
          transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.7, 2.1] }) }],
        },
      ]}
    />
  );
}

const CONFETTI_COLORS = ['#F5A623', '#4ADE80', '#FFFFFF', '#60A5FA', '#F87171'];

export function Confetti() {
  const styles = useStyles();
  const progress = useRef(new RNAnimated.Value(0)).current;
  const [pieces] = useState(() =>
    Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2;
      const reach = 110 + (i % 4) * 30;
      return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], turns: 180 + (i % 5) * 120 };
    }),
  );
  useEffect(() => {
    RNAnimated.timing(progress, { toValue: 1, duration: 2200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [progress]);
  return (
    <>
      {pieces.map((p, i) => (
        <RNAnimated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.confetti,
            {
              backgroundColor: p.color,
              opacity: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.x] }) },
                { translateY: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.y * 0.8, p.y + 70] }) },
                { rotateZ: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.turns}deg`] }) },
              ],
            },
          ]}
        />
      ))}
    </>
  );
}

const useStyles = makeStyles((c) => ({
  white: { color: '#FFFFFF' },
  arrow: { alignItems: 'center', height: 32 },
  button: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderBottomWidth: 6,
  },
  primary: { backgroundColor: c.accent, borderBottomColor: '#B7740C' },
  success: { backgroundColor: '#15803D', borderBottomColor: '#0B5227' },
  light: { backgroundColor: '#FFFFFF', borderBottomColor: '#AEBBCB' },
  buttonPressed: { borderBottomWidth: 2, marginTop: 4, minHeight: 48 },
  buttonText: { color: '#13263F', fontSize: 16, fontWeight: '700' },
  tool: { alignItems: 'center', gap: 2 },
  toolPressed: { opacity: 0.6 },
  toolIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: c.accent,
    backgroundColor: 'rgba(0,31,63,0.9)',
  },
  toolText: {
    paddingHorizontal: 6,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,31,63,0.85)',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  ripple: { ...StyleSheet.absoluteFill, borderWidth: 3, borderRadius: 999 },
  confetti: { position: 'absolute', left: '50%', top: '50%', width: 10, height: 14, borderRadius: 2 },
}));
