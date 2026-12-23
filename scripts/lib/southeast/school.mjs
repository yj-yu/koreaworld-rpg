// Parts of the two Confucian schools: shrine halls, lecture halls, dormitories, gates,
// two-storey gate pavilions and court walls that step with the ground.
// Local frame of each building: front to +z, y up from its own ground level.
import { addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, place, giwaRoof, tone, outEdges, balustrade } from './hanok.mjs';
import { PL, terrace, body, gable } from './court.mjs';

export const RED = 0x7a4639, WOOD = 0x7b634c, PAPER = 0xd8cfb8, GREEN = 0x4f7262, BOARD = 0x2f3230;
export const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n);
export const roof = (L, o) => giwaRoof(L, { nu: 3, ribW: .11, flat: true, rafterR: .09, soffit: 0x94816a, rafter: 0x5f4c3a, gable: PL, rafters: 1.6, gap: 1, ridgeH: .55, ridgeW: .4, ornament: .4, lift: .34, ridgeLift: .14, ...o });
export const put = (L, h, fn) => place(L, h, fn);
/** Ground height from a baked grid of the terrain model. */
export const groundOf = (GX, GZ, GY) => (x, z) => { const f = (a, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return [i, Math.max(0, Math.min(1, (v - a[i]) / (a[i + 1] - a[i])))]; }, [i, u] = f(GX, x), [j, v] = f(GZ, z); return (GY[j][i] * (1 - u) + GY[j][i + 1] * u) * (1 - v) + (GY[j + 1][i] * (1 - u) + GY[j + 1][i + 1] * u) * v; };

/** Stone stairs rising to z0, only the faces that can be seen. */
export function steps(b, x0, x1, z0, z1, y0, y1, n) {
  for (let i = 0; i < n; i++) { const h = (y1 - y0) / n, y = y0 + h * (i + 1), f = z1 - (z1 - z0) * i / n, r = f - (z1 - z0) / n, hex = i % 2 ? 0xa8a297 : 0x9e988d, lo = i ? y - h : y - h - 1;
    b.pushQuad(0, [x0, lo, f], [x1, lo, f], [x1, y, f], [x0, y, f], hex, [0, 0, 1]); b.pushQuad(0, [x0, y, f], [x1, y, f], [x1, y, r], [x0, y, r], hex, [0, 1, 0]);
    for (const [x, k] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, lo, z0], [x, lo, f], [x, y, f], [x, y, z0], hex, [k, 0, 0]); }
}
const plaque = (L, y, z, w = 1.9, h = .75, hex = BOARD) => { addBox(L.b, -w / 2, w / 2, y, y + h, z, z + .1, hex); L.d.pushQuad(0, [-w / 2 + .12, y + .1, z + .12], [w / 2 - .12, y + .1, z + .12], [w / 2 - .12, y + h - .1, z + .12], [-w / 2 + .12, y + h - .1, z + .12], tone(hex, 1.4), [0, 0, 1]); };

/** Shrine hall: gable roof, brackets in green, plank doors in red, tall base with two stairs. */
export function shrine(L, { X, Z, bays = 3, base = 1.5, col = 3.3, down = -3, rise = 3 }) {
  const w = X * 2 - 3.2, dz = Z - 1.75, zs = [-dz, 0, dz], y = base;
  terrace(L, -X + .8, X - .8, -Z + .7, Z - .2, down, y);
  for (const x of [-w / 2 + w / bays / 2, w / 2 - w / bays / 2]) steps(L.b, x - .9, x + .9, Z - .2, Z + 1.6, -1, y, 5);
  body(L, { xs: line(bays, w), zs, y0: y, y1: y + col, r: .23, wood: RED, round: 6, sides: { front: 'door', back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xa9806a, leaves: 4 } });
  for (const s of [-1, 1]) {
    addBox(L.b, -w / 2 - .1, w / 2 + .1, y + col, y + col + .26, s * dz - .16, s * dz + .16, GREEN);
    const n = bays * 2; for (let i = 0; i <= n; i++) { const x = -w / 2 + w * i / n, a = s * dz, c = a + s * .75; addBox(L.d, x - .1, x + .1, y + col - .3, y + col + .16, Math.min(a, c), Math.max(a, c), i % 2 ? GREEN : 0x8a5a46, 0, { bottom: true }); }
  }
  const r = roof(L, { X, Z, kind: 'matbae', y: y + col + .05, h: rise, wx: w / 2 + .05, wz: dz + .05, ridgeH: .6, rafter: 0x55705f });
  plaque(L, y + col - .5, dz + .32);
  return r.top;
}
/** Side shrine: three or five plank bays under a gable roof. */
export function side(L, { X, Z, bays = 3, base = .7, down = -3 }) {
  const w = X * 2 - 1.5, dz = Z - .75; terrace(L, -X + .4, X - .4, -Z + .3, Z - .1, down, base); steps(L.b, -.8, .8, Z - .1, Z + .8, -1, base, 3);
  const t = Array.from({ length: bays }, (_, i) => i === bays >> 1 || bays > 3 && i % 2 === 0 ? 'door' : 'plank');
  body(L, { xs: line(bays, w), zs: [-dz, dz], y0: base, y1: base + 2.35, r: .15, wood: RED, sides: { front: t, back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xa9806a } });
  gable(L, { X, Z, y: base + 2.3, h: Math.max(1.5, Z * .62), wx: w / 2 + .05, wz: dz + .05 });
}
/** Lecture hall: open timber floor in the middle, a warm room at each end. */
export function hall(L, { X, Z, bays = 5, rooms = 1, kind = 'matbae', base = 1.3, col = 3, down = -3, rise = 3.2, deep = 3 }) {
  const w = X * 2 - 3, dz = Z - 1.7, xs = line(bays, w), zs = line(deep, dz * 2), y = base, open = i => i >= rooms && i < bays - rooms, bw = w / bays;
  terrace(L, -X + .7, X - .7, -Z + .5, Z - .1, down, y - .5); addBox(L.b, -w / 2 - .25, w / 2 + .25, y - .5, y, -dz - .2, dz + .3, tone(WOOD, .95));
  body(L, { xs, zs: [zs[0], 0, zs.at(-1)], y0: y, y1: y + col, r: .2, wood: WOOD, round: 6, inner: true, sides: { front: xs.slice(1).map((_, i) => open(i) ? 'open' : 'door'), back: xs.slice(1).map((_, i) => open(i) ? 'plank' : 'window'), left: 'window', right: 'window' }, opt: { plaster: PL, paper: PAPER, leaves: 4 } });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - rooms * bw); addBox(L.b, x - .06, x + .06, y, y + col, -dz, dz, PL); for (const v of [y + 1.2, y + 2.3]) addBox(L.d, x - .1, x + .1, v, v + .14, -dz, dz, WOOD);
    steps(L.b, s * bw - .85, s * bw + .85, Z - .1, Z + 1.3, -1, y - .5, 3);
  }
  for (let i = rooms; i <= bays - rooms; i++) addBox(L.b, xs[i] - .17, xs[i] + .17, y + col - .35, y + col, -dz, dz, tone(WOOD, .9), 0, { bottom: true });
  const r = roof(L, { X, Z, kind, y: y + col, h: rise, wx: w / 2 + .05, wz: dz + .05 });
  plaque(L, y + col - .85, dz + .24, 2.4, .72, 0xcfc8b6);
  return r.top;
}
/** Dormitory with a half bay of porch in front of its rooms. */
export function dorm(L, { X, Z, bays = 5, base = .9, down = -3, open = [2] }) {
  const w = X * 2 - 1.5, dz = Z - .8, xs = line(bays, w), y = base, wall = dz - 1.05;
  terrace(L, -X + .4, X - .4, -Z + .3, Z - .1, down, y - .35); addBox(L.b, -w / 2 - .05, w / 2 + .05, y - .35, y, -dz - .05, dz + .1, tone(WOOD, .92));
  const front = xs.slice(1).map((_, i) => open.includes(i) ? 'open' : 'door');
  body(L, { xs, zs: [-dz, wall], y0: y, y1: y + 2.35, r: .13, wood: WOOD, head: .22, sides: { front, back: front.map(t => t === 'door' ? 'window' : 'plank'), left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER } });
  for (const x of xs) { addPolyFrustum(L.b, { cx: x, cz: dz, y0: y - .35, y1: y + 2.35, r0: .13, r1: .12, sides: 4, hex: WOOD, capTop: false }); addBox(L.d, x - .06, x + .06, y + 2.1, y + 2.3, wall, dz, tone(WOOD, .9)); }
  addBox(L.b, -w / 2 - .1, w / 2 + .1, y + 2.15, y + 2.35, dz - .09, dz + .09, WOOD);
  for (const i of open) for (const x of [xs[i], xs[i + 1]]) addBox(L.b, x - .05, x + .05, y, y + 2.3, -dz, wall, PL);
  for (const i of [0, bays - 1]) addBox(L.b, (xs[i] + xs[i + 1]) / 2 - .5, (xs[i] + xs[i + 1]) / 2 + .5, -1, y - .2, Z - .1, Z + .35, 0xa8a297);
  // Chimney behind the warm rooms.
  const cx = xs[1]; addBox(L.b, cx - .28, cx + .28, down, 1.9, -Z - .5, -Z + .06, 0xa08a72); addBox(L.b, cx - .38, cx + .38, 1.9, 2.05, -Z - .6, -Z + .16, C.tileDark);
  gable(L, { X, Z, y: y + 2.3, h: Z * .64, wx: w / 2 + .05, wz: dz + .05 });
}
/** Gate row: plank doors in the middle bays, rooms or walls beside them. */
export function gate(L, { X, Z, bays, doors, base = .3, col = 2.6, down = -3, stair = 1.2 }) {
  const w = X * 2 - 1.1, dz = Z - .75, xs = line(bays, w), kinds = xs.slice(1).map((_, i) => doors.includes(i) ? 'open' : i % 2 ? 'window' : 'plaster');
  terrace(L, -X + .2, X - .2, -Z + .3, Z - .2, down, base);
  body(L, { xs, zs: [-dz, dz], y0: base, y1: base + col, r: .15, wood: RED, sides: { front: kinds, back: kinds, left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER } });
  for (const i of doors) { const a = (xs[i] + xs[i + 1]) / 2, q = (xs[i + 1] - xs[i]) / 2 - .17, main = i === doors[doors.length >> 1];
    if (!doors.includes(i - 1)) addBox(L.b, xs[i] - .06, xs[i] + .06, base, base + col, -dz, dz, PL); if (!doors.includes(i + 1)) addBox(L.b, xs[i + 1] - .06, xs[i + 1] + .06, base, base + col, -dz, dz, PL);
    for (const s of [-1, 1]) if (main) addBox(L.b, a + s * q - .05, a + s * q + .05, base + .15, base + col - .3, .05, .05 + q, tone(RED, .9)); else addBox(L.b, a + (s < 0 ? -q : .02), a + (s < 0 ? -.02 : q), base + .15, base + col - .3, -.05, .05, tone(RED, .95));
    addBox(L.b, xs[i] + .1, xs[i + 1] - .1, base, base + .14, -.09, .09, tone(WOOD, .85));
    steps(L.b, a - .8, a + .8, Z - .2, Z - .2 + stair, -stair * .75 - .3, base, main ? 4 : 2); }
  gable(L, { X, Z, y: base + col - .05, h: Math.max(1.4, Z * .62), wx: w / 2 + .05, wz: dz + .05 });
}
/** Two-storey gate pavilion: passage below, open floor with a balustrade above. */
export function pavilion(L, { X, Z, bays = 3, deep = 2, low = 2.5, storey: up = 2.5, down = -3, rise = 2.7, stair = 3 }) {
  const { b, d } = L, w = X * 2 - 2.9, dz = Z - 1.45, xs = line(bays, w), zs = line(deep, dz * 2), f = low + .35;
  terrace(L, -X + .9, X - .9, -Z + .8, Z - .5, down, .25); steps(b, -1.3, 1.3, Z - .5, Z - .5 + stair * .5, -stair * .4 - .3, .25, stair + 1);
  for (const x of xs) for (const z of zs) { if (z > 0) addPolyFrustum(d, { cx: x, cz: z, y0: .2, y1: .75, r0: .36, r1: .29, sides: 6, hex: C.granite, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: .2, y1: low, r0: .24, r1: .22, sides: 5, hex: WOOD, capTop: false }); }
  // Side bays below are walled, the middle bay has the doors.
  for (const e of outEdges(-w / 2, w / 2, -dz, dz)) if (Math.abs(e.dz) > .5) { e.quad(b, 0, e.len, .25, low, 0, PL); for (const y of [.25, 1.2, 2.2]) e.quad(d, 0, e.len, y, y + .16, .03, WOOD); }
  for (let i = 0; i < bays; i++) if (i !== bays >> 1) { for (const s of [0, dz]) b.pushQuad(0, [xs[i], .25, s], [xs[i + 1], .25, s], [xs[i + 1], low, s], [xs[i], low, s], PL, [0, 0, s ? 1 : -1]); for (const y of [.25, 1.2]) addBox(d, xs[i] + .2, xs[i + 1] - .2, y, y + .16, dz + .01, dz + .05, WOOD); }
  const [m0, m1] = [xs[bays >> 1], xs[(bays >> 1) + 1]], q = (m1 - m0) / 2 - .22; for (const s of [-1, 1]) addBox(b, (m0 + m1) / 2 + s * q - .05, (m0 + m1) / 2 + s * q + .05, .3, low - .1, -q, -.02, tone(RED, .95)); addBox(b, m0, m1, .25, .4, -.1, .1, tone(WOOD, .85));
  // Floor with beam ends, posts, rail, head beams.
  addBox(b, -w / 2 - .6, w / 2 + .6, low, low + .22, -dz - .6, dz + .6, tone(WOOD, .82), 0, { bottom: true }); addBox(b, -w / 2 - .7, w / 2 + .7, low + .22, f, -dz - .7, dz + .7, WOOD);
  for (let i = 0; i < 9; i++) { const x = -w / 2 + w * i / 8; addBox(d, x - .08, x + .08, low - .16, low, -dz - .5, dz + .5, tone(WOOD, .75), 0, { bottom: true }); }
  for (const x of xs) for (const z of zs) if (Math.abs(z) > .1 || Math.abs(x) > w / 2 - .1) addPolyFrustum(b, { cx: x, cz: z, y0: f, y1: f + up, r0: .19, r1: .17, sides: 5, hex: WOOD, capTop: false });
  const c = [[-w / 2 - .6, f, dz + .6], [w / 2 + .6, f, dz + .6], [w / 2 + .6, f, -dz - .6], [-w / 2 - .6, f, -dz - .6], [-w / 2 - .6, f, dz + .6]]; balustrade(L, c, { h: .72, gap: 2.2, wood: WOOD });
  for (const e of outEdges(-w / 2, w / 2, -dz, dz)) { e.bar(b, -.1, e.len + .1, f + up - .3, f + up, -.1, .1, WOOD); e.quad(b, 0, e.len, f + up - .3, f + up, -.1, WOOD); e.bar(d, 0, e.len, f + up - .62, f + up - .5, -.05, .05, GREEN); }
  b.pushQuad(0, [-w / 2, f + up - .02, -dz], [w / 2, f + up - .02, -dz], [w / 2, f + up - .02, dz], [-w / 2, f + up - .02, dz], 0x8a755c, [0, -1, 0]);
  const r = roof(L, { X, Z, y: f + up, h: rise, wx: w / 2 + .05, wz: dz + .05 }); plaque(L, f + up - .7, dz + .2, 2.3, .8);
  return r.top;
}
/** Tile-capped earth and stone walls between points, one level part every eight metres or so. */
export function courtWalls(L, list, ground, h = 1.75) {
  for (const [x0, z0, x1, z1] of list) {
    const l = Math.hypot(x1 - x0, z1 - z0), rise = Math.abs(ground(x1, z1) - ground(x0, z0)), n = Math.max(1, Math.round(Math.max(l / 17, rise / 1.5))), ry = Math.atan2(-(z1 - z0), x1 - x0), w = l / n;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; place(L, { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, y: ground(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), ry }, L => {
      for (const e of outEdges(0, w, -.22, .22).filter((_, k) => k % 2 === 0)) { e.quad(L.b, 0, e.len, -1.8, .55, .04, 0x9b9486); e.quad(L.b, 0, e.len, .55, 1.3, 0, 0xc4b79c); for (let r = 0; r < 2; r++) e.quad(L.d, 0, e.len, .12 + r * .6, .15 + r * .6, r ? .012 : .05, 0x7d766a); }
      for (const s of [-1, 1]) L.b.pushQuad(0, [-.05, 1.26, s * .5], [w + .05, 1.26, s * .5], [w + .05, h, 0], [-.05, h, 0], C.tile, [0, .8, s]);
      L.b.pushQuad(0, [-.05, 1.26, -.5], [w + .05, 1.26, -.5], [w + .05, 1.26, .5], [-.05, 1.26, .5], C.tileDark, [0, -1, 0]); L.b.pushQuad(0, [-.05, h + .1, -.12], [w + .05, h + .1, -.12], [w + .05, h + .1, .12], [-.05, h + .1, .12], C.tileDark, [0, 1, 0]);
      for (const s of [-1, 1]) L.d.pushQuad(0, [-.05, h - .1, s * .12], [w + .05, h - .1, s * .12], [w + .05, h + .1, s * .12], [-.05, h + .1, s * .12], C.tileDark, [0, 0, s]);
      for (const x of [0, w]) { L.b.pushTri(0, [x, 1.26, -.5], [x, 1.26, .5], [x, h, 0], 0xb8ad97, [x ? 1 : -1, 0, 0]); L.b.pushQuad(0, [x, -1.8, -.26], [x, -1.8, .26], [x, 1.3, .26], [x, 1.3, -.26], 0xa49a86, [x ? 1 : -1, 0, 0]); }
    }); }
  }
}
/** Stone lamp post of a shrine court. */
export function lampStone({ b }, x, y, z) { addPolyFrustum(b, { cx: x, cz: z, y0: y - 1, y1: y + 1.3, r0: .4, r1: .14, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.3, y1: y + 1.5, r0: .42, r1: .46, sides: 6, hex: C.granite }); }
/** Flight of stone steps following the ground from p to q ([x, z] each). */
export function flight({ b }, ground, p, q, w, n) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, ox = -dz * w / 2, oz = dx * w / 2, y0 = ground(...p), y1 = ground(...q);
  for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 1) / n + .08, yl = y - (y1 - y0) / n - .25, a = [p[0] + dx * l * i / n, p[1] + dz * l * i / n], c = [p[0] + dx * l * (i + 1) / n, p[1] + dz * l * (i + 1) / n], hex = i % 2 ? 0xada697 : 0xa29b8c;
    b.pushQuad(0, [a[0] - ox, y, a[1] - oz], [a[0] + ox, y, a[1] + oz], [c[0] + ox, y, c[1] + oz], [c[0] - ox, y, c[1] - oz], hex, [0, 1, 0]); b.pushQuad(0, [a[0] - ox, yl, a[1] - oz], [a[0] + ox, yl, a[1] + oz], [a[0] + ox, y, a[1] + oz], [a[0] - ox, y, a[1] - oz], tone(hex, .85), [-dx, 0, -dz]);
    for (const s of [-1, 1]) b.pushQuad(0, [a[0] + s * ox, yl - .5, a[1] + s * oz], [c[0] + s * ox, yl - .5, c[1] + s * oz], [c[0] + s * ox, y, c[1] + s * oz], [a[0] + s * ox, y, a[1] + s * oz], 0x8f897b, [s * ox, 0, s * oz]); }
}
