// Birds at Seoul's water, resting, floating and standing: rafts of pochard, tufted duck and coot, parties of dabbling ducks, herons and egrets in the
//   shallows, cormorants drying their wings on driftwood, gulls on the rails of the river terminals, magpies, pigeons and sparrows on the lawn.
// Where: public/data/nature/water-birds.json (scripts/nature/water-birds.mjs: stretches of the winter bird census, Hankook Ilbo 2008-02-18 and Kyunghyang
//   2022-03-17; mandarin ducks below Yongbi bridge from the same reports) and the terminals of public/data/hangang-water.json.
// Winter visitors only from November to March; spot-billed ducks, some mallards, herons, egrets and cormorants stay all year.
// Estimates: the spot, number and posture of every bird, the share of the kinds, the driftwood. Body lengths follow common field guide figures.
// Each bird is set on the water that is really drawn there: 3.55 m on the Han, the level of the stream mesh elsewhere.
import { hash, mix, tint } from './kit.js';
const { hypot, sin, cos, PI, max, min, abs, floor, sign, atan2 } = Math, TAU = PI * 2;
export const id = 'water-birds', R = 150, FINE = 45;
const HAN = 3.55;
const cold = () => { const q = typeof location < 'u' ? new URLSearchParams(location.search || '').get('season') : null; if (q) return q === 'bare'; const m = new Date(Date.now() + 324e5).getUTCMonth(); return m > 9 || m < 3; };

const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// Smooth skin over sections [x, y, z, half width, half height] along a path. col: colour or (section, side) => colour. a0, a1: part of the ring (turns, 0 = the bird's left, .25 = top)
function skin(S, L, n, col, a0 = 0, a1 = 1) {
  const full = a1 - a0 > .99, Q = L.map((c, i) => {
    const p = L[max(0, i - 1)], q = L[min(L.length - 1, i + 1)], T = nm([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), v = nm(cr(T, [1, 0, 0])), u = cr(v, T), g = (p[3] + p[4] - q[3] - q[4]) / 2 / (hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1);
    return Array.from({ length: full ? n : n + 1 }, (_, j) => { const t = (a0 + (a1 - a0) * j / n) * TAU, a = cos(t), b = sin(t); return [[0, 1, 2].map(k => c[k] + u[k] * a * c[3] + v[k] * b * c[4]), nm([0, 1, 2].map(k => u[k] * a / c[3] * min(c[3], c[4]) + v[k] * b / c[4] * min(c[3], c[4]) + T[k] * g))]; });
  });
  for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < n; j++) {
    const k = full ? (j + 1) % n : j + 1, a = Q[i][j], b = Q[i][k], d = Q[i + 1][k], e = Q[i + 1][j], c = typeof col === 'function' ? col(i, j) : col, A = L[i][3] < .004, B = L[i + 1][3] < .004;
    if (!B) S.tri(a[0], d[0], e[0], c, [a[1], d[1], e[1]]); if (!A) S.tri(a[0], b[0], d[0], c, [a[1], b[1], d[1]]);
  }
}
const leaf = (S, a, b, c, col) => { S.tri(a, b, c, col); S.tri(a, c, b, col); };
const eyes = (S, x, y, z, r, col = [.03, .03, .03]) => { for (const s of [-1, 1]) { const a = [s * x, y - r, z - r], b = [s * x, y - r, z + r], c = [s * (x - r * .3), y + r, z]; s > 0 ? S.tri(b, a, c, col) : S.tri(a, b, c, col); } };

// Swimming ducks. L length of the body, head: [face, crown, nape, throat], neck, ring, breast, flank, back, side (tertials), stern, under (below the tail), tail, bill, tip
const DUCKS = {
  mallard: { l: 1, head: [[.05, .23, .15], [.04, .17, .13]], ring: [.86, .86, .82], breast: [.27, .15, .10], flank: [.62, .61, .57], back: [.44, .41, .37], side: [.55, .52, .47], stern: [.05, .05, .06], tail: [.78, .77, .73], bill: [.68, .62, .18], foot: [.8, .36, .1] },
  hen: { l: .95, head: [[.55, .45, .32], [.27, .20, .14]], breast: [.42, .31, .21], flank: [.46, .36, .25], back: [.29, .22, .16], side: [.38, .29, .2], stern: [.45, .35, .24], tail: [.6, .5, .38], bill: [.55, .33, .13], foot: [.8, .4, .12] },
  spot: { l: 1, head: [[.68, .61, .48], [.17, .13, .1]], breast: [.52, .44, .34], flank: [.42, .345, .27], back: [.28, .23, .185], side: [.33, .27, .22], stern: [.15, .12, .105], tail: [.24, .2, .17], bill: [.07, .07, .07], tip: [.85, .68, .1], bar: [.8, .77, .7], foot: [.82, .33, .1] },
  pintail: { l: 1.05, head: [[.27, .17, .11], [.22, .14, .1]], neck: [.88, .87, .83], breast: [.87, .86, .82], flank: [.6, .6, .58], back: [.46, .46, .45], side: [.3, .3, .3], stern: [.06, .06, .07], tail: [.09, .09, .1], long: 1, bill: [.3, .34, .4], foot: [.2, .2, .2] },
  teal: { l: .7, head: [[.36, .17, .08], [.36, .17, .08]], patch: [.06, .3, .2], breast: [.55, .47, .37], flank: [.5, .49, .47], back: [.4, .38, .36], side: [.72, .7, .62], stern: [.72, .62, .32], tail: [.2, .19, .18], bill: [.08, .08, .09], foot: [.2, .2, .2] },
  mandarin: { l: .8, head: [[.72, .4, .16], [.42, .16, .08]], brow: [.92, .88, .78], neck: [.7, .34, .1], breast: [.26, .12, .24], flank: [.72, .56, .32], back: [.2, .19, .17], side: [.24, .22, .2], stern: [.82, .8, .75], tail: [.24, .22, .18], bill: [.7, .2, .13], sail: [.83, .45, .12], foot: [.8, .5, .1] },
  mandhen: { l: .78, head: [[.5, .5, .5], [.42, .42, .43]], breast: [.46, .43, .38], flank: [.47, .44, .38], back: [.3, .29, .26], side: [.34, .32, .29], stern: [.8, .79, .75], tail: [.32, .3, .27], bill: [.35, .33, .33], foot: [.5, .45, .3] },
  pochard: { l: .84, dive: 1, head: [[.42, .16, .08], [.38, .14, .07]], breast: [.05, .05, .05], flank: [.66, .66, .65], back: [.58, .58, .58], side: [.62, .62, .61], stern: [.06, .06, .06], tail: [.12, .12, .12], bill: [.42, .48, .54], tip: [.07, .07, .08] },
  pochhen: { l: .82, dive: 1, head: [[.4, .28, .2], [.32, .21, .15]], breast: [.33, .23, .17], flank: [.5, .46, .41], back: [.42, .39, .35], side: [.45, .42, .38], stern: [.3, .23, .18], tail: [.25, .2, .17], bill: [.2, .21, .23] },
  tufted: { l: .78, dive: 1, tuft: 1, head: [[.06, .05, .09], [.05, .05, .07]], breast: [.05, .05, .06], flank: [.88, .88, .86], back: [.07, .07, .07], side: [.08, .08, .08], stern: [.05, .05, .05], tail: [.06, .06, .06], bill: [.48, .55, .62], tip: [.06, .06, .06] },
  tufthen: { l: .76, dive: 1, tuft: .5, head: [[.21, .14, .1], [.18, .12, .09]], breast: [.24, .17, .13], flank: [.37, .28, .21], back: [.17, .12, .1], side: [.2, .15, .12], stern: [.2, .15, .12], tail: [.15, .11, .09], bill: [.36, .4, .45] },
  coot: { l: .72, dive: 1, round: 1, head: [[.09, .09, .1], [.08, .08, .09]], breast: [.16, .16, .17], flank: [.21, .215, .23], back: [.18, .185, .2], side: [.195, .2, .215], stern: [.09, .09, .1], tail: [.08, .08, .09], bill: [.9, .88, .84], shield: [.94, .93, .9], foot: [.4, .44, .36] },
};
// pose: swim, rest (bill laid on the back), dabble (tail up), stand, preen. y 0 is the water line, or the ground for stand
function duck(S, k, pose, h) {
  const d = DUCKS[k], l = d.l, stand = pose === 'stand' || pose === 'nap', up = stand ? .115 * l : 0, V = c => c.map((v, i) => i < 3 ? v * l + (i === 1 ? up : 0) : v * l);
  if (pose === 'dabble') { // only the stern, the tail and a foot show
    const lean = .05;
    skin(S, [[0, -.05, .05, .088, .075], [0, .05, .035, .085, .072], [0, .13, .01, .06, .055], [0, .185, -.02 - lean * .4, .034, .022], [0, .235, -.045 - lean * .4, .018, .008]].map(V), 7, (i, j) => i < 1 ? d.flank : i === 1 ? (j > 3 && j < 7 ? d.flank : d.back) : i === 2 ? d.stern : d.tail);
    for (const s of h < .5 ? [1] : [1, -1]) leaf(S, V([s * .06, .06, .075]), V([s * .085, .1, .125]), V([s * .045, .115, .12]), d.foot || [.2, .2, .2]);
    return;
  }
  const r = d.round ? 1.12 : 1, dv = d.dive;
  // stern to breast; dabblers carry the tail high, divers sit low and round
  const B = dv ? [[0, .035, -.235, .018, .008], [0, .035, -.185, .06, .03], [0, .03, -.11, .092, .075 * r], [0, .03, .0, .105, .092 * r], [0, .03, .095, .092, .083], [0, .035, .155, .055, .055], [0, .04, .18, .016, .02]]
    : [[0, d.long ? .13 : .095, d.long ? -.36 : -.245, .016, .007], [0, .08, -.195, .052, .028], [0, .05, -.125, .083, .062], [0, .036, -.01, .1, .082], [0, .034, .09, .09, .082], [0, .04, .15, .058, .06], [0, .05, .178, .018, .022]];
  const n = stand ? 8 : 6, zone = j => stand ? (j === 1 || j === 2 ? 2 : j === 0 || j === 3 ? 1 : 0) : (j === 2 || j === 3 ? 2 : j === 1 || j === 4 ? 1 : 0);
  skin(S, B.map(V), n, (i, j) => { const z = zone(j); return i === 0 ? d.tail : i === 1 ? (z === 2 && !d.dive ? mix(d.stern, d.back, .5) : d.stern) : i > 3 ? (i === 4 && z === 2 ? mix(d.breast, d.back, .5) : d.breast) : z === 2 ? tint(d.back, i & 1 ? 1 : .92) : z === 1 ? tint(d.side, i === 2 ? .9 : 1) : tint(d.flank, i === 2 ? .95 : 1.03); }, stand ? 0 : -.07, stand ? 1 : .57);
  if (d.bar) for (const s of [-1, 1]) { const a = V([s * .072, .101, -.05]), b = V([s * .054, .103, -.14]), c = V([s * .078, .09, -.105]); s > 0 ? S.tri(a, c, b, d.bar) : S.tri(a, b, c, d.bar); }
  if (d.sail) for (const s of [-1, 1]) leaf(S, V([s * .06, .1, .0]), V([s * .055, .1, -.1]), V([s * .05, .185, -.075]), d.sail);
  const nap = pose === 'rest' || pose === 'nap', F = d.head[0], K = d.head[1];
  if (nap) { // the head lies on the back with the bill under the shoulder feathers
    const x = h < .5 ? .012 : -.012;
    skin(S, [[x * .3, .075, .14, .05, .05], [x, .125, .115, .046, .042], [x * 2, .152, .065, .037, .036], [x * 2.4, .145, .02, .024, .026], [x * 2.4, .13, .0, .002, .002]].map(V), 6, (i, j) => i === 0 ? d.neck || d.breast : d.brow && i === 2 && (j === 0 || j === 2) ? d.brow : d.patch && i === 2 && (j === 0 || j === 2) ? d.patch : j === 1 ? K : F);
  } else {
    const t = pose === 'preen' ? 1 : 0, y = dv ? -.02 : .01, w = t ? .05 : 0, sx = h < .5 ? 1 : -1, H = (x, a, b, c, e) => V(t ? [sx * (x + w * 1), a - .03, b, c, e] : [0, a, b, c, e]);
    const fz = t ? -1 : 1, z0 = t ? .09 : .165; // preening: turned back along the flank
    skin(S, [V([0, .06, .13, .05, .055]), H(.01, .11 + y, .147, .036, .041), H(.03, .14 + y, z0 - (t ? 0 : .008), .034, .041), H(.045, .172 + y, z0 + fz * .008, .038, .041), H(.05, .19 + y, z0 + fz * .038, .031, .031), H(.055, .18 + y, z0 + fz * .066, .016, .019)], 6, (i, j) => {
      const crown = j === (t ? 4 : 1) || j === (t ? 3 : 1); if (i === 0) return d.neck || d.breast; if (i === 1) return d.ring || d.neck || F; if (d.brow && i > 1 && (j === 0 || j === 2)) return i === 2 ? d.neck : d.brow; if (d.patch && i === 3 && (j === 0 || j === 2)) return d.patch; return crown || j === 1 ? K : F;
    });
    const by = .173 + y, bz = z0 + fz * .06;
    if (d.shield) skin(S, [H(.05, .212 + y, z0 + .046, .013, .008), H(.05, .188 + y, z0 + .068, .014, .017), H(.05, .166 + y, z0 + .112, .003, .003)], 4, i => i ? d.bill : d.shield);
    else { skin(S, [H(.055, by, bz, .012, .015), H(.06, by - .008, bz + fz * .034, .0125, .007), H(.06, by - .012, bz + fz * .056, .009, .003)], 4, i => i && d.tip ? d.tip : d.bill); }
    if (d.tuft && !t) leaf(S, V([0, .2 + y, z0]), V([0, .145 + y, z0 - .07 * d.tuft - .02]), V([0, .16 + y, z0 - .02]), K);
    if (d.brow && !t) leaf(S, V([0, .205 + y, z0]), V([0, .125 + y, z0 - .08]), V([0, .155 + y, z0 - .015]), K);
  }
  if (stand) for (const s of pose === 'nap' && h > .35 ? [1] : [-1, 1]) { const x = s * .035 * l; S.bar([x, 0, .03 * l], [x, up - .035 * l, .0], .006 * l, .008 * l, 3, d.foot || [.2, .2, .2]); leaf(S, [x, .006, .0], [x - .03 * l, .006, .075 * l], [x + .03 * l, .006, .075 * l], d.foot || [.2, .2, .2]); }
}
const swimEye = (S, k, pose) => { const d = DUCKS[k], l = d.l; if (pose !== 'swim' && pose !== 'stand') return; const y = (d.dive ? .172 : .202) * l + (pose === 'stand' ? .115 * l : 0); if (k === 'spot') for (const q of [-1, 1]) { const a = [q * .0375 * l, y + .003, .16 * l], b = [q * .02 * l, y - .007, .222 * l], c = [q * .036 * l, y + .012, .175 * l]; q > 0 ? S.tri(a, b, c, [.1, .08, .06]) : S.tri(a, c, b, [.1, .08, .06]); } eyes(S, .0375 * l, y, .187 * l, .005, k === 'pochard' ? [.6, .1, .05] : /tuft/.test(k) ? [.8, .6, .1] : [.03, .03, .03]); };

// Long legged waders on the bottom at y 0. pose: 0 hunched, 1 neck up, 2 leaning over the water
const WADERS = {
  heron: { l: 1, leg: .46, wing: [.47, .5, .54], back: [.55, .58, .62], belly: [.78, .78, .77], neck: [.8, .8, .79], fly: [.13, .14, .17], bill: [.72, .56, .24], legs: [.44, .4, .28], plume: [.07, .07, .09] },
  great: { l: 1, leg: .5, thin: .78, wing: [.93, .93, .91], back: [.95, .95, .93], belly: [.9, .9, .88], neck: [.95, .95, .93], fly: [.92, .92, .9], bill: [.86, .66, .16], legs: [.08, .08, .08] },
  little: { l: .64, leg: .46, thin: .85, wing: [.93, .93, .91], back: [.95, .95, .93], belly: [.9, .9, .88], neck: [.95, .95, .93], fly: [.92, .92, .9], bill: [.08, .08, .09], legs: [.07, .07, .07] },
};
function wader(S, N, k, pose, h) {
  const d = WADERS[k], l = d.l, w = d.thin || 1, g = d.leg, V = c => c.map(v => v * l), one = pose === 0 && h > .45;
  const e = pose === 2 ? -.07 : 0; // body tipped forward when hunting
  skin(S, [[0, g + .02 - e, -.27, .016, .012], [0, g + .055 - e, -.2, .05, .035], [0, g + .115 - e * .6, -.1, .078, .075], [0, g + .175, .01, .085, .095], [0, g + .225 + e * .6, .1, .062, .078], [0, g + .25 + e, .16, .034, .045]].map(V), 7, (i, j) => i === 0 ? d.fly : j > 3 && j < 7 ? (i < 2 ? d.fly : d.belly) : i === 1 ? mix(d.fly, d.wing, .5) : j === 1 || j === 2 ? d.back : d.wing);
  const b = g + .235, t = .031 * w, N0 = pose === 1 ? [[0, b, .13, .05, .055], [0, b + .1, .165, t, .035 * w], [0, b + .2, .125, t * .95, t], [0, b + .3, .115, t * .85, t * .9], [0, b + .385, .14, t * .85, t * .9], [0, b + .42, .175, t, t * 1.05], [0, b + .417, .225, t * .75, t * .75], [0, b + .41, .25, .014, .015]]
    : pose === 2 ? [[0, b - .06, .13, .05, .055], [0, b - .035, .22, t, .036 * w], [0, b + .04, .27, t * .9, t], [0, b + .09, .34, t * .85, t * .9], [0, b + .085, .42, t * .85, t * .9], [0, b + .06, .47, t, t * 1.05], [0, b + .03, .51, t * .75, t * .75], [0, b + .012, .53, .014, .015]]
      : [[0, b - .01, .1, .066, .075], [0, b + .06, .16, .056, .06], [0, b + .115, .15, .046, .05], [0, b + .165, .125, .036, .038], [0, b + .195, .15, t, t], [0, b + .195, .19, t * .92, t * .92], [0, b + .187, .225, .015, .015]];
  const n = N0.length;
  skin(S, N0.map(V), 6, (i, j) => { const head = i >= n - 4; return k === 'heron' && head && (j === 0 || j === 2) && i < n - 1 ? d.plume : k === 'heron' && i > 0 && i < n - 4 && j === 4 ? [.36, .37, .4] : k === 'heron' && i < n - 4 && j < 3 && pose ? [.68, .69, .7] : d.neck; });
  const H = N0[n - 1], P = N0[n - 2], a = atan2(H[1] - P[1], H[2] - P[2]) * (pose === 2 ? 1 : .6), bl = k === 'little' ? .145 : .135; // bill
  skin(S, [[0, H[1], H[2] - .012, .013, .014], [0, H[1] + sin(a) * bl * .5, H[2] + cos(a) * bl * .5, .008, .009], [0, H[1] + sin(a) * bl - .004, H[2] + cos(a) * bl, .002, .002]].map(V), 4, d.bill);
  if (k === 'heron') { const q = N0[n - 4]; leaf(S, V([0, q[1] + .02, q[2] + .02]), V([0, q[1] - .035, q[2] - .12]), V([0, q[1] - .005, q[2] - .01]), d.plume); for (const s of [-1, 1]) leaf(S, V([s * .055, g + .25 + e * .5, .125]), V([s * .087, g + .19, .07]), V([s * .07, g + .17, .12]), d.plume); }
  eyes(N, .026 * w * l, (P[1] + .012) * l, (P[2] + .0) * l, .006, [.75, .6, .1]);
  for (const s of one ? [1] : [-1, 1]) { const x = s * .032 * l, z = (s > 0 ? .02 : -.03) * l, kn = g * .48; S.bar([x, -.25, z], [x, kn * l, z - .012 * l], .0065 * l + .001, .0085 * l, 4, d.legs); S.bar([x, kn * l, z - .012 * l], [x * .9, (g + .1) * l, z * .4 + .02 * l], .0085 * l, .014 * l, 4, d.legs); }
}
// Great cormorant on a perch at y 0. dry: wings held open
function cormorant(S, dry, h, breed) {
  const K = [.1, .1, .115], W = [.23, .205, .17], face = [.84, .8, .68], F = [.085, .085, .09], V = c => c.map(v => v * .95), up = h > .6 ? .03 : 0;
  skin(S, [[0, -.03, -.27, .05, .008], [0, .07, -.18, .035, .016], [0, .12, -.1, .066, .06], [0, .22, -.02, .088, .092], [0, .34, .045, .08, .085], [0, .43, .07, .05, .055]].map(V), 7, (i, j) => i < 2 ? F : j > 3 ? K : i === 3 && !dry ? W : i === 2 || i === 3 ? tint(W, .9) : K);
  skin(S, [[0, .4, .065, .052, .057], [0, .48 + up, .1, .032, .034], [0, .55 + up, .085, .028, .029], [0, .62 + up, .065, .026, .028], [0, .665 + up, .09, .028, .03], [0, .667 + up, .135, .021, .022], [0, .66 + up, .16, .012, .014]].map(V), 6, (i, j) => i === 4 && j !== 1 ? face : i === 5 ? [.62, .5, .18] : breed && (i === 2 || i === 3) && j < 3 ? [.6, .6, .57] : K);
  skin(S, [[0, .66 + up, .152, .01, .012], [0, .655 + up, .2, .007, .009], [0, .64 + up, .225, .002, .004]].map(V), 4, [.42, .4, .36]);
  for (const s of [-1, 1]) { S.bar([s * .04, 0, .0], [s * .045, .13, -.03], .012, .022, 4, F); leaf(S, [s * .04, .012, -.02], [s * .015, .012, .09], [s * .075, .012, .08], F); if (breed) leaf(S, [s * .07, .2, -.02], [s * .085, .13, -.045], [s * .06, .14, .02], [.85, .85, .82]); }
  if (!dry) return;
  for (const s of [-1, 1]) { // inner wing, hand with ragged flight feathers hanging down
    const Q = (x, y, z) => V([s * x, y, z]), sh = Q(.06, .4, .03), el = Q(.24, .49, -.01), wr = Q(.4, .44, .05), tip = Q(.6, .2, -.03);
    leaf(S, sh, el, Q(.09, .17, -.09), W); leaf(S, el, Q(.2, .17, -.11), Q(.09, .17, -.09), K); leaf(S, el, wr, Q(.2, .17, -.11), W); leaf(S, wr, Q(.32, .14, -.09), Q(.2, .17, -.11), K);
    leaf(S, wr, Q(.43, .115, -.075), Q(.31, .15, -.09), F); leaf(S, wr, Q(.52, .13, -.055), Q(.42, .13, -.07), K); leaf(S, wr, tip, Q(.5, .15, -.055), F);
  }
}
// Gulls, magpie, pigeon and sparrow share one perching body. q: length from bill to tail end
const PERCH = {
  blackhead: { q: .38, leg: .055, white: 1, back: [.66, .69, .72], belly: [.93, .93, .91], head: [.94, .94, .92], tail: [.05, .05, .06], bill: [.62, .1, .07], legs: [.66, .12, .08], ear: [.12, .11, .12], fat: 1 },
  gull: { q: .58, leg: .075, white: 1, back: [.5, .54, .59], belly: [.92, .92, .9], head: [.88, .87, .84], tail: [.05, .05, .06], bill: [.84, .66, .15], legs: [.78, .56, .54], fat: 1.02 },
  magpie: { q: .45, leg: .06, long: .24, back: [.08, .085, .1], belly: [.92, .92, .9], head: [.075, .075, .085], tail: [.08, .15, .17], bill: [.05, .05, .05], legs: [.06, .06, .06], fat: .9, scap: [.93, .93, .91], wing: [.09, .16, .3] },
  pigeon: { q: .33, leg: .03, back: [.52, .55, .6], belly: [.45, .48, .53], head: [.26, .3, .36], tail: [.2, .22, .25], bill: [.2, .19, .19], legs: [.62, .22, .2], fat: 1.12, neck: [.29, .37, .36], wing: [.6, .62, .66] },
  sparrow: { q: .145, leg: .02, back: [.43, .33, .24], belly: [.74, .7, .63], head: [.42, .26, .18], tail: [.3, .22, .16], bill: [.09, .08, .08], legs: [.55, .4, .32], fat: 1.25, cheek: [.88, .86, .8] },
};
function perch(S, k, pose, h) {
  const d = PERCH[k], q = d.q - (d.long || 0) * .5, w = d.fat, g = d.leg, V = c => [c[0] * q, c[1] * q + g, c[2] * q, c[3] * q * w, c[4] * q * w], dark = k === 'pigeon' && h > .72 ? .5 : 1, C = c => dark < 1 ? tint(c, dark) : c;
  const T = d.long ? [0, d.leg ? .14 : 0, -.5 - d.long / q] : d.white ? [0, .13, -.52] : [0, .02, -.5];
  skin(S, [[...T, .03, .012], [0, .1, -.36, .055, .03], [0, .12, -.2, .115, .1], [0, .16, .0, .15, .145], [0, .21, .13, .125, .13], [0, .27, .2, .075, .085]].map(V), 7, (i, j) => { const top = j < 4 && j > 0 || j === 0; if (i === 0) return C(d.tail); if (j > 3) return C(i > 2 && k === 'magpie' ? d.head : d.belly); if (d.scap && (j === 0 || j === 3) && i === 3) return d.scap; if (d.wing && (j === 0 || j === 3)) return C(i === 1 && k === 'pigeon' ? [.12, .13, .15] : d.wing); return top ? C(tint(d.back, i === 1 && !d.white ? .8 : 1)) : C(d.belly); });
  const nap = pose === 'nap', Hd = nap ? [[0, .23, .16, .095, .09], [0, .305, .13, .085, .078], [0, .335, .05, .066, .055], [0, .3, -.025, .02, .02]] : [[0, .24, .17, .085, .09], [0, .35, .215, .066, .07], [0, .43, .235, .068, .068], [0, .45, .29, .056, .054], [0, .435, .335, .026, .026]];
  skin(S, Hd.map(V), 6, (i, j) => i === 0 ? C(d.neck || (d.white ? d.belly : d.head)) : i === 1 && d.neck ? d.neck : d.ear && i === 2 && (j === 0 || j === 2) ? mix(d.head, d.ear, .6) : d.cheek && i > 1 && (j === 0 || j === 2 || j === 3 || j === 5) ? d.cheek : C(d.head));
  if (!nap) { const b = k === 'gull' ? .13 : k === 'sparrow' ? .075 : .1; skin(S, [[0, .43, .33, .017, .021], [0, .42, .33 + b * .65, .013, .017], [0, .405, .33 + b, .003, .004]].map(V), 4, d.bill); eyes(S, .058 * q * w, .448 * q + g, .275 * q, .011 * q + .0012); }
  for (const s of nap && h > .4 ? [1] : [-1, 1]) { const x = s * .06 * q; S.bar([x, 0, .03 * q], [x, g + .06 * q, .0], .009 * q + .0008, .013 * q + .0008, 3, d.legs); leaf(S, [x, .004, -.01 * q], [x - .035 * q, .004, .1 * q], [x + .035 * q, .004, .1 * q], d.legs); }
}
// Stranded trunk with a few broken limbs. Returns the perches [x, y, z]
function driftwood(S, h) {
  const c = [.36, .32, .27], d = tint(c, .8);
  S.bar([-2.3, -.35, .1], [-.4, .22, 0], .17, .15, 7, c); S.bar([-.4, .22, 0], [1.5, .62, -.15], .15, .1, 7, tint(c, 1.06), 1); S.bar([1.5, .62, -.15], [2.3, 1.0, .1], .085, .035, 5, c, 1);
  S.bar([.1, .33, 0], [.45, 1.25, .35], .07, .04, 5, d, 1); S.bar([1.1, .55, -.1], [1.0, 1.15, -.65], .055, .03, 5, d, 1); S.bar([-1.2, .0, .05], [-1.5, .75, -.3], .06, .035, 5, d, 1);
  for (let i = 0; i < 4; i++) { const a = i * 1.4 + h; S.bar([-2.2, -.2, .1], [-2.75 - .2 * sin(a * 3), -.15 + .5 * sin(a), .1 + .55 * cos(a)], .07, .02, 4, d); }
  return [[.45, 1.26, .35], [1.5, .71, -.15], [2.3, 1.03, .1], [1, 1.16, -.65], [-1.5, .77, -.3], [-.3, .37, 0]];
}

// The meshes that draw water now: the plane of the Han and one mesh for each loaded ground tile with a stream. null without a game (tests)
let han = null, tiles = null;
function meshes() {
  const S = globalThis.__game?.scene; if (!S) return null;
  if (!han?.parent || !tiles?.parent) { han = tiles = null; S.traverse(o => { if (o.name === 'han-water') han = o; else if (o.name === 'water' && o.isMesh) tiles = o.parent; }); }
  return [...(han ? [han] : []), ...(tiles?.children.filter(o => o.name === 'water') || [])];
}
// The ground tile is there and its water is drawn over the middle of the site. Before that the birds would find no water and stay away for good
function wet(x, z) {
  const L = meshes(); if (!L) return true; if (globalThis.__game.streamer?.hasTerrainAt?.(x, z) === false) return false;
  for (const m of L) {
    const G = m.geometry, s = G.boundingSphere, P = G.attributes.position?.array, I = G.index?.array; if (!P || !I || s && hypot(s.center.x - x, s.center.z - z) > s.radius) continue;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, e = (p, q) => (P[q] - P[p]) * (z - P[p + 2]) - (P[q + 2] - P[p + 2]) * (x - P[p]), u = e(a, b), v = e(b, c), w = e(c, a); if (u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0) return true; }
  }
  return false;
}
// The water drawn near (x, z): triangles of the stream mesh and of the plane of the Han within r. Where both lie over each other the upper one counts
function* water(env, x, z, r) {
  const T = [], L = meshes(); if (!L) return { at: (a, b) => env.H(a, b), none: true };
  for (const m of L) {
    const G = m.geometry, s = G.boundingSphere, P = G.attributes.position?.array, I = G.index?.array; if (!P || !I || s && hypot(s.center.x - x, s.center.z - z) > s.radius + r) continue;
    for (let i = 0; i < I.length; i += 3) { if (i % 6000 === 0) yield; const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (min(P[a], P[b], P[c]) > x + r || max(P[a], P[b], P[c]) < x - r || min(P[a + 2], P[b + 2], P[c + 2]) > z + r || max(P[a + 2], P[b + 2], P[c + 2]) < z - r) continue; T.push([P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2]]); }
  }
  // null on land and where the bottom comes within the given depth of the surface
  return { at(px, pz, deep = 0) {
    if (env.cover(px, pz) !== 3) return null; let y = null;
    for (const t of T) { const D = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8]); if (abs(D) < 1e-6) continue; const u = ((t[5] - t[8]) * (px - t[6]) + (t[6] - t[3]) * (pz - t[8])) / D, v = ((t[8] - t[2]) * (px - t[6]) + (t[0] - t[6]) * (pz - t[8])) / D; if (u > -.001 && v > -.001 && u + v < 1.001) { const q = u * t[1] + v * t[4] + (1 - u - v) * t[7]; if (y === null || q > y) y = q; } }
    return y === null || env.H(px, pz) > y - (abs(y - HAN) < .01 ? deep : deep * .3) ? null : y;
  } };
}

const KEY = { r: 'raft', d: 'duck', w: 'wade', c: 'corm', g: 'lawn' }, RAD = { r: 14, d: 7, w: 8, c: 5, g: 6 };
export async function load(env) {
  const D = await env.json('nature/water-birds.json'), W = await env.json('hangang-water.json');
  const S = D.map(([p, k, x, z, bx, bz], i) => ({ k: `${KEY[k]}-${p}-${i}`, t: k, p, x, z, r: RAD[k], b: [bx / 100, bz / 100] }));
  W.piers.forEach((p, i) => S.push({ k: 'pier-' + i, t: 'p', x: p.c[0], z: p.c[1], r: p.hl + 4, pier: p, y: (W.waterY || HAN) }));
  return S;
}
let turn = 0;
export function sites(D, x, z, R) {
  const L = D.filter(s => { const near = abs(s.x - x) < R + s.r && abs(s.z - z) < R + s.r; if (!near) s.ok = false; return near; }), win = L.some(s => s.t === 'r') && cold();
  if (globalThis.__game?.scene) { const N = L.filter(s => !s.ok && s.t !== 'g' && s.t !== 'p'), s = N.length && N[turn++ % N.length]; if (s) s.ok = wet(s.x, s.z); } // one look at the water a call
  return L.filter(s => (s.t !== 'r' || win) && (s.ok || s.t === 'g' || s.t === 'p' || !globalThis.__game?.scene));
}

const pick = (L, h) => { let a = 0; for (const [k, w] of L) a += w; h *= a; for (const [k, w] of L) if ((h -= w) < 0) return k; return L[0][0]; };
const RAFT = { bamseom: [['pochard', 4], ['pochhen', 2], ['tufted', 3], ['tufthen', 1], ['coot', 2]], jungnang: [['pochard', 5], ['pochhen', 3], ['tufted', 2], ['tufthen', 1], ['coot', 3]], anyang: [['pochard', 2], ['coot', 4], ['tufted', 2], ['pochhen', 1]], x: [['pochard', 3], ['pochhen', 2], ['tufted', 4], ['tufthen', 2], ['coot', 3]] };
const PARTY = { jungnang: [['spot', 3], ['mandarin', 4], ['mandhen', 3], ['teal', 3], ['mallard', 1], ['pintail', 1]], tancheon: [['spot', 3], ['teal', 5], ['mallard', 2], ['hen', 2], ['pintail', 1]], anyang: [['spot', 3], ['pintail', 4], ['teal', 2], ['mallard', 2], ['hen', 1]], x: [['mallard', 4], ['hen', 3], ['spot', 5]] };
export function* build(s, env, out) {
  const F = out.far, spot = (x, y, z, w) => { F.at(x, y, z, w); out.near.at(x, y, z, w); }, h = i => hash(s.x * 7 | 0, s.z * 7 | 0, i), win = cold(), low = env.low;
  if (s.t === 'p') { // gulls on the rail at the end away from the gangway, pigeons in summer
    const { u: [ux, uz], c: [cx, cz], hl, hw, shore } = s.pier, a = hl + 2.5, b = hw + 2.5, e = -sign((shore ? (shore[0] - cx) * ux + (shore[1] - cz) * uz : 1) || 1) * a * .995, yaw = atan2(ux, uz); let t = -b * .85 + h(31) * 2;
    for (let i = 40; i < 56 && t < b * .85; i++) { spot(cx + ux * e - uz * t, s.y + 1.885, cz + uz * e + ux * t, yaw + (h(i) < .7 ? 0 : PI) + h(i + 60) * .4 - .2); perch(F, !win || h(77) > .75 ? 'pigeon' : h(i + 5) < .15 ? 'gull' : 'blackhead', h(i + 20) < .3 ? 'nap' : 'stand', h(i + 9)); t += .45 + h(i + 80) ** 2 * 3.2; yield; }
    return;
  }
  const [bx, bz] = s.b, side = [-bz, bx];
  if (s.t === 'g') { // a feeding flock on the grass: off the paths, tails to the wind
    const kind = pick([['magpie', 3], ['pigeon', 3], ['sparrow', 3]], h(1)), n = kind === 'magpie' ? 3 + floor(h(2) * 2) : kind === 'pigeon' ? 9 : 14, sp = kind === 'sparrow' ? .28 : kind === 'pigeon' ? .5 : 2.2, L = [];
    let gx = s.x, gz = s.z, ok = false; for (let i = 0; i < 14 && !ok; i++) { gx = s.x + (h(i + 5) - .5) * 16; gz = s.z + (h(i + 25) - .5) * 16; ok = env.cover(gx, gz) !== 3 && env.free(gx, gz, 3); yield; } if (!ok) return;
    const wind = h(3) * TAU;
    for (let i = 0; i < n * 6 && L.length < n; i++) { const a = h(i + 100) * TAU, r = Math.sqrt(h(i + 200)) * sp * Math.sqrt(n) * .8, x = gx + cos(a) * r, z = gz + sin(a) * r; if (L.some(p => hypot(p[0] - x, p[1] - z) < sp * .55) || r > 2.6) continue; L.push([x, z]); spot(x, env.H(x, z) - .003, z, wind + (h(i + 300) - .5) * 3); perch(kind === 'magpie' ? F : out.near, kind, 'stand', h(i + 400)); yield; }
    return;
  }
  const W = yield* water(env, s.x, s.z, s.r + 16); yield;
  // the last point towards the bank that still has water over the bottom
  const bank = (x, z) => { let g = null; for (let q = 0; q < 34; q += .5) { const X = x - bx * q, Z = z - bz * q, y = W.at(X, Z, .24); if (W.none) return q ? g : (g = [X, Z, y, 0]); if (y === null) break; g = [X, Z, y, q]; } return g; };
  if (s.t === 'w') { // waders keep their distance from each other
    const n = 2 + floor(h(2) * 3);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * (3.6 + h(i + 4) * 3), g = bank(s.x + side[0] * o, s.z + side[1] * o); yield; if (!g) continue;
      const kind = pick(win ? [['heron', 5], ['great', 4], ['little', 1]] : [['heron', 4], ['great', 4], ['little', 4]], h(i + 10)), out2 = g[3] > 1.5 ? .2 + h(i + 14) * .9 : 0, x = g[0] + bx * out2, z = g[1] + bz * out2, y = W.at(x, z); if (y === null) continue;
      const pose = pick([[win ? '0' : '1', 4], ['1', 3], ['2', 2]], h(i + 20)), k = kind === 'little' ? .1 : .16;
      spot(x, y - (W.none ? 0 : k * (.5 + h(i + 26) * .5)), z, atan2(bx, bz) + (h(i + 30) - .5) * (pose === '2' ? 2 : 4)); wader(F, out.near, kind, +pose, h(i + 40)); yield;
    }
    return;
  }
  if (s.t === 'c') {
    const g = bank(s.x, s.z) || [0, 0, null, 0]; yield; const q = min(5, g[3]), x = g[0] + bx * q, z = g[1] + bz * q, y = W.at(x, z); if (y === null || q < 2 && !W.none) return;
    const yaw = atan2(bx, bz) + (h(2) - .5) * .8, c = cos(yaw), t = sin(yaw); spot(x, y, z, yaw); const L = driftwood(F, h(3) * 6), m = new Date(Date.now() + 324e5).getUTCMonth(); yield;
    for (const [i, p] of L.entries()) { if (h(i + 10) > .82) continue; spot(x + c * p[0] + t * p[2], y + p[1] - .012, z - t * p[0] + c * p[2], yaw + (h(i + 20) - .5) * 2.4); cormorant(F, i < 2 || h(i + 30) < .3, h(i + 40), m < 4 && h(i + 50) < .5); yield; }
    return;
  }
  // parties and rafts on the water, all more or less into the same wind
  const raft = s.t === 'r', mix_ = raft ? RAFT[s.p] || RAFT.x : win ? PARTY[s.p] || PARTY.x : [['spot', 1], ['mallard', .12]], n = raft ? (low ? 10 : 14 + floor(h(2) * 6)) : win ? 7 + floor(h(2) * 4) : 4 + floor(h(2) * 3), L = [], wind = (raft || s.t === 'd') ? 2.2 + (h(3) - .5) * 1.6 : 0, lead = pick(mix_, h(4)), a0 = atan2(side[0], side[1]);
  for (let i = 0; i < n * 7 && L.length < n; i++) {
    const u = (h(i + 100) + h(i + 200) - 1) * (raft ? 13 : 6.5), v = (h(i + 300) + h(i + 400) - 1) * (raft ? 6 : 4), x = s.x + side[0] * u + bx * v, z = s.z + side[1] * u + bz * v; if (L.some(p => hypot(p[0] - x, p[1] - z) < (raft ? .62 : .75))) continue;
    const y = W.at(x, z, .1); if (y === null) continue; L.push([x, z]);
    let k = h(i + 500) < .45 ? lead : pick(mix_, h(i + 600)); const q = h(i + 700), pose = raft ? (q < .5 ? 'rest' : q < .92 ? 'swim' : 'preen') : q < .22 ? 'rest' : q < .72 ? 'swim' : q < .9 ? (/mand/.test(k) ? 'swim' : 'dabble') : 'preen';
    spot(x, y - .004, z, pose === 'dabble' ? h(i + 800) * TAU : wind + (h(i + 800) - .5) * (raft ? 1.1 : 3)); duck(F, k, pose === 'preen' && k === 'coot' ? 'swim' : pose, h(i + 900)); swimEye(out.near, k, pose); yield;
  }
  if (raft) return;
  // ducks asleep at the edge, on a stone awash
  for (let i = 0; i < 3; i++) { if (h(i + 40) < .35) continue; const o = (i - 1) * 2.1 + h(i + 41) - .5, g = bank(s.x + side[0] * o, s.z + side[1] * o); yield; if (!g) continue; const k = pick(win ? [['spot', 3], ['mallard', 1], ['hen', 1]] : [['spot', 1]], h(i + 42)), r = .26 + h(i + 43) * .1;
    spot(g[0], g[2], g[1], h(i + 44) * TAU); F.rock(0, 0, 0, r * 1.25, .13, r, [.33, .32, .29], { seed: i + floor(h(5) * 99), rough: .12, sunk: .35, sides: 7, rows: 2, top: [.4, .39, .35] }); spot(g[0], g[2] + .148, g[1], h(i + 46) * TAU); duck(F, k, h(i + 45) < .7 ? 'nap' : 'stand', h(i + 47)); yield; }
}
