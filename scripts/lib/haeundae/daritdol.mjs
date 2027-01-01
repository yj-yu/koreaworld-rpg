// Cheongsapo Daritdol observatory: U-shaped blue walkway 20 m above the sea.
import { createLeveled, surface, tube, MATTE, GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

// Plan read by eye from an aerial view of the bridge after its 2024 extension: a drop shaped loop of
// about 190 m that starts and ends beside the coast railway. x east, z south, y = 0 is sea level.
const F = frame([0, 0], [1, 0], [0, 1]);
const DECK = 20, BLUE = 0x4c86a8, BLUE2 = 0x376a8b, STEEL = 0xc6cacb, WOOD = 0x9c8d79;
const sin = Math.sin, cos = Math.cos, PI = Math.PI;

const KEY = [[3.3, -15], [7.2, -9.6], [14.6, -3.6], [25.6, .4], [36.6, 4], [43.6, 5.6], [52.2, 7.6], [58.8, 13.2], [62.6, 22.4], [63.4, 31], [61, 41], [55.4, 49.4], [47.8, 55.2], [38.2, 58.6], [28, 59.6], [19.4, 56], [13.2, 49], [7.8, 40.6], [2.6, 29.6], [-1, 18], [-4.6, 8.6], [-9.2, 4.7]];

/** Smooth centre line through the key points, from the north landing round to the south one. */
function centre() {
  const g = i => KEY[Math.max(0, Math.min(KEY.length - 1, i))], out = [];
  for (let i = 0; i + 1 < KEY.length; i++) for (let k = 0; k < 4; k++) {
    const f = k / 4, [p, q, r, s] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    out.push([0, 1].map(m => .5 * (2 * q[m] + (r[m] - p[m]) * f + (2 * p[m] - 5 * q[m] + 4 * r[m] - s[m]) * f * f + (3 * q[m] - p[m] - 3 * r[m] + s[m]) * f ** 3)));
  }
  return [...out, KEY.at(-1)];
}

export function daritdol() {
  const L = createLeveled({ emissive: [.55, .85, 1], matte: { rough: .5, metal: .15 }, glass: { rough: .1, metal: .2 }, seed: 9, flat: true }), { b, d } = L;
  const pts = centre(), len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len.at(-1);
  // Point on the walkway: t 0..1 along, o metres to the seaward side.
  const at = (t, o, y) => {
    const q = Math.min(Math.max(t, 0), 1) * total; let i = 1; while (i < len.length - 1 && len[i] < q) i++;
    const f = (q - len[i - 1]) / (len[i] - len[i - 1]), tan = k => { const a = pts[Math.max(0, k - 1)], c = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; };
    const [ta, tc] = [tan(i - 1), tan(i)], tx = ta[0] + (tc[0] - ta[0]) * f, tn = ta[1] + (tc[1] - ta[1]) * f, l = Math.hypot(tx, tn);
    return F.at(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f + tn / l * o, y, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f - tx / l * o);
  };
  // 3 m wide on the way out, up to 11 m on the seaward side of the two viewing bulges.
  const bump = (t, c, w) => { const k = Math.abs(t - c) / w; return k < 1 ? (cos(k * PI) + 1) / 2 : 0; };
  const outer = t => 1.55 + 6.4 * bump(t, .36, .1) + 2.6 * bump(t, .6, .09), inner = t => -1.55 - 1.5 * bump(t, .36, .1);
  const N = 72, mix = (a, c, k) => a + (c - a) * k;
  surface(b, (s, v) => at(s, mix(outer(s), inner(s), v), DECK), N, 1, WOOD);
  // Hull shaped girder under the deck, painted sea blue.
  const hull = (s, v) => { const a = v * PI, o = mix(inner(s), outer(s), (1 - cos(a)) / 2), dep = 1.25 + .5 * bump(s, .36, .12); return at(s, o, DECK - .3 - dep * Math.pow(sin(a), .7)); };
  surface(b, hull, N, 6, (u, v) => v > .25 && v < .75 ? BLUE2 : BLUE);
  for (const f of [inner, outer]) {
    const g = f === outer ? 1 : -1;
    surface(b, (s, v) => at(s, f(s) + .06 * g, DECK - .32 + .5 * v), N, 1, STEEL);
    surface(b, (s, v) => at(s, f(s) - .08 * g, DECK + .16 + .98 * v), N, 1, 0x8fb0bb, GLASS);
    tube(b, Array.from({ length: N + 1 }, (_, i) => at(i / N, f(i / N) - .08 * g, DECK + 1.2)), .045, STEEL, { sides: 4 });
    surface(b, (s, v) => at(s, f(s) + .1 * g, DECK - .52 + .12 * v), N, 1, 0xa9d4e2, GLOW);
    for (let i = 0; i <= 128; i++) { const t = i / 128, o = f(t) - .08 * g; d.pushQuad(MATTE, at(t, o - .04, DECK), at(t, o + .04, DECK), at(t, o + .04, DECK + 1.18), at(t, o - .04, DECK + 1.18), STEEL); const p = at(t, o, 0), q = at(Math.min(1, t + .0004), o, 0); if (t < 1) d.pushQuad(MATTE, [p[0], DECK, p[2]], [q[0], DECK, q[2]], [q[0], DECK + 1.18, q[2]], [p[0], DECK + 1.18, p[2]], STEEL); }
  }
  // Clear glass and grating panels in the floor of the viewing bulges.
  for (let i = 0; i < 26; i++) {
    const a = .285 + i * .006, c = a + .0054, w0 = .35, w1 = outer((a + c) / 2) - .7;
    if (w1 - w0 > .6) b.pushQuad(GLASS, at(a, w0, DECK + .03), at(c, w0, DECK + .03), at(c, w1, DECK + .03), at(a, w1, DECK + .03), 0x7fb3bd);
    for (const e of [a, c]) d.pushQuad(MATTE, at(e - .0003, w0, DECK + .045), at(e + .0003, w0, DECK + .045), at(e + .0003, Math.max(w0, w1), DECK + .045), at(e - .0003, Math.max(w0, w1), DECK + .045), STEEL);
  }
  for (let i = 0; i < 14; i++) { const a = .55 + i * .007; b.pushQuad(MATTE, at(a, -.6, DECK + .03), at(a + .0062, -.6, DECK + .03), at(a + .0062, .6, DECK + .03), at(a, .6, DECK + .03), 0x646c70); }
  // Deck board joints.
  for (let i = 1; i < 150; i++) { const t = i / 150; if (t > .3 && t < .48) continue; d.pushQuad(MATTE, at(t - .00012, inner(t) + .15, DECK + .012), at(t + .00012, inner(t) + .15, DECK + .012), at(t + .00012, outer(t) - .15, DECK + .012), at(t - .00012, outer(t) - .15, DECK + .012), 0x75695a); }
  // Piers: round shaft, forked head. Positions estimated.
  const coll = [];
  for (const [t, o] of [[.13, 0], [.24, 0], [.36, 2.2], [.5, 0], [.64, .6], [.76, 0], [.88, 0]]) {
    const [x, , z] = at(t, o, 0), r = t === .36 ? 1.05 : .8;
    tube(b, [[x, -3, z], [x, 1.2, z]], r * 1.9, 0x9b9a94, { sides: 12 });
    tube(b, [[x, 1.2, z], [x, 1.21, z]], u => r * 1.9 * (1 - u), 0x9b9a94, { sides: 12 });
    tube(b, [[x, 1, z], [x, 13.4, z]], k => r * (1 - k * .2), 0xd0d0cb, { sides: 12 });
    for (const m of [-1, 1]) for (const k of [-1, 1]) tube(b, [[x, 13, z], at(t + m * .016, o + k * (t === .36 ? 2.6 : .85), DECK - 1.15)], q => .42 - q * .12, 0xd0d0cb, { sides: 7 });
    coll.push([x - r * 1.9, x + r * 1.9, z - r * 1.9, z + r * 1.9, 14].map(v => +v.toFixed(1)));
  }
  // Abutments on the slope beside the railway, with a landing, gate posts and a blank name board.
  for (const [p, q] of [[pts[0], pts[2]], [pts.at(-1), pts.at(-3)]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), G = frame(p, [(q[0] - p[0]) / l, (q[1] - p[1]) / l]);
    G.box(b, -5.5, 1.2, 3, DECK - .02, -2.4, 2.4, 0xa3a097, 0, { top: 0x9a968c });
    for (const m of [-2.25, 2.25]) { G.line(b, [[-5.4, DECK + 1.1, m], [.6, DECK + 1.1, m]], .05, STEEL); for (let k = 0; k < 5; k++) G.line(b, [[-5.4 + k * 1.5, DECK, m], [-5.4 + k * 1.5, DECK + 1.1, m]], .04, STEEL, { sides: 3 }); }
    for (const m of [-1.9, 1.9]) G.box(b, -.5, -.1, DECK - .2, DECK + 3, m - .2, m + .2, BLUE);
    G.box(b, -.55, -.05, DECK + 2.5, DECK + 3.2, -2.1, 2.1, BLUE2);
    G.box(b, -.62, -.56, DECK + 2.62, DECK + 3.08, -1.7, 1.7, 0xd4d6d2);
    G.box(d, -.66, -.02, DECK + 2.42, DECK + 2.5, -1.6, 1.6, 0xd8edf0, GLOW);
  }
  // Stepping-stone reefs that give the place its name, where the aerial view shows them.
  const rand = mulberry32(5);
  for (let i = 0; i < 5; i++) {
    const [x, z, R] = [[68.5, 26, 5.6], [42.5, 52, 4.6], [55.5, -26, 2.2], [43, -9, 1.9], [30.5, 30, 3.4]][i], h = 1.3 + rand() * 1.1, c = [x, 0, z], j = Array.from({ length: 11 }, () => .72 + rand() * .5);
    const ring = (k, y) => Array.from({ length: 11 }, (_, a) => [c[0] + cos(a / 11 * 2 * PI) * R * k * j[a], y * (.75 + .35 * j[(a * 3) % 11]), c[2] + sin(a / 11 * 2 * PI) * R * k * j[a] * .75]);
    const rs = [ring(1.35, -3), ring(1.05, .35), ring(.55, h), ring(.01, h * 1.12)];
    for (let k = 0; k < 3; k++) for (let a = 0; a < 11; a++) { const m = (a + 1) % 11; b.pushQuad(MATTE, rs[k][a], rs[k + 1][a], rs[k + 1][m], rs[k][m], k ? 0x77736a : 0x4d4c47); }
  }
  return { L, coll, total };
}
