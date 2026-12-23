// National university hospital in Jinju. x east, z south. Plan from an aerial view (viewed only): a bent ward tower of two arms opening to
// the south, a low front hall with a curved edge in the bend, a lattice canopy at the drop-off, and older blocks behind.
// Tower height about 40 m from OpenStreetMap (ODbL). Storey heights, facade rhythm, colours and entrances are estimated.
import { addBox, addStrut, edge, walls, slab, tube, block, bands, curtain, fin, panels, parapet, plant, lamp, GLASS, GLOW } from '../r7-a0/kit.mjs';

const CREAM = 0xcfc5b2, PALE = 0xd5d0c4, BROWN = 0x9f917f, STONE = 0x9c968b, PANE = 0x587080, FRAME = 0xc3c7c7, GREEN = 0x5c9478, low = -4;

export function hospital(L) {
  const { b, d } = L, F = 3.75, y0 = .35, n = 10, T = y0 + 4.6 + n * F;
  // Ward tower: tall ground storey, ten floors of windows, full height piers at the arm ends.
  const tower = [[-22, 21], [-4, 13.5], [-2, 8], [12, 1.5], [18, 6], [55, 22], [47, 34], [16, 22], [-12, 33], [-25, 65], [-39, 61]];
  walls(tower, (e, i) => {
    const front = i >= 6 && i <= 8, end = i === 5 || i === 9; e.quad(b, 0, e.len, low, y0, .08, STONE);
    if (end || i === 1) { panels(L, e, 0, e.len, y0, T, end ? BROWN : PALE, { w: 2.6, h: F, joint: 0x857361 }); const m = e.len / 2; e.quad(b, m - 1.3, m + 1.3, y0 + 5.6, T - 1, .05, PANE, GLASS); for (let f = 1; f < n; f++) fin(f % 2 ? b : d, e, m - 1.3, m + 1.3, y0 + 4.6 + f * F - .3, y0 + 4.6 + f * F + .6, .05, .16, CREAM); fin(d, e, m - .05, m + .05, y0 + 5.6, T - 1, .05, .15, FRAME); for (const s of [0, e.len - 1.1]) fin(b, e, s, s + 1.1, y0, T, 0, .25, CREAM); return; }
    if (!front) bands(L, e, { y0, floors: 1, h: 4.6, low: y0, bay: 5, band: 1.2, wall: CREAM, pier: BROWN, pierW: .8, out: .2, glass: PANE, frame: FRAME, mull: 2 });
    else e.quad(b, 0, e.len, y0, y0 + 4.6, 0, CREAM);
    bands(L, e, { y0: y0 + 4.6, floors: n, h: F, low: y0 + 4.6, bay: 5.2, band: 1.6, wall: CREAM, pier: PALE, pierW: .8, out: .3, glass: PANE, frame: FRAME, mull: 2, lit: (c, f) => ((c * 7919 + f * 104729 + i * 1299709) % 997) % 8 === 0 });
    fin(b, e, 0, e.len, T - .4, T + .2, .1, .55, PALE);
  });
  parapet(b, tower, T, 1.2, PALE, GREEN);
  // Machine storey along the bend, cooling units on the arms.
  const pent = [[-15, 21.5], [-3.5, 16.8], [-1, 9.6], [11.4, 4], [15.6, 7.6], [15, 14.5], [-13.5, 26]];
  walls(pent, (e, i) => { panels(L, e, 0, e.len, T, T + 4.2, PALE, { w: 2.8, h: 1.4, joint: 0xa8a294 }); if (e.len > 9) for (let s = 2; s < e.len - 3; s += 5) { e.quad(b, s, s + 2.6, T + 1.2, T + 3, .04, 0x6f7678); for (let k = 1; k < 5; k++) fin(d, e, s, s + 2.6, T + 1.2 + k * .36, T + 1.26 + k * .36, .04, .1, 0x9a9f9f); } }); parapet(b, pent, T + 4.2, .6, PALE, 0x8c9a90);
  plant(L, -27, 47, T, 4, 6, 1.8); plant(L, 40, 23.5, T, 6, 4, 1.8); plant(L, 30, 18.5, T, 4, 3, 1.5); plant(L, 4, 8.5, T + 4.2, 6, 4, 1.6);
  { const e = edge([47, 34], [16, 22], 1), s = 4.2, y = T - 3.4; for (const [x0, x1, u, v, c] of [[s, s + 5.4, 0, 2.7, 0x3a6a84], [s + 2.3, s + 3.1, .35, 2.35, 0xdedbd2], [s + 1.5, s + 3.9, .95, 1.75, 0xdedbd2]]) { const o = c === 0x3a6a84 ? .5 : .56; e.bar(b, x0, x1, y + u, y + v, .3, o, c); } }
  // Front hall in the bend: three storeys, stepped glass front that follows a shallow curve.
  const H = y0 + 3 * 4.2, hall = [[-12, 34], [16, 23], [32, 29.5], [33.5, 35], [27, 38.5], [19.5, 41], [12, 45], [4, 47.5], [-4, 51.5], [-14.5, 52.5], [-16.5, 47]];
  walls(hall, (e, i) => { if (i === 0 || i === 1 || i > 9) { e.quad(b, 0, e.len, 4, H, 0, CREAM); return; } e.quad(b, 0, e.len, low, y0, .08, STONE);
    curtain(L, e, 0, e.len, y0, H - 1.4, { step: 1.9, rows: 6, depth: .12, glass: 0x5d7f8c, frame: FRAME, major: 2, lit: (c, r) => r === 0 && (c + i) % 3 === 1 || r === 3 && (c * 3 + i) % 5 === 0, glow: 0xd9caa6 }); for (const y of [4.3, 8.5]) fin(b, e, 0, e.len, y0 + y - .35, y0 + y + .35, -.12, .25, PALE); fin(b, e, 0, e.len, H - 1.4, H, -.12, .9, PALE); });
  parapet(b, hall, H, .8, PALE, GREEN); { const e = edge([-11, 38.4], [15.5, 28], -1); e.bar(b, 0, e.len, H, H + 1.4, 0, 1.4, 0xb7c0ba); for (let k = 1; k < 12; k++) e.bar(d, e.len * k / 12 - .05, e.len * k / 12 + .05, H + 1.4, H + 1.46, 0, 1.4, 0x7f8a86); }
  // Drop-off: apron, lattice canopy on round posts, glazed doors.
  const A = [-1.5, 53.5], B = [22.5, 43.5], u = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...u); u[0] /= l; u[1] /= l; const v = [-u[1], u[0]], P = (s, t, y) => [A[0] + u[0] * s + v[0] * t, y, A[1] + u[1] * s + v[1] * t];
  for (const t of [0, 7.5]) addStrut(b, P(-1, t, 5.1), P(l + 1, t, 5.1), .28, PALE); for (const s of [-1, l + 1]) addStrut(b, P(s, 0, 5.1), P(s, 7.5, 5.1), .28, PALE);
  for (let k = -4; k <= 16; k++) for (const q of [-1, 1]) { const s = k * 1.9 - (q < 0 ? 0 : 0), a = [s, 0], c = [s + q * 7.5, 7.5], f = lim => { const t = (lim - a[0]) / (c[0] - a[0]); return [lim, 7.5 * t]; }; let m = a, w = c; for (const lim of [-1, l + 1]) if ((m[0] - lim) * (w[0] - lim) < 0) { if (lim < 0 ? m[0] < lim : m[0] > lim) m = f(lim); else w = f(lim); } if (m[0] < -1.01 || m[0] > l + 1.01 || w[0] < -1.01 || w[0] > l + 1.01) continue; addStrut(b, P(...m, 5.15), P(...w, 5.15), .1, PALE); }
  b.pushQuad(GLASS, P(-1, 0, 5.06), P(l + 1, 0, 5.06), P(l + 1, 7.5, 5.06), P(-1, 7.5, 5.06), 0x9fb4be, [0, 1, 0]);
  for (let k = 0; k < 5; k++) { const p = P(1 + k * (l - 2) / 4, 6.8, 0); tube(b, [[p[0], -2, p[2]], [p[0], 5, p[2]]], .24, PALE, { sides: 8 }); if (k < 4) lamp(L, P(4 + k * 6, 3.6, 0)[0], 4.85, P(4 + k * 6, 3.6, 0)[2], .9, .08, .3); }
  slab(b, [P(-3, -6, 0), P(l + 3, -4, 0), P(l + 3, 8.6, 0), P(-3, 8.6, 0)].map(p => [p[0], p[2]]), .16, 0xaaa69b); for (let k = 0; k < 14; k++) { const p = [P(k * 1.95, 7.9, .175), P(k * 1.95 + 1.2, 7.9, .175), P(k * 1.95 + 1.2, 8.3, .175), P(k * 1.95, 8.3, .175)]; d.pushQuad(0, ...p, 0xb59a50, [0, 1, 0]); }
  // Covered way at the east arm and the emergency canopy.
  addBox(b, 47, 60, 3.6, 4, 23.6, 25.4, PALE, 0, { bottom: true }); for (const x of [51, 55.5, 59.6]) for (const z of [23.8, 25.2]) addBox(b, x - .1, x + .1, -2, 3.6, z - .1, z + .1, FRAME); addBox(b, 38, 46, 4.2, 4.8, 34, 39, PALE, 0, { bottom: true }); addBox(b, 38, 46, 4.3, 4.7, 39, 39.08, 0xa3473d); for (const x of [38.4, 45.6]) addBox(b, x - .2, x + .2, -2, 4.2, 38.3, 38.7, CREAM); addBox(b, 39.5, 44.5, .4, 3.2, 33.2, 33.3, 0xd8ccb0, GLOW);
  // Older blocks to the north.
  const old = (ring, floors, roof, wall, seed) => block(L, ring, { y0: .2, floors, h: 3.7, low, par: .8, wall, roof, bay: 4.6, band: 1.5, pierW: .9, mull: 1, glass: PANE, frame: FRAME, seed, base: STONE });
  const h1 = old([[-20, -31], [-5, -35.5], [3.6, -13], [-10, -6.6]], 4, GREEN, CREAM, 1), h2 = old([[-3, -41.5], [10, -46], [22.5, -13], [12, -7], [6.5, -12]], 4, GREEN, PALE, 3); old([[20, -24.5], [44, -33], [55.5, -5], [35, 4]], 3, 0xb5b7b6, PALE, 5);
  block(L, [[-10, -6.6], [4, -12.4], [9.5, 1.2], [-3.4, 7]], { y0: .2, floors: 3, h: 3.7, low, par: .6, wall: CREAM, roof: 0x7f9488, bay: 4.6, band: 1.5, pierW: .9, mull: 1, glass: PANE, seed: 7, base: STONE, skip: [0, 2] });
  addBox(b, -13, -8, h1, h1 + 2.8, -27, -21, CREAM); plant(L, 8, -36, h2, 5, 4, 1.8); plant(L, 12, -23, h2, 4, 5, 1.6); plant(L, -7, -16, h1, 3.5, 5, 1.6); addBox(b, -7, -3, h2 - 1, h2 + 2.4, -40, -36, 0xb9b3a4);
}
