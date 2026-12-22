// Hands on the legs of a seated person lie on the trousers, not in them. The recorded clips know a bare leg only, so the
// clothes are measured once: how far they stand out from the thigh bone, sitting. After that a hand that would sink in is lifted.
import { conj, mulQ, turn } from './shape.js';

const { hypot, max, min, floor, sqrt } = Math, LONG = 9, WIDE = 7, HALF = .105; // samples along the thigh and across it; metres to either side of the bone
const FROM = .15, TO = 1.05;                                                    // the measured part of the thigh, 1 is the knee
const YIELD = .004, MOST = .09;                                                 // cloth gives way a little under a hand; no lift beyond this
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const between = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), l = hypot(c[0], c[1], c[2], w) || 1; return [c[0] / l, c[1] / l, c[2] / l, w / l]; };

// J: joints in the modelled pose, { name: { p, q } }. parts: [{ position, sit, joints, weights }], sit: what sitting adds to each point; names: joint of an index.
// Gives { L, R }: heights in front of the thigh bone, row by row down the leg.
export function measureLap(J, names, parts) {
  const out = {};
  for (const s of 'LR') {
    const hip = J[`UpperLeg.${s}`].p, down = sub(J[`LowerLeg.${s}`].p, hip), long = hypot(...down), d = unit(down), front = unit(plus([0, 0, 1], d, -d[2])), side = cross(front, d), mine = names.map(n => n === `UpperLeg.${s}` || n === `LowerLeg.${s}` || n === 'Hips'), high = new Float32Array(LONG * WIDE);
    for (const { position, sit, joints, weights } of parts) for (let i = 0; i < position.length / 3; i++) {
      let b = 0; for (let k = 1; k < 4; k++) if (weights[i * 4 + k] > weights[i * 4 + b]) b = k; if (!mine[joints[i * 4 + b]]) continue;
      const v = [0, 1, 2].map(k => position[i * 3 + k] + (sit ? sit[i * 3 + k] : 0) - hip[k]), l = (dot(v, d) / long - FROM) / (TO - FROM) * (LONG - 1), w = (dot(v, side) / HALF + 1) / 2 * (WIDE - 1), h = dot(v, front); if (h <= 0 || l < -.5 || w < -.5) continue;
      const r = floor(l + .5), c = floor(w + .5); if (r < LONG && c < WIDE && h > high[r * WIDE + c]) high[r * WIDE + c] = h;
    }
    // a place no point fell into takes the height between its neighbours down the leg
    for (let c = 0; c < WIDE; c++) for (let r = 0; r < LONG; r++) if (!high[r * WIDE + c]) { let a = r, b = r; while (a >= 0 && !high[a * WIDE + c]) a--; while (b < LONG && !high[b * WIDE + c]) b++; if (a >= 0 && b < LONG) high[r * WIDE + c] = (high[a * WIDE + c] * (b - r) + high[b * WIDE + c] * (r - a)) / (b - a); }
    out[s] = { high, long, q: J[`UpperLeg.${s}`].q, d, front, side };
  }
  return out;
}

const TOUCH = ['Middle1', 'Index2', 'Middle2', 'Pinky2', 'Index3', 'Middle3', 'Pinky3', 'Index4', 'Middle4', 'Pinky4']; // joints of the hand that may lie on the leg
// bones: { position, quaternion } by name. list: [{ name, parent }]. Returns a function that corrects both arms and tells how far each hand was lifted.
export function createLap(bones, list, lap) {
  const scale = lap.L.long / .41, up = Object.fromEntries(list.map(b => [b.name, b.parent])), P = {}, Q = {}, seen = new Set(), arr = q => [q.x, q.y, q.z, q.w];
  const fk = n => { if (seen.has(n)) return; seen.add(n); const b = bones[n], p = up[n], q = arr(b.quaternion), v = [b.position.x, b.position.y, b.position.z]; if (!p || !bones[p]) { P[n] = v; Q[n] = q; return; } fk(p); P[n] = plus(P[p], turn(Q[p], v)); Q[n] = mulQ(Q[p], q); };
  const again = names => { for (const n of names) seen.delete(n); names.forEach(fk); }, hands = {}, lifted = { L: 0, R: 0 };
  for (const s of 'LR') hands[s] = { arm: [`UpperArm.${s}`, `LowerArm.${s}`, `Wrist.${s}`], touch: TOUCH.map(n => `${n}.${s}`).filter(n => bones[n]) };
  const set = (n, world) => { const q = mulQ(conj(Q[up[n]]), world); bones[n].quaternion.set(q[0], q[1], q[2], q[3]); };
  // how deep a point is under the cloth of one leg; it fades out at the rim, where a hand slides off the side
  function depth(leg, p, hip, turned) {
    const v = sub(p, hip), h = dot(v, turned.front), l = (dot(v, turned.d) / leg.long - FROM) / (TO - FROM) * (LONG - 1), w = (dot(v, turned.side) / HALF + 1) / 2 * (WIDE - 1); if (h < -.01 || l < 0 || w < 0 || l > LONG - 1 || w > WIDE - 1) return 0;
    const r = min(LONG - 2, floor(l)), c = min(WIDE - 2, floor(w)), a = l - r, b = w - c, H = leg.high, i = r * WIDE + c, top = (H[i] * (1 - b) + H[i + 1] * b) * (1 - a) + (H[i + WIDE] * (1 - b) + H[i + WIDE + 1] * b) * a;
    return top ? (top - YIELD - h) * min(1, w * 1.5, (WIDE - 1 - w) * 1.5, (LONG - 1 - l) * 1.5, l * 1.5) : 0;
  }
  return () => {
    seen.clear(); lifted.L = lifted.R = 0; const legs = ['L', 'R'].map(s => { const n = `UpperLeg.${s}`; fk(n); const leg = lap[s], q = mulQ(Q[n], conj(leg.q)); return { leg, hip: P[n], front: turn(q, leg.front), d: turn(q, leg.d), side: turn(q, leg.side) }; });
    if (legs[0].front[1] < .4 && legs[1].front[1] < .4) return lifted; // not seated
    for (const s of 'LR') {
      const { arm, touch } = hands[s]; [...arm, ...touch].forEach(fk); let most = 0, on = null; const flesh = .009 * scale;
      const n = unit(cross(sub(P[touch[2]], P[arm[2]]), sub(P[touch[1]], P[touch[3]]))), k = s === 'L' ? 1 : -1, palm = n.map(x => x * k); // out of the palm
      for (const g of legs) { if (g.front[1] < .4 || dot(palm, g.front) > -.25) continue; for (const t of touch) { const e = depth(g.leg, plus(P[t], palm, flesh), g.hip, g); if (e > most) { most = e; on = g; } } }
      if (!on) continue; const lift = lifted[s] = min(most, MOST * scale), [a, b, c] = arm, S = P[a], E = P[b], goal = plus(P[c], on.front, lift), wrist = Q[c];
      const l1 = hypot(...sub(E, S)), l2 = hypot(...sub(P[c], E)), to = sub(goal, S), x = unit(to), len = min(hypot(...to), (l1 + l2) * .999), t = (len * len + l1 * l1 - l2 * l2) / (2 * len), pole = sub(E, S), out = unit(plus(pole, x, -dot(pole, x))), E2 = plus(plus(S, x, t), out, sqrt(max(0, l1 * l1 - t * t))), W2 = plus(S, x, len);
      set(a, mulQ(between(unit(sub(E, S)), unit(sub(E2, S))), Q[a])); const fore = mulQ(between(unit(sub(P[c], E)), unit(sub(W2, E2))), Q[b]); again([a]); set(b, fore); again([b]); set(c, wrist);
    }
    return lifted;
  };
}
