import { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C } from '@/theme';

/** Детерминированный генератор, чтобы звёзды не «прыгали» между рендерами */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function StarFieldBase() {
  const { width, height } = useWindowDimensions();
  const r = rng(42);
  const stars = Array.from({ length: 90 }, () => ({
    x: r() * width,
    y: r() * height,
    r: r() < 0.88 ? 0.5 + r() * 0.8 : 1.2 + r() * 0.9,
    o: 0.25 + r() * 0.6,
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={[C.bg2, C.bg, '#07060F']} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="neb1" cx="85%" cy="8%" r="55%">
            <Stop offset="0" stopColor="#6B4FD8" stopOpacity="0.28" />
            <Stop offset="1" stopColor="#6B4FD8" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="neb2" cx="5%" cy="70%" r="50%">
            <Stop offset="0" stopColor="#D9B65D" stopOpacity="0.08" />
            <Stop offset="1" stopColor="#D9B65D" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#neb1)" />
        <Rect x="0" y="0" width={width} height={height} fill="url(#neb2)" />
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={i % 7 === 0 ? C.goldLight : '#FFFFFF'} opacity={s.o} />
        ))}
      </Svg>
    </View>
  );
}

export const StarField = memo(StarFieldBase);
