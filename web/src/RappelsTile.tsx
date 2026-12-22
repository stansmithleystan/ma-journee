import { useEffect, useState } from 'react';
import { lastPush } from './miroir';
import type { RappelState } from './rappels';

// Firebase n'est chargé que pour ce bloc, après l'ouverture du site.
const lib = () => import('./rappels');

const TEXT: Record<RappelState | 'loading', string> = {
  loading: '',
  unsupported: "Ce navigateur ne permet pas les notifications. Sur Android, ouvre le site dans Chrome.",
  'install-first':
    "Sur iPhone, ajoute d'abord le site à l'écran d'accueil (bouton Partager, puis « Sur l'écran d'accueil »), puis ouvre-le depuis l'icône.",
  blocked: 'Les notifications sont bloquées pour ce site. Autorise-les dans les réglages du téléphone, puis reviens ici.',
  off: "Reçois un rappel de ce qu'il te reste à faire toutes les 2 heures, de 9h à 21h.",
  on: 'Rappels activés : toutes les 2 heures, de 9h à 21h, tu reçois ce qu’il te reste à faire.',
};

/** Bloc « Rappels » : activer ou couper les notifications toutes les 2 heures. */
export function RappelsTile() {
  const [state, setState] = useState<RappelState | 'loading'>('loading');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [last, setLast] = useState<Date | null>(null);

  // Relu à chaque retour sur l'appli : un rappel a pu arriver entre-temps.
  useEffect(() => {
    const read = () => {
      if (document.visibilityState === 'visible') {
        lastPush().then(setLast);
      }
    };
    read();
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, []);

  useEffect(() => {
    lib()
      .then(async m => {
        setState(await m.rappelState());
        await m.refreshRappels();
      })
      .catch(() => setState('unsupported'));
  }, []);

  const run = async (on: boolean) => {
    setBusy(true);
    setErr('');
    try {
      const m = await lib();
      setState(on ? await m.enableRappels() : await m.disableRappels());
    } catch {
      setErr("Impossible d'activer les rappels pour l'instant. Vérifie ta connexion et réessaie.");
    } finally {
      setBusy(false);
    }
  };

  if (state === 'loading') {
    return null;
  }
  return (
    <section className="tile">
      <h2>Rappels</h2>
      <p className="rap-txt">{TEXT[state]}</p>
      {state === 'on' && (
        <p className="rap-txt">
          {last
            ? `Dernier rappel reçu par cet appareil : ${last.toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.`
            : 'Aucun rappel reçu par cet appareil pour l’instant.'}
        </p>
      )}
      {state === 'off' && (
        <button className="go rap-btn" onClick={() => run(true)} disabled={busy}>
          {busy ? 'Activation…' : 'Activer les rappels'}
        </button>
      )}
      {state === 'on' && (
        <button className="rap-off" onClick={() => run(false)} disabled={busy}>
          Couper les rappels
        </button>
      )}
      {err && (
        <p className="st" role="alert">
          {err}
        </p>
      )}
    </section>
  );
}
