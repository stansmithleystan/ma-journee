import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import type { ScrollViewInstance, TextInputInstance } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CATS,
  COLORS as C,
  Day,
  Item,
  SUG,
  State,
  catOf,
  fmtTime,
  getDay,
  hm,
  lerp,
  load,
  longLabel,
  materialize,
  persist,
  shift,
  shortLabel,
  today,
  uid,
  validTime,
} from './data';
import { CalendarIcon, CatIcon, GlowFill, GradFill, Icon, Mascot } from './graphics';
import { Cover, Loader } from './intro';
import { Calendar } from './calendar';

/** Durée minimale de la page de chargement, pour que l'animation ait le temps d'être vue. */
const MIN_LOADING_MS = 3000;

export default function App() {
  const [ready, setReady] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [gone, setGone] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const id = setTimeout(() => setMinDone(true), MIN_LOADING_MS);
    return () => clearTimeout(id);
  }, []);
  const start = () => {
    setStarted(true);
    Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: true }).start(() => setGone(true));
  };
  const onReady = useCallback(() => setReady(true), []);
  const loading = !(ready && minDone);
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <Main onReady={onReady} />
      {!gone && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: fade, transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1] }) }] }]}
          pointerEvents={started ? 'none' : 'auto'}
        >
          {loading ? <Loader /> : <Cover onStart={start} />}
        </Animated.View>
      )}
    </SafeAreaProvider>
  );
}

type Toast = { msg: string; undo: boolean } | null;
const EMPTY_FORM = { t: '', time: '', cat: CATS[0].name, rep: false };
const GROUPS: [string, (x: Item) => boolean][] = [
  ['Matin', x => !!x.time && x.time < '12:00'],
  ['Après-midi', x => x.time >= '12:00' && x.time < '18:00'],
  ['Soir', x => x.time >= '18:00'],
  ['Dans la journée', x => !x.time],
];
const byTime = (a: { time: string }, b: { time: string }) => (a.time || '99').localeCompare(b.time || '99');

function Main({ onReady }: { onReady: () => void }) {
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [S, setS] = useState<State>({ days: {}, routine: [] });
  const [loaded, setLoaded] = useState(false);
  const [cur, setCur] = useState(today());
  const [now, setNow] = useState(today());
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const lastDel = useRef<{ k: string; it: Item; i: number } | null>(null);
  const toastT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(S);
  useEffect(() => {
    latest.current = S;
  });
  const nowRef = useRef(now);
  const scroll = useRef<ScrollViewInstance>(null);
  const formY = useRef(0);
  const textRef = useRef<TextInputInstance>(null);

  const showToast = useCallback((msg: string, undo = false) => {
    setToast({ msg, undo });
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => {
      setToast(null);
      lastDel.current = null;
    }, 5000);
  }, []);

  // Chargement puis sauvegarde automatique.
  useEffect(() => {
    load().then(s => {
      setS(s);
      setLoaded(true);
      onReady();
    });
  }, [onReady]);
  useEffect(() => {
    if (!loaded) {
      return;
    }
    clearTimeout(saveT.current);
    saveT.current = setTimeout(() => {
      persist(S).catch(() => showToast("Impossible d'enregistrer sur cet appareil"));
    }, 300);
  }, [S, loaded, showToast]);

  // Passage à minuit : si on regardait « aujourd'hui », on suit le nouveau jour.
  const checkDay = useCallback(() => {
    const t = today();
    if (t !== nowRef.current) {
      const prev = nowRef.current;
      nowRef.current = t;
      setNow(t);
      setCur(c => (c === prev ? t : c));
    }
  }, []);
  useEffect(() => {
    const id = setInterval(checkDay, 60000);
    const sub = AppState.addEventListener('change', st => {
      if (st === 'active') {
        checkDay();
      } else if (loaded) {
        persist(latest.current).catch(() => {});
      }
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [checkDay, loaded]);

  const update = useCallback(
    (fn: (s: State) => void) =>
      setS(prev => {
        const s: State = JSON.parse(JSON.stringify(prev));
        fn(s);
        return s;
      }),
    [],
  );

  const resetForm = () => {
    setEditId(null);
    setForm(f => ({ ...EMPTY_FORM, cat: f.cat }));
  };
  const goTo = (k: string) => {
    setCur(k);
    resetForm();
  };
  const [calOpen, setCalOpen] = useState(false);
  const marked = new Set(Object.keys(S.days).filter(k => S.days[k].items.length));

  const d: Day = getDay(S, cur);
  const items = d.items;
  const n = items.filter(x => x.done).length;
  const tot = items.length;
  const pct = tot ? Math.round((n / tot) * 100) : 0;
  const lab = longLabel(cur) + (cur.slice(0, 4) !== now.slice(0, 4) ? ' ' + cur.slice(0, 4) : '');
  const dateLabel =
    cur === now
      ? "Aujourd'hui, " + lab
      : cur === shift(now, 1)
      ? 'Demain, ' + lab
      : cur === shift(now, -1)
      ? 'Hier, ' + lab
      : lab.charAt(0).toUpperCase() + lab.slice(1);
  const message = !loaded
    ? 'Chargement…'
    : !tot
    ? 'Une nouvelle journée commence ici !'
    : n === tot
    ? 'Tout est fait. Bravo, journée réussie !'
    : `Encore ${tot - n} ${tot - n > 1 ? 'activités' : 'activité'} à faire, tu es à ${pct} %`;

  // ---- Actions ----
  const submit = () => {
    if (!loaded) {
      return;
    }
    const t = form.t.trim();
    const { time, cat, rep } = form;
    if (!t) {
      textRef.current?.focus();
      return;
    }
    if (!validTime(time)) {
      Alert.alert('Heure invalide', 'Écris l’heure au format HH:MM, par exemple 08:30.');
      return;
    }
    update(s => {
      const day = materialize(s, cur);
      if (editId) {
        const it = day.items.find(i => i.id === editId);
        if (!it) {
          return;
        }
        Object.assign(it, { t, time, cat });
        const r = it.rid ? s.routine.find(x => x.id === it.rid) : undefined;
        if (r && rep) {
          Object.assign(r, { t, time, cat });
        } else if (r && !rep) {
          s.routine = s.routine.filter(x => x.id !== r.id);
          it.rid = null;
        } else if (!r && rep) {
          const nr = { id: uid(), t, time, cat };
          s.routine.push(nr);
          it.rid = nr.id;
        }
      } else {
        const it: Item = { id: uid(), t, time, cat, done: false };
        if (rep) {
          const nr = { id: uid(), t, time, cat };
          s.routine.push(nr);
          it.rid = nr.id;
        }
        day.items.push(it);
      }
    });
    resetForm();
  };

  const toggle = (id: string) =>
    update(s => {
      const it = materialize(s, cur).items.find(x => x.id === id);
      if (it) {
        it.done = !it.done;
        it.doneAt = it.done ? hm() : null;
      }
    });

  const del = (id: string) => {
    const i = items.findIndex(x => x.id === id);
    if (i < 0) {
      return;
    }
    const it = items[i];
    const k = cur;
    lastDel.current = { k, it, i };
    update(s => {
      const day = materialize(s, k);
      day.items = day.items.filter(x => x.id !== id);
    });
    showToast(`« ${it.t} » supprimé`, true);
  };

  const undo = () => {
    const l = lastDel.current;
    if (!l) {
      return;
    }
    lastDel.current = null;
    update(s => {
      materialize(s, l.k).items.splice(l.i, 0, l.it);
    });
    setToast(null);
  };

  const edit = (it: Item) => {
    setEditId(it.id);
    setForm({ t: it.t, time: it.time || '', cat: it.cat, rep: !!it.rid });
    openForm();
  };

  const openForm = () => {
    scroll.current?.scrollTo({ y: Math.max(0, formY.current - 80), animated: true });
    setTimeout(() => textRef.current?.focus(), 350);
  };

  const carry = () => {
    const k = shift(cur, 1);
    const have = new Set(getDay(S, k).items.map(x => x.t.toLowerCase()));
    const xs = items.filter(x => !x.done && !x.rid && !have.has(x.t.toLowerCase()));
    if (!xs.length) {
      showToast('Rien à reporter');
      return;
    }
    update(s => {
      const dst = materialize(s, k);
      xs.forEach(x => dst.items.push({ id: uid(), t: x.t, time: x.time, cat: x.cat, done: false }));
    });
    showToast(`${xs.length} ${xs.length > 1 ? 'activités reportées' : 'activité reportée'} à demain`);
  };

  const quickAdd = (i: number) => {
    if (!loaded) {
      return;
    }
    const [t, cat, time] = SUG[i];
    update(s => {
      materialize(s, cur).items.push({ id: uid(), t, cat, time, done: false });
    });
    showToast(`« ${t} » ajouté`);
  };

  const removeRoutine = (id: string) => {
    const r = S.routine.find(x => x.id === id);
    if (!r) {
      return;
    }
    update(s => {
      s.routine = s.routine.filter(x => x.id !== id);
    });
    showToast(`« ${r.t} » ne sera plus ajouté chaque jour`);
  };

  const setNote = (v: string) =>
    update(s => {
      materialize(s, cur).note = v;
    });

  // ---- Mise en page ----
  const contentW = Math.min(width, 1000) - 36;
  const cardW = contentW < 320 ? contentW : (contentW - 14) / 2;
  const sorted = [...items].sort(byTime);
  const week = Array.from({ length: 7 }, (_, j) => shift(cur, j - 6));
  const routine = [...S.routine].sort(byTime);

  return (
    <View style={st.root}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={[st.wrap, { paddingTop: ins.top + 14, paddingBottom: ins.bottom + 120 }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {/* Barre du haut */}
        <View style={st.bar0}>
          <Pressable style={st.rb} onPress={openForm} accessibilityRole="button" accessibilityLabel="Ajouter une activité">
            <Icon name="plus" size={26} width={2.4} />
          </Pressable>
          <View style={st.grp3}>
            <Pressable style={st.grpBtn} onPress={() => goTo(shift(cur, -1))} accessibilityLabel="Jour précédent">
              <Icon name="left" width={2.4} />
            </Pressable>
            <Pressable
              style={[st.grpBtn, cur !== now && st.grpOn]}
              onPress={() => setCalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Choisir un jour dans le calendrier"
            >
              <Text style={st.grpTxt}>Aujourd'hui</Text>
            </Pressable>
            <Pressable style={st.grpBtn} onPress={() => goTo(shift(cur, 1))} accessibilityLabel="Jour suivant">
              <Icon name="right" width={2.4} />
            </Pressable>
          </View>
        </View>

        {/* Mascotte */}
        <View style={st.hero}>
          <Mascot width={Math.min(width * 0.78, 330)} />
          <Text style={st.pm}>{message}</Text>
        </View>

        {/* Progression */}
        <View style={[st.tile, st.glow]}>
          <GlowFill />
          <View style={st.pt}>
            <View style={st.bigi}>
              <CalendarIcon />
            </View>
            <View style={st.flex}>
              <Text style={st.date}>{dateLabel}</Text>
              <Text style={st.cnt}>
                {n}/{tot} faites
              </Text>
            </View>
          </View>
          <View style={st.bar} accessible accessibilityLabel={`${n} sur ${tot} faites`}>
            {items
              .map(x => x.done)
              .sort((a, b) => Number(b) - Number(a))
              .map((on, i) => (
                <View
                  key={i}
                  style={[
                    st.seg,
                    on && { backgroundColor: n === tot ? C.green : lerp(C.pink, C.vio, tot > 1 ? i / (tot - 1) : 0) },
                  ]}
                />
              ))}
          </View>
        </View>

        {/* Liste */}
        {!sorted.length ? (
          <View style={st.empty}>
            <Text style={st.emptyTxt}>
              {loaded ? 'Ajoute ce que tu dois faire dans la journée, puis coche au fur et à mesure.' : 'Chargement de ta journée…'}
            </Text>
          </View>
        ) : (
          GROUPS.map(([g, f]) => {
            const xs = sorted.filter(f);
            if (!xs.length) {
              return null;
            }
            return (
              <View key={g}>
                <Text style={st.grp}>{g}</Text>
                <View style={st.list}>
                  {xs.map(x => (
                    <Card key={x.id} it={x} width={cardW} onToggle={() => toggle(x.id)} onEdit={() => edit(x)} onDel={() => del(x.id)} />
                  ))}
                </View>
              </View>
            );
          })
        )}

        {items.some(x => !x.done && !x.rid) && (
          <Pressable style={st.sec} onPress={carry} accessibilityRole="button">
            <View style={[st.ico, { backgroundColor: lerp('#15151a', '#ffb547', 0.18) }]}>
              <Icon name="arrow" size={26} color="#ffb547" />
            </View>
            <View style={st.flex}>
              <Text style={st.secB}>Reporter à demain</Text>
              <Text style={st.secS}>Envoie au lendemain ce qui n'est pas fait</Text>
            </View>
          </Pressable>
        )}

        {/* Formulaire */}
        <View style={st.tile} onLayout={e => (formY.current = e.nativeEvent.layout.y)}>
          <Text style={st.h2}>{editId ? 'Modifier l’activité' : 'Nouvelle activité'}</Text>
          <View style={st.row}>
            <TextInput
              style={[st.input, st.time]}
              value={form.time}
              onChangeText={v => setForm(f => ({ ...f, time: fmtTime(v) }))}
              placeholder="HH:MM"
              placeholderTextColor={C.mute}
              keyboardType="number-pad"
              maxLength={5}
              accessibilityLabel="Heure (facultatif)"
            />
            <TextInput
              ref={textRef}
              style={[st.input, st.flex]}
              value={form.t}
              onChangeText={v => setForm(f => ({ ...f, t: v }))}
              placeholder="Ce que je dois faire…"
              placeholderTextColor={C.mute}
              maxLength={140}
              returnKeyType="done"
              onSubmitEditing={submit}
              accessibilityLabel="Activité"
            />
          </View>
          <View style={st.chips}>
            {CATS.map(c => {
              const on = form.cat === c.name;
              return (
                <Pressable
                  key={c.name}
                  onPress={() => setForm(f => ({ ...f, cat: c.name }))}
                  style={[st.chip, on && { borderColor: c.color, backgroundColor: lerp(C.tile2, c.color, 0.2) }]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                >
                  <View style={[st.dot, { backgroundColor: c.color }]} />
                  <Text style={st.chipTxt}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={st.rep}>
            <Text style={st.repTxt}>Tous les jours</Text>
            <Switch
              value={form.rep}
              onValueChange={v => setForm(f => ({ ...f, rep: v }))}
              trackColor={{ false: '#3a3a44', true: C.vio }}
              thumbColor="#fff"
              ios_backgroundColor="#3a3a44"
            />
          </View>
          <View style={[st.row, st.end]}>
            {editId && (
              <Pressable style={st.cancel} onPress={resetForm}>
                <Text style={st.bold}>Annuler</Text>
              </Pressable>
            )}
            <Pressable style={st.go} onPress={submit} disabled={!loaded} accessibilityRole="button">
              <GradFill />
              <Text style={[st.bold, st.white]}>{editId ? 'Enregistrer' : 'Ajouter'}</Text>
            </Pressable>
          </View>
          <Text style={st.hint}>Ajout rapide :</Text>
          <View style={st.chips}>
            {SUG.map((s, i) => (
              <Pressable key={s[0]} style={st.chip} onPress={() => quickAdd(i)}>
                <Text style={st.chipTxt}>{s[0]}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Semaine */}
        <View style={st.tile}>
          <Text style={st.h2}>Ma semaine</Text>
          {week.map(k => {
            const xs = getDay(S, k).items;
            const a = xs.filter(x => x.done).length;
            const b = xs.length;
            const p = b ? (a / b) * 100 : 0;
            return (
              <Pressable key={k} style={[st.wr, k === cur && st.wrCur]} onPress={() => goTo(k)} accessibilityRole="button">
                <Text style={st.wrLab}>{shortLabel(k)}</Text>
                <View style={st.wb}>
                  {p > 0 && (
                    <View style={[st.wbi, { width: `${p}%` }, a === b && { backgroundColor: C.green }]}>
                      {a !== b && <GradFill />}
                    </View>
                  )}
                </View>
                <Text style={st.wrN}>{b ? `${a}/${b}` : '–'}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Bilan */}
        <View style={st.tile}>
          <Text style={st.h2}>Bilan du jour</Text>
          <TextInput
            style={st.note}
            multiline
            value={d.note || ''}
            onChangeText={setNote}
            editable={loaded}
            placeholder="Comment s'est passée la journée ? Ce qui a bloqué, ce que je retiens…"
            placeholderTextColor={C.mute}
            textAlignVertical="top"
            accessibilityLabel="Bilan du jour"
          />
        </View>

        {/* Récurrentes */}
        <View style={st.tile}>
          <Text style={st.h2}>Tous les jours</Text>
          {routine.length ? (
            routine.map((r, i) => (
              <View key={r.id} style={[st.rl, i < routine.length - 1 && st.rlLine]}>
                <View style={[st.dot, { backgroundColor: catOf(r.cat).color }]} />
                <Text style={[st.flex, st.ink]}>
                  {r.time ? <Text style={st.bold}>{r.time} </Text> : null}
                  {r.t}
                </Text>
                <Pressable style={st.ic} onPress={() => removeRoutine(r.id)} accessibilityLabel="Retirer de tous les jours">
                  <Icon name="x" size={18} color={C.mute} />
                </Pressable>
              </View>
            ))
          ) : (
            <Text style={st.hint}>Aucune activité récurrente pour l'instant.</Text>
          )}
          <Text style={st.hint}>
            Ces activités s'ajoutent toutes seules à chaque nouvelle journée. Active « Tous les jours » en ajoutant une activité pour la mettre ici.
          </Text>
        </View>
      </ScrollView>

      {/* Toast */}
      {toast && (
        <View style={[st.toast, { bottom: ins.bottom + 100 }]} accessibilityLiveRegion="polite">
          <Text style={[st.flexShrink, st.ink]}>{toast.msg}</Text>
          {toast.undo && (
            <Pressable style={st.toastBtn} onPress={undo}>
              <GradFill />
              <Text style={[st.bold, st.white]}>Annuler</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Barre flottante */}
      <View style={[st.dock, { bottom: ins.bottom + 16 }]}>
        <Pressable style={st.db} onPress={() => goTo(shift(cur, -1))} accessibilityLabel="Jour précédent">
          <Icon name="left" size={26} width={2} />
        </Pressable>
        <Pressable style={st.main} onPress={openForm} accessibilityRole="button">
          <GradFill />
          <Icon name="plus" size={22} width={2.6} />
          <Text style={st.mainTxt}>Ajouter</Text>
        </Pressable>
        <Pressable style={st.db} onPress={() => goTo(shift(cur, 1))} accessibilityLabel="Jour suivant">
          <Icon name="right" size={26} width={2} />
        </Pressable>
      </View>

      {calOpen && (
        <Calendar
          value={cur}
          now={now}
          marked={marked}
          onPick={k => {
            goTo(k);
            setCalOpen(false);
          }}
          onClose={() => setCalOpen(false)}
        />
      )}
    </View>
  );
}

function Card({ it, width, onToggle, onEdit, onDel }: { it: Item; width: number; onToggle: () => void; onEdit: () => void; onDel: () => void }) {
  const c = catOf(it.cat);
  return (
    <View style={[st.it, { width }, it.done && st.itDone]}>
      <View style={st.top}>
        <View style={[st.ico, { backgroundColor: lerp('#15151a', c.color, 0.18) }]}>
          <CatIcon cat={it.cat} />
        </View>
        <Pressable
          onPress={onToggle}
          style={[st.ck, it.done && st.ckOn]}
          accessibilityRole="switch"
          accessibilityState={{ checked: it.done }}
          accessibilityLabel={`Fait : ${it.t}`}
          hitSlop={6}
        >
          <View style={[st.knob, it.done && st.knobOn]} />
        </Pressable>
      </View>
      <Pressable onPress={onEdit} style={st.tx}>
        <Text style={[st.tt, it.done && st.ttDone]}>{it.t}</Text>
        <Text style={st.meta}>
          {it.time ? <Text style={[st.bold, st.ink]}>{it.time} · </Text> : null}
          {it.cat}
          {it.rid ? ' · tous les jours' : ''}
          {it.done && it.doneAt ? `\nFait à ${it.doneAt}` : ''}
        </Text>
      </Pressable>
      <View style={st.ft}>
        <Pressable style={st.ic} onPress={onEdit} accessibilityLabel="Modifier">
          <Icon name="pen" size={18} color={C.mute} width={2} />
        </Pressable>
        <Pressable style={st.ic} onPress={onDel} accessibilityLabel="Supprimer">
          <Icon name="x" size={18} color={C.mute} />
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  wrap: { paddingHorizontal: 18, gap: 16, maxWidth: 1000, width: '100%', alignSelf: 'center' },
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  ink: { color: C.ink },
  white: { color: '#fff' },
  bold: { fontWeight: '600', color: C.ink, fontSize: 16 },
  h2: { fontSize: 22, fontWeight: '600', color: C.ink, marginBottom: 12 },
  bar0: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rb: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#ffffff1f',
    backgroundColor: '#ffffff14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grp3: {
    flexDirection: 'row',
    gap: 2,
    borderWidth: 1,
    borderColor: '#ffffff1f',
    backgroundColor: '#ffffff14',
    borderRadius: 28,
    padding: 4,
  },
  grpBtn: { height: 44, minWidth: 48, borderRadius: 22, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  grpOn: { backgroundColor: '#ffffff1f' },
  grpTxt: { color: C.ink, fontWeight: '600', fontSize: 16 },
  hero: { alignItems: 'center' },
  pm: { color: C.mute, fontSize: 19, textAlign: 'center', marginTop: -4 },
  tile: { backgroundColor: C.tile, borderRadius: 28, padding: 20, borderWidth: 1, borderColor: '#ffffff0a' },
  glow: { overflow: 'hidden' },
  pt: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  bigi: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#ffffff10',
    borderWidth: 1,
    borderColor: '#ffffff14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  date: { color: C.ink, fontSize: 24, fontWeight: '600', lineHeight: 28 },
  cnt: { color: C.mute, fontSize: 16, marginTop: 2 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, backgroundColor: '#ffffff14', overflow: 'hidden', marginTop: 16 },
  seg: { flex: 1 },
  empty: { backgroundColor: C.tile, borderRadius: 26, padding: 24 },
  emptyTxt: { color: C.mute, textAlign: 'center', fontSize: 16 },
  grp: { marginTop: 8, marginBottom: 12, marginHorizontal: 4, fontSize: 14, fontWeight: '600', color: C.mute },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  it: { backgroundColor: C.tile, borderRadius: 26, padding: 16, gap: 12, borderWidth: 1, borderColor: '#ffffff0a' },
  itDone: { backgroundColor: '#17171b' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  ico: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffffff10',
  },
  ck: { width: 64, height: 38, borderRadius: 19, backgroundColor: '#3a3a44' },
  ckOn: { backgroundColor: C.green },
  knob: { position: 'absolute', top: 4, left: 4, width: 42, height: 30, borderRadius: 15, backgroundColor: '#fff' },
  knobOn: { left: 18 },
  tx: { gap: 4 },
  tt: { color: C.ink, fontSize: 19, fontWeight: '500', lineHeight: 23 },
  ttDone: { color: C.mute, textDecorationLine: 'line-through' },
  meta: { color: C.mute, fontSize: 14, lineHeight: 19 },
  ft: { flexDirection: 'row', justifyContent: 'flex-end', gap: 2, marginTop: -6, marginRight: -6, marginBottom: -8 },
  ic: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#ffffff26',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 18,
    minHeight: 64,
  },
  secB: { color: C.ink, fontSize: 17, fontWeight: '600' },
  secS: { color: C.mute, fontSize: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  end: { justifyContent: 'flex-end' },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    backgroundColor: C.tile2,
    paddingHorizontal: 14,
    fontSize: 16,
    color: C.ink,
  },
  time: { width: 96, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#ffffff14',
    backgroundColor: C.tile2,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 40,
  },
  chipTxt: { color: C.ink, fontSize: 14 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  rep: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: 12 },
  repTxt: { color: C.mute, fontSize: 16 },
  cancel: { height: 50, borderRadius: 16, backgroundColor: C.tile2, paddingHorizontal: 16, justifyContent: 'center' },
  go: { height: 50, borderRadius: 25, paddingHorizontal: 26, justifyContent: 'center', overflow: 'hidden' },
  hint: { fontSize: 13, color: C.mute, marginTop: 8, marginBottom: 8 },
  wr: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 6, minHeight: 44, borderRadius: 14 },
  wrCur: { backgroundColor: C.tile2 },
  wrLab: { width: 64, color: C.ink, fontSize: 14 },
  wb: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#ffffff12', overflow: 'hidden' },
  wbi: { height: '100%', borderRadius: 4, overflow: 'hidden' },
  wrN: { width: 44, textAlign: 'right', color: C.mute, fontSize: 13, fontVariant: ['tabular-nums'] },
  note: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    backgroundColor: C.tile2,
    padding: 14,
    fontSize: 16,
    color: C.ink,
  },
  rl: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46 },
  rlLine: { borderBottomWidth: 1, borderBottomColor: C.line },
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#2a2a31',
    borderRadius: 18,
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: 1,
    borderColor: '#ffffff1a',
    minHeight: 52,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } }, android: { elevation: 10 } }),
  },
  toastBtn: { minHeight: 40, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', overflow: 'hidden' },
  dock: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 40,
    backgroundColor: '#2a2a31f0',
    borderWidth: 1,
    borderColor: '#ffffff1f',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 15, shadowOffset: { width: 0, height: 12 } }, android: { elevation: 12 } }),
  },
  db: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  main: {
    height: 58,
    borderRadius: 29,
    paddingHorizontal: 26,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  mainTxt: { color: '#fff', fontSize: 18, fontWeight: '500' },
});
