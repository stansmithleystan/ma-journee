/**
 * Ma journée — envoi des rappels push.
 *
 * Cloud Scheduler déclenche cette fonction à 9h, 12h, 15h, 18h et 21h (heure de Paris).
 * Elle envoie un signal par Firebase Cloud Messaging à chaque appareil inscrit
 * (collection Firestore « rappels », remplie par le site). Le téléphone affiche
 * lui-même ce qui reste à faire (web/public/sw.js) : les activités ne quittent pas l'appareil.
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions';
import { onSchedule } from 'firebase-functions/v2/scheduler';

initializeApp();

// Adresses qui n'existent plus (appli désinstallée, notifications coupées) : on les retire.
const MORTS = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

export const rappels = onSchedule(
  { schedule: '0 9,12,15,18,21 * * *', timeZone: 'Europe/Paris', region: 'us-central1', retryCount: 0 },
  async () => {
    const db = getFirestore();
    const tokens = (await db.collection('rappels').get()).docs.map(d => d.id);
    if (!tokens.length) {
      logger.info('Aucun appareil inscrit.');
      return;
    }

    const res = await getMessaging().sendEach(
      tokens.map(token => ({
        token,
        data: { type: 'rappel' },
        // Un rappel en retard de plus d'une heure n'a plus d'intérêt.
        webpush: { headers: { Urgency: 'high', TTL: '3600' } },
      })),
    );

    const aRetirer = res.responses.flatMap((r, i) => (!r.success && MORTS.includes(r.error?.code) ? [tokens[i]] : []));
    await Promise.all(aRetirer.map(t => db.collection('rappels').doc(t).delete()));

    const autres = res.responses.filter(r => !r.success && !MORTS.includes(r.error?.code));
    logger.info(`${res.successCount} envoyé(s), ${aRetirer.length} appareil(s) retiré(s), ${autres.length} autre(s) erreur(s).`);
    for (const r of autres) {
      logger.warn('Erreur d’envoi', { code: r.error?.code, message: r.error?.message });
    }
  },
);
