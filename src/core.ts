/**
 * Logique commune à l'app mobile (React Native) et à la version web (web/).
 * Aucune dépendance à une plateforme ici.
 */
export type Item = {
  id: string;
  t: string;
  time: string;
  cat: string;
  done: boolean;
  doneAt?: string | null;
  rid?: string | null;
};
export type Day = { key: string; note: string; items: Item[]; virtual?: boolean };
export type Routine = { id: string; t: string; time: string; cat: string };
export type State = { days: Record<string, Day>; routine: Routine[] };

export const COLORS = {
  bg: '#0f0f12',
  tile: '#1c1c21',
  tile2: '#24242b',
  ink: '#f4f4f6',
  mute: '#9b9ba6',
  line: '#2c2c34',
  pink: '#f2675a',
  vio: '#b76cf0',
  green: '#2fd38a',
};

export const CATS: { name: string; color: string; paths: string[] }[] = [
  {
    name: 'Travail',
    color: '#ffb547',
    paths: [
      'M6 7h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z',
      'M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18',
    ],
  },
  {
    name: 'Démarches',
    color: '#4ea3ff',
    paths: ['M6 3h8l4 4v14H6z', 'M14 3v4h4M9 13h6M9 17h6'],
  },
  { name: 'Sport', color: '#3ddc84', paths: ['M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12'] },
  {
    name: 'Révisions',
    color: '#f472d0',
    paths: ['M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z', 'M4 21V5M8 7h7'],
  },
  {
    name: 'Maison',
    color: '#5ee3d0',
    paths: ['M3 11l9-7 9 7', 'M5 10v10h14V10', 'M10 20v-5h4v5'],
  },
  {
    name: 'Perso',
    color: '#a78bfa',
    paths: ['M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'],
  },
];
export const catOf = (c: string) => CATS.find(x => x.name === c) ?? CATS[5];

export const SUG: [string, string, string][] = [
  ['Déclarer mes heures', 'Travail', '18:00'],
  ['Envoyer des candidatures', 'Démarches', ''],
  ['Séance de sport', 'Sport', ''],
  ['Leçon de langue', 'Révisions', ''],
  ['Courses', 'Maison', ''],
];

export const uid = () => Math.random().toString(36).slice(2, 10);

const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Couleur entre a (t=0) et b (t=1). */
export const lerp = (a: string, b: string, t: number) => {
  const A = rgb(a);
  const B = rgb(b);
  return (
    '#' +
    A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')
  );
};

// ---- Dates (sans Intl, pour un rendu identique sur tous les moteurs JS) ----
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const JC = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (k: string) => {
  const [a, b, c] = k.split('-').map(Number);
  return new Date(a, b - 1, c);
};
export const shift = (k: string, n: number) => {
  const d = parse(k);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
export const today = () => ymd(new Date());
export const hm = () => {
  const d = new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
};
export const longLabel = (k: string) => {
  const d = parse(k);
  return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
};
export const shortLabel = (k: string) => {
  const d = parse(k);
  return `${JC[d.getDay()]} ${d.getDate()}`;
};
/** « décembre 2026 » pour le mois (0-11) de l'année donnée. */
export const monthLabel = (y: number, m: number) => `${MOIS[m]} ${y}`;
/** Initiales des jours, semaine commençant le lundi. */
export const WEEK_HEAD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
/** Cases du mois (semaines du lundi au dimanche) : la clé du jour, ou null pour une case vide. */
export function monthGrid(y: number, m: number): (string | null)[] {
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) {
    cells.push(ymd(new Date(y, m, d)));
  }
  while (cells.length % 7) {
    cells.push(null);
  }
  return cells;
}
/** Ajoute n mois à (année, mois). */
export const addMonths = (y: number, m: number, n: number): [number, number] => {
  const t = y * 12 + m + n;
  return [Math.floor(t / 12), ((t % 12) + 12) % 12];
};
export const fmtTime = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d;
};
export const validTime = (v: string) => !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// ---- Jours ----
/** Le jour enregistré, ou un jour « virtuel » pré-rempli avec les activités récurrentes. */
export function getDay(s: State, k: string): Day {
  const d = s.days[k];
  if (d) {
    return d;
  }
  return {
    key: k,
    note: '',
    virtual: true,
    items:
      k >= today()
        ? s.routine.map(r => ({ id: 'r-' + r.id, rid: r.id, t: r.t, time: r.time, cat: r.cat, done: false }))
        : [],
  };
}
/** Rend un jour réel dans un brouillon d'état, puis le renvoie. */
export function materialize(s: State, k: string): Day {
  if (!s.days[k]) {
    const v = getDay(s, k);
    delete v.virtual;
    s.days[k] = v;
  }
  return s.days[k];
}

// ---- Sérialisation ----
export const STORAGE_KEY = 'majournee-v1';
export const emptyState = (): State => ({ days: {}, routine: [] });
export function fromJSON(raw: string | null): State {
  try {
    const v = JSON.parse(raw || 'null');
    if (v) {
      return { days: v.days || {}, routine: v.routine || [] };
    }
  } catch {}
  return emptyState();
}
