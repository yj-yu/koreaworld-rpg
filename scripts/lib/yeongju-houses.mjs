// Houses of Seonbichon, Sosuseowon and Museom, Yeongju, from mapped roof outlines: a plain tiled or straw house, a square house of
// four wings round a court, an open pavilion and a walled yard. Outlines: the building tiles of the game (public map data).
// Looks: photographs on www.yeongju.go.kr, for reference only. Estimated: heights, bays, wing depths, wall lines.
import fs from 'node:fs';
import { hall, tileWall, podium, roof, steps, shade } from './north11/hall.mjs';
import { facing } from './north11/frame.mjs';
import { level } from '../../public/nature/sosu-ground.js';

const GROUND = JSON.parse(fs.readFileSync(new URL('./yeongju-ground.json', import.meta.url), 'utf8'));
/** Terrain of one place, read from the running game every 5 m (decimetres). y(x, z) in place metres, 0 at the ground of (ox, oz). */
export function site(key, ox, oz) {
  const g = GROUND[key], n = g.dm.length / g.w;
  const abs = (x, z) => { const u = Math.max(0, Math.min(g.w - 1.001, (x - g.x0) / g.step)), v = Math.max(0, Math.min(n - 1.001, (z - g.z0) / g.step)), i = Math.floor(u), j = Math.floor(v), f = u - i, k = v - j, q = (a, b) => g.dm[b * g.w + a] / 10; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - k) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * k; }, grade = (x, z) => level(g.x + x, g.z + z, abs(x, z));
  const y0 = grade(ox, oz);
  return { ox, oz, X: g.x + ox, Z: g.z + oz, y0, y: (x, z) => grade(x, z) - y0 };
}

const WOOD = 0x4a382b, STONE = 0x85786a, STRAW = 0x776a56, TILE = 0x4b5057;
export const EARTH = { post: WOOD, wall: 0xb0834f, door: 0x54402f, paper: 0xb09b75, lattice: 0x43352a, board: 0x5a4532, base: 0xb09a72, w2: 1.1 };
export const WHITE = { ...EARTH, wall: 0xc4bcab, post: 0x54402f };
export const RED = { ...EARTH, post: 0x8a3a2c, wall: 0xd8d0bd, door: 0x3f6f5e, green: 0x5d9180, board: 0x7a3b2e };

/** Middle, long direction and half sizes of an outline: the smallest box round it. */
export function box(p) {
  const P = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]);
  let best = null;
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) return; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, s = P.map(q => q[0] * ux + q[1] * uz), t = P.map(q => q[1] * ux - q[0] * uz), s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t), A = (s1 - s0) * (t1 - t0);
    if (!best || A < best.A - .01) { const m = (s0 + s1) / 2, n = (t0 + t1) / 2; best = { A, x: m * ux - n * uz, z: m * uz + n * ux, ux, uz, a: (s1 - s0) / 2, b: (t1 - t0) / 2 }; } });
  if (best.b > best.a) best = { ...best, a: best.b, b: best.a, ux: -best.uz, uz: best.ux };
  return best;
}
const pick = (dirs, [fx, fz]) => dirs.reduce((m, d) => d[0] * fx + d[1] * fz > m[0] * fx + m[1] * fz ? d : m);
const FRONT = ['pdp', 'pdwp', 'pdodw', 'bdodwp', 'pdoodwp', 'bdoodwpd'], BACK = ['pwp', 'pwpp', 'pwpwp', 'pwppwp', 'pwpwpwp', 'pwpwpwpp'];
const codes = (T, w) => { const n = Math.max(3, Math.min(8, Math.round(w / 2.3))); return T[n - 3]; };

export function houses(L, S) {
  const put = (x, z, fx, fz, u, v, floor) => {
    const l = Math.hypot(fx, fz), vx = fx / l, vz = fz / l, ux = vz, uz = -vx, g = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a, b]) => S.y(x + ux * a * u + vx * b * v, z + uz * a * u + vz * b * v));
    const y = Math.max(...g) + floor; return { y, low: y - Math.min(...g), F: facing(x - S.ox, z - S.oz, fx, fz, y) };
  };
  /** One house on its roof outline. face: compass side of the front, [east, south]. */
  const house = (p, kind, face = [0, 1], o = {}) => {
    const b = Array.isArray(p) ? box(p) : p, [fx, fz] = pick(o.any ? [[b.ux, b.uz], [-b.ux, -b.uz], [-b.uz, b.ux], [b.uz, -b.ux]] : [[-b.uz, b.ux], [b.uz, -b.ux]], face), along = Math.abs(fx * b.ux + fz * b.uz) < .5;
    const [A, B] = along ? [b.a, b.b] : [b.b, b.a], straw = kind === 'straw', over = o.over ?? Math.min(straw ? .8 : .95, B * .28), u = A - over, v = B - over, small = A * B < 8;
    const { F, low } = put(b.x, b.z, fx, fz, u, v, o.floor ?? (small ? .2 : .45)), hip = straw || o.hip || (o.hip !== false && A * B > 24);
    const h = o.h ?? (small ? 1.9 : straw ? 2.25 : 2.55), base = Math.min(.5, o.floor ?? .45);
    return hall(L, F, { u, v, h, over, overU: hip ? over : Math.min(over, .7), kind: hip ? 'hip' : 'gable', split: straw ? .72 : hip ? .5 : 0, rise: o.rise ?? (v + over) * (straw ? .5 : .58), front: o.front ?? codes(FRONT, 2 * u), back: o.back ?? codes(BACK, 2 * u), left: v > 2 ? 'pw' : 'p', right: v > 2 ? 'wp' : 'p',
      base, deep: low + .4 - base, stone: STONE, colours: o.colours ?? EARTH, fine: o.fine ?? 0, roof: straw ? { thatch: true, tile: STRAW, rim: 0x5f5444, under: 0x4a3c2f, lift: .06, sag: -.3, ru: A * .74, T: [0, .35, .72, 1] } : { tile: TILE, under: 0x54402f, gable: 0xa08055, rows: o.fine ? .75 : .95, rowTone: 1.2, lift: Math.min(.5, A * .06), ...o.roof } });
  };
  /** Square house: four wings round a court, the men's quarters in front. */
  const court = (p, face = [0, 1], o = {}) => {
    const b = Array.isArray(p) ? box(p) : p, dirs = [[b.ux, b.uz], [-b.ux, -b.uz], [-b.uz, b.ux], [b.uz, -b.ux]], [fx, fz] = pick(dirs, face), along = Math.abs(fx * b.ux + fz * b.uz) < .5, [A, B] = along ? [b.a, b.b] : [b.b, b.a];
    const ux = fz, uz = -fx, w = Math.min(2.85, B * .37), at = (s, t) => [b.x + ux * s + fx * t, b.z + uz * s + fz * t], one = (s, t, X, Z, ha, hb, q) => { const [x, z] = at(s, t); house({ x, z, ux: Math.abs(ha) > 0 ? ux : fx, uz: Math.abs(ha) > 0 ? uz : fz, a: X, b: Z }, 'tile', hb, { ...o, ...q }); };
    for (const s of [1, -1]) one(s * (A - w * .92), 0, B - w * 1.25, w * .92, 0, [ux * s, uz * s], { hip: false, h: 2.35, floor: .4, front: codes(BACK, 2 * B - 6), rise: w * .5 });
    one(0, -(B - w), A, w, 1, [-fx, -fz], { hip: true, floor: .6, h: 2.6, front: codes(BACK, 2 * A), back: codes(FRONT, 2 * A) });
    one(0, B - w, A, w, 1, [fx, fz], { hip: true, floor: .7, h: 2.7, fine: 1 });
  };
  /** Open pavilion on posts with a railed floor. */
  const pavilion = (b, face, { floor = .7, h = 2.7, wood = WOOD, bays = [3, 2], rise = null, stone = STONE, cols = null, split = .5, under = 0x54402f, rail = wood, over = 1.05 } = {}) => {
    const [fx, fz] = pick([[b.ux, b.uz], [-b.ux, -b.uz], [-b.uz, b.ux], [b.uz, -b.ux]], face), along = Math.abs(fx * b.ux + fz * b.uz) < .5, [A, B] = along ? [b.a, b.b] : [b.b, b.a], u = A - over, v = B - over, { F, low, y } = put(b.x, b.z, fx, fz, u, v, floor);
    podium(L, F, u + .7, v + .7, -low - .4, -floor + .35, stone, { inner: [u - .2, v - .2], fine: 0 });
    F.box(L.b, -u, u, -.16, 0, -v, v, shade(rail, 1.25), { bottom: true });
    for (let i = 0; i <= bays[0]; i++) for (let j = 0; j <= bays[1]; j++) if (i % bays[0] === 0 || j % bays[1] === 0) { const s = -u + 2 * u * i / bays[0], t = -v + 2 * v * j / bays[1]; F.box(L.b, s - .13, s + .13, -floor + .3, h, t - .13, t + .13, cols ?? wood, { top: false }); (L.posts ??= []).push([[[-.15, -.15], [.15, -.15], [.15, .15], [-.15, .15]].map(([p, q]) => F.p(s + p, 0, t + q)), y + h]); }
    for (const [s0, s1, t0, t1] of [[-u, u, -v, -v], [-u, -u, -v, v], [u, u, -v, v], [-u, -.8, v, v], [.8, u, v, v]]) for (const [a, c] of [[.08, .16], [.42, .5]]) F.box(L.b, s0 - .05, s1 + .05, a, c, t0 - .05, t1 + .05, rail);
    F.box(L.b, -u - .1, u + .1, h - .3, h, -v - .1, v + .1, cols ?? wood, { bottom: true });
    F.box(L.b, -.7, .7, -floor - .3, -floor * .45, v, v + .6, stone);
    (L.floors ??= []).push([[[-u, -v], [u, -v], [u, v], [-u, v]].map(([s, t]) => F.p(s, 0, t)), y], [[[-.7, v], [.7, v], [.7, v + .6], [-.7, v + .6]].map(([s, t]) => F.p(s, 0, t)), y - floor * .45]);
    roof(L, F, { U: A, V: B, ru: A * .6, split, y0: h - .05, y1: h + (rise ?? B * .62), wu: u, wv: v, wy: h, fine: 0, tile: TILE, rowTone: 1.2, under, gable: 0x8a5a40, lift: .5 });
    return F;
  };
  /** Tile-capped earth wall along points, following the ground; gaps are simply left out of the list. */
  const wall = (P, { h = 1.45, hex = 0x94794f } = {}) => {
    const q = []; P.forEach((a, i) => { if (!i) return q.push(a); const b = P[i - 1], n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 6)); for (let k = 1; k <= n; k++) q.push([b[0] + (a[0] - b[0]) * k / n, b[1] + (a[1] - b[1]) * k / n]); });
    tileWall(L, q.map(([x, z]) => [x - S.ox, z - S.oz, S.y(x, z)]), { h, hex, gap: 1.6, w: .2 });
    for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l * .3, (b[0] - a[0]) / l * .3]; (L.walls ??= []).push([[[a, 1], [b, 1], [b, -1], [a, -1]].map(([r, s]) => [r[0] + n[0] * s - S.ox, 0, r[1] + n[1] * s - S.oz]), Math.max(S.y(...a), S.y(...b)) + h]); }
  };
  /** Wall round the box b grown by m, open for 3 m in the middle of the side that looks to face. */
  const yard = (b, m, face, o) => {
    const [fx, fz] = pick([[b.ux, b.uz], [-b.ux, -b.uz], [-b.uz, b.ux], [b.uz, -b.ux]], face), along = Math.abs(fx * b.ux + fz * b.uz) < .5, [A, B] = (along ? [b.a, b.b] : [b.b, b.a]), a = A + (m[0] ?? m), k = B + (m[1] ?? m), c = B + (m[2] ?? 1), at = (s, t) => [b.x + fz * s + fx * t, b.z - fx * s + fz * t];
    wall([at(-1.5, k), at(-a, k), at(-a, -c), at(a, -c), at(a, k), at(1.5, k)], o);
  };
  return { house, court, pavilion, wall, yard, put };
}
/** Floor that climbs from height a at the middle p to height b at the middle q, w wide: [corners, slope] for L.floors, metres of the model. */
export const ramp = (p, q, w, a, b) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, n = [-uz * w / 2, ux * w / 2], g = (b - a) / l, r = v => +v.toFixed(5); return [[[p[0] + n[0], 0, p[1] + n[1]], [q[0] + n[0], 0, q[1] + n[1]], [q[0] - n[0], 0, q[1] - n[1]], [p[0] - n[0], 0, p[1] - n[1]]], [r(a), r(g * uz), r(-p[1]), r(g * ux), r(-p[0])]]; };
/** Collision and floors of a finished place for landmarks-meta.json. */
export function solids(L) {
  const r = v => +v.toFixed(2), f = P => P.map(q => [r(q[0]), r(q[2] ?? q[1])]);
  return { coll: [...(L.solid ?? []).map(([P, h]) => ({ pts: f(P), h: r(P[0][1] + h) })), ...(L.walls ?? []).concat(L.posts ?? []).map(([P, h]) => ({ pts: f(P), h: r(h) }))], plat: (L.floors ?? []).map(([P, h]) => ({ pts: f(P), ...(Array.isArray(h) ? { slope: h } : { h: r(h) }) })) };
}
