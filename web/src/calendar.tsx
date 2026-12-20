import { useEffect, useRef, useState } from 'react';
import { WEEK_HEAD, addMonths, longLabel, monthGrid, monthLabel, parse } from '../../src/core';
import { Icon } from './graphics';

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

/** Calendrier en feuille modale : mois par mois, ou année par année pour aller loin. */
export function Calendar({ value, now, marked, onPick, onClose }: Props) {
  const d = parse(value);
  const [[y, m], setYm] = useState<[number, number]>([d.getFullYear(), d.getMonth()]);
  const go = (n: number) => setYm(addMonths(y, m, n));
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sheet.current?.querySelector<HTMLButtonElement>('.cal-day.sel, .cal-day.today')?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    // Le calendrier garde ses touches : pas de changement de jour derrière.
    e.stopPropagation();
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div className="cal-back" onClick={onClose} onKeyDown={onKey}>
      <div
        ref={sheet}
        className="cal"
        role="dialog"
        aria-modal="true"
        aria-label="Choisir un jour"
        onClick={e => e.stopPropagation()}
      >
        <div className="cal-head">
          <button className="cal-nav" onClick={() => go(-12)} aria-label="Année précédente">
            «
          </button>
          <button className="cal-nav" onClick={() => go(-1)} aria-label="Mois précédent">
            <Icon name="left" width={2.4} />
          </button>
          <h2 className="cal-title" aria-live="polite">
            {monthLabel(y, m)}
          </h2>
          <button className="cal-nav" onClick={() => go(1)} aria-label="Mois suivant">
            <Icon name="right" width={2.4} />
          </button>
          <button className="cal-nav" onClick={() => go(12)} aria-label="Année suivante">
            »
          </button>
        </div>

        <div className="cal-grid" role="grid">
          {WEEK_HEAD.map((h, i) => (
            <span key={i} className="cal-wd" aria-hidden="true">
              {h}
            </span>
          ))}
          {monthGrid(y, m).map((k, i) =>
            k ? (
              <button
                key={k}
                className={'cal-day' + (k === value ? ' sel' : '') + (k === now ? ' today' : '')}
                onClick={() => onPick(k)}
                aria-label={longLabel(k) + (marked.has(k) ? ', activités prévues' : '')}
                aria-current={k === value ? 'date' : undefined}
              >
                {parse(k).getDate()}
                {marked.has(k) && <i className="cal-dot" />}
              </button>
            ) : (
              <span key={'e' + i} />
            ),
          )}
        </div>

        <div className="cal-foot">
          <button className="cal-today" onClick={() => onPick(now)}>
            Aujourd'hui
          </button>
          <button className="cal-close" onClick={onClose} aria-label="Fermer">
            <Icon name="x" width={2.4} />
          </button>
        </div>
      </div>
    </div>
  );
}
