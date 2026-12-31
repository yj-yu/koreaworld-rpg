// The run of a roller coaster train along its baked way: drawn up by the chain, then only falling and climbing, braked before the station. Pure.
//   The same numbers with which scripts/lib/grounds/rides/physics.mjs found the heights of the track (tests/uses-rides.mjs compares the two). All ESTIMATED there.
import { launchSpeed } from '../../grounds/rides/coaster/giant-digger.js';

export const G = 9.81;
export const LIFT = 2.5;    // m/s on the chain and out of the station
export const BRAKED = 5;    // m/s on the brakes before the station
const ROLL = .017;
const AIR = .00033;
export const DRIVEN = 3.5;  // m/s of a children's coaster, driven all the way
const STAND = .6;           // m/s with which it rolls into the station
const { max, min, sqrt } = Math;

/** Speed squared after a way of `long` metres over which the track rises `up` */
export const after = (v2, up, long) => v2 - 2 * G * up - 2 * (ROLL * G + AIR * max(0, v2)) * long;

/**
 * points: heights along the way, S: metres along it, drive: 1 chain, 2 brakes. Answers at(t) -> metres along the way, time: seconds of the run, speed(s) in m/s.
 * driven: the train has a motor and always goes at the same speed
 */
export function runOf(Y, S, drive, { driven = false, launch = false } = {}) {
  const n = Y.length;
  const lifted = drive.indexOf(1);
  const crest = launch ? drive.lastIndexOf(1) : -1;
  const V = [LIFT];
  for (let i = 1; i < n; i++) {
    const long = S[i] - S[i - 1];
    let v = V[i - 1];
    if (driven) v = DRIVEN;
    else if (i <= crest && crest > lifted) {
      const speed = launchSpeed(S[i], S[Math.max(0, lifted - 1)], S[crest], LIFT);
      v = i < lifted ? min(speed, sqrt(STAND ** 2 + 2 * .7 * S[i])) : speed;
    } else if (drive[i] === 1 || i < lifted) v = LIFT;
    else v = sqrt(max(1.5 ** 2, after(v * v, Y[i] - Y[i - 1], long)));
    if (drive[i] === 2 && !driven) v = max(min(v, BRAKED), sqrt(max(0, V[i - 1] ** 2 - 2 * 7 * long)));
    V.push(v);
  }
  // it comes to rest at the end of the way
  for (let i = n - 1, v = STAND; i > 0 && v < V[i]; i--) {
    V[i] = v;
    v = sqrt(v * v + 2 * 1.6 * (S[i] - S[i - 1]));
  }
  V[0] = STAND;
  const T = [0];
  for (let i = 1; i < n; i++) T.push(T[i - 1] + (S[i] - S[i - 1]) / max(.3, (V[i] + V[i - 1]) / 2));
  const find = (L, x) => {
    let [a, b] = [0, n - 1];
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (L[m] <= x) a = m;
      else b = m;
    }
    return { a, k: L[b] > L[a] ? max(0, min(1, (x - L[a]) / (L[b] - L[a]))) : 0 };
  };
  const mix = (L, { a, k }) => L[a] + (L[min(n - 1, a + 1)] - L[a]) * k;
  const at = t => {
    const pos = find(T, t);
    const { a, k } = pos;
    if (!launch || a >= crest) return mix(S, pos);
    return S[a] + (T[a + 1] - T[a]) * k * (V[a] + .5 * k * (V[a + 1] - V[a]));
  };
  const speed = s => {
    const pos = find(S, s);
    const { a, k } = pos;
    if (!launch || a >= crest) return mix(V, pos);
    return sqrt((1 - k) * V[a] ** 2 + k * V[a + 1] ** 2);
  };
  return { V, T, time: T[n - 1], top: Math.max(...V), at, speed };
}
