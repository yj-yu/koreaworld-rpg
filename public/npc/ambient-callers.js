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
        const e = R.phone(i, p); let told = false; const on = () => here() && R.ev[i] === e && R.act[i] === ACT.CALL;
        return { on, ready() { const up = on() && S.gait[i] === GAIT.CALL; if (up && !told) { told = true; say(i, line, 4.5); } return up; }, stop() { if (on()) R.hangUp(i); } };
      } };
  }
  return {
    /** Everybody within `see` metres of p who could ring now: [[metres, caller]]. Who already has the telephone at the ear or stands and looks comes first */
    near(p, see, tried) {
      const out = []; for (let i = 0; i < S.N; i++) {
        if (!S.ch[i]) continue; const d = hypot(S.x[i] - p.x, S.z[i] - p.z); if (d > see || !able(i) || tried?.has('walker-' + (S.seed[i] >>> 0))) continue;
        out.push([d + (R.act[i] === ACT.CALL ? -20 : R.act[i] === ACT.WATCH || R.act[i] === ACT.FILM ? -6 : 0), i]);
      }
      return out.sort((a, b) => a[0] - b[0]).slice(0, 8).map(([d, i]) => [d, caller(i)]);
    },
  };
}
