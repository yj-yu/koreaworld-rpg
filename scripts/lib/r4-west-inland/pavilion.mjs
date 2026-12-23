// Raised pavilions of three by two bays: Geoyeonjeong, Nongwoljeong (Hamyang) and Hambyeongnu (Hapcheon).
// Local frame: x along the front, z toward the front (the river side), y up.
import { addBox, addPolyFrustum, addStrut, ribbon, tube, mulberry32, GLOW } from '../leveled-kit.mjs';
import { place, strip, outEdges, masonry, tone } from './timber.mjs';
import { pavilion } from '../r8-inland/pavilion.mjs';

// Paint read off tourism photographs of each place (korean.visitkorea.or.kr, viewed only).
const PAINT_NONG = { post: 0x9c2f2b, low: 0xa9302b, frame: 0x9c2f2b, beam: 0x3c7262, fill: 0x8a5347, block: 0x47648f, plate: 0x7c2f2a, spot: [0xb9603c, 0x3b4f86, 0xc9b98a], soffit: 0x2f6f5c, rafter: 0x3a7a67, tip: 0xc0643f, eave: 0x7c2f2a, gable: 0x7c2f2a, tile: 0x565a5c, rib: 0x7c8081, ridge: 0x44484a, tileEnd: 0x8b8e8d,
  rail: { sill: 0xa33430, panel: 0x3e58a4, bracket: 0xa33430, hand: 0x4d9470, hole: 0x24262c, h: .92, lean: .2 } };
const PAINT_GEO = { post: 0x5b2320, low: 0x5b2320, frame: 0x4e211e, beam: 0x57231f, fill: 0x4a2320, block: 0x63302a, plate: 0x4e211e, spot: null, soffit: 0x43241f, rafter: 0x5d2b25, tip: 0x6a3a30, eave: 0x4a2521, gable: 0x5b2320, tile: 0x57524d, rib: 0x78726b, ridge: 0x48443f, tileEnd: 0x7e7870, boardRim: 0x55251f,
  rail: { sill: 0x5a2521, panel: 0x5a2521, bracket: 0x642b26, hand: 0x642b26, hole: null, h: .72, lean: .1, gap: .95, fascia: .22 } };
const PAINT_HAM = { post: 0x79302a, low: 0x79302a, frame: 0x6c2d28, beam: 0x3f8577, fill: 0x4a8a79, block: 0x3c7f86, plate: 0x7a3a2f, spot: [0xbf6a45, 0x3f5f93, 0xcdbf93], soffit: 0x3a7a6c, rafter: 0x458b78, tip: 0xc9b98a, eave: 0x3f7f70, gable: 0x752d28, tile: 0x5f5d59, rib: 0x85827b, ridge: 0x6c6963, tileEnd: 0xa09c93, boardRim: 0x8f8a78,
  rail: { sill: 0x7c322c, panel: 0x74302a, bracket: 0x86402f, hand: 0x946055, hole: null, h: .74, lean: .2, gap: .46, fascia: .22 } };

/** Weathered granite block with flat facets. `flat` is the share of the top that is level. */
export function rock(b, x, z, y, rx, rz, h, seed, { hex = 0xa7a196, flat = .5, n = 10, ry = 0 } = {}) {
  const rng = mulberry32(seed), c = Math.cos(ry), s = Math.sin(ry);
  const prof = [[1, 0], [1.02, .45], [.9, .82], [flat, 1]], j = Array.from({ length: n }, () => .74 + rng() * .46);
  const pt = (i, k) => { const q = i % n, a = q / n * Math.PI * 2 + (j[(q + 3) % n] - 1) * .5, m = prof[k][0] * j[q] * (k === 1 ? .96 + j[(q + 5) % n] * .06 : 1), u = Math.cos(a) * rx * m, w = Math.sin(a) * rz * m;
    return [x + u * c + w * s, y + h * prof[k][1] * (k === 3 ? 1 : .9 + j[(q + 2) % n] * .08), z - u * s + w * c]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { const [p, q, r, s] = [pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)], m = tone(hex, .62 + j[(i * 3 + k) % n] * .26 + k * .05); b.pushTri(0, p, q, r, m); b.pushTri(0, p, r, s, tone(m, .94)); }
    b.pushTri(0, [x, y + h * 1.01, z], pt(i + 1, 3), pt(i, 3), tone(hex, .98 + j[i] * .1));
  }
}

/** Craggy cliff strip facing +z from x0 to x1: faceted front, ragged top, plain back. */
function cliff(b, x0, x1, z, y0, tops, depth, seed, hex) {
  const rng = mulberry32(seed), n = tops.length - 1, m = 5, g = [];
  for (let i = 0; i <= n; i++) { const e = Math.min(i, n - i) ? 1 : .1; g.push(Array.from({ length: m + 1 }, (_, k) => [x0 + (x1 - x0) * i / n + (rng() - .5) * .5, y0 + (tops[i] - y0) * (k / m + (k && k < m ? (rng() - .5) * .1 : 0)), z - (k / m) ** 1.7 * depth * .6 * e - rng() * .75])); }
  const back = i => [x0 + (x1 - x0) * i / n, y0, z - depth];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) { const [p, q, r, s] = [g[i][k], g[i + 1][k], g[i + 1][k + 1], g[i][k + 1]], c = tone(hex, .8 + rng() * .26); if (rng() < .5) { b.pushTri(0, p, q, r, c); b.pushTri(0, p, r, s, tone(c, .92)); } else { b.pushTri(0, p, q, s, c); b.pushTri(0, q, r, s, tone(c, 1.06)); } }
    const t = [g[i][m], g[i + 1][m]], u = t.map((p, k) => [p[0], p[1] - .5, z - depth]), v = [back(i), back(i + 1)];
    b.pushQuad(0, t[0], t[1], u[1], u[0], tone(0x7f7d62, .9 + rng() * .2)); b.pushQuad(0, u[0], u[1], v[1], v[0], tone(hex, .75));
  }
  for (const i of [0, n]) for (let k = 0; k < m; k++) b.pushQuad(0, g[i][k], g[i][k + 1], [g[i][k + 1][0], g[i][k + 1][1] - .3, z - depth], [g[i][k][0], g[i][k][1] - (k ? .3 : 0), z - depth], tone(hex, .8));
}

/** Pine with a bent red trunk and flat crowns, common on these river rocks. */
export function pine(L, x, z, y, h, seed) {
  const rng = mulberry32(seed), lean = (rng() - .5) * 1.8, k = (rng() - .5) * 1.8;
  const at = t => [x + lean * t * t, y + h * t, z + k * Math.sin(t * 2.4)];
  tube(L.b, [0, .35, .7, .96].map(at), t => .2 * (1 - t * .7), 0x7a5540, { sides: 6 });
  for (let i = 0; i < 6; i++) {
    const t = .52 + i * .092, p = at(Math.min(1, t)), a = seed + i * 2.3, r = (1.05 - t) * h * .33 + .55, o = i === 5 ? 0 : r * .75, c = [p[0] + Math.cos(a) * o, p[1] + .1, p[2] + Math.sin(a) * o];
    addStrut(L.d, at(t - .05), c, .05, 0x6d4d3a);
    addPolyFrustum(L.b, { cx: c[0], cz: c[2], y0: c[1] - .2, y1: c[1] + .28, r0: r * .75, r1: r, sides: 7, hex: 0x3f5340, capTop: false, capBot: true });
    addPolyFrustum(L.b, { cx: c[0], cz: c[2], y0: c[1] + .28, y1: c[1] + .85, r0: r, r1: r * .3, sides: 7, hex: 0x4b6148 });
  }
}

/** Steep plank or stone steps at the rear gate, going down to y. */
export function rearSteps(L, x0, x1, z, F, y, hex, run = .3) {
  const n = Math.max(2, Math.round((F - y) / .24)), rng = mulberry32(3);
  for (let i = 0; i < n; i++) { const t = y + (F - y) * (i + 1) / (n + 1); addBox(L.b, x0 - rng() * .1, x1 + rng() * .1, y - .6, t, z - run * (n - i), z - run * (n - i - 1) + .02, tone(hex, .92 + rng() * .14)); }
}

// ---- Geoyeonjeong: on a boulder island in the Namgang, reached by an arched steel footbridge. ----
export const GEO = { x: 0, z: 0, ry: -2.223 };
export function geoyeonjeong(L) {
  const { b, d } = L;
  place(L, GEO, L => {
    const top = 1.5, dip = (x, z) => top - (z > 1 ? 1.15 : z > -.6 ? .5 : 0) - (x > 2 ? .35 : 0);
    // Island: overlapping boulders, the front lower than the back.
    const G = 0x9c978d;
    rock(b, .2, -3.1, -4.2, 6.2, 3.4, 5.7, 11, { hex: G, flat: .72, n: 13 }); rock(b, -.6, .2, -4.2, 5.6, 2.7, 5.2, 12, { hex: 0xa39e93, flat: .75, n: 12 });
    rock(b, .4, 3, -4.2, 6.1, 3, 4.55, 13, { hex: 0xaaa59a, flat: .72, n: 12 }); rock(b, 5.2, .2, -4.2, 2.8, 3.6, 4.75, 14, { hex: 0x97928a, flat: .6 });
    rock(b, -5.8, -2.4, -4.2, 3, 2.9, 5.5, 15, { hex: 0xa19c92, flat: .6 }); rock(b, -6.4, 2.6, -4.2, 2, 2.4, 3.8, 16, { hex: G, flat: .4 });
    for (const [x, z, a, c, h, s] of [[3.5, 6.3, 2.2, 1.5, 3.9, 21], [-2.2, 6.6, 2.6, 1.3, 3.6, 22], [7.9, 3.4, 1.8, 1.4, 3.5, 23], [8, -3, 1.6, 2, 3.8, 24], [-8.6, .4, 1.4, 1.8, 3.6, 25], [-10.2, 3.8, 1.5, 1, 3.1, 26], [10.6, .8, 1.3, 1, 3, 27], [3.5, -7, 1.9, 1.1, 3.8, 28], [-3.4, -7, 1.4, 1, 3.5, 29], [6.4, 8.6, 1.5, 1, 3, 30]]) rock(b, x, z, -4.2, a, c, h, s, { hex: tone(0xa49f94, .92 + s % 5 * .04), flat: .4, n: 8, ry: s });
    pavilion(L, { xs: [-3.4, -1.2, 1.2, 3.4], zs: [-2.2, 0, 2.2], F: 2.45, T: 4.7, foot: dip, pal: PAINT_GEO, floor: 0x878074, over: .7, eave: 1.75, rise: 2.6, lowR: .19, postR: .175, stone: .16, deep: 1.6, props: { stone: 1.05, hex: 0x552622 },
      room: { box: [-1.2, 1.2, -2.2, 0], sides: ['open', 'plank', 'plank', 'plank'], wood: 0x4f2622 }, gates: [[2, 5.85, 7.1]] });
    rearSteps(L, -2.9, -1.85, -2.9, 2.45, 1.3, 0xa9a59b, .3);
    // Hwarimgyo: arched steel footbridge to the road bank on the local -x side.
    const x0 = -6.6, x1 = -21, P = t => [x0 + (x1 - x0) * t, 1.35 + .7 * t + 1.1 * Math.sin(Math.PI * t), -3.1], S = 0x7e8a84, W = 0x7b5945, N = 9;
    const pts = Array.from({ length: N + 1 }, (_, i) => P(i / N)), sh = (p, z, y = 0) => [p[0], p[1] + y, p[2] + z];
    strip(b, pts.map(p => sh(p, 0, -.1)), 1.7, .1, 0x86503f); for (let i = 0; i < N; i++) b.pushQuad(0, sh(pts[i], -.85, -.1), sh(pts[i + 1], -.85, -.1), sh(pts[i + 1], .85, -.1), sh(pts[i], .85, -.1), 0x6e716c, [0, -1, 0]);
    for (const s of [-1, 1]) {
      strip(b, pts.map(p => sh(p, s * .88, -.38)), .1, .36, S); tube(b, pts.map(p => sh(p, s * .88, 1.08)), .06, W, { sides: 4 });
      for (const h of [.35, .7]) ribbon(d, pts.map(p => sh(p, s * .88, h)), .07, W);
      for (let i = 0; i <= N; i++) addStrut(b, sh(pts[i], s * .88), sh(pts[i], s * .88, 1.16), .06, W);
    }
    for (let i = 1; i < 32; i++) { const p = P(i / 32); d.pushQuad(0, [p[0] - .015, p[1] + .012, p[2] - .84], [p[0] - .015, p[1] + .012, p[2] + .84], [p[0] + .015, p[1] + .012, p[2] + .84], [p[0] + .015, p[1] + .012, p[2] - .84], 0x5e372c); }
    addBox(b, -21.9, -20.4, -3, 2, -4.3, -1.9, 0x99958b); rock(b, -6.6, -3.2, -3.5, 1.4, 1.5, 4.7, 41, { hex: G, flat: .7, n: 8 });
    pine(L, 5.8, -4.4, .8, 6.4, 5);
  });
}

// ---- Nongwoljeong: rebuilt 2015 on the bedrock at the foot of the hill, wide pale rock floor in front. ----
export const NONG = { x: 0, z: 0, ry: .5 };
export function nongwoljeong(L) {
  const { b } = L;
  place(L, NONG, L => {
    const W = 0xa9a69e, foot = (x, z) => z > 1 ? .15 : z > -1 ? .45 : .85;
    rock(b, 0, -3.3, -5, 7, 3.4, 5.9, 51, { hex: 0xa7a298, flat: .78, n: 13 }); rock(b, .3, .1, -5, 6.8, 2.9, 5.5, 52, { hex: W, flat: .78, n: 13 }); rock(b, -.2, 3.2, -5, 7.4, 3, 5.2, 53, { hex: 0xaba8a0, flat: .8, n: 13 });
    // The moon rock: broad worn slabs stepping down to the stream.
    for (const [x, z, a, c, h, s] of [[-5, 8.4, 7, 3.6, 4.4, 61], [6.5, 8.2, 6.4, 3.4, 4.2, 62], [0, 13, 8.4, 3.7, 3.55, 63], [-11, 13.6, 4.8, 3.6, 3.3, 64], [11.6, 13.4, 4.6, 3.4, 3.2, 65], [4, 18, 6.6, 2.8, 2.7, 66], [-7, 18.4, 5.4, 2.6, 2.6, 67]]) rock(b, x, z, -5, a, c, h, s, { hex: tone(W, .97 + s % 4 * .025), flat: .86, n: 11 });
    // Water-worn grooves and scattered boulders.
    for (const [x, z, a, c, h, s] of [[9.4, 3.4, 1.5, 1.1, 1.5, 71], [-9.3, 2.2, 1.7, 1.3, 2, 72], [-8.6, -4.6, 1.6, 1.8, 2.6, 73], [8.8, -3.8, 1.8, 1.4, 2.3, 74], [12.6, 8, .9, .8, 1.2, 75], [-13, 8.6, 1.2, .9, 1.4, 76]]) rock(b, x, z, -1, a, c, h, s, { hex: 0xa19c91, flat: .55, n: 9, ry: s });
    pavilion(L, { xs: [-4, -1.4, 1.4, 4], zs: [-2.6, 0, 2.6], F: 2.75, T: 5.05, foot, pal: PAINT_NONG, floor: 0x8d7a62, over: .85, eave: 2.25, rise: 2.95, lowR: .31, postR: .17, stone: 0, boards: true, props: { stone: 1.15, hex: 0xa8504a },
      room: { box: [-1.4, 1.4, -2.6, 0], sides: ['door', 'door', 'plank', 'door'], wood: 0x6d2f29 }, gates: [[2, 6.85, 8.35]], roof: { g: .6, lift: .95 } });
    rearSteps(L, -3.4, -2.1, -3.45, 2.75, .85, 0xaaa59b, .32);
    // Ondol flue under the room, plastered stone.
    addBox(b, -1.15, 1.15, .3, 2.1, -2.4, -.2, 0x9d9484);
    pine(L, 8.4, -6, .4, 9.5, 5); pine(L, -10.6, -2, -.4, 8, 14); pine(L, 11, -2.5, -.4, 8.4, 17);
  });
}

// ---- Hambyeongnu: painted pavilion on a riverside wall under the cliff; rain from the eaves falls in the Hwanggang. ----
export const HAM = { x: 0, z: 0, ry: .235 };
export function hambyeongnu(L) {
  const { b, d } = L;
  place(L, HAM, L => {
    const g = 0, F = 1.45;
    // River wall of coursed stone, terrace behind it.
    outEdges(-7.4, 7.4, -5.2, 3.6).forEach((e, i) => { if (i === 2) return; masonry(b, e, { y0: -4.2, y1: g - .02, course: .7, len: 1.4, hex: 0x9a958a, seed: 7 + i }); e.quad(b, 0, e.len, -9, -4.2, 0, 0x857f75); e.bar(b, -.05, e.len + .05, g - .02, g + .16, -.45, .08, 0xaca79c); });
    addBox(b, -7.3, 7.3, -1, g + .04, -5.2, 3.3, 0xa39b88);
    pavilion(L, { xs: [-3.9, -1.35, 1.35, 3.9], zs: [-2.2, 0, 2.2], F, T: 3.95, foot: () => g + .04, pal: PAINT_HAM, floor: 0x9a9284, over: .75, eave: 1.75, rise: 2.5, lowR: .22, postR: .185, stone: .17, gates: [[2, 3.95, 5.35]], roof: { gap: .36, ribW: .1 } });
    rearSteps(L, -.65, .65, -2.9, F, g, 0xa8a398, .26);
    // Low brown timber rail on the river edge, set outside the eaves posts.
    for (const s of [-1, 1]) { const y = g + .16; for (const h of [.3, .62]) ribbon(b, [[s * 7.1, y + h, 3.4], [s * 7.1, y + h, -4.4]], 0.07, 0x6b4a38); for (let i = 0; i < 5; i++) addBox(b, s * 7.1 - .03, s * 7.1 + .03, y, y + 0.68, -4.4 + i * 1.95 - .03, -4.4 + i * 1.95 + .03, 0x6b4a38); }
    for (const h of [.3, .62]) ribbon(b, [[-7.1, g + .16 + h, 3.4], [7.1, g + .16 + h, 3.4]], 0.07, 0x6b4a38); for (let i = 1; i < 8; i++) { const x = -7.1 + i * 1.775; addBox(b, x - .03, x + .03, g + .16, g + .84, 3.37, 3.43, 0x6b4a38); }
    // Foot of the cliff right behind the terrace.
    cliff(b, -4.4, 11.8, -5.2, -3, [1.2, 2.8, 3.6, 4.6, 5.3, 4.9, 5.4, 4.2, 3.4, 1.6], 2.9, 82, 0x8f887c);
    // Low lamps in the terrace that wash the timber at night.
    for (const x of [-5.6, 5.6]) for (const z of [-2.9, 2.5]) { addBox(b, x - .12, x + .12, g + .04, g + .18, z - .12, z + .12, 0x4d4f4e); addBox(b, x - .09, x + .09, g + .18, g + .22, z - .09, z + .09, 0xffe0a8, GLOW); }
    for (const x of [-2.6, 0, 2.6]) { addBox(b, x - .11, x + .11, 3.55, 3.82, -.11, .11, 0xffe0a8, GLOW, { bottom: true }); addBox(d, x - .012, x + .012, 3.82, 4.23, -.012, .012, 0x4b3b2e); }
  });
}
