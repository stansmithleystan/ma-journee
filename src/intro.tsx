import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATS, COLORS as C, longLabel, today } from './data';
import { CatIcon, GlowFill, GradFill, Icon, Mascot } from './graphics';
import { Runner } from './runner';

/** Valeur animée qui va et vient entre 0 et 1. */
function useWave(duration: number, delay = 0) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const ease = Easing.inOut(Easing.sin);
    const a = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, {
          toValue: 1,
          duration: duration / 2,
          easing: ease,
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: duration / 2,
          easing: ease,
          useNativeDriver: true,
        }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v, duration, delay]);
  return v;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Page de chargement : un homme qui court. */
export function Loader() {
  const { width } = useWindowDimensions();
  const dot = [useWave(900, 0), useWave(900, 150), useWave(900, 300)];
  return (
    <View
      style={st.fill}
      accessibilityRole="progressbar"
      accessibilityLabel="Chargement de ta journée"
    >
      <GlowFill />
      <Runner size={Math.min(width * 0.7, 300)} />
      <View style={st.loadRow}>
        <Text style={st.loadTxt}>Chargement de ta journée</Text>
        {dot.map((d, i) => (
          <Animated.Text
            key={i}
            style={[
              st.loadTxt,
              {
                opacity: d.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.25, 1],
                }),
              },
            ]}
          >
            .
          </Animated.Text>
        ))}
      </View>
    </View>
  );
}

/** Page de couverture : mascotte qui bascule en 3D, titre, date et bouton « Commencer ». */
export function Cover({ onStart }: { onStart: () => void }) {
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter]);
  const tiltA = useWave(5200);
  const tiltB = useWave(3800, 600);
  const rx = tiltA.interpolate({
    inputRange: [0, 1],
    outputRange: ['10deg', '-6deg'],
  });
  const ry = tiltB.interpolate({
    inputRange: [0, 1],
    outputRange: ['-16deg', '16deg'],
  });
  const up = (from: number) =>
    enter.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  const w = Math.min(width * 0.8, 340);
  return (
    <View
      style={[
        st.fill,
        { paddingTop: ins.top + 24, paddingBottom: ins.bottom + 28 },
      ]}
    >
      <GlowFill />
      <Animated.View
        style={[
          st.coverTop,
          { opacity: enter, transform: [{ translateY: up(-20) }] },
        ]}
      >
        <Text style={st.kicker}>{cap(longLabel(today()))}</Text>
      </Animated.View>
      {/* Le conteneur à overflow: 'hidden' aplatit la 3D : sinon, sur iOS, le plan incliné de la carte coupe les éléments voisins. */}
      <View style={st.cardBox}>
        <Animated.View
          style={[
            st.card,
            { width: w + 24, opacity: enter },
            {
              transform: [
                { perspective: 900 },
                { rotateX: rx },
                { rotateY: ry },
                {
                  scale: enter.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.85, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Mascot width={w} />
        </Animated.View>
      </View>
      <Animated.View
        style={[
          st.coverText,
          { opacity: enter, transform: [{ translateY: up(30) }] },
        ]}
      >
        <Text style={st.title} accessibilityRole="header">
          Ma journée
        </Text>
        <Text style={st.sub}>
          Note ce que tu as à faire aujourd'hui, puis coche au fur et à mesure.
        </Text>
        <View style={st.cats}>
          {CATS.map(c => (
            <View key={c.name} style={st.catDot}>
              <CatIcon cat={c.name} size={20} />
            </View>
          ))}
        </View>
      </Animated.View>
      <Animated.View
        style={{
          opacity: enter,
          transform: [{ translateY: up(40) }],
          alignSelf: 'stretch',
          alignItems: 'center',
        }}
      >
        <Pressable
          onPress={onStart}
          style={({ pressed }) => [st.start, pressed && st.pressed]}
          accessibilityRole="button"
        >
          <GradFill />
          <Text style={st.startTxt}>Commencer</Text>
          <Icon name="arrow" size={22} width={2.6} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  loadRow: { flexDirection: 'row', marginTop: 12 },
  loadTxt: { color: C.mute, fontSize: 18, fontWeight: '600' },
  coverTop: { alignItems: 'center' },
  kicker: {
    color: C.mute,
    fontSize: 16,
    fontWeight: '600',

    letterSpacing: 0.5,
  },
  cardBox: {
    overflow: 'hidden',
    padding: 24,
    marginVertical: -6,
    flexShrink: 1,
  },
  card: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 36,
    backgroundColor: '#ffffff0d',
    borderWidth: 1,
    borderColor: '#ffffff1a',
  },
  coverText: { alignItems: 'center', paddingHorizontal: 28, gap: 10 },
  title: { color: C.ink, fontSize: 44, fontWeight: '800', letterSpacing: -1 },
  sub: {
    color: C.mute,
    fontSize: 17,
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: 340,
  },
  cats: { flexDirection: 'row', gap: 8, marginTop: 6 },
  catDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.tile2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  start: {
    marginTop: 28,
    height: 58,
    minWidth: 240,
    borderRadius: 29,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 32,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  startTxt: { color: '#fff', fontSize: 19, fontWeight: '700' },
});
