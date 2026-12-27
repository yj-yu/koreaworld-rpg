// The unnamed walkers of the far crowd as people who can ring 119 or 112 (life/callers.js picks one of them or a named citizen, whoever is
// nearest). They stop where they are, put the telephone to the ear, say what they see, and walk on. No THREE and no DOM (tests/ambient-fight.mjs).
import { ACT, GAIT } from './ambient-events.js';
const { hypot } = Math;
const YOUNGEST = 13; // the same as for the named ones

/** S: createAmbientSim(). say(i, line, s): ambient-voice.js */
export function createWalkerCallers(S, say) {
  const { WALK, STOP } = S.STATES, R = S.react;
  const able = i => S.ch[i] && S.fade[i] >= 1 && (S.st[i] === WALK || S.st[i] === STOP) && !S.hl[i] && !S.dr[i] && !S.falls.has(i) && !S.fights?.list.has(i) && !R.follows(i) && R.act[i] !== ACT.FLEE && R.act[i] !== ACT.DUCK && !R.phones(i) && S.ageOf(i) >= YOUNGEST;
  function caller(i) {
    const seed = S.seed[i], here = () => S.ch[i] && S.seed[i] === seed;
    return { key: 'walker-' + (seed >>> 0), x: S.x[i], y: S.y[i], z: S.z[i],
      phone(p, line) {
        const e = R.phone(i, p); e.reportId = p.id;
        let told = false; const on = () => here() && R.ev[i] === e && R.act[i] === ACT.CALL;
        return { on, ready() { const up = on() && S.gait[i] === GAIT.CALL; if (up && !told) { told = true; say(i, line, 4.5); } return up; }, stop() { if (on()) R.hangUp(i); } };
      } };
  }
  return {
    // The crowd recycles slots. Bind the visit to this seed and the
    // completed call, never just the nearest person in a later frame.
    stay(key, p, seconds, reportId) {
      if (!key?.startsWith?.('walker-')) return;
      const seed = Number(key.slice(7)), i = S.seed.indexOf(seed);
      const free = () => S.ch[i] && S.seed[i] === seed && S.st[i] === STOP && !S.hl[i] && !S.dr[i] && !S.falls.has(i) && !S.fights?.list.has(i);
      if (i < 0 || !free() || !R.phones(i) || R.ev[i].reportId !== reportId ||
          S.ageOf(i) < 19 || R.follows(i) || S.mate[i] >= 0) return;
      const d = hypot(S.x[i] - p.x, S.z[i] - p.z);
      if (d < 4 || d > 16 || Math.abs(S.y[i] - p.y) >= 2.5) return;
      const pause = R.stay(i, seconds); if (!pause) return;
      const on = () => free() && pause.on();
      return {
        get x() { return S.x[i]; }, get y() { return S.y[i]; }, get z() { return S.z[i]; },
        on, get left() { return pause.left; },
        face(m) { if (on()) pause.face(m); },
        answer(line) { if (on()) say(i, line, 2.8); },
        extend(n) { if (on()) pause.extend(n); },
        release() { if (S.seed[i] === seed) pause.release(); },
      };
    },
    /** Everybody within `see` metres of p who could ring now: [[metres, caller]]. Who already has the telephone at the ear or stands and looks comes first */
    near(p, see, tried, otherDeck) {
      const out = []; for (let i = 0; i < S.N; i++) {
        if (!S.ch[i]) continue; const d = hypot(S.x[i] - p.x, S.z[i] - p.z); if (d > see || otherDeck?.(S.y[i]) || !able(i) || tried?.has('walker-' + (S.seed[i] >>> 0))) continue;
        out.push([d + (R.act[i] === ACT.CALL ? -20 : R.act[i] === ACT.WATCH || R.act[i] === ACT.FILM ? -6 : 0), i]);
      }
      return out.sort((a, b) => a[0] - b[0]).slice(0, 8).map(([d, i]) => [d, caller(i)]);
    },
  };
}
