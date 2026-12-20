import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { COLORS as C } from './data';

/** Couleurs du coureur (peau foncée, tenue aux couleurs de l'app). */
const SKIN = '#5b3a24';
const SKIN_FAR = '#472c1b';
const HAIR = '#141414';
const SHIRT = C.pink;
const SHIRT_FAR = '#c9503f';
const SHORTS = C.vio;
const SHORTS_FAR = '#8f4fc0';
const SHOE = '#f4f4f6';
const SOLE = C.green;

/** Durée d'une foulée complète (deux pas), en ms. */
const STRIDE = 640;
/** Taille de la scène de référence ; tout est ensuite mis à l'échelle. */
const W = 200;
const H = 210;
const HIP = { x: 96, y: 118 };

const STEPS = 48;
const INPUT = Array.from({ length: STEPS + 1 }, (_, k) => k / STEPS);
/** Échantillonne f(angle de la foulée, en radians) pour une interpolation Animated. */
const wave = (v: Animated.Value, f: (a: number) => number) =>
  v.interpolate({
    inputRange: INPUT,
    outputRange: INPUT.map(t => f(t * 2 * Math.PI)),
  });
const deg = (v: Animated.Value, f: (a: number) => number) =>
  v.interpolate({
    inputRange: INPUT,
    outputRange: INPUT.map(t => `${f(t * 2 * Math.PI)}deg`),
  });

function useCycle(duration: number) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = Animated.loop(
      Animated.timing(v, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    a.start();
    return () => a.stop();
  }, [v, duration]);
  return v;
}

// Angles des articulations selon la phase a de la foulée (rotation positive = sens horaire ; le coureur va vers la droite).
const thigh = (a: number) => -40 * Math.sin(a);
const knee = (a: number) =>
  12 + 95 * Math.pow(Math.max(0, Math.cos(a + 0.35)), 1.4);
const arm = (a: number) => 48 * Math.sin(a);
const elbow = (a: number) => -92 - 14 * Math.sin(a);

/** Un segment arrondi qui pivote autour de son extrémité haute. */
function Seg({
  x,
  y,
  w,
  h,
  color,
  rot,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  rot: Animated.AnimatedInterpolation<string>;
  children?: React.ReactNode;
}) {
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: x - w / 2,
        top: y - w / 2,
        width: w,
        height: h,
        borderRadius: w / 2,
        backgroundColor: color,
        transformOrigin: ['50%', w / 2, 0],
        transform: [{ rotate: rot }],
      }}
    >
      {children}
    </Animated.View>
  );
}

function Leg({ v, far }: { v: Animated.Value; far?: boolean }) {
  const ph = far ? Math.PI : 0;
  const skin = far ? SKIN_FAR : SKIN;
  return (
    <Seg
      x={HIP.x}
      y={HIP.y}
      w={20}
      h={54}
      color={skin}
      rot={deg(v, a => thigh(a + ph))}
    >
      {/* jambe du short */}
      <View
        style={[
          st.cap,
          {
            height: 30,
            backgroundColor: far ? SHORTS_FAR : SHORTS,
            borderRadius: 10,
          },
        ]}
      />
      <Seg
        x={10}
        y={44}
        w={17}
        h={52}
        color={skin}
        rot={deg(v, a => knee(a + ph))}
      >
        {/* chaussure : pointe vers l'avant (la droite) */}
        <View style={[st.shoe, { backgroundColor: SHOE }]}>
          <View style={[st.sole, { backgroundColor: SOLE }]} />
        </View>
      </Seg>
    </Seg>
  );
}

function Arm({ v, far }: { v: Animated.Value; far?: boolean }) {
  const ph = far ? Math.PI : 0;
  const skin = far ? SKIN_FAR : SKIN;
  return (
    <Seg
      x={22}
      y={12}
      w={15}
      h={38}
      color={skin}
      rot={deg(v, a => arm(a + ph))}
    >
      {/* manche du t-shirt */}
      <View
        style={[
          st.cap,
          {
            height: 18,
            backgroundColor: far ? SHIRT_FAR : SHIRT,
            borderRadius: 7.5,
          },
        ]}
      />
      <Seg
        x={7.5}
        y={31}
        w={13}
        h={32}
        color={skin}
        rot={deg(v, a => elbow(a + ph))}
      >
        <View style={[st.hand, { backgroundColor: skin }]} />
      </Seg>
    </Seg>
  );
}

/** Homme noir qui court, avec piste qui défile et lignes de vitesse. size = largeur affichée. */
export function Runner({ size }: { size: number }) {
  const v = useCycle(STRIDE);
  const track = useCycle(STRIDE / 2);
  const scale = size / W;
  // Le corps monte pendant la phase de vol et redescend à chaque appui.
  const bob = wave(v, a => -9 * Math.abs(Math.sin(a)));
  const shadowX = wave(v, a => 1 - 0.28 * Math.abs(Math.sin(a)));
  const shadowOp = wave(v, a => 0.5 - 0.2 * Math.abs(Math.sin(a)));
  const lean = deg(v, a => 13 + 2 * Math.sin(2 * a));
  const trackX = track.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -50],
  });
  const speed = (k: number) =>
    wave(track, a => 0.15 + 0.5 * Math.max(0, Math.sin(a + k)));
  return (
    <View
      style={{ width: size, height: H * scale }}
      accessible
      accessibilityLabel="Un homme qui court"
    >
      <View
        style={[
          st.scene,
          {
            transform: [{ scale }],
            left: (size - W) / 2,
            top: (H * scale - H) / 2,
          },
        ]}
      >
        {/* piste */}
        <View style={st.trackClip}>
          <Animated.View
            style={[st.trackRow, { transform: [{ translateX: trackX }] }]}
          >
            {Array.from({ length: 8 }, (_, i) => (
              <View key={i} style={st.dash} />
            ))}
          </Animated.View>
        </View>
        {/* lignes de vitesse */}
        {[0, 1.5, 3].map((k, i) => (
          <Animated.View
            key={k}
            style={[
              st.speed,
              { top: 70 + i * 22, left: 12 + (i % 2) * 14, opacity: speed(k) },
            ]}
          />
        ))}
        <Animated.View
          style={[
            st.shadow,
            { opacity: shadowOp, transform: [{ scaleX: shadowX }] },
          ]}
        />

        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: [{ translateY: bob }] },
          ]}
        >
          <Leg v={v} far />
          {/* buste penché vers l'avant, pivot aux hanches */}
          <Animated.View
            style={[
              st.torso,
              {
                transformOrigin: ['50%', '100%', 0],
                transform: [{ rotate: lean }],
              },
            ]}
          >
            <Arm v={v} far />
            <View style={[st.torsoShape, { backgroundColor: SHIRT }]} />
            <View style={st.neck} />
            <View style={st.head}>
              <View style={st.hair} />
              <View style={st.ear} />
              <View style={st.eye} />
              <View style={st.mouth} />
            </View>
            <Arm v={v} />
          </Animated.View>
          <View style={st.hips} />
          <Leg v={v} />
        </Animated.View>
      </View>
    </View>
  );
}

const TORSO_W = 44;
const TORSO_H = 66;

const st = StyleSheet.create({
  scene: { position: 'absolute', width: W, height: H },
  trackClip: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 198,
    height: 6,
    overflow: 'hidden',
    borderRadius: 3,
  },
  trackRow: { flexDirection: 'row', width: W + 100 },
  dash: {
    width: 28,
    height: 6,
    borderRadius: 3,
    marginRight: 22,
    backgroundColor: '#ffffff2e',
  },
  speed: {
    position: 'absolute',
    width: 34,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#ffffff',
  },
  shadow: {
    position: 'absolute',
    left: HIP.x - 42,
    top: 190,
    width: 84,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#000',
  },
  torso: {
    position: 'absolute',
    left: HIP.x - TORSO_W / 2,
    top: HIP.y - TORSO_H + 6,
    width: TORSO_W,
    height: TORSO_H,
  },
  torsoShape: { ...StyleSheet.absoluteFill, borderRadius: 20 },
  neck: {
    position: 'absolute',
    left: 16,
    top: -10,
    width: 14,
    height: 16,
    borderRadius: 6,
    backgroundColor: SKIN,
  },
  head: {
    position: 'absolute',
    left: 6,
    top: -44,
    width: 38,
    height: 40,
    borderRadius: 19,
    backgroundColor: SKIN,
    overflow: 'hidden',
  },
  hair: {
    position: 'absolute',
    left: -4,
    top: -6,
    width: 44,
    height: 18,
    borderRadius: 10,
    backgroundColor: HAIR,
  },
  ear: {
    position: 'absolute',
    left: 8,
    top: 16,
    width: 8,
    height: 11,
    borderRadius: 4,
    backgroundColor: SKIN_FAR,
  },
  eye: {
    position: 'absolute',
    left: 27,
    top: 17,
    width: 5,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#140b06',
  },
  mouth: {
    position: 'absolute',
    left: 25,
    top: 29,
    width: 9,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#2b140c',
  },
  hips: {
    position: 'absolute',
    left: HIP.x - 17,
    top: HIP.y - 14,
    width: 34,
    height: 24,
    borderRadius: 11,
    backgroundColor: SHORTS,
  },
  cap: { position: 'absolute', left: 0, right: 0, top: 0 },
  shoe: {
    position: 'absolute',
    left: -2,
    top: 38,
    width: 30,
    height: 15,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 7,
  },
  sole: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 7,
  },
  hand: {
    position: 'absolute',
    left: -1,
    top: 21,
    width: 15,
    height: 15,
    borderRadius: 7.5,
  },
});
