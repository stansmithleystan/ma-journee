import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { catOf, COLORS } from './data';

/** Icône de catégorie, traits en couleur. */
export function CatIcon({ cat, size = 26 }: { cat: string; size?: number }) {
  const c = catOf(cat);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {c.paths.map(d => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}

type IconName = 'plus' | 'left' | 'right' | 'pen' | 'x' | 'arrow';
const ICONS: Record<IconName, string> = {
  plus: 'M12 5v14M5 12h14',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  pen: 'M4 20h4L19 9l-4-4L4 16z',
  x: 'M6 6l12 12M18 6L6 18',
  arrow: 'M5 12h13M13 6l6 6-6 6',
};
export function Icon({ name, size = 22, color = '#fff', width = 2.2 }: { name: IconName; size?: number; color?: string; width?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <Path d={ICONS[name]} />
    </Svg>
  );
}

/** Remplit son parent d'un dégradé rose → violet (à placer en premier enfant). */
export function GradFill({ from = COLORS.pink, to = COLORS.vio }: { from?: string; to?: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="g" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" fill="url(#g)" />
    </Svg>
  );
}

/** Fond bleu lumineux de la tuile de progression. */
export function GlowFill() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="a" cx="0" cy="0" r="0.6">
          <Stop offset="0" stopColor="#1d4f86" />
          <Stop offset="1" stopColor="#1d4f86" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="b" cx="1" cy="1" r="0.5">
          <Stop offset="0" stopColor="#1f6fbf" />
          <Stop offset="1" stopColor="#1f6fbf" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect width="100" height="100" fill="#17181e" />
      <Rect width="100" height="100" fill="url(#a)" />
      <Rect width="100" height="100" fill="url(#b)" />
    </Svg>
  );
}

export function CalendarIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36">
      <Defs>
        <LinearGradient id="ck" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#5fb4ff" />
          <Stop offset="1" stopColor="#1f7aff" />
        </LinearGradient>
      </Defs>
      <Rect x="3" y="6" width="30" height="27" rx="7" fill="url(#ck)" />
      <Rect x="3" y="6" width="30" height="8" rx="4" fill="#9dd2ff" />
      <Path d="M11 22l5 5 9-10" stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function useLoop(duration: number, delay = 0) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: duration / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: duration / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v, duration, delay]);
  return v;
}

const star = (x: number, y: number, s: number) =>
  `M${x} ${y}l${s} ${2.6 * s} ${2.6 * s} ${s} ${-2.6 * s} ${s} ${-s} ${2.6 * s} ${-s} ${-2.6 * s} ${-2.6 * s} ${-s} ${2.6 * s} ${-s}z`;

/** Mascotte réveil animée (flotte doucement, étoiles qui scintillent). */
export function Mascot({ width }: { width: number }) {
  const height = (width * 260) / 340;
  const bob = useLoop(3200);
  const tw1 = useLoop(2400);
  const tw2 = useLoop(2400, 800);
  const ty = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const op = (v: Animated.Value) => v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] });
  const layer = { position: 'absolute' as const, left: 0, top: 0, width, height };
  return (
    <View style={{ width, height }} accessible accessibilityLabel="Mascotte réveil">
      <Animated.View style={[layer, { opacity: op(tw1) }]}>
        <Svg width={width} height={height} viewBox="0 0 340 260">
          <Path d={star(70, 60, 10)} fill="#2fd38a" />
          <Path d={star(92, 168, 7)} fill="#ffd11a" />
        </Svg>
      </Animated.View>
      <Animated.View style={[layer, { opacity: op(tw2) }]}>
        <Svg width={width} height={height} viewBox="0 0 340 260">
          <Path d={star(280, 70, 8)} fill="#3e8bff" />
        </Svg>
      </Animated.View>
      <Svg style={layer} width={width} height={height} viewBox="0 0 340 260">
        <Defs>
          <RadialGradient id="ball" cx="0.35" cy="0.3" r="0.7">
            <Stop offset="0" stopColor="#fff6a8" />
            <Stop offset="0.55" stopColor="#ffd11a" />
            <Stop offset="1" stopColor="#e59400" />
          </RadialGradient>
          <RadialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0.5" stopColor="#ffd11a" stopOpacity="0.4" />
            <Stop offset="1" stopColor="#ffd11a" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="250" y="34" width="9" height="22" rx="4.5" fill="#ef3f52" transform="rotate(20 254 45)" />
        <Rect x="56" y="200" width="8" height="18" rx="4" fill="#3e8bff" transform="rotate(-30 60 209)" />
        <Circle cx="290" cy="196" r="44" fill="url(#glow)" />
        <Circle cx="290" cy="196" r="28" fill="url(#ball)" />
        <Ellipse cx="282" cy="192" rx="4.5" ry="7" fill="#2b1420" />
        <Ellipse cx="298" cy="192" rx="4.5" ry="7" fill="#2b1420" />
        <Path d="M283 206q7 6 14 0" stroke="#2b1420" strokeWidth={3} fill="none" strokeLinecap="round" />
        <Rect x="318" y="168" width="7" height="7" fill="#ffd11a" />
        <Rect x="326" y="160" width="5" height="5" fill="#ffd11a" opacity={0.7} />
      </Svg>
      <Animated.View style={[layer, { transform: [{ translateY: ty }] }]}>
        <Svg width={width} height={height} viewBox="0 0 340 260">
          <Defs>
            <RadialGradient id="body" cx="0.38" cy="0.32" r="0.7">
              <Stop offset="0" stopColor="#ff8a7a" />
              <Stop offset="0.6" stopColor="#ef3f52" />
              <Stop offset="1" stopColor="#b3173a" />
            </RadialGradient>
            <RadialGradient id="face" cx="0.42" cy="0.36" r="0.7">
              <Stop offset="0" stopColor="#ffffff" />
              <Stop offset="1" stopColor="#ffe3d6" />
            </RadialGradient>
            <LinearGradient id="bell" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffe17a" />
              <Stop offset="1" stopColor="#e6a419" />
            </LinearGradient>
          </Defs>
          <Ellipse cx="170" cy="236" rx="70" ry="9" fill="#000" opacity={0.5} />
          <Path d="M128 214l-14 20M212 214l14 20" stroke="#8a2433" strokeWidth={10} strokeLinecap="round" />
          <Path d="M117 60a26 26 0 0 1 40-14z" fill="url(#bell)" />
          <Path d="M223 60a26 26 0 0 0-40-14z" fill="url(#bell)" />
          <Rect x="164" y="34" width="12" height="16" rx="4" fill="#e6a419" />
          <Circle cx="170" cy="140" r="84" fill="url(#body)" />
          <Circle cx="170" cy="142" r="64" fill="url(#face)" />
          <G stroke="#e9c9bb" strokeWidth={4} strokeLinecap="round">
            <Path d="M170 84v8M170 192v8M112 142h8M220 142h8" />
          </G>
          <Ellipse cx="148" cy="134" rx="11" ry="15" fill="#2b1420" />
          <Circle cx="152" cy="128" r="4" fill="#fff" />
          <Path d="M180 134q11-10 22 0" stroke="#2b1420" strokeWidth={6} fill="none" strokeLinecap="round" />
          <Path d="M146 160q24 26 48 0z" fill="#8a1f33" />
          <Path d="M156 170q14 8 28 0" fill="#ff7a8a" />
          <Ellipse cx="128" cy="156" rx="9" ry="5" fill="#ff9aa6" opacity={0.7} />
          <Ellipse cx="214" cy="156" rx="9" ry="5" fill="#ff9aa6" opacity={0.7} />
          <Path d="M88 150q-30-10-34-44" stroke="#ef3f52" strokeWidth={16} fill="none" strokeLinecap="round" />
          <G transform="rotate(-12 52 92)">
            <Rect x="30" y="70" width="44" height="44" rx="12" fill="#2fd38a" />
            <Path d="M40 92l8 9 16-18" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </G>
          <Path d="M252 154q24 4 34 26" stroke="#ef3f52" strokeWidth={16} fill="none" strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}
