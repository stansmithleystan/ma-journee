import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  CATS,
  COLORS as C,
  STORAGE_KEY,
  SUG,
  catOf,
  fromJSON,
  getDay,
  hm,
  lerp,
  longLabel,
  materialize,
  shift,
  shortLabel,
  today,
  uid,
} from '../../src/core';
import type { Item, State } from '../../src/core';
import { CalendarIcon, CatIcon, Icon, Mascot } from './graphics';
import { Intro } from './intro';
import { Calendar } from './calendar';

type Toast = { msg: string; undo: boolean } | null;
const EMPTY_FORM = { t: '', time: '', cat: CATS[0].name, rep: false };
const GROUPS: [string, (x: Item) => boolean][] = [
  ['Matin', x => !!x.time && x.time < '12:00'],
  ['Après-midi', x => x.time >= '12:00' && x.time < '18:00'],
  ['Soir', x => x.time >= '18:00'],
  ['Dans la journée', x => !x.time],
];
const byTime = (a: { time: string }, b: { time: string }) => (a.time || '99').localeCompare(b.time || '99');
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function loadState(): State {
  try {
    return fromJSON(localStorage.getItem(STORAGE_KEY));
  } catch {
    return fromJSON(null);
  }
}

export default function App() {
  const [S, setS] = useState<State>(loadState);
  const [cur, setCur] = useState(today());
  const [now, setNow] = useState(today());
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [saveErr, setSaveErr] = useState(false);
  const lastDel = useRef<{ k: string; it: Item; i: number } | null>(null);
  const toastT = useRef<number | undefined>(undefined);
  const nowRef = useRef(now);
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLInputElement>(null);

  // Sauvegarde automatique.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
        setSaveErr(false);
      } catch {
        setSaveErr(true);
      }
    }, 250);
    return () => clearTimeout(id);
  }, [S]);

  // Synchronisation entre onglets.
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setS(fromJSON(e.newValue));
      }
    };
    addEventListener('storage', on);
    return () => removeEventListener('storage', on);
  }, []);

  // Passage à minuit.
  useEffect(() => {
    const check = () => {
      const t = today();
      if (t !== nowRef.current) {
        const prev = nowRef.current;
        nowRef.current = t;
        setNow(t);
        setCur(c => (c === prev ? t : c));
      }
    };
    const id = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  const showToast = useCallback((msg: string, undo = false) => {
    setToast({ msg, undo });
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => {
      setToast(null);
      lastDel.current = null;
    }, 5000);
  }, []);

  const update = useCallback(
    (fn: (s: State) => void) =>
      setS(prev => {
        const s: State = structuredClone(prev);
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

  // Flèches du clavier pour changer de jour.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select,button')) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        setCur(c => shift(c, -1));
      } else if (e.key === 'ArrowRight') {
        setCur(c => shift(c, 1));
      }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);

  const d = getDay(S, cur);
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
  const message = !tot
    ? 'Une nouvelle journée commence ici !'
    : n === tot
      ? 'Tout est fait. Bravo, journée réussie !'
      : `Encore ${tot - n} ${tot - n > 1 ? 'activités' : 'activité'} à faire, tu es à ${pct} %`;

  // ---- Actions ----
  const openForm = () => {
    formRef.current?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => textRef.current?.focus({ preventScroll: true }), 350);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = form.t.trim();
    const { time, cat, rep } = form;
    if (!t) {
      textRef.current?.focus();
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
    textRef.current?.focus();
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

  const sorted = [...items].sort(byTime);
  const week = Array.from({ length: 7 }, (_, j) => shift(cur, j - 6));
  const routine = [...S.routine].sort(byTime);
  const segs = items.map(x => x.done).sort((a, b) => Number(b) - Number(a));

  return (
    <>
      <div className="wrap">
        <header className="bar0">
          <button className="rb" onClick={openForm} aria-label="Ajouter une activité">
            <Icon name="plus" width={2.4} />
          </button>
          <div className="grp3">
            <button onClick={() => goTo(shift(cur, -1))} aria-label="Jour précédent">
              <Icon name="left" width={2.4} />
            </button>
            <button
              className={cur !== now ? 'on' : ''}
              onClick={() => setCalOpen(true)}
              aria-haspopup="dialog"
              aria-label="Choisir un jour dans le calendrier"
            >
              Aujourd'hui
            </button>
            <button onClick={() => goTo(shift(cur, 1))} aria-label="Jour suivant">
              <Icon name="right" width={2.4} />
            </button>
          </div>
        </header>
        <div className="hero">
          <Mascot />
          <p className="pm" aria-live="polite">
            {message}
          </p>
          {saveErr && <p className="st">Impossible d'enregistrer sur cet appareil</p>}
        </div>
      </div>

      <main className="wrap">
        <div className="col">
          <section className="tile glowc">
            <div className="pt">
              <div className="bigi">
                <CalendarIcon />
              </div>
              <div>
                <h1 className="date">{dateLabel}</h1>
                <div className="cnt">
                  {n}/{tot} faites
                </div>
              </div>
            </div>
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={tot} aria-valuenow={n} aria-label="Progression du jour">
              {segs.map((on, i) => (
                <b key={i} style={on ? { background: n === tot ? C.green : lerp(C.pink, C.vio, tot > 1 ? i / (tot - 1) : 0) } : undefined} />
              ))}
            </div>
          </section>

          {!sorted.length ? (
            <div className="empty">Ajoute ce que tu dois faire dans la journée, puis coche au fur et à mesure.</div>
          ) : (
            <ul className="list">
              {GROUPS.map(([g, f]) => {
                const xs = sorted.filter(f);
                if (!xs.length) {
                  return null;
                }
                return [
                  <li key={g} className="grp">
                    {g}
                  </li>,
                  ...xs.map(x => <Card key={x.id} it={x} onToggle={() => toggle(x.id)} onEdit={() => edit(x)} onDel={() => del(x.id)} />),
                ];
              })}
            </ul>
          )}

          {items.some(x => !x.done && !x.rid) && (
            <button className="sec" onClick={carry}>
              <span className="ico" style={{ background: lerp('#15151a', '#ffb547', 0.18) }}>
                <Icon name="arrow" color="#ffb547" />
              </span>
              <span>
                <b>Reporter à demain</b>
                <small>Envoie au lendemain ce qui n'est pas fait</small>
              </span>
            </button>
          )}
        </div>

        <aside className="col">
          <form className="add tile" ref={formRef} onSubmit={submit} autoComplete="off">
            <h2>{editId ? 'Modifier l’activité' : 'Nouvelle activité'}</h2>
            <div className="row">
              <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} aria-label="Heure (facultatif)" />
              <input
                ref={textRef}
                type="text"
                value={form.t}
                onChange={e => setForm(f => ({ ...f, t: e.target.value }))}
                placeholder="Ce que je dois faire…"
                aria-label="Activité"
                maxLength={140}
                enterKeyHint="done"
              />
            </div>
            <div className="chips" role="radiogroup" aria-label="Catégorie">
              {CATS.map(c => {
                const on = form.cat === c.name;
                return (
                  <button
                    type="button"
                    key={c.name}
                    role="radio"
                    aria-checked={on}
                    className="chip"
                    style={on ? { borderColor: c.color, background: lerp(C.tile2, c.color, 0.2) } : undefined}
                    onClick={() => setForm(f => ({ ...f, cat: c.name }))}
                  >
                    <span className="dot" style={{ background: c.color }} />
                    {c.name}
                  </button>
                );
              })}
            </div>
            <label className="rep">
              Tous les jours
              <input type="checkbox" role="switch" checked={form.rep} onChange={e => setForm(f => ({ ...f, rep: e.target.checked }))} />
            </label>
            <div className="row end">
              {editId && (
                <button type="button" className="cancel" onClick={resetForm}>
                  Annuler
                </button>
              )}
              <button className="go">{editId ? 'Enregistrer' : 'Ajouter'}</button>
            </div>
            <div className="chips">
              <span className="hint">Ajout rapide :</span>
              {SUG.map((s, i) => (
                <button type="button" key={s[0]} className="chip" onClick={() => quickAdd(i)}>
                  {s[0]}
                </button>
              ))}
            </div>
          </form>

          <section className="tile">
            <h2>Ma semaine</h2>
            <div className="wk">
              {week.map(k => {
                const xs = getDay(S, k).items;
                const a = xs.filter(x => x.done).length;
                const b = xs.length;
                const p = b ? Math.round((a / b) * 100) : 0;
                return (
                  <button key={k} className={'wr' + (k === cur ? ' cur' : '')} onClick={() => goTo(k)}>
                    <span>{shortLabel(k)}</span>
                    <span className="wb">
                      <i className={b && a === b ? 'full' : ''} style={{ width: p + '%' }} />
                    </span>
                    <em>{b ? `${a}/${b}` : '–'}</em>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="tile">
            <h2>Bilan du jour</h2>
            <textarea
              className="note"
              value={d.note || ''}
              onChange={e => setNote(e.target.value)}
              placeholder="Comment s'est passée la journée ? Ce qui a bloqué, ce que je retiens…"
              aria-label="Bilan du jour"
            />
          </section>

          <section className="tile">
            <h2>Tous les jours</h2>
            <ul className="rl">
              {routine.length ? (
                routine.map(r => (
                  <li key={r.id}>
                    <span className="dot" style={{ background: catOf(r.cat).color }} />
                    <span>
                      {r.time && <b>{r.time} </b>}
                      {r.t}
                    </span>
                    <button className="ic" onClick={() => removeRoutine(r.id)} aria-label={`Retirer « ${r.t} » de tous les jours`}>
                      <Icon name="x" />
                    </button>
                  </li>
                ))
              ) : (
                <li>
                  <span className="hint">Aucune activité récurrente pour l'instant.</span>
                </li>
              )}
            </ul>
            <p className="hint">
              Ces activités s'ajoutent toutes seules à chaque nouvelle journée. Coche « Tous les jours » en ajoutant une activité pour la mettre ici.
            </p>
          </section>
        </aside>
      </main>

      <nav className="dock" aria-label="Navigation">
        <button className="db" onClick={() => goTo(shift(cur, -1))} aria-label="Jour précédent">
          <Icon name="left" width={2} />
        </button>
        <button className="main" onClick={openForm}>
          <Icon name="plus" width={2.6} />
          Ajouter
        </button>
        <button className="db" onClick={() => goTo(shift(cur, 1))} aria-label="Jour suivant">
          <Icon name="right" width={2} />
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status">
          <span>{toast.msg}</span>
          {toast.undo && <button onClick={undo}>Annuler</button>}
        </div>
      )}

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

      <Intro />
    </>
  );
}

function Card({ it, onToggle, onEdit, onDel }: { it: Item; onToggle: () => void; onEdit: () => void; onDel: () => void }) {
  const c = catOf(it.cat);
  return (
    <li className={'it' + (it.done ? ' done' : '')}>
      <div className="top">
        <span className="ico" style={{ background: lerp('#15151a', c.color, 0.18) }}>
          <CatIcon cat={it.cat} />
        </span>
        <button className="ck" role="switch" aria-checked={it.done} aria-label={`Fait : ${it.t}`} onClick={onToggle}>
          <i />
        </button>
      </div>
      <div className="tx" onClick={onEdit}>
        <span className="tt">{it.t}</span>
        <span className="meta">
          {it.time && <b>{it.time} · </b>}
          {it.cat}
          {it.rid ? ' · tous les jours' : ''}
          {it.done && it.doneAt && (
            <>
              <br />
              Fait à {it.doneAt}
            </>
          )}
        </span>
      </div>
      <div className="ft">
        <button className="ic" onClick={onEdit} aria-label={`Modifier « ${it.t} »`}>
          <Icon name="pen" width={2} />
        </button>
        <button className="ic" onClick={onDel} aria-label={`Supprimer « ${it.t} »`}>
          <Icon name="x" />
        </button>
      </div>
    </li>
  );
}
