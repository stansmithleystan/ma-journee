/* Ma journée — service worker des rappels.
 *
 * Toutes les 2 heures, de 9h à 21h, la Cloud Function « rappels » (firebase/functions) envoie
 * un simple signal par Firebase Cloud Messaging. Ce fichier le reçoit, lit la liste du
 * jour enregistrée sur l'appareil (IndexedDB, recopiée par le site) et affiche ce qui
 * reste à faire. Les activités ne quittent jamais l'appareil.
 */

const DB = 'majournee';
const STORE = 'kv';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

function readState() {
  return new Promise(resolve => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => resolve(null);
    open.onsuccess = () => {
      const tx = open.result.transaction(STORE, 'readonly');
      const get = tx.objectStore(STORE).get('state');
      get.onsuccess = () => {
        try {
          resolve(JSON.parse(get.result || 'null'));
        } catch {
          resolve(null);
        }
      };
      get.onerror = () => resolve(null);
    };
  });
}

/** Note l'heure de réception, affichée dans le bloc « Rappels » : on sait ainsi si le signal est arrivé. */
function noteReceived() {
  return new Promise(resolve => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => resolve();
    open.onsuccess = () => {
      const tx = open.result.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(Date.now(), 'lastPush');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    };
  });
}

const pad = n => String(n).padStart(2, '0');
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Ce qui reste à faire aujourd'hui (même règle que getDay dans src/core.ts). */
function leftToday(state) {
  if (!state) {
    return null;
  }
  const day = (state.days || {})[todayKey()];
  const items = day ? day.items || [] : (state.routine || []).map(r => ({ t: r.t, time: r.time, done: false }));
  const left = items
    .filter(x => !x.done)
    .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  return { total: items.length, left };
}

function message(info) {
  if (!info || info.total === 0) {
    return "Rien de prévu aujourd'hui : note ce que tu dois faire.";
  }
  if (info.left.length === 0) {
    return "Tout est fait pour aujourd'hui, bravo !";
  }
  const names = info.left.slice(0, 4).map(x => (x.time ? `${x.time} ${x.t}` : x.t));
  const more = info.left.length > 4 ? ` et ${info.left.length - 4} autre(s)` : '';
  const n = info.left.length;
  return `Il te reste ${n} chose${n > 1 ? 's' : ''} à faire : ${names.join(', ')}${more}.`;
}

/**
 * Chaque rappel a sa propre étiquette : avec une étiquette commune, l'iPhone peut remplacer
 * l'ancien rappel sans bannière ni son. On retire ensuite les anciens pour n'en garder qu'un.
 */
async function showReminder() {
  const state = await readState();
  const tag = `rappel-${Date.now()}`;
  await self.registration.showNotification('Ma journée', {
    body: message(leftToday(state)),
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag,
    lang: 'fr',
  });
  const shown = await self.registration.getNotifications().catch(() => []);
  shown.filter(n => n.tag !== tag).forEach(n => n.close());
}

self.addEventListener('push', e => e.waitUntil(Promise.all([showReminder(), noteReceived()])));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = self.registration.scope;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const open = list.find(c => c.url.startsWith(url));
      return open ? open.focus() : self.clients.openWindow(url);
    }),
  );
});
