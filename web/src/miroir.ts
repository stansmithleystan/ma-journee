import type { State } from '../../src/core';

/**
 * Copie la liste dans IndexedDB pour le service worker des rappels (public/sw.js),
 * qui ne peut pas lire localStorage. Rien ne quitte l'appareil.
 */
function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('majournee', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
}

export async function mirrorState(s: State) {
  try {
    const db = await idb();
    db.transaction('kv', 'readwrite').objectStore('kv').put(JSON.stringify(s), 'state');
  } catch {
    // Sans IndexedDB, la notification dira simplement de noter ce qu'il y a à faire.
  }
}
