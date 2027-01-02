// Hands on the legs of a seated person lie on the trousers, not in them. The recorded clips know a bare leg only, so the
// clothes are measured once: how far they stand out from the thigh bone, sitting. After that a hand that would sink in is lifted.
import { conj, mulQ, turn } from './shape.js';

const { hypot, max, min, floor, sqrt } = Math, LONG = 9, WIDE = 7, HALF = .105; // samples along the thigh and across it; metres to either side of the bone
const FROM = .15, TO = 1.05;                                                    // the measured part of the thigh, 1 is the knee
const YIELD = .004, MOST = .09;                                                 // cloth gives way a little under a hand; no lift beyond this
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const between = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b), l = hypot(c[0], c[1], c[2], w) || 1; return [c[0] / l, c[1] / l, c[2] / l, w / l]; };

// Trouser and coat pockets: how far the cloth is from the hip joint, towards the front and the side, at the opening, round the
// palm and at the finger tips. The outermost garment that covers the whole hand counts: a coat, or the trousers under a short jacket.
export const POUCH = { dir: [.45, 0, .893], y: [.035, -.05, -.145] };
function pouch(J, names, parts, s) {
  const k = s === 'L' ? 1 : -1, hip = J[`UpperLeg.${s}`].p, size = hypot(...sub(J[`LowerLeg.${s}`].p, hip)) / .41, d = [POUCH.dir[0] * k, 0, POUCH.dir[2]], arm = names.map(n => /Arm|Wrist|Hand|Index|Middle|Ring|Pinky|Thumb/.test(n));
  let best = [0, 0, 0];
  for (const { position: p, joints } of parts) {
    const sum = [0, 0, 0], n = [0, 0, 0];
    for (let i = 0; i < p.length / 3; i++) {
      if (arm[joints[i * 4]]) continue; const x = p[i * 3] - hip[0], y = p[i * 3 + 1] - hip[1], z = p[i * 3 + 2] - hip[2], t = x * d[0] + z * d[2]; if (t < .04 || t > .3 || Math.abs(x * d[2] - z * d[0]) > .04 * size) continue;
      POUCH.y.forEach((at, j) => { if (Math.abs(y - at * size) < .025 * size) { sum[j] += t; n[j]++; } });
    }
    const far = sum.map((x, j) => x / (n[j] || 1)); if (n.every(x => x) && far[1] > best[1]) best = far;
  }
  return best.map(x => x || .10 * size);
}

// How far the clothes stand out beside the hip joint, row by row down the leg: a bag in the hand hangs next to them. The flare of a
// long coat is a good deal wider than the hips, and hand and bag went straight through it. The last rows are below most hems and 0 there.
export const BESIDE = Array.from({ length: 9 }, (_, j) => -.04 - j * .08);
const full = w => w instanceof Uint8Array ? 255 : w instanceof Uint16Array ? 65535 : 1;
function beside(J, names, parts, s) {
  const k = s === 'L' ? 1 : -1, hip = J[`UpperLeg.${s}`].p, knee = sub(J[`LowerLeg.${s}`].p, hip), size = hypot(...knee) / .41, arm = names.map(n => /Arm|Wrist|Hand|Index|Middle|Ring|Pinky|Thumb/.test(n)), leg = names.map(n => /^(Upper|Lower)Leg/.test(n)), out = BESIDE.map(() => 0);
  for (const { position: p, joints, weights } of parts) for (let i = 0; i < p.length / 3; i++) {
    const j = floor((-(p[i * 3 + 1] - hip[1]) / size) / .08); if (j < 0 || j >= out.length || arm[joints[i * 4]] || Math.abs(p[i * 3 + 2] - hip[2]) > .11 * size) continue;
    let w = 0; for (let b = 0; b < 4; b++) if (leg[joints[i * 4 + b]]) w += weights[i * 4 + b];
    out[j] = max(out[j], (p[i * 3] - hip[0] - w / full(weights) * knee[0] * (p[i * 3 + 1] - hip[1]) / knee[1]) * k); // the legs stand apart in the modelled pose, walking they do not
  }
  return out;
}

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
    out[s] = { high, long, q: J[`UpperLeg.${s}`].q, d, front, side, pouch: pouch(J, names, parts, s), beside: beside(J, names, parts, s) };
  }
  return out;
}

const TOUCH = ['Middle1', 'Index2', 'Middle2', 'Pinky2', 'Index3', 'Middle3', 'Pinky3', 'Index4', 'Middle4', 'Pinky4']; // joints of the hand that may lie on the leg
// bones: { position, quaternion } by name. list: [{ name, parent }]. Returns a function that corrects both arms and tells how far each hand was lifted.
export function createLap(bones, list, lap) {
  const scale = lap.L.long / .41, up = Object.fromEntries(list.map(b => [b.name, b.parent])), P = {}, Q = {}, seen = new Set(), chain = {};
  for (const { name: n } of list) { P[n] = [0, 0, 0]; Q[n] = [0, 0, 0, 1]; }
  // Where a joint is and how it is turned. Runs for everybody near on every frame, so it writes into the same numbers each time.
  const fk = n => {
    if (seen.has(n)) return; seen.add(n); const b = bones[n], a = up[n], q = b.quaternion, x = q.x, y = q.y, z = q.z, w = q.w, { x: vx, y: vy, z: vz } = b.position, p = P[n], o = Q[n]; if (!a || !bones[a]) { p[0] = vx; p[1] = vy; p[2] = vz; o[0] = x; o[1] = y; o[2] = z; o[3] = w; return; }
    fk(a); const A = P[a], B = Q[a], X = B[0], Y = B[1], Z = B[2], W = B[3], tx = 2 * (Y * vz - Z * vy), ty = 2 * (Z * vx - X * vz), tz = 2 * (X * vy - Y * vx);
    p[0] = A[0] + vx + W * tx + Y * tz - Z * ty; p[1] = A[1] + vy + W * ty + Z * tx - X * tz; p[2] = A[2] + vz + W * tz + X * ty - Y * tx;
    o[0] = W * x + X * w + Y * z - Z * y; o[1] = W * y - X * z + Y * w + Z * x; o[2] = W * z + X * y - Y * x + Z * w; o[3] = W * w - X * x - Y * y - Z * z;
  };
  // how far the front of a thigh points up: 0 standing, 1 on a chair. Most people stand, and nothing else is worked out for them.
  for (const s of 'LR') { const names = []; for (let n = `UpperLeg.${s}`; n && bones[n]; n = up[n]) names.unshift(bones[n]); chain[s] = { names, front: turn(conj(lap[s].q), lap[s].front) }; }
  const rises = s => {
    const { names, front } = chain[s]; let x = front[0], y = front[1], z = front[2];
    for (let i = names.length - 1; i >= 0; i--) { const q = names[i].quaternion, a = q.x, b = q.y, c = q.z, w = q.w, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); x += w * tx + b * tz - c * ty; y += w * ty + c * tx - a * tz; z += w * tz + a * ty - b * tx; }
    return y;
  };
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
    lifted.L = lifted.R = 0; const l = rises('L'), r = rises('R'), high = max(l, r);
    if (high < .4 || high < .75 && min(l, r) < .3) return lifted; // not seated: standing, or a step in which the other leg is behind
    seen.clear(); const legs = ['L', 'R'].map(s => { const n = `UpperLeg.${s}`; fk(n); const leg = lap[s], q = mulQ(Q[n], conj(leg.q)); return { leg, hip: P[n], front: turn(q, leg.front), d: turn(q, leg.d), side: turn(q, leg.side) }; });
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
