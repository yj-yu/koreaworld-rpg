// Goseong Dinosaur Museum: a body shaped hall on its map outline and the 24 m mosaic Brachiosaurus tower.
import { createLeveled, addBox, addStrut, tube, lathe, slab, edge, railing, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, placed, plate, steps, lamp, lampPost } from './kit.mjs';

const TAU = Math.PI * 2;
const curve = t => s => { let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i++; const [a, u] = t[i], [c, v] = t[i + 1], k = Math.min(1, Math.max(0, (s - a) / (c - a))), g = j => { const p = t[Math.max(0, j - 1)], q = t[Math.min(t.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, h = c - a, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * u + (k3 - 2 * k2 + k) * h * g(i) + (3 * k2 - 2 * k3) * v + (k3 - k2) * h * g(i + 1); };
// Half widths left and right of the spine, wall height and spine height, from head (-32) to tail (34).
const RIGHT = curve([[-32.5, 5], [-27, 6], [-23, 6.2], [-18, 10], [-10, 13.4], [0, 15], [12, 14.2], [22, 10.6], [30, 5.4], [34.5, 1.5]]);
const LEFT = curve([[-32.5, 0], [-27, -.2], [-23, -4], [-18, -9], [-10, -12.6], [0, -15], [12, -13.8], [22, -11.4], [30, -7], [34.5, -3]]);
const WALL = curve([[-32.5, 5.2], [-24, 5.8], [-16, 9], [-4, 12.4], [8, 12.6], [20, 9.4], [30, 6], [34.5, 4.4]]);
const SPINE = curve([[-32.5, 6.6], [-24, 8.2], [-16, 14], [-4, 20.4], [6, 21], [18, 15.4], [28, 9], [34.5, 5.6]]);
const A = [-.46, .888], P = [.888, .46];
const at = (s, w, y) => [A[0] * s + P[0] * w, y, A[1] * s + P[1] * w];
export const outline = (n = 16) => { const S = Array.from({ length: n }, (_, i) => -32.5 + 67 * i / (n - 1)); return [...S.map(s => at(s, RIGHT(s), 0)), ...S.reverse().map(s => at(s, LEFT(s), 0))].map(p => [+p[0].toFixed(2), +p[2].toFixed(2)]); };
export const TOWER = { x: 25, z: -45 };

const MOSAIC = [0xc98a3c, 0xd3a552, 0xb9693a, 0x6f9a5c, 0x4f8a80, 0xd6c79a, 0x9c5a44, 0x86a86a];
/** Lofted animal body in flat mosaic patches. rings = [[x, y, z, ry, rz]] along the spine. */
function loft(b, spine, sides, rng, pick) {
  const n = spine.length, ring = spine.map((p, i) => { const q = spine[Math.max(0, i - 1)], r = spine[Math.min(n - 1, i + 1)], t = [r[0] - q[0], r[1] - q[1]], l = Math.hypot(...t), up = [-t[1] / l, t[0] / l]; // the spine stays in the x, y plane
    return Array.from({ length: sides }, (_, k) => { const a = k / sides * TAU, u = Math.cos(a) * p[3], w = Math.sin(a) * p[4]; return [p[0] + up[0] * u, p[1] + up[1] * u, p[2] + w]; }); });
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const m = (k + 1) % sides; b.pushQuad(0, ring[i][k], ring[i][m], ring[i + 1][m], ring[i + 1][k], pick(i / n, k, rng)); }
  for (const [e, f] of [[0, 1], [n - 1, 0]]) for (let k = 1; k + 1 < sides; k++) b.pushTri(0, ring[e][0], ring[e][f ? k + 1 : k], ring[e][f ? k : k + 1], pick(e / n, k, rng));
}
function brachiosaurus(L) { // faces +x, ground at 0, head top at 24
  const { b, d } = L, rng = mulberry32(44);
  const pick = (t, k, r) => { const belly = k > 4 && k < 9, v = r(); return belly ? (v < .7 ? 0xd6c79a : 0xc9b27c) : v < .42 ? MOSAIC[0] : v < .6 ? MOSAIC[1] : v < .74 ? MOSAIC[2] : v < .86 ? MOSAIC[3] : v < .94 ? MOSAIC[4] : MOSAIC[6]; };
  const key = [[-12.6, 2.2, .12, .12], [-10.5, 2.7, .3, .3], [-8.4, 3.7, .6, .6], [-6.4, 5.1, 1.15, 1.1], [-4.6, 6.2, 1.85, 1.7], [-2.4, 7, 2.35, 2.2], [0, 7.7, 2.5, 2.35], [2.2, 8.7, 2.25, 2.1], [3.8, 10.2, 1.7, 1.55], [4.9, 12.2, 1.25, 1.15], [5.6, 14.4, 1.0, .92], [6.0, 16.6, .84, .78], [6.35, 18.8, .74, .68], [6.75, 20.8, .66, .62], [7.3, 22.2, .66, .62]];
  const spine = []; for (let i = 0; i + 1 < key.length; i++) for (let k = 0; k < 3; k++) { const t = k / 3, p = key[Math.max(0, i - 1)], q = key[i], r = key[i + 1], w = key[Math.min(key.length - 1, i + 2)], c = j => .5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - w[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + w[j]) * t ** 3); spine.push([c(0), c(1), 0, c(2), c(3)]); }
  spine.push([...key.at(-1).slice(0, 2), 0, .66, .62]); loft(b, spine, 12, rng, pick);
  loft(b, [[6.7, 22.5, 0, .5, .4], [7.2, 22.75, 0, .86, .72], [7.9, 22.95, 0, .95, .78], [8.6, 22.8, 0, .72, .68], [9.3, 22.5, 0, .5, .6], [9.9, 22.3, 0, .4, .5], [10.2, 22.2, 0, .2, .3]], 10, rng, pick); // head
  addBox(b, 7.5, 8.4, 23.6, 24, -.22, .22, 0xb9693a); // nose crest
  for (const s of [1, -1]) { tube(d, [[8.05, 23.2, s * .74], [8.05, 23.2, s * .84]], .14, 0x26292a, { sides: 7 }); addBox(d, 8.8, 10.15, 22.3, 22.35, s * .5 - .02, s * .5 + .03, 0x6b3b30); addBox(d, 9.75, 9.9, 22.55, 22.65, s * .28 - .05, s * .28 + .05, 0x3a2b28); }
  const leg = (x, z, top, r, bend) => { const n = 8, side = 9, pt = t => [x + bend * Math.sin(t * Math.PI) * .5, top * (1 - t), z * (1 + .12 * t)], rr = t => r * (1.25 - .55 * Math.min(1, t * 1.6) + (t > .88 ? .25 : 0));
    for (let i = 0; i < n; i++) for (let k = 0; k < side; k++) { const q = (t, a) => { const p = pt(t); return [p[0] + Math.cos(a) * rr(t), p[1], p[2] + Math.sin(a) * rr(t)]; }, a = k / side * TAU, c = (k + 1) / side * TAU; b.pushQuad(0, q((i + 1) / n, a), q(i / n, a), q(i / n, c), q((i + 1) / n, c), pick(0, 0, rng)); }
    for (let k = -1; k <= 1; k++) addBox(d, x + r * .95, x + r * 1.25, 0, .28, z * 1.12 + k * r * .5 - .14, z * 1.12 + k * r * .5 + .14, 0xd6c79a); };
  leg(3.2, 1.75, 8.6, .82, .7); leg(2.7, -1.75, 8.6, .82, -.5); leg(-3.6, 1.7, 6.6, .86, -.7); leg(-4.1, -1.7, 6.6, .86, .5);
  // Steel truss that carries the body, seen between the legs.
  const st = 0x8b9499, T = [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]];
  for (const [x, z] of T) addStrut(b, [x - .6, -.5, z], [x - .6, 6, z], .13, st);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const [x, z] = T[k], [u, w] = T[(k + 1) % 4], y = i * 1.8 + .3; addStrut(i % 2 ? d : b, [x - .6, y, z], [u - .6, y + 1.8, w], .07, st); addStrut(d, [x - .6, y + 1.8, z], [u - .6, y + 1.8, w], .07, st); }
}

export function dinosaurMuseum() {
  const R = createLeveled({ seed: 6, emissive: [1, .84, .56] }), { b, d } = R;
  const N = 34, sAt = i => -32.5 + 67 * i / N;
  const ring = [...Array.from({ length: N + 1 }, (_, i) => [sAt(i), 1]), ...Array.from({ length: N + 1 }, (_, i) => [sAt(N - i), -1])];
  const PT = ([s, k], y) => at(s, k > 0 ? RIGHT(s) : LEFT(s), y), TILE = [0xcac2b0, 0xc3baa7], BAND = 0x9a7f63;
  ring.forEach((g, i) => { // three storeys clipped by the falling wall top
    const h = ring[(i + 1) % ring.length], p = PT(g, 0), q = PT(h, 0), e = edge([p[0], p[2]], [q[0], q[2]], 1), t0 = WALL(g[0]), t1 = WALL(h[0]), end = g[0] === h[0], low = Math.min(t0, t1);
    e.quad(b, 0, e.len, -4, .5, .06, 0x8d8679);
    let y = .5;
    for (let f = 0; f < 3; f++) { const y1 = .5 + (f + 1) * 3.7; if (y1 > low + .4) break; const lit = (i * 5 + f * 3) % 7 === 0, wide = f === 0 && (end || g[0] < -9);
      e.quad(b, 0, e.len, y, y + (wide ? .15 : 1.15), 0, TILE[(i + f) % 2]); const a = y + (wide ? .15 : 1.15), c = y1 - .75;
      e.quad(b, 0, e.len, a, c, -.12, lit ? 0xf0dcb0 : 0x41616a, lit ? GLOW : GLASS); e.quad(b, 0, e.len, c, y1, 0, TILE[(i + f) % 2]); e.bar(b, 0, e.len, c, c + .22, 0, .3, BAND);
      e.bar(b, -.08, .08, a, c, -.12, .08, 0xd0ccc0); if (e.len > 1.2) e.bar(d, e.len / 2 - .03, e.len / 2 + .03, a, c, -.12, -.02, 0xd0ccc0); e.bar(d, 0, e.len, a, a + .08, -.12, .06, 0xd0ccc0); if (wide) e.bar(d, 0, e.len, 2.6, 2.68, -.12, -.02, 0xd0ccc0);
      y = y1; }
    const o = (k, v) => e.p(k, v, 0); b.pushQuad(0, o(0, y), o(0, t0), o(e.len, t1), o(e.len, y), TILE[i % 2]);
    // Dark eave line under the roof edge.
    const m = .75; b.pushQuad(0, e.p(0, t0 - .1, m), e.p(0, t0 + .3, m), e.p(e.len, t1 + .3, m), e.p(e.len, t1 - .1, m), 0x5d7480); b.pushQuad(0, e.p(0, t0 - .1, 0), e.p(0, t0 - .1, m), e.p(e.len, t1 - .1, m), e.p(e.len, t1 - .1, 0), 0xb9b4a8, [0, -1, 0]);
  });
  // Roof like a back: metal scales from the eaves to a glazed spine.
  const over = .75, rng = mulberry32(3), M = 7;
  const rp = (s, side, v) => { const E = side > 0 ? RIGHT(s) + over : LEFT(s) - over, mid = (RIGHT(s) + LEFT(s)) / 2, w0 = mid + side * .8, h0 = WALL(s) + .3, h1 = SPINE(s); return at(s + (Math.abs(s) > 32 ? Math.sign(s) * over : 0), E + (w0 - E) * v, h0 + (h1 - h0) * Math.sin(v * Math.PI / 2) ** .85); };
  for (let i = 0; i < N; i++) for (const side of [1, -1]) for (let k = 0; k < M; k++) {
    const s0 = sAt(i), s1 = sAt(i + 1), v0 = k / M, v1 = (k + 1) / M, q = [rp(s0, side, v0), rp(s1, side, v0), rp(s1, side, v1), rp(s0, side, v1)], g = .93 + rng() * .14, c = [0x6d, 0x8a, 0x8e].map(x => ((x / 255 * g) ** 2.2));
    b.pushQuad(0, ...(side > 0 ? q.reverse() : q), c); }
  for (let i = 0; i <= N; i++) for (const side of [1, -1]) { const s = sAt(i); for (let k = 0; k < M; k += 1) { const p = rp(s, side, k / M), q = rp(s, side, (k + 1) / M); addStrut(d, [p[0], p[1] + .03, p[2]], [q[0], q[1] + .03, q[2]], .07, 0x56727a); } }
  for (let i = 0; i < N; i++) { const s0 = sAt(i), s1 = sAt(i + 1), a = rp(s0, 1, 1), c = rp(s1, 1, 1), e = rp(s1, -1, 1), g = rp(s0, -1, 1), up = p => [p[0], p[1] + .35, p[2]], m0 = up(a.map((v, k) => (v + g[k]) / 2)), m1 = up(c.map((v, k) => (v + e[k]) / 2)); b.pushQuad(GLASS, a, m0, m1, c, 0x7fa6ae); b.pushQuad(GLASS, m0, g, e, m1, 0x7fa6ae); addStrut(i % 2 ? d : b, m0, m1, .1, 0xd0ccc0); }
  // End walls under the roof: head and tail closers.
  for (const s of [-32.5, 34.5]) { const g = [0, .34, .67, 1].map(v => rp(s, 1, v)), h = [1, .67, .34, 0].map(v => rp(s, -1, v)), pts = [...g, ...h]; for (let k = 1; k + 1 < pts.length; k++) { const T = [pts[0], pts[k], pts[k + 1]]; b.pushTri(0, ...(s < 0 ? T : T.reverse()), 0xc3baa7); } }
  // Entrance at the head end: canopy, doors, steps, blank sign.
  const H = placedL(R, { ...(([x, , z]) => ({ x, z }))(at(-32.5, 2.5, 0)), ry: Math.atan2(-A[0], -A[1]) });
  addBox(H.b, -6.5, 6.5, -4, .35, 0, 6.2, 0xb4ae9f); steps(H.b, { z: 7.45, y: -.25, n: 4, rise: .15, run: .31, w: 13, foot: -4, hex: 0xbab4a6 });
  addBox(H.b, -6, 6, 3.7, 4.05, .4, 5.8, 0x6d8a8e, 0, { bottom: true }); addBox(H.b, -4, 4, 4.05, 5.1, 5.3, 5.5, 0xb9693a);
  for (const x of [-5.4, 5.4]) lathe(H.b, x, 5.2, [[.42, .35], [.26, 1], [.24, 3], [.36, 3.7]], 0xcac2b0, { sides: 10 });
  for (const x of [-3.5, 0, 3.5]) lamp(H, x, 3.6, 3, .9, .08, .3);
  railing(d, [[-6.4, .35, .8], [-6.4, .35, 6]].map(p => H.b.at(p)), { h: 1, gap: 1.4 }); railing(d, [[6.4, .35, .8], [6.4, .35, 6]].map(p => H.b.at(p)), { h: 1, gap: 1.4 });
  // Tower on a round stone base with a low rim and uplights.
  const T = placedL(R, { ...TOWER, ry: -.5 });
  lathe(b, TOWER.x - .5, TOWER.z, [[9, -4], [9, .35], [8.6, .5], [0, .5]], 0xb7b0a1, { sides: 28 }); lathe(b, TOWER.x - .5, TOWER.z, [[9.6, -4], [9.6, .12], [9, .12]], 0x8d8679, { sides: 28 });
  const Q = placedL(T, { y: .5 }); brachiosaurus(Q);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; addBox(b, TOWER.x - .5 + Math.cos(a) * 7.4 - .22, TOWER.x - .5 + Math.cos(a) * 7.4 + .22, .5, .72, TOWER.z + Math.sin(a) * 7.4 - .22, TOWER.z + Math.sin(a) * 7.4 + .22, 0xffe6b8, GLOW); }
  return R;
}
