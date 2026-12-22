/**
 * Rappels toutes les 2 heures (9h-21h) par Firebase Cloud Messaging.
 *
 * - Le site enregistre l'adresse de notification du téléphone dans Firestore (rappels/{token}).
 * - La Cloud Function planifiée (firebase/functions) envoie un signal à chaque adresse.
 * - Le service worker (public/sw.js) affiche ce qui reste à faire, à partir de la liste
 *   recopiée ici dans IndexedDB : les activités ne quittent pas l'appareil.
 */
import { initializeApp } from 'firebase/app';
import { deleteDoc, doc, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { deleteToken, getMessaging, getToken, isSupported } from 'firebase/messaging';

// Configuration publique de l'application web Firebase (pas un secret).
const firebaseConfig = {
  apiKey: 'AIzaSyCJ4bE1xSDU7TMOsS_26QG0_Hbz-XRPW-A',
  authDomain: 'ma-journee-4f59e.firebaseapp.com',
  projectId: 'ma-journee-4f59e',
  storageBucket: 'ma-journee-4f59e.firebasestorage.app',
  messagingSenderId: '69301400844',
  appId: '1:69301400844:web:70da7a009c4e517e4f8529',
};
/** Clé publique « Certificats Web Push » (console Firebase > Paramètres > Cloud Messaging). */
export const VAPID_KEY = 'BIH7pgTnVGNRz9OT2fvAgb3qmHIzjEKMMe6oleR11GKvHnwPb8tg2ZOTroEzoA1YzwElVOL1MollkXt44msy29U';

const ON_KEY = 'majournee-rappels';
const app = initializeApp(firebaseConfig);

// ---- État ----
export type RappelState = 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on';

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export async function rappelState(): Promise<RappelState> {
  if (isIOS() && !standalone()) {
    // Sur iPhone, les notifications n'existent que pour le site ajouté à l'écran d'accueil.
    return 'install-first';
  }
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !(await isSupported())) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') {
    return 'blocked';
  }
  return Notification.permission === 'granted' && localStorage.getItem(ON_KEY) ? 'on' : 'off';
}

async function register() {
  const base = import.meta.env.BASE_URL;
  const reg = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
  await navigator.serviceWorker.ready;
  return reg;
}

/** Inscription en cours (au lancement ou après un appui), pour que « Couper » l'attende. */
let pending: Promise<void> | null = null;
const track = (p: Promise<void>) => {
  pending = p.finally(() => {
    if (pending === p) {
      pending = null;
    }
  });
  return pending;
};

/** Enregistre (ou rafraîchit) l'adresse de notification de cet appareil. */
async function subscribe() {
  const reg = await register();
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
  const old = localStorage.getItem(ON_KEY);
  if (old && old !== token) {
    await deleteDoc(doc(getFirestore(app), 'rappels', old)).catch(() => {});
  }
  await setDoc(doc(getFirestore(app), 'rappels', token), { token, updatedAt: serverTimestamp() });
  localStorage.setItem(ON_KEY, token);
}

/** À appeler depuis un appui (obligatoire sur iPhone pour demander l'autorisation). */
export async function enableRappels(): Promise<RappelState> {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return perm === 'denied' ? 'blocked' : 'off';
  }
  await track(subscribe());
  return 'on';
}

export async function disableRappels(): Promise<RappelState> {
  // Une inscription encore en cours la réécrirait après coup : on l'attend d'abord.
  await pending?.catch(() => {});
  const token = localStorage.getItem(ON_KEY);
  localStorage.removeItem(ON_KEY);
  if (token) {
    await deleteDoc(doc(getFirestore(app), 'rappels', token)).catch(() => {});
  }
  await deleteToken(getMessaging(app)).catch(() => {});
  return 'off';
}

/** Au lancement : si les rappels sont actifs, on rafraîchit l'adresse (elle change de temps en temps). */
export async function refreshRappels() {
  if ((await rappelState()) === 'on') {
    await track(subscribe()).catch(() => {});
  }
}
