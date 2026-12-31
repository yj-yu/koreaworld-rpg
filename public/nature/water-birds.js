// Birds at Seoul's water, resting, floating and standing: rafts of pochard, tufted duck and coot, parties of dabbling ducks, herons and egrets in the
//   shallows, cormorants drying their wings on driftwood, gulls on the rails of the river terminals, magpies, pigeons and sparrows on the lawn.
// Where: public/data/nature/water-birds.json (scripts/nature/water-birds.mjs: stretches of the winter bird census, Hankook Ilbo 2008-02-18 and Kyunghyang
//   2022-03-17; mandarin ducks below Yongbi bridge from the same reports) and the terminals of public/data/hangang-water.json.
// Winter visitors only from November to March; spot-billed ducks, some mallards, herons, egrets and cormorants stay all year.
// Estimates: the spot, number and posture of every bird, the share of the kinds, the driftwood. Body lengths follow common field guide figures.
// Each bird is set on the water that is really drawn there: 3.55 m on the Han, the level of the stream mesh elsewhere.
import { hash, mix, tint, sculpt } from './kit.js';
import { createBirds, createBirdMesh, write, UNIT, CAPT, MAXB, WAYS } from './bird-motion.js';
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
  mallard: { l: 1, head: [[.05, .23, .15], [.04, .17, .13]], ring: [.86, .86, .82], breast: [.27, .15, .10], flank: [.62, .61, .57], back: [.44, .41, .37], side: [.55, .52, .47], stern: [.05, .05, .06], tail: [.78, .77, .73], bill: [.68, .62, .18], foot: [.8, .36, .1], spec: [.16, .22, .5] },
  hen: { spec: [.16, .22, .5], l: .95, head: [[.55, .45, .32], [.27, .20, .14]], breast: [.42, .31, .21], flank: [.46, .36, .25], back: [.29, .22, .16], side: [.38, .29, .2], stern: [.45, .35, .24], tail: [.6, .5, .38], bill: [.55, .33, .13], foot: [.8, .4, .12] },
  spot: { l: 1, head: [[.68, .61, .48], [.17, .13, .1]], breast: [.52, .44, .34], flank: [.42, .345, .27], back: [.28, .23, .185], side: [.33, .27, .22], stern: [.15, .12, .105], tail: [.24, .2, .17], bill: [.07, .07, .07], tip: [.85, .68, .1], bar: [.8, .77, .7], spec: [.14, .2, .42], foot: [.82, .33, .1] },
  pintail: { l: 1.05, head: [[.27, .17, .11], [.22, .14, .1]], neck: [.88, .87, .83], breast: [.87, .86, .82], flank: [.6, .6, .58], back: [.46, .46, .45], side: [.3, .3, .3], stern: [.06, .06, .07], tail: [.09, .09, .1], long: 1, bill: [.3, .34, .4], foot: [.2, .2, .2] },
  teal: { l: .7, head: [[.36, .17, .08], [.36, .17, .08]], patch: [.06, .3, .2], spec: [.08, .3, .18], breast: [.55, .47, .37], flank: [.5, .49, .47], back: [.4, .38, .36], side: [.72, .7, .62], stern: [.72, .62, .32], tail: [.2, .19, .18], bill: [.08, .08, .09], foot: [.2, .2, .2] },
  mandarin: { l: .8, head: [[.72, .4, .16], [.42, .16, .08]], brow: [.92, .88, .78], neck: [.7, .34, .1], breast: [.26, .12, .24], flank: [.72, .56, .32], back: [.2, .19, .17], side: [.24, .22, .2], stern: [.82, .8, .75], tail: [.24, .22, .18], bill: [.7, .2, .13], sail: [.83, .45, .12], foot: [.8, .5, .1] },
  mandhen: { l: .78, head: [[.5, .5, .5], [.42, .42, .43]], breast: [.46, .43, .38], flank: [.47, .44, .38], back: [.3, .29, .26], side: [.34, .32, .29], stern: [.8, .79, .75], tail: [.32, .3, .27], bill: [.35, .33, .33], foot: [.5, .45, .3] },
  pochard: { l: .84, dive: 1, head: [[.42, .16, .08], [.38, .14, .07]], breast: [.05, .05, .05], flank: [.66, .66, .65], back: [.58, .58, .58], side: [.62, .62, .61], stern: [.06, .06, .06], tail: [.12, .12, .12], bill: [.42, .48, .54], tip: [.07, .07, .08] },
  pochhen: { l: .82, dive: 1, head: [[.4, .28, .2], [.32, .21, .15]], breast: [.33, .23, .17], flank: [.5, .46, .41], back: [.42, .39, .35], side: [.45, .42, .38], stern: [.3, .23, .18], tail: [.25, .2, .17], bill: [.2, .21, .23] },
  tufted: { l: .78, dive: 1, tuft: 1, head: [[.06, .05, .09], [.05, .05, .07]], breast: [.05, .05, .06], flank: [.88, .88, .86], back: [.07, .07, .07], side: [.08, .08, .08], stern: [.05, .05, .05], tail: [.06, .06, .06], bill: [.48, .55, .62], tip: [.06, .06, .06] },
  tufthen: { l: .76, dive: 1, tuft: .5, head: [[.21, .14, .1], [.18, .12, .09]], breast: [.24, .17, .13], flank: [.37, .28, .21], back: [.17, .12, .1], side: [.2, .15, .12], stern: [.2, .15, .12], tail: [.15, .11, .09], bill: [.36, .4, .45] },
  coot: { l: .72, dive: 1, round: 1, head: [[.09, .09, .1], [.08, .08, .09]], breast: [.16, .16, .17], flank: [.21, .215, .23], back: [.18, .185, .2], side: [.195, .2, .215], stern: [.09, .09, .1], tail: [.08, .08, .09], bill: [.9, .88, .84], shield: [.94, .93, .9], foot: [.4, .44, .36] },
};
// Every bird is built three times with the same triangles: a at rest, b awake, c flying. bird-motion.js mixes the postures and turns the marked parts
const BODY = 0, HEAD = 1, WING = 2, LEG = 3, part = (S, p) => S.mark((p + .5) / 255, 0);
// Wing of five triangles above and below: arm, forearm, hand. at [x, y, z] shoulder, w length of one wing, c its depth, col: [arm, trailing edge of the arm, hand, tip], under: the same from below
function wings(S, st, at, w, c, col, under, back = .1) {
  const [x, y, z] = at, open = st === 'c', q = (s, u, v, up = 0) => open ? [s * (x + u * w), y + up * w, z + v * c] : [s * x * .4, y - .01, z + v * c * .3]; part(S, WING);
  for (const s of [-1, 1]) {
    const A = q(s, 0, .42), B = q(s, .4, .56, .04), C = q(s, .68, .4, .03), D = q(s, 1, -back, 0), E = q(s, 0, -.55), F = q(s, .4, -.5, .02), G = q(s, .72, -.52, .01);
    for (const [a, b, d, i] of [[A, E, B, 0], [E, F, B, 1], [B, F, G, 2], [B, G, C, 2], [C, G, D, 3]]) { const u = col[i], v = under[i]; s > 0 ? (S.tri(a, d, b, u), S.tri(a, b, d, v)) : (S.tri(a, b, d, u), S.tri(a, d, b, v)); }
  }
  part(S, BODY);
}
const legs = (S, L, r0, r1, n, col, foot) => { // L: [hip, ankle] for each side; foot: length of the toes
  part(S, LEG); for (const [a, b, dir] of L) { S.bar(b, a, r0, r1, n, col); if (foot) { const f = dir ? [0, 0, -foot] : [0, 0, foot]; leaf(S, [b[0], b[1] + .005, b[2] - f[2] * .12], [b[0] - foot * .38, b[1] + .005, b[2] + f[2]], [b[0] + foot * .38, b[1] + .005, b[2] + f[2]], col); } } part(S, BODY); };

function duck(S, k, { nap, stand }, st) {
  const d = DUCKS[k], l = d.l, up = stand ? .115 * l : 0, V = c => c.map((v, i) => i < 3 ? v * l + (i === 1 ? up : 0) : v * l), fly = st === 'c', lie = nap && st === 'a';
  const r = d.round ? 1.12 : 1, dv = d.dive;
  // stern to breast; dabblers carry the tail high, divers sit low and round
  const B = dv ? [[0, .035, -.235, .018, .008], [0, .035, -.185, .06, .03], [0, .03, -.11, .092, .075 * r], [0, .03, .0, .105, .092 * r], [0, .03, .095, .092, .083], [0, .035, .155, .055, .055], [0, .04, .18, .016, .02]]
    : [[0, d.long ? .13 : .095, d.long ? -.36 : -.245, .016, .007], [0, .08, -.195, .052, .028], [0, .05, -.125, .083, .062], [0, .036, -.01, .1, .082], [0, .034, .09, .09, .082], [0, .04, .15, .058, .06], [0, .05, .178, .018, .022]];
  const n = stand ? 8 : 6, zone = j => stand ? (j === 1 || j === 2 ? 2 : j === 0 || j === 3 ? 1 : 0) : (j === 2 || j === 3 ? 2 : j === 1 || j === 4 ? 1 : 0);
  // afloat only the upper part of the hull is there; in the air the same faces close round the belly
  const air = B.map(([x, y, z, a, b], i) => [x, .045 + (y - .045) * .4, z * 1.06, a * (i > 1 && i < 5 ? .86 : 1), b * (i > 1 && i < 5 ? .8 : 1)]);
  skin(S, (fly ? air : B).map(V), n, (i, j) => { const z = zone(j); return i === 0 ? d.tail : i === 1 ? (z === 2 && !d.dive ? mix(d.stern, d.back, .5) : d.stern) : i > 3 ? (i === 4 && z === 2 ? mix(d.breast, d.back, .5) : d.breast) : z === 2 ? tint(d.back, i & 1 ? 1 : .92) : z === 1 ? tint(d.side, i === 2 ? .9 : 1) : tint(d.flank, i === 2 ? .95 : 1.03); }, stand ? 0 : fly ? -.25 : -.07, stand ? 1 : fly ? .7499 : .57);
  if (d.bar) for (const s of [-1, 1]) { const y = fly ? -.02 : 0, a = V([s * .072, .101 + y, -.05]), b = V([s * .054, .103 + y, -.14]), c = V([s * .078, .09 + y, -.105]); s > 0 ? S.tri(a, c, b, d.bar) : S.tri(a, b, c, d.bar); }
  if (d.sail) for (const s of [-1, 1]) leaf(S, V([s * .06, fly ? .07 : .1, .0]), V([s * .055, fly ? .07 : .1, -.1]), V([s * .05, fly ? .075 : .185, -.075]), d.sail);
  part(S, HEAD); const F = d.head[0], K = d.head[1], x = nap === 2 ? -.012 : .012, y = dv ? -.02 : .01, z0 = .165;
  // at rest the head lies on the back with the bill under the shoulder feathers; in the air the neck is stretched
  const N = lie ? [[x * .3, .075, .14, .05, .05], [x * .7, .108, .138, .046, .044], [x * 1.2, .136, .11, .041, .039], [x * 2, .152, .066, .038, .037], [x * 2.4, .147, .024, .028, .028], [x * 2.4, .112, -.004, .016, .016]]
    : fly ? [[0, .046, .14, .05, .055], [0, .058, .2, .035, .038], [0, .07, .262, .032, .034], [0, .084, .318, .037, .039], [0, .086, .352, .031, .031], [0, .078, .384, .016, .019]]
      : [[0, .06, .13, .05, .055], [0, .11 + y, .147, .036, .041], [0, .14 + y, z0 - .008, .034, .041], [0, .172 + y, z0 + .008, .038, .041], [0, .19 + y, z0 + .038, .031, .031], [0, .18 + y, z0 + .066, .016, .019]];
  skin(S, N.map(V), 6, (i, j) => { if (i === 0) return d.neck || d.breast; if (i === 1) return d.ring || d.neck || F; if (d.brow && i > 1 && (j === 0 || j === 2)) return i === 2 ? d.neck : d.brow; if (d.patch && i === 3 && (j === 0 || j === 2)) return d.patch; return j === 1 ? K : F; });
  const h = N[3], hid = (a, b, c) => lie ? V([0, .06, .03 + c * .1]) : V([a, h[1] + b, h[2] + c]), W = (b, c, w, e) => lie ? V([0, .06, .02 + c * .1, w, e]) : V([0, h[1] + b, h[2] + c, w, e]); // from the middle of the head
  if (d.shield) skin(S, [W(.04, .038, .013, .008), W(.016, .06, .014, .017), W(-.006, .104, .0025, .0025)], 4, i => i ? d.bill : d.shield);
  else skin(S, [W(.001, .052, .012, .015), W(-.007, .086, .0125, .007), W(-.011, .108, .009, .0025)], 4, i => i && d.tip ? d.tip : d.bill);
  if (d.tuft) leaf(S, hid(0, .028, -.008), hid(0, -.027, -.028 - .07 * d.tuft), hid(0, -.012, -.028), K);
  if (d.brow) leaf(S, hid(0, .033, -.008), hid(0, fly ? -.01 : -.047, -.088), hid(0, -.017, -.023), K);
  if (k === 'spot') for (const q of [-1, 1]) { const a = hid(q * .0385, .024, -.013), b = hid(q * .021, .017, .049), c = hid(q * .037, .035, .002); q > 0 ? S.tri(a, b, c, [.1, .08, .06]) : S.tri(a, c, b, [.1, .08, .06]); }
  for (const q of [-1, 1]) { const a = hid(q * .0385, .016, .009), b = hid(q * .0385, .016, .021), c = hid(q * .036, .027, .015), e = k === 'pochard' ? [.6, .1, .05] : /tuft/.test(k) ? [.8, .6, .1] : [.03, .03, .03]; q > 0 ? S.tri(b, a, c, e) : S.tri(a, b, c, e); }
  part(S, BODY);
  if (stand) legs(S, (nap === 1 ? [1] : [-1, 1]).map(s => fly ? [V([s * .03, .04, -.15]), V([s * .028, .035, -.24]), 1] : [V([s * .035, -.035, 0]), V([s * .035, -.115, .03])]), .006 * l, .008 * l, 3, d.foot || [.2, .2, .2], .075 * l);
  const at = [.07 * l, .066 * l + up, .035 * l], dk = tint(d.back, .55), spec = d.spec ? mix(dk, d.spec, .5) : (dv ? [.7, .7, .68] : dk), below = [.62, .61, .58]; wings(S, st, at, (dv ? .33 : .37) * l, .125 * l, [d.side, spec, tint(d.back, .7), dk], [below, below, tint(below, .8), tint(below, .6)]);
  return { pivot: [.075 * l + up, .135 * l], neck: [.06 * l + up, .15 * l + up], at, w: (dv ? .33 : .37) * l, hip: stand ? up : .035 * l, size: .42 * l, stand: !!stand, nap: !!nap, dives: !!dv, neat: /mand/.test(k), room: dv ? .5 : .6, up };
}

// Long legged waders on the bottom at y 0. rest: 0 hunched, 2 leaning over the water
const WADERS = {
  heron: { l: 1, leg: .46, wing: [.47, .5, .54], back: [.55, .58, .62], belly: [.78, .78, .77], neck: [.8, .8, .79], fly: [.13, .14, .17], bill: [.72, .56, .24], legs: [.44, .4, .28], plume: [.07, .07, .09] },
  great: { l: 1, leg: .5, thin: .78, wing: [.93, .93, .91], back: [.95, .95, .93], belly: [.9, .9, .88], neck: [.95, .95, .93], fly: [.92, .92, .9], bill: [.86, .66, .16], legs: [.08, .08, .08] },
  little: { l: .64, leg: .46, thin: .85, wing: [.93, .93, .91], back: [.95, .95, .93], belly: [.9, .9, .88], neck: [.95, .95, .93], fly: [.92, .92, .9], bill: [.08, .08, .09], legs: [.07, .07, .07] },
};
function wader(S, k, { rest, one }, st) {
  const d = WADERS[k], l = d.l, w = d.thin || 1, g = d.leg, V = c => c.map(v => v * l), pose = st === 'a' ? rest : 1, fly = st === 'c', e = !fly && pose === 2 ? -.07 : 0; // body tipped forward when hunting
  const body = [[0, g + .02 - e, -.27, .016, .012], [0, g + .055 - e, -.2, .05, .035], [0, g + .115 - e * .6, -.1, .078, .075], [0, g + .175, .01, .085, .095], [0, g + .225 + e * .6, .1, .062, .078], [0, g + .25 + e, .16, .034, .045]];
  skin(S, (fly ? body.map(([x, y, z, a, b]) => [x, g + .17 + (y - g - .17) * .3, z, a, b * .9]) : body).map(V), 7, (i, j) => i === 0 ? d.fly : j > 3 && j < 7 ? (i < 2 ? d.fly : d.belly) : i === 1 ? mix(d.fly, d.wing, .5) : j === 1 || j === 2 ? d.back : d.wing);
  const b = g + .235, t = .031 * w, y = g + .19; part(S, HEAD);
  const N0 = fly ? [[0, y, .11, .055, .06], [0, y - .035, .19, .048 * w, .055], [0, y - .01, .245, .042 * w, .05], [0, y + .035, .235, .038 * w, .042], [0, y + .06, .22, t, t * 1.1], [0, y + .072, .265, t, t * 1.05], [0, y + .068, .31, t * .75, t * .75], [0, y + .062, .335, .014, .015]] // the neck is drawn in on the wing
    : pose === 1 ? [[0, b, .13, .05, .055], [0, b + .1, .165, t, .035 * w], [0, b + .2, .125, t * .95, t], [0, b + .3, .115, t * .85, t * .9], [0, b + .385, .14, t * .85, t * .9], [0, b + .42, .175, t, t * 1.05], [0, b + .417, .225, t * .75, t * .75], [0, b + .41, .25, .014, .015]]
      : pose === 2 ? [[0, b - .06, .13, .05, .055], [0, b - .035, .22, t, .036 * w], [0, b + .04, .27, t * .9, t], [0, b + .09, .34, t * .85, t * .9], [0, b + .085, .42, t * .85, t * .9], [0, b + .06, .47, t, t * 1.05], [0, b + .03, .51, t * .75, t * .75], [0, b + .012, .53, .014, .015]]
        : [[0, b - .01, .1, .066, .075], [0, b + .06, .16, .056, .06], [0, b + .1, .156, .049, .053], [0, b + .135, .145, .042, .045], [0, b + .168, .128, .035, .037], [0, b + .195, .15, t, t], [0, b + .195, .19, t * .92, t * .92], [0, b + .187, .225, .014, .015]];
  skin(S, N0.map(V), 6, (i, j) => { const head = i >= 4; return k === 'heron' && head && (j === 0 || j === 2) && i < 7 ? d.plume : k === 'heron' && i > 0 && i < 4 && j === 4 ? [.36, .37, .4] : k === 'heron' && i < 4 && j < 3 ? [.68, .69, .7] : d.neck; });
  const H = N0[7], P = N0[6], a = atan2(H[1] - P[1], H[2] - P[2]) * (pose === 2 ? 1 : .6), bl = k === 'little' ? .145 : .135; // bill
  skin(S, [[0, H[1], H[2] - .012, .013, .014], [0, H[1] + sin(a) * bl * .5, H[2] + cos(a) * bl * .5, .008, .009], [0, H[1] + sin(a) * bl - .004, H[2] + cos(a) * bl, .002, .002]].map(V), 4, d.bill);
  if (k === 'heron') { const q = N0[4]; leaf(S, V([0, q[1] + .02, q[2] + .02]), V([0, q[1] - .035, q[2] - .12]), V([0, q[1] - .005, q[2] - .01]), d.plume); }
  eyes(S, .026 * w * l, (P[1] + .012) * l, P[2] * l, .006, [.75, .6, .1]); part(S, BODY);
  if (k === 'heron') for (const s of [-1, 1]) { const q = fly ? -.05 : 0; leaf(S, V([s * .055, g + .25 + e * .5 + q, .125]), V([s * .087, g + .19, .07]), V([s * .07, g + .17, .12]), d.plume); }
  part(S, LEG); for (const s of [-1, 1]) { // one of them may be drawn up into the belly at rest
    const x = s * .032 * l, z = (s > 0 ? .02 : -.03) * l, kn = g * .48, tuck = one && s < 0 && st === 'a';
    const [f, m, h] = fly ? [[x * .5, y * l - .06 * l, -.62 * l], [x * .7, y * l - .05 * l, -.36 * l], [x * .9, y * l - .04 * l, -.12 * l]] : tuck ? [[x, (g + .09) * l, .03 * l], [x, (g + .1) * l, .02 * l], [x, (g + .11) * l, .01 * l]] : [[x, -.25, z], [x, kn * l, z - .012 * l], [x * .9, (g + .1) * l, z * .4 + .02 * l]];
    S.bar(f, m, .0065 * l + .001, .0085 * l, 4, d.legs); S.bar(m, h, .0085 * l, .014 * l, 4, d.legs);
  }
  const at = V([.055, g + .215, .02]), dark = d.fly, pale = k === 'heron' ? [.52, .54, .57] : d.belly; wings(S, st, at, .86 * l, .34 * l, [d.wing, dark, dark, dark], [pale, k === 'heron' ? [.34, .36, .4] : pale, tint(dark, k === 'heron' ? 1.7 : .95), dark], .25);
  return { pivot: [b * l, .13 * l], neck: [(b + .02) * l, (b + .3) * l], at, w: .86 * l, hip: g * l, size: .9 * l, room: 1.6, wake: rest === 1 ? 1 : 0, up: 0 };
}
// Great cormorant on a perch at y 0. dry: wings held open; awake is the posture afloat
function cormorant(S, k, { dry, high, breed }, st) {
  const K = [.1, .1, .115], W = [.23, .205, .17], face = [.84, .8, .68], F = [.085, .085, .09], V = c => c.map(v => v * .95), up = high ? .03 : 0, sit = st === 'a', fly = st === 'c';
  skin(S, (sit ? [[0, -.03, -.27, .05, .008], [0, .07, -.18, .035, .016], [0, .12, -.1, .066, .06], [0, .22, -.02, .088, .092], [0, .34, .045, .08, .085], [0, .43, .07, .05, .055]]
    : [[0, .03, -.44, .05, .008], [0, .03, -.31, .035, .016], [0, .025, -.2, .066, .055], [0, .025, -.06, .088, .08], [0, .035, .08, .078, .075], [0, .06, .17, .05, .055]]).map(V), 7, (i, j) => i < 2 ? F : j > 3 ? K : i === 3 && !dry ? W : i === 2 || i === 3 ? tint(W, .9) : K);
  const N = sit ? [[.4, .065], [.48 + up, .1], [.55 + up, .085], [.62 + up, .065], [.665 + up, .09], [.667 + up, .135], [.66 + up, .16]] : fly ? [[.05, .15], [.055, .24], [.06, .32], [.08, .4], [.1, .45], [.103, .495], [.1, .52]] : [[.05, .15], [.13, .215], [.2, .215], [.275, .195], [.32, .22], [.322, .265], [.315, .29]], R = [[.052, .057], [.032, .034], [.028, .029], [.026, .028], [.028, .03], [.021, .022], [.012, .014]];
  part(S, HEAD); skin(S, N.map(([y, z], i) => V([0, y, z, ...R[i]])), 6, (i, j) => i === 4 && j !== 1 ? face : i === 5 ? [.62, .5, .18] : breed && (i === 2 || i === 3) && j < 3 ? [.6, .6, .57] : K);
  const [hy, hz] = N[6]; skin(S, [[0, hy, hz - .008, .01, .012], [0, hy - .005, hz + .04, .007, .009], [0, hy - .02, hz + .065, .002, .003]].map(V), 4, [.42, .4, .36]); part(S, BODY);
  legs(S, [-1, 1].map(s => sit ? [[s * .045, .13, -.03], [s * .04, .007, 0]] : [[s * .04, -.01, -.2], [s * .04, -.015, -.3], 1]), .012, .022, 4, F, .09);
  if (breed) for (const s of [-1, 1]) sit ? leaf(S, [s * .07, .2, -.02], [s * .085, .13, -.045], [s * .06, .14, .02], [.85, .85, .82]) : leaf(S, [s * .085, .06, -.08], [s * .08, .0, -.12], [s * .08, .02, -.03], [.85, .85, .82]);
  part(S, WING); const at = [.06, .055, .03]; for (const s of [-1, 1]) { // inner wing, hand with ragged flight feathers: hanging down to dry, spread in the air
    const Q = (x, y, z, fx, fz, fy = 0) => fly ? [s * fx, .055 + fy, fz] : sit && dry ? V([s * x, y, z]) : sit ? V([s * .03, .26, z * .2]) : V([s * .03, .03, z * .2]);
    const sh = Q(.06, .4, .03, .06, .14), el = Q(.24, .49, -.01, .3, .19, .02), wr = Q(.4, .44, .05, .46, .14, .015), tip = Q(.6, .2, -.03, .72, -.06), t0 = Q(.09, .17, -.09, .06, -.13), t1 = Q(.2, .17, -.11, .22, -.12), t2 = Q(.32, .14, -.09, .4, -.12), t3 = Q(.43, .115, -.075, .52, -.12), t4 = Q(.52, .13, -.055, .62, -.1);
    leaf(S, sh, el, t0, W); leaf(S, el, t1, t0, K); leaf(S, el, wr, t1, W); leaf(S, wr, t2, t1, K); leaf(S, wr, t3, t2, F); leaf(S, wr, t4, t3, K); leaf(S, wr, tip, t4, F);
  }
  part(S, BODY); return { pivot: sit ? [.4, .07] : [.05, .14], neck: [.05, .16], at, w: .66, hip: .03, size: .8, room: 1.2, up: 0 };
}
// Gulls, magpie, pigeon and sparrow share one perching body. q: length from bill to tail end, span: of one wing, hand and tip: colours of the outer wing
const PERCH = {
  blackhead: { q: .38, leg: .055, white: 1, back: [.66, .69, .72], belly: [.93, .93, .91], head: [.94, .94, .92], tail: [.05, .05, .06], bill: [.62, .1, .07], legs: [.66, .12, .08], ear: [.12, .11, .12], fat: 1, span: .48, deep: .14, hand: [.8, .82, .84], tip: [.08, .08, .09] },
  gull: { q: .58, leg: .075, white: 1, back: [.5, .54, .59], belly: [.92, .92, .9], head: [.88, .87, .84], tail: [.05, .05, .06], bill: [.84, .66, .15], legs: [.78, .56, .54], fat: 1.02, span: .68, deep: .19, hand: [.46, .5, .55], tip: [.05, .05, .06] },
  magpie: { q: .45, leg: .06, long: .24, back: [.08, .085, .1], belly: [.92, .92, .9], head: [.075, .075, .085], tail: [.08, .15, .17], bill: [.05, .05, .05], legs: [.06, .06, .06], fat: .9, scap: [.93, .93, .91], wing: [.09, .16, .3], span: .27, deep: .16, hand: [.9, .9, .88], tip: [.09, .1, .13] },
  pigeon: { q: .33, leg: .03, back: [.52, .55, .6], belly: [.45, .48, .53], head: [.26, .3, .36], tail: [.2, .22, .25], bill: [.2, .19, .19], legs: [.62, .22, .2], fat: 1.12, neck: [.29, .37, .36], wing: [.6, .62, .66], span: .31, deep: .13, hand: [.42, .44, .48], tip: [.26, .27, .3], pale: [.8, .81, .82] },
  sparrow: { q: .145, leg: .02, back: [.43, .33, .24], belly: [.74, .7, .63], head: [.42, .26, .18], tail: [.3, .22, .16], bill: [.09, .08, .08], legs: [.55, .4, .32], fat: 1.25, cheek: [.88, .86, .8], span: .105, deep: .055, hand: [.33, .25, .18], tip: [.27, .2, .15] },
};
function perch(S, k, { nap, one, dark: dim }, st) {
  const d = PERCH[k], q = d.q - (d.long || 0) * .5, w = d.fat, g = d.leg, V = c => [c[0] * q, c[1] * q + g, c[2] * q, c[3] * q * w, c[4] * q * w], C = c => dim ? tint(c, .5) : c, fly = st === 'c', lie = nap && st === 'a';
  const T = d.long ? [0, fly ? .1 : .14, -.5 - d.long / q] : d.white ? [0, .13, -.52] : [0, .02, -.5], flat = c => fly ? [c[0], .15 + (c[1] - .15) * .45, c[2] * 1.08, c[3] * (c[2] < -.45 ? 2.2 : .95), c[4] * .9] : c; // tail spread in the air
  skin(S, [[...T, .03, .012], [0, .1, -.36, .055, .03], [0, .12, -.2, .115, .1], [0, .16, .0, .15, .145], [0, .21, .13, .125, .13], [0, .27, .2, .075, .085]].map(c => V(flat(c))), 7, (i, j) => { const top = j < 4; if (i === 0) return C(d.tail); if (j > 3) return C(i > 2 && k === 'magpie' ? d.head : d.belly); if (d.scap && (j === 0 || j === 3) && i === 3) return d.scap; if (d.wing && (j === 0 || j === 3)) return C(i === 1 && k === 'pigeon' ? [.12, .13, .15] : d.wing); return top ? C(tint(d.back, i === 1 && !d.white ? .8 : 1)) : C(d.belly); });
  part(S, HEAD); const N = lie ? [[.23, .16, .095, .09], [.285, .145, .088, .082], [.33, .1, .076, .068], [.335, .045, .062, .054], [.3, -.02, .026, .026]] : fly ? [[.2, .18, .085, .09], [.225, .27, .066, .07], [.245, .345, .068, .068], [.25, .4, .056, .054], [.235, .445, .026, .026]] : [[.24, .17, .085, .09], [.35, .215, .066, .07], [.43, .235, .068, .068], [.45, .29, .056, .054], [.435, .335, .026, .026]];
  skin(S, N.map(c => V([0, ...c])), 6, (i, j) => i === 0 ? C(d.neck || (d.white ? d.belly : d.head)) : i === 1 && d.neck ? d.neck : d.ear && i === 2 && (j === 0 || j === 2) ? mix(d.head, d.ear, .6) : d.cheek && i > 1 && (j === 0 || j === 2 || j === 3 || j === 5) ? d.cheek : C(d.head));
  const b = k === 'gull' ? .13 : k === 'sparrow' ? .075 : .1, [ny, nz] = N[4], tk = [.0165, .002 / q, .0025 / q].map((v, i) => i ? min(v, .003) : v), beak = lie ? [[.2, .1], [.2, .08], [.2, .06]] : [[ny - .005, nz - .005], [ny - .015, nz - .005 + b * .65], [ny - .03, nz - .005 + b]];
  skin(S, [[...beak[0], .017, .021], [...beak[1], .013, .017], [...beak[2], tk[1], tk[1]]].map(c => V([0, ...c])), 4, d.bill);
  eyes(S, lie ? .02 * q : .058 * q * w, (lie ? .2 : N[2][0] + .018) * q + g, (lie ? .1 : N[2][1] + .04) * q, .011 * q + .0012); part(S, BODY);
  legs(S, [-1, 1].map(s => { const x = s * .06 * q; return fly ? [[x, g + .06 * q, -.08 * q], [x, g + .05 * q, -.08 * q - g], 1] : one && s < 0 && lie ? [[x, g + .1 * q, 0], [x, g + .09 * q, .01 * q]] : [[x, g + .06 * q, 0], [x, 0, .03 * q]]; }), .009 * q + .0008, .013 * q + .0008, 3, d.legs, .1 * q);
  const at = [.12 * q * w, g + .2 * q, .06 * q], under = d.pale || mix(d.belly, d.hand, .35), up = d.wing || d.back; wings(S, st, at, d.span, d.deep, [C(up), C(d.scap ? d.back : tint(up, .85)), C(d.hand), C(d.tip)], [under, under, d.scap ? d.hand : tint(under, .92), d.tip], .15);
  return { pivot: [g + .24 * q, .17 * q], neck: [g + .23 * q, g + .4 * q], at, w: d.span, hip: g + .06 * q, size: q, roam: k === 'sparrow' ? .45 : k === 'magpie' ? 2 : .8, room: k === 'sparrow' ? .13 : k === 'magpie' ? .8 : .28, up: g + .06 * q, blob: q * .42 * (k === 'sparrow' ? 1.15 : 1) };
}

const MODELS = new Map(), KIND = k => DUCKS[k] ? duck : WADERS[k] ? wader : k === 'corm' ? cormorant : perch;
/** One bird in its three postures, ready for bird-motion.js. opt: posture and small differences of the kind's own function */
export function model(k, opt) {
  const key = k + JSON.stringify(opt); if (MODELS.has(key)) return MODELS.get(key);
  const f = KIND(k), out = {}, [a, b, c] = ['a', 'b', 'c'].map(st => { const S = sculpt().at(0, 0, 0); Object.assign(out, f(S, k, opt, st)); if (!out.blob) out.blob = .1; if (PERCH[k]) { const r = out.blob * 2.2; S.mark(4.5 / 255, 0); S.quad([-r, 0, -r], [-r, 0, r], [r, 0, r], [r, 0, -r], [0, 0, 0]); } return S.done(); }), n = a.n;
  if (b.n !== n || c.n !== n) throw new Error(`${key}: postures of ${n}, ${b.n} and ${c.n} corners`);
  const I = g => { const o = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(g.p[i * 3 + j] * UNIT); return o; }, m = Object.assign(out, { k, n, a: I(a), b: I(b), c: I(c), na: a.v, nb: b.v, nc: c.v, col: a.c, wing: [out.at[0], out.at[1]] });
  for (let i = 0; i < n; i++) { const p = b.k[i * 4]; m.nb[i * 4 + 3] = p; m.b[i * 4 + 3] = p === HEAD ? 255 * max(0, min(1, (b.p[i * 3 + 1] - m.neck[0]) / (m.neck[1] - m.neck[0]))) : p === WING ? 255 * max(0, min(1, (abs(c.p[i * 3]) - m.at[0]) / m.w)) : 0; }
  MODELS.set(key, m); return m;
}
const WAY = k => DUCKS[k] ? (DUCKS[k].dive ? 'raft' : 'duck') : WADERS[k] ? 'heron' : k === 'corm' ? 'corm' : /gull|black/.test(k) ? 'gull' : k;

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
    for (let i = 0; i < I.length; i += 3) { if (i % 6000 === 0) yield; const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (min(P[a], P[b], P[c]) > x + r || max(P[a], P[b], P[c]) < x - r || min(P[a + 2], P[b + 2], P[c + 2]) > z + r || max(P[a + 2], P[b + 2], P[c + 2]) < z - r) continue; T.push([P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2], min(P[a], P[b], P[c]) - .01, max(P[a], P[b], P[c]) + .01, min(P[a + 2], P[b + 2], P[c + 2]) - .01, max(P[a + 2], P[b + 2], P[c + 2]) + .01]); }
  }
  // null on land and where the bottom comes within the given depth of the surface
  return { at(px, pz, deep = 0) {
    if (env.cover(px, pz) !== 3) return null; let y = null;
    for (const t of T) { if (px < t[9] || px > t[10] || pz < t[11] || pz > t[12]) continue; const D = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8]); if (abs(D) < 1e-6) continue; const u = ((t[5] - t[8]) * (px - t[6]) + (t[6] - t[3]) * (pz - t[8])) / D, v = ((t[8] - t[2]) * (px - t[6]) + (t[0] - t[6]) * (pz - t[8])) / D; if (u > -.001 && v > -.001 && u + v < 1.001) { const q = u * t[1] + v * t[4] + (1 - u - v) * t[7]; if (y === null || q > y) y = q; } }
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
// The renderer keeps a detached pool for nearby returns. Its materials,
// water tile references and flock paths belong to one world only.
let ownerScene = null;
function leaveWorld() {
  E?.signal?.removeEventListener('abort', leaveWorld);
  if (pool) {
    if (ownerScene?.userData?.birds?.pool === pool) delete ownerScene.userData.birds;
    pool.mesh.onBeforeRender = () => {};
    pool.dispose();
  }
  pool = birds = E = ownerScene = han = tiles = null;
  flocks.clear();
  shown = [];
  sig = '';
  turn = last = asked = px = pz = pt = pv = 0;
}
export function sites(D, x, z, R, env) {
  if (env?.signal?.aborted) return [];
  const scene = globalThis.__game?.scene;
  if (scene && env && (scene !== ownerScene || E?.signal !== env.signal)) {
    if (ownerScene) leaveWorld();
    ownerScene = scene;
    env.signal?.addEventListener('abort', leaveWorld, { once: true });
  }
  if (globalThis.__game?.scene) show(x, z, env);
  const L = D.filter(s => { const near = abs(s.x - x) < R + s.r && abs(s.z - z) < R + s.r; if (!near) s.ok = false; return near; }), win = L.some(s => s.t === 'r') && cold();
  if (globalThis.__game?.scene) { const N = L.filter(s => !s.ok && s.t !== 'g'), s = N.length && N[turn++ % N.length]; if (s) s.ok = wet(s.x, s.z) || s.t === 'p' && (s.n = (s.n || 0) + 1) > 30; } // one look at the water a call; a terminal gets its birds in any case
  return L.filter(s => (s.t !== 'r' || win) && (s.ok || s.t === 'g' || !globalThis.__game?.scene));
}

const pick = (L, h) => { let a = 0; for (const [k, w] of L) a += w; h *= a; for (const [k, w] of L) if ((h -= w) < 0) return k; return L[0][0]; };
const RAFT = { bamseom: [['pochard', 4], ['pochhen', 2], ['tufted', 3], ['tufthen', 1], ['coot', 2]], jungnang: [['pochard', 5], ['pochhen', 3], ['tufted', 2], ['tufthen', 1], ['coot', 3]], anyang: [['pochard', 2], ['coot', 4], ['tufted', 2], ['pochhen', 1]], x: [['pochard', 3], ['pochhen', 2], ['tufted', 4], ['tufthen', 2], ['coot', 3]] };
const PARTY = { jungnang: [['spot', 3], ['mandarin', 4], ['mandhen', 3], ['teal', 3], ['mallard', 1], ['pintail', 1]], tancheon: [['spot', 3], ['teal', 5], ['mallard', 2], ['hen', 2], ['pintail', 1]], anyang: [['spot', 3], ['pintail', 4], ['teal', 2], ['mallard', 2], ['hen', 1]], x: [['mallard', 4], ['hen', 3], ['spot', 5]] };

// ---- the flocks near the player ----
const flocks = new Map(); let pool = null, birds = null, shown = [], sig = '', last = 0, asked = 0, E = null;
const flock = (s, list) => { const g = { key: s.k, x: s.x, z: s.z, r: s.r, birds: list, zones: [], paths: new Map() }; brain().init(g); flocks.set(s.k, g); return g; };
export const flockOf = k => flocks.get(k);
// people on foot, the player and every car: [x, y, z, speed, weight]. Birds are used to passers-by, so these count half
let px = 0, pz = 0, pt = 0, pv = 0;
function threats() {
  const g = globalThis.__game, out = []; if (!g?.st) return out; const st = g.st, P = st.mode === 'drive' && st.car?.pos || st.pos, t = performance.now(), dt = (t - pt) / 1000;
  if (dt > .05) { const v = hypot(P.x - px, P.z - pz) / dt; pv = v < 80 ? v : 0; px = P.x; pz = P.z; pt = t; } out.push([P.x, P.y, P.z, pv, 1]);
  const close = (x, z) => shown.some(q => abs(q.x - x) < 60 && abs(q.z - z) < 60), add = (x, y, z, v, w) => { if (close(x, z)) out.push([x, y ?? E.H(x, z), z, v, w]); };
  for (const L of [g.npc?.active, g.npc?.crowd]) if (L) for (const a of L) add(a.x, a.y, a.z, 1, .5);
  const S = g.npc?.ambient?.sim; if (S?.x) for (let i = 0; i < S.N; i++) if (!S.live || S.live[i]) add(S.x[i], null, S.z[i], 1, .5);
  for (const a of g.traffic?.agents || []) if (a.active && a.motion) add(a.motion[4], a.motion[5], a.motion[6], 0, .8);
  return out;
}
// where a bird may stand or float: null, or the height there
function ok(b, x, z) {
  if (b.perch) return b.by; const W = b.lake, e = b.env;
  if (b.water) { if (b.way === 'heron' && hypot(x - b.x, z - b.z) > 2.5) return null; const y = W ? W.at(x, z, b.way === 'heron' ? 0 : .1) : null; return y === null ? null : y - b.dip; }
  if (e.cover(x, z) === 3 || !e.free(x, z, .3)) return null; const y = e.H(x, z) - .003; return abs(y - b.y) > .5 ? null : y;
}
const foot = b => b.water ? b.by : b.env.H(b.x, b.z) - .003; // the surface is level within the few metres a bird swims
const brain = () => birds ||= createBirds({ ok, foot, threats });
function step() {
  const t = performance.now(), dt = min(.25, (t - last) / 1000); if (dt < .002) return; last = t; if (t - asked > 6000) { pool.mesh.removeFromParent(); return; } // nobody asks for sites any more
  frame(dt);
}
function frame(dt) {
  const G = globalThis.__game, m = pool.mesh, o = m.position, S = pool.geo.boundingSphere; let id = 0, r = 0;
  brain().step(shown, dt, G?.camera?.position); for (const g of shown) for (let i = 0; i < g.n; i++) { const b = g.birds[i]; write(pool.D, id++, b, o.x, o.y, o.z); r = max(r, hypot(b.x - o.x, b.y - o.y, b.z - o.z)); }
  S.center.set(0, 0, 0); S.radius = r + 2; pool.upload(id); const fill = G?.streamer?.mats?.road?.emissive; if (fill) pool.U.uBirdFill.value.copy(fill);
}
// twice a second: which flocks are drawn, the nearest first, at most CAPT triangles
function show(x, z, env) {
  E = env || E; if (!E?.THREE) return; asked = performance.now(); const G = globalThis.__game, low = E.low, reach = low ? R * .55 : R, D = g => hypot(g.x - x, g.z - z) - g.r, near = [];
  for (const [k, g] of flocks) { const d = D(g); if (d > R + 200) flocks.delete(k); else if (d < (g.fine || reach) * (g.on ? 1.1 : 1)) near.push([d, g]); else g.on = false; }
  if (!near.length) { if (pool?.mesh.parent) pool.mesh.removeFromParent(); shown = []; sig = ''; return; }
  near.sort((a, b) => a[0] - b[0]); const use = []; let n = 0, c = 0; for (const [, g] of near) { g.on = true; const list = g.birds.filter(b => { const t = b.m.n / 3; if (n + t > (low ? CAPT / 2 : CAPT) || c >= MAXB) return false; n += t; c++; return true; }); if (list.length) use.push([g, list]); }
  const s = use.map(([g, l]) => g.key + ':' + l.length).sort().join();
  if (s !== sig) {
    if (!pool) { pool = createBirdMesh(E.THREE, G.renderer); pool.mesh.onBeforeRender = r => { pool.mesh.userData.first(r); step(); }; G.scene.userData.birds = { pool, flocks, get shown() { return shown; }, get mind() { return birds; }, frame }; }
    sig = s; const L = use.flatMap(q => q[1]); shown = use.map(q => q[0]); // birds past the limit are put last in their flock, so the row numbers stay in step
    for (const [g, l] of use) { g.n = l.length; if (l.length < g.birds.length) { const i = new Set(l); g.birds = [...l, ...g.birds.filter(b => !i.has(b))]; } }
    pool.count = L.length; pool.tris = pool.fill(L); pool.mesh.position.set(x, E.H(x, z), z); pool.mesh.updateMatrixWorld(true); frame(0);
  }
  if (!pool.mesh.parent) { pool.mesh.visible = true; G.scene.add(pool.mesh); last = performance.now(); }
  if (performance.now() - last > 450) step(); // out of the picture they go on at a slow beat
}
// Other places for a flock, and ways through the air that stay clear of decks, buildings and banks. spots(cx, cz, i): places for the birds round (cx, cz)
function* roam(g, env, centres, spots, water, h) {
  const C = globalThis.__game?.streamer?.collider, at = { x: 0, z: 0 }, b0 = g.birds[0]; g.zones.push({ x: g.x0, z: g.z0, water: b0.water, slots: g.birds.map(b => [b.x, b.y, b.z, b.yaw]) });
  const clear = (x, z, y, off = false) => { const H = env.H(x, z); if (env.cover(x, z) !== 3 && H + 1.5 > y) return false; if (!C) return true; if (C.roadAt && C.roadAt(x, z) > H + 2) return false; if (off) return true; at.x = x; at.z = z; return !C.hits(at, 3); }; // off: the first metres from a rail or a branch, which is solid itself
  for (const [cx, cz] of centres) { if (g.zones.length > 4) break; if (g.zones.some(Z => hypot(Z.x - cx, Z.z - cz) < 16)) continue; const L = yield* spots(cx, cz, g.zones.length); if (L && L.length === g.birds.length && L.every(q => clear(q[0], q[2], 1e4))) g.zones.push({ x: cx, z: cz, water, slots: L }); yield; }
  for (let i = 0; i < g.zones.length; i++) for (let j = 0; j < g.zones.length; j++) if (i !== j) {
    const a = g.zones[i], b = g.zones[j], dx = b.x - a.x, dz = b.z - a.z, back = g.paths.get(j + '>' + i); if (j < i) { if (back) g.paths.set(i + '>' + j, [back[2], back[3], back[0], back[1]]); continue; }
    const Y0 = a.slots[0][1], Y1 = b.slots[0][1], top = h * min(1, hypot(dx, dz) / 28);
    for (const k of [.32, -.32, .08, .6, -.6]) { const p = [a.x + dx * .3 - dz * k, a.z + dz * .3 + dx * k, b.x - dx * .3 - dz * k, b.z - dz * .3 + dx * k], n = Math.ceil(hypot(dx, dz) * (1 + abs(k)) / 5), L = hypot(dx, dz); let good = true;
      for (let q = 0; q <= n && good; q++) { const t = q / n, u = 1 - t, X = u * u * u * a.x + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t * t * t * b.x, Z = u * u * u * a.z + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t * t * t * b.z, y = Y0 + (Y1 - Y0) * t + top * min(1, t * 4, u * 4), near = t < .15 || u < .15, off = !i && b0.perch && hypot(X - a.x, Z - a.z) < 5, w = min(g.wide, 6); for (const o of [0, w, -w]) if (!clear(X - dz / L * o, Z + dx / L * o, near ? 1e4 : y, off)) { good = false; break; } yield; }
      if (good) { g.paths.set(i + '>' + j, p); break; } }
  }
  return g;
}
// n places on open water, or on free grass, within r of (cx, cz)
const place = (g, r, h, y) => function* (cx, cz, k) { const L = [], w = h(k + 5) * TAU, gap = min(.9, r * .35); for (let i = 0; i < g.birds.length * 4 && L.length < g.birds.length; i++) { const a = h(i + k * 97) * TAU, q = Math.sqrt(h(i + k * 97 + 500)) * r, x = cx + cos(a) * q, z = cz + sin(a) * q; if (L.some(p => hypot(p[0] - x, p[2] - z) < min(gap, g.birds[0].m.room + .1))) continue; const v = y(x, z, g.birds[L.length]); if (v === null) { if (i > 5 && L.length < i * .4) return null; } else L.push([x, v, z, w + (h(i + 700) - .5) * 1.4]); if (i % 3 === 0) yield; } return L; };
const afloat = (g, W, r, h, dip = 0) => place(g, r, h, (x, z, b) => { const y = W.at(x, z, .15); return y === null ? null : y - dip - (b.m.stand || PERCH[b.m.k] ? b.m.up : 0); });
const lawn = (g, env, r, h) => place(g, r, h, (x, z) => env.cover(x, z) !== 3 && env.free(x, z, .4) ? env.H(x, z) - .003 : null);
export function* build(s, env, out) {
  const F = out.far, spot = (x, y, z, w) => F.at(x, y, z, w), B = [], bird = (k, opt, x, y, z, yaw, o) => { const b = { m: model(k, opt), way: WAY(k), x, y, z, yaw, env, dip: 0, shade: .93 + .14 * hash(x * 50 | 0, z * 50 | 0, 9), ...o }; b.perch0 = b.perch; B.push(b); return b; }, h = i => hash(s.x * 7 | 0, s.z * 7 | 0, i), win = cold(), low = env.low;
  if (s.t === 'p') { // gulls on the rail at the end away from the gangway, pigeons in summer
    const { u: [ux, uz], c: [cx, cz], hl, hw, shore } = s.pier, a = hl + 2.5, b = hw + 2.5, e = -sign((shore ? (shore[0] - cx) * ux + (shore[1] - cz) * uz : 1) || 1) * a * .995, yaw = atan2(ux, uz); let t = -b * .85 + h(31) * 2;
    for (let i = 40; i < 56 && t < b * .85; i++) { const k = !win || h(77) > .75 ? 'pigeon' : h(i + 5) < .15 ? 'gull' : 'blackhead', nap = h(i + 20) < .3; bird(k, { nap, one: h(i + 9) > .4, dark: k === 'pigeon' && h(i + 9) > .72 }, cx + ux * e - uz * t, s.y + 1.885, cz + uz * e + ux * t, yaw + (h(i) < .7 ? 0 : PI) + h(i + 60) * .4 - .2, { perch: true, act: nap ? 'rest' : 'look' }); t += .45 + h(i + 80) ** 2 * 3.2; yield; }
    if (!B.length) return; const fl = flock(s, B); fl.x0 = cx + ux * e; fl.z0 = cz + uz * e; fl.wide = b; const far = -e / abs(e), gull = B[0].way === 'gull', C = [];
    for (const [q, o] of [[45, 0], [40, 35], [40, -35], [70, 20], [25, 60], [25, -60]]) C.push(gull ? [fl.x0 - far * ux * q - uz * o, fl.z0 - far * uz * q + ux * o] : shore ? [shore[0] + far * ux * (q * .5 - 6) - uz * o, shore[1] + far * uz * (q * .5 - 6) + ux * o] : [fl.x0, fl.z0]);
    if (gull) { const W = yield* water(env, fl.x0, fl.z0, 100); yield* roam(fl, env, C, afloat(fl, W, 3.5, h), true, 7); } else yield* roam(fl, env, C, lawn(fl, env, 2.2, h), false, 6);
    return;
  }
  const [bx, bz] = s.b, side = [-bz, bx];
  if (s.t === 'g') { // a feeding flock on the grass: off the paths, tails to the wind
    const kind = pick([['magpie', 3], ['pigeon', 3], ['sparrow', 3]], h(1)), n = kind === 'magpie' ? 3 + floor(h(2) * 2) : kind === 'pigeon' ? 9 : 14, sp = kind === 'sparrow' ? .28 : kind === 'pigeon' ? .5 : 2.2, L = [];
    let gx = s.x, gz = s.z, ok = false; for (let i = 0; i < 14 && !ok; i++) { gx = s.x + (h(i + 5) - .5) * 16; gz = s.z + (h(i + 25) - .5) * 16; ok = env.cover(gx, gz) !== 3 && env.free(gx, gz, 3); yield; } if (!ok) return;
    const wind = h(3) * TAU;
    for (let i = 0; i < n * 6 && L.length < n; i++) { const a = h(i + 100) * TAU, r = Math.sqrt(h(i + 200)) * sp * Math.sqrt(n) * .8, x = gx + cos(a) * r, z = gz + sin(a) * r; if (L.some(p => hypot(p[0] - x, p[1] - z) < sp * .55) || r > 2.6) continue; L.push([x, z]); bird(kind, { dark: kind === 'pigeon' && h(i + 400) > .72 }, x, env.H(x, z) - .003, z, wind + (h(i + 300) - .5) * 3, { act: 'peck' }); yield; }
    const fl = flock(s, B); fl.x0 = gx; fl.z0 = gz; fl.wide = 3; fl.fine = kind === 'magpie' ? 0 : 75; const a0 = h(7) * TAU, q = kind === 'sparrow' ? 22 : 34;
    yield* roam(fl, env, Array.from({ length: 12 }, (_, i) => [gx + cos(a0 + i * 2.4) * q * (.8 + .7 * h(i + 60)), gz + sin(a0 + i * 2.4) * q * (.8 + .7 * h(i + 60))]), lawn(fl, env, sp * Math.sqrt(n) * .8, h), false, WAYS[kind].h * .85);
    return;
  }
  const W = yield* water(env, s.x, s.z, 105); yield;
  // the last point towards the bank that still has water over the bottom
  const bank = (x, z) => { let g = null; for (let q = 0; q < 34; q += .5) { const X = x - bx * q, Z = z - bz * q, y = W.at(X, Z, .24); if (W.none) return q ? g : (g = [X, Z, y, 0]); if (y === null) break; g = [X, Z, y, q]; } return g; };
  const away = q => [[1, .25], [-1, .25], [.75, .7], [-.75, .7], [1.3, 0], [-1.3, 0], [0, 1], [.6, 0], [-.6, 0]].map(([u, v]) => [s.x + side[0] * u * q + bx * v * q, s.z + side[1] * u * q + bz * v * q]);
  if (s.t === 'w') { // waders keep their distance from each other
    const n = 2 + floor(h(2) * 3);
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * (3.6 + h(i + 4) * 3), g = bank(s.x + side[0] * o, s.z + side[1] * o); yield; if (!g) continue;
      const kind = pick(win ? [['heron', 5], ['great', 4], ['little', 1]] : [['heron', 4], ['great', 4], ['little', 4]], h(i + 10)), out2 = g[3] > 1.5 ? .2 + h(i + 14) * .9 : 0, x = g[0] + bx * out2, z = g[1] + bz * out2, y = W.at(x, z); if (y === null) continue;
      const pose = pick([[win ? '0' : '1', 4], ['1', 3], ['2', 2]], h(i + 20)), k = kind === 'little' ? .1 : .16;
      const dip = W.none ? 0 : k * (.5 + h(i + 26) * .5); bird(kind, { rest: +pose, one: pose === '0' && h(i + 40) > .45 }, x, y - dip, z, atan2(bx, bz) + (h(i + 30) - .5) * (pose === '2' ? 2 : 4), { act: 'still', dip, water: true, lake: W }); yield;
    }
    if (!B.length) return; const fl = flock(s, B); fl.x0 = B[0].x; fl.z0 = B[0].z; fl.wide = 6; const spots = function* (cx, cz) { const L = []; for (const [i, b] of B.entries()) { const o = (i - (B.length - 1) / 2) * 6, q = bank(cx + side[0] * o, cz + side[1] * o); yield; if (!q) return null; const x = q[0] + bx * .3, z = q[1] + bz * .3, y = W.at(x, z); if (y === null) return null; L.push([x, y - b.dip, z, atan2(bx, bz) + h(i + 90) - .5]); } return L; };
    yield* roam(fl, env, [55, -55, 75, -75, 40, -40].map(o => [s.x + side[0] * o, s.z + side[1] * o]), spots, true, 5.5);
    return;
  }
  if (s.t === 'c') {
    const g = bank(s.x, s.z) || [0, 0, null, 0]; yield; const q = min(5, g[3]), x = g[0] + bx * q, z = g[1] + bz * q, y = W.at(x, z); if (y === null || q < 2 && !W.none) return;
    const yaw = atan2(bx, bz) + (h(2) - .5) * .8, c = cos(yaw), t = sin(yaw); spot(x, y, z, yaw); const L = driftwood(F, h(3) * 6), m = new Date(Date.now() + 324e5).getUTCMonth(); yield;
    for (const [i, p] of L.entries()) { if (h(i + 10) > .82) continue; bird('corm', { dry: i < 2 || h(i + 30) < .3, high: h(i + 40) > .6, breed: m < 4 && h(i + 50) < .5 }, x + c * p[0] + t * p[2], y + p[1] - .012, z - t * p[0] + c * p[2], yaw + (h(i + 20) - .5) * 2.4, { perch: true, act: 'look', lake: W, dip: .02 }); yield; }
    if (!B.length) return; const fl = flock(s, B); fl.x0 = x; fl.z0 = z; fl.wide = 3; yield* roam(fl, env, away(60), afloat(fl, W, 5, h, .02), true, 2.6);
    return;
  }
  // parties and rafts on the water, all more or less into the same wind
  const raft = s.t === 'r', mix_ = raft ? RAFT[s.p] || RAFT.x : win ? PARTY[s.p] || PARTY.x : [['spot', 1], ['mallard', .12]], n = raft ? (low ? 10 : 14 + floor(h(2) * 6)) : win ? 7 + floor(h(2) * 4) : 4 + floor(h(2) * 3), L = [], wind = (raft || s.t === 'd') ? 2.2 + (h(3) - .5) * 1.6 : 0, lead = pick(mix_, h(4)), a0 = atan2(side[0], side[1]);
  for (let i = 0; i < n * 7 && L.length < n; i++) {
    const u = (h(i + 100) + h(i + 200) - 1) * (raft ? 13 : 6.5), v = (h(i + 300) + h(i + 400) - 1) * (raft ? 6 : 4), x = s.x + side[0] * u + bx * v, z = s.z + side[1] * u + bz * v; if (L.some(p => hypot(p[0] - x, p[1] - z) < (raft ? .62 : .75))) continue;
    const y = W.at(x, z, .1); if (y === null) continue; L.push([x, z]);
    let k = h(i + 500) < .45 ? lead : pick(mix_, h(i + 600)); const q = h(i + 700), pose = raft ? (q < .5 ? 'rest' : q < .92 ? 'swim' : 'preen') : q < .22 ? 'rest' : q < .72 ? 'swim' : q < .9 ? (/mand/.test(k) ? 'swim' : 'dabble') : 'preen';
    bird(k, { nap: h(i + 900) < .5 ? 1 : 2 }, x, y - .004, z, pose === 'dabble' ? h(i + 800) * TAU : wind + (h(i + 800) - .5) * (raft ? 1.1 : 3), { act: pose, water: true, lake: W, dip: .004 }); yield;
  }
  // ducks asleep at the edge, on a stone awash
  for (let i = 0; i < 3 && !raft; i++) { if (h(i + 40) < .35) continue; const o = (i - 1) * 2.1 + h(i + 41) - .5, g = bank(s.x + side[0] * o, s.z + side[1] * o); yield; if (!g) continue; const k = pick(win ? [['spot', 3], ['mallard', 1], ['hen', 1]] : [['spot', 1]], h(i + 42)), r = .26 + h(i + 43) * .1;
    spot(g[0], g[2], g[1], h(i + 44) * TAU); F.rock(0, 0, 0, r * 1.25, .13, r, [.33, .32, .29], { seed: i + floor(h(5) * 99), rough: .12, sunk: .35, sides: 7, rows: 2, top: [.4, .39, .35] }); const nap = h(i + 45) < .7; bird(k, { stand: 1, nap: nap ? h(i + 47) > .35 ? 1 : 2 : 0 }, g[0], g[2] + .148, g[1], h(i + 46) * TAU, { act: nap ? 'rest' : 'look', perch: true, lake: W, dip: .1 }); yield; }
  if (!B.length) return; const fl = flock(s, B); fl.x0 = s.x; fl.z0 = s.z; fl.wide = raft ? 8 : 5; yield* roam(fl, env, away(raft ? 70 : 60), afloat(fl, W, raft ? 9 : 5, h, .004), true, raft ? 3 : 5);
}
