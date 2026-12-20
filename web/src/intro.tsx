import { useEffect, useState } from 'react';
import { CATS, longLabel, today } from '../../src/core';
import { CatIcon, Icon, Mascot } from './graphics';

/* ---- Coureur (mêmes mouvements que dans l'app mobile, src/runner.tsx) ---- */

const SKIN = '#5b3a24';
const SKIN_FAR = '#472c1b';
const HAIR = '#141414';
const SHIRT = '#f2675a';
const SHIRT_FAR = '#c9503f';
const SHORTS = '#b76cf0';
const SHORTS_FAR = '#8f4fc0';
const SHOE = '#f4f4f6';
const SOLE = '#2fd38a';

/** Durée d'une foulée complète (deux pas), en ms. */
const STRIDE = 640;

// Angles des articulations selon la phase a de la foulée (rotation positive = sens horaire ; le coureur va vers la droite).
const thigh = (a: number) => -40 * Math.sin(a);
const knee = (a: number) => 12 + 95 * Math.pow(Math.max(0, Math.cos(a + 0.35)), 1.4);
const arm = (a: number) => 48 * Math.sin(a);
const elbow = (a: number) => -92 - 14 * Math.sin(a);

/** Génère des @keyframes CSS en échantillonnant f sur une foulée. */
function frames(name: string, f: (a: number) => string, steps = 24) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    out.push(`${((k / steps) * 100).toFixed(2)}%{transform:${f((k / steps) * 2 * Math.PI)}}`);
  }
  return `@keyframes ${name}{${out.join('')}}`;
}
const rot = (f: (a: number) => number) => (a: number) => `rotate(${f(a).toFixed(2)}deg)`;

const RUNNER_CSS = [
  frames('rn-thigh', rot(thigh)),
  frames('rn-knee', rot(knee)),
  frames('rn-arm', rot(arm)),
  frames('rn-elbow', rot(elbow)),
  frames('rn-bob', a => `translateY(${(-9 * Math.abs(Math.sin(a))).toFixed(2)}px)`),
  frames('rn-lean', a => `rotate(${(13 + 2 * Math.sin(2 * a)).toFixed(2)}deg)`),
  frames('rn-shadow', a => `scaleX(${(1 - 0.28 * Math.abs(Math.sin(a))).toFixed(3)})`),
  `@keyframes rn-track{to{transform:translateX(-50px)}}`,
  `@keyframes rn-speed{0%,100%{opacity:.15}50%{opacity:.65}}`,
  `.rn *{animation-duration:${STRIDE}ms;animation-timing-function:linear;animation-iteration-count:infinite}`,
  `.rn .far{animation-delay:-${STRIDE / 2}ms}`,
  `.rn .thigh{animation-name:rn-thigh;transform-origin:96px 118px}`,
  `.rn .shin{animation-name:rn-knee;transform-origin:96px 162px}`,
  `.rn .upper{animation-name:rn-arm;transform-origin:96px 70px}`,
  `.rn .fore{animation-name:rn-elbow;transform-origin:96px 93.5px}`,
  `.rn .body{animation-name:rn-bob}`,
  `.rn .torso{animation-name:rn-lean;transform-origin:96px 124px}`,
  `.rn .shadow{animation-name:rn-shadow;transform-origin:96px 196px}`,
  `.rn .track{animation-name:rn-track;animation-duration:${STRIDE / 2}ms}`,
  `.rn .speed{animation-name:rn-speed;animation-duration:${STRIDE / 2}ms}`,
].join('\n');

function Leg({ far }: { far?: boolean }) {
  const skin = far ? SKIN_FAR : SKIN;
  return (
    <g className={far ? 'thigh far' : 'thigh'}>
      <rect x="86" y="108" width="20" height="54" rx="10" fill={skin} />
      <rect x="86" y="108" width="20" height="30" rx="10" fill={far ? SHORTS_FAR : SHORTS} />
      <g className={far ? 'shin far' : 'shin'}>
        <rect x="87.5" y="153.5" width="17" height="52" rx="8.5" fill={skin} />
        <rect x="85.5" y="191.5" width="30" height="15" rx="7" fill={SHOE} />
        <rect x="85.5" y="202.5" width="30" height="4" rx="2" fill={SOLE} />
      </g>
    </g>
  );
}

function Arm({ far }: { far?: boolean }) {
  const skin = far ? SKIN_FAR : SKIN;
  return (
    <g className={far ? 'upper far' : 'upper'}>
      <rect x="88.5" y="62.5" width="15" height="38" rx="7.5" fill={skin} />
      <rect x="88.5" y="62.5" width="15" height="18" rx="7.5" fill={far ? SHIRT_FAR : SHIRT} />
      <g className={far ? 'fore far' : 'fore'}>
        <rect x="89.5" y="87" width="13" height="32" rx="6.5" fill={skin} />
        <circle cx="96" cy="115.5" r="7.5" fill={skin} />
      </g>
    </g>
  );
}

/** Homme noir qui court, avec piste qui défile et lignes de vitesse. */
export function Runner() {
  return (
    <svg className="rn" viewBox="0 0 200 215" role="img" aria-label="Un homme qui court">
      <style>{RUNNER_CSS}</style>
      <defs>
        <clipPath id="rn-head">
          <ellipse cx="99" cy="34" rx="19" ry="20" />
        </clipPath>
        <clipPath id="rn-track">
          <rect x="0" y="206" width="200" height="6" rx="3" />
        </clipPath>
      </defs>
      <g clipPath="url(#rn-track)">
        <g className="track">
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={i * 50} y="206" width="28" height="6" rx="3" fill="#ffffff2e" />
          ))}
        </g>
      </g>
      {[0, 1, 2].map(i => (
        <rect
          key={i}
          className="speed"
          style={{ animationDelay: `-${i * 110}ms` }}
          x={12 + (i % 2) * 14}
          y={70 + i * 22}
          width="34"
          height="5"
          rx="2.5"
          fill="#fff"
        />
      ))}
      <ellipse className="shadow" cx="96" cy="200" rx="42" ry="6" fill="#000" opacity=".45" />
      <g className="body">
        <Leg far />
        <g className="torso">
          <Arm far />
          <rect x="74" y="58" width="44" height="66" rx="20" fill={SHIRT} />
          <rect x="90" y="48" width="14" height="16" rx="6" fill={SKIN} />
          <ellipse cx="99" cy="34" rx="19" ry="20" fill={SKIN} />
          <g clipPath="url(#rn-head)">
            <rect x="76" y="8" width="44" height="18" rx="10" fill={HAIR} />
          </g>
          <ellipse cx="92" cy="35.5" rx="4" ry="5.5" fill={SKIN_FAR} />
          <ellipse cx="109.5" cy="34" rx="2.5" ry="3" fill="#140b06" />
          <rect x="105" y="43" width="9" height="3" rx="1.5" fill="#2b140c" />
          <Arm />
        </g>
        <rect x="79" y="104" width="34" height="24" rx="11" fill={SHORTS} />
        <Leg />
      </g>
    </svg>
  );
}

/* ---- Pages ---- */

const LOADING_MS = 3000;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Page de chargement (3 s) puis page de couverture, par-dessus l'application. */
export function Intro() {
  const [step, setStep] = useState<'loading' | 'cover' | 'leaving' | 'done'>('loading');

  useEffect(() => {
    const id = setTimeout(() => setStep('cover'), LOADING_MS);
    return () => clearTimeout(id);
  }, []);

  // Pas de défilement de la page derrière l'intro.
  useEffect(() => {
    if (step === 'done') {
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [step]);

  if (step === 'done') {
    return null;
  }
  const start = () => {
    setStep('leaving');
    setTimeout(() => setStep('done'), 450);
  };

  return (
    <div className={'intro glowc' + (step === 'leaving' ? ' leaving' : '')}>
      {step === 'loading' ? (
        <div className="loader" role="progressbar" aria-label="Chargement de ta journée">
          <Runner />
          <p className="load-txt">
            Chargement de ta journée<span className="dots"><i>.</i><i>.</i><i>.</i></span>
          </p>
        </div>
      ) : (
        <div className="cover">
          <p className="kicker">{cap(longLabel(today()))}</p>
          <div className="tilt-x">
            <div className="tilt-y hero">
              <Mascot />
            </div>
          </div>
          <h1>Ma journée</h1>
          <p className="sub">Note ce que tu as à faire aujourd'hui, puis coche au fur et à mesure.</p>
          <div className="cats">
            {CATS.map(c => (
              <span key={c.name}>
                <CatIcon cat={c.name} />
              </span>
            ))}
          </div>
          <button className="start" onClick={start}>
            Commencer <Icon name="arrow" width={2.6} />
          </button>
        </div>
      )}
    </div>
  );
}
