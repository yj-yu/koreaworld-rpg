// Cheongsapo Daritdol observatory: U-shaped blue walkway 20 m above the sea.
import { createLeveled, surface, tube, slab, MATTE, GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';

// s runs out to sea (south-east), n across the U. y = 0 is sea level.
const F = frame([-38, -17], [.82, .5724], [.5724, -.82]);
const DECK = 20, GAP = 30, BLUE = 0x4c86a8, BLUE2 = 0x376a8b, STEEL = 0xc6cacb, WOOD = 0x9c8d79;
const sin = Math.sin, cos = Math.cos, PI = Math.PI;

/** Centre line: out along a gentle S, round the head, back to land. */
function centre() {
  const p = [], out = s => -2.6 * sin(s / 66 * PI * 1.5);
  for (let i = 0; i <= 24; i++) p.push([66 * i / 24, out(66 * i / 24)]);
  const a = p.at(-1)[1], r = (GAP - 2 * a) / 2;
  for (let i = 1; i < 16; i++) { const t = -PI / 2 + PI * i / 16; p.push([66 + r * .98 * cos(t), GAP / 2 + r * sin(t)]); }
  for (let i = 24; i >= 0; i--) p.push([66 * i / 24, GAP - out(66 * i / 24)]);
  return p;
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
  const outer = t => 1.55 + 6.4 * bump(t, .39, .1) + 2.6 * bump(t, .6, .09), inner = t => -1.55 - 1.5 * bump(t, .39, .1);
  const N = 72, mix = (a, c, k) => a + (c - a) * k;
  surface(b, (s, v) => at(s, mix(outer(s), inner(s), v), DECK), N, 1, WOOD);
  // Hull shaped girder under the deck, painted sea blue.
  const hull = (s, v) => { const a = v * PI, o = mix(inner(s), outer(s), (1 - cos(a)) / 2), dep = 1.25 + .5 * bump(s, .39, .12); return at(s, o, DECK - .3 - dep * Math.pow(sin(a), .7)); };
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
    const a = .315 + i * .006, c = a + .0054, w0 = .35, w1 = outer((a + c) / 2) - .7;
    if (w1 - w0 > .6) b.pushQuad(GLASS, at(a, w0, DECK + .03), at(c, w0, DECK + .03), at(c, w1, DECK + .03), at(a, w1, DECK + .03), 0x7fb3bd);
    for (const e of [a, c]) d.pushQuad(MATTE, at(e - .0003, w0, DECK + .045), at(e + .0003, w0, DECK + .045), at(e + .0003, Math.max(w0, w1), DECK + .045), at(e - .0003, Math.max(w0, w1), DECK + .045), STEEL);
  }
  for (let i = 0; i < 14; i++) { const a = .55 + i * .007; b.pushQuad(MATTE, at(a, -.6, DECK + .03), at(a + .0062, -.6, DECK + .03), at(a + .0062, .6, DECK + .03), at(a, .6, DECK + .03), 0x646c70); }
  // Deck board joints.
  for (let i = 1; i < 150; i++) { const t = i / 150; if (t > .3 && t < .48) continue; d.pushQuad(MATTE, at(t - .00012, inner(t) + .15, DECK + .012), at(t + .00012, inner(t) + .15, DECK + .012), at(t + .00012, outer(t) - .15, DECK + .012), at(t - .00012, outer(t) - .15, DECK + .012), 0x75695a); }
  // Piers: round shaft, forked head. Positions estimated.
  const coll = [];
  for (const [t, o] of [[.15, 0], [.27, 0], [.39, 2.6], [.5, 0], [.61, .6], [.73, 0], [.85, 0]]) {
    const [x, , z] = at(t, o, 0), r = t === .39 ? 1.05 : .8;
    tube(b, [[x, -3, z], [x, 1.2, z]], r * 1.9, 0x9b9a94, { sides: 12 });
    tube(b, [[x, 1.2, z], [x, 1.21, z]], u => r * 1.9 * (1 - u), 0x9b9a94, { sides: 12 });
    tube(b, [[x, 1, z], [x, 13.4, z]], k => r * (1 - k * .2), 0xd0d0cb, { sides: 12 });
    for (const m of [-1, 1]) for (const k of [-1, 1]) tube(b, [[x, 13, z], at(t + m * .016, o + k * (t === .39 ? 2.6 : .85), DECK - 1.15)], q => .42 - q * .12, 0xd0d0cb, { sides: 7 });
    coll.push([x - r * 1.9, x + r * 1.9, z - r * 1.9, z + r * 1.9, 14].map(v => +v.toFixed(1)));
  }
  // Abutments cut into the slope, with a small landing, gate posts and a blank name board.
  for (const n of [0, GAP]) {
    F.box(b, -9, 1.2, 3, DECK - .02, n - 2.6, n + 2.6, 0xa3a097, 0, { top: 0x9a968c });
    for (const m of [-2.45, 2.45]) { F.line(b, [[-8.8, DECK + 1.1, n + m], [.6, DECK + 1.1, n + m]], .05, STEEL); for (let k = 0; k < 6; k++) F.line(b, [[-8.8 + k * 1.88, DECK, n + m], [-8.8 + k * 1.88, DECK + 1.1, n + m]], .04, STEEL, { sides: 3 }); }
    for (const m of [-1.9, 1.9]) F.box(b, -.5, -.1, DECK - .2, DECK + 3, n + m - .2, n + m + .2, BLUE);
    F.box(b, -.55, -.05, DECK + 2.5, DECK + 3.2, n - 2.1, n + 2.1, BLUE2);
    F.box(b, -.62, -.56, DECK + 2.62, DECK + 3.08, n - 1.7, n + 1.7, 0xd4d6d2);
    F.box(d, -.66, -.02, DECK + 2.42, DECK + 2.5, n - 1.6, n + 1.6, 0xd8edf0, GLOW);
  }
  // Attendant booth where shoe covers are handed out (estimated).
  F.box(b, -7.5, -4.6, DECK, DECK + 2.6, GAP - 2.3, GAP - .4, 0xb9bdba); F.box(b, -7.8, -4.3, DECK + 2.6, DECK + 2.8, GAP - 2.45, GAP - .1, BLUE2); F.box(b, -7.1, -5, DECK + 1, DECK + 2.1, GAP - .42, GAP - .36, 0x5b7c89, GLASS);
  // The five stepping-stone reefs that give the place its name, in a row out to sea.
  const rand = mulberry32(5);
  for (let i = 0; i < 5; i++) {
    const s = 112 + i * 17, n = 15 + 3 * sin(i * 2.1), R = 3 + rand() * 2.4, h = 1.3 + rand() * 1.1, c = F.at(s, 0, n), j = Array.from({ length: 11 }, () => .72 + rand() * .5);
    const ring = (k, y) => Array.from({ length: 11 }, (_, a) => [c[0] + cos(a / 11 * 2 * PI) * R * k * j[a], y * (.75 + .35 * j[(a * 3) % 11]), c[2] + sin(a / 11 * 2 * PI) * R * k * j[a] * .75]);
    const rs = [ring(1.35, -3), ring(1.05, .35), ring(.55, h), ring(.01, h * 1.12)];
    for (let k = 0; k < 3; k++) for (let a = 0; a < 11; a++) { const m = (a + 1) % 11; b.pushQuad(MATTE, rs[k][a], rs[k + 1][a], rs[k + 1][m], rs[k][m], k ? 0x77736a : 0x4d4c47); }
  }
  return { L, coll, total };
}
