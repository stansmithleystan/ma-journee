import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS as C, WEEK_HEAD, addMonths, longLabel, monthGrid, monthLabel, parse } from './data';
import { GradFill, Icon } from './graphics';

type Props = {
  /** Jour affiché dans l'app (sélectionné dans le calendrier). */
  value: string;
  /** Aujourd'hui. */
  now: string;
  /** Jours qui ont des activités (marqués d'un point). */
  marked: Set<string>;
  onPick: (k: string) => void;
  onClose: () => void;
};

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Calendrier en feuille du bas : mois par mois, ou année par année pour aller loin. */
export function Calendar({ value, now, marked, onPick, onClose }: Props) {
  const ins = useSafeAreaInsets();
  const [[y, m], setYm] = useState<[number, number]>(() => {
    const d = parse(value);
    return [d.getFullYear(), d.getMonth()];
  });
  const [slide] = useState(() => new Animated.Value(0));

  // Le calendrier est monté à l'ouverture (il démarre sur le mois du jour affiché) : la feuille monte.
  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [slide]);

  const go = (n: number) => setYm(addMonths(y, m, n));
  const cells = monthGrid(y, m);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={st.back} onPress={onClose} accessibilityLabel="Fermer le calendrier">
        <Animated.View
          style={[
            st.sheet,
            { marginBottom: ins.bottom + 12 },
            { opacity: slide, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] },
          ]}
        >
          {/* Pressable vide : un appui dans la feuille ne la ferme pas. */}
          <Pressable accessibilityViewIsModal>
            <View style={st.head}>
              <Pressable style={st.nav} onPress={() => go(-12)} accessibilityLabel="Année précédente" hitSlop={4}>
                <Text style={st.navTxt}>«</Text>
              </Pressable>
              <Pressable style={st.nav} onPress={() => go(-1)} accessibilityLabel="Mois précédent" hitSlop={4}>
                <Icon name="left" size={20} width={2.4} />
              </Pressable>
              <Text style={st.title} accessibilityRole="header">
                {cap(monthLabel(y, m))}
              </Text>
              <Pressable style={st.nav} onPress={() => go(1)} accessibilityLabel="Mois suivant" hitSlop={4}>
                <Icon name="right" size={20} width={2.4} />
              </Pressable>
              <Pressable style={st.nav} onPress={() => go(12)} accessibilityLabel="Année suivante" hitSlop={4}>
                <Text style={st.navTxt}>»</Text>
              </Pressable>
            </View>

            <View style={st.grid}>
              {WEEK_HEAD.map((h, i) => (
                <View key={'h' + i} style={st.cell}>
                  <Text style={st.wd}>{h}</Text>
                </View>
              ))}
              {cells.map((k, i) => {
                if (!k) {
                  return <View key={'e' + i} style={st.cell} />;
                }
                const sel = k === value;
                const isToday = k === now;
                return (
                  <View key={k} style={st.cell}>
                    <Pressable
                      style={({ pressed }) => [st.day, isToday && !sel && st.today, pressed && !sel && st.pressed]}
                      onPress={() => onPick(k)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: sel }}
                      accessibilityLabel={longLabel(k) + (marked.has(k) ? ', activités prévues' : '')}
                    >
                      {sel && <GradFill />}
                      <Text style={[st.dayTxt, sel && st.selTxt]}>{parse(k).getDate()}</Text>
                      {marked.has(k) && <View style={[st.dot, sel && st.dotSel]} />}
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <View style={st.foot}>
              <Pressable style={st.todayBtn} onPress={() => onPick(now)} accessibilityRole="button">
                <GradFill />
                <Text style={st.todayTxt}>Aujourd'hui</Text>
              </Pressable>
              <Pressable style={st.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fermer">
                <Icon name="x" size={22} width={2.4} />
              </Pressable>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: '#000a', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 12 },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: C.tile,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#ffffff14',
    padding: 16,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  nav: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#ffffff10', alignItems: 'center', justifyContent: 'center' },
  navTxt: { color: C.ink, fontSize: 20, fontWeight: '600', marginTop: -2 },
  title: { flex: 1, textAlign: 'center', color: C.ink, fontSize: 19, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 2, alignItems: 'center', justifyContent: 'center' },
  wd: { color: C.mute, fontSize: 13, fontWeight: '600' },
  day: { width: '100%', height: '100%', borderRadius: 999, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  today: { borderWidth: 2, borderColor: C.vio },
  pressed: { backgroundColor: '#ffffff14' },
  dayTxt: { color: C.ink, fontSize: 16, fontWeight: '500' },
  selTxt: { color: '#fff', fontWeight: '700' },
  dot: { position: 'absolute', bottom: 5, width: 5, height: 5, borderRadius: 2.5, backgroundColor: C.green },
  dotSel: { backgroundColor: '#fff' },
  foot: { flexDirection: 'row', gap: 8, marginTop: 14 },
  todayBtn: { flex: 1, height: 48, borderRadius: 24, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  todayTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  close: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#ffffff14', alignItems: 'center', justifyContent: 'center' },
});
