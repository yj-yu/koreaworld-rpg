// Expressway rest areas of Chungcheong. Outlines and headings come from the mapped buildings, form and materials from the public
// sources in each note.
// Run: node scripts/regional-landmarks/chungcheong/rest-areas.mjs [id ...]
import { createHeritageBuilder, latLonToXZ, addMatbaeRoof, addKoreanPine, addZelkovaTree } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, flat, prism, parapet, wallFrame, pane, rib, windows, tube, sheet, lathe, letters, stairs, toWorld, groundAt, finishSite } from '../../lib/modern-kit.mjs';

const only = process.argv.slice(2), sites = {};
const { min, max, abs, sin, cos, PI, round, sqrt } = Math;
const builder = (seed, o = {}) => createHeritageBuilder({ seed, emissive: [.72, .6, .38], waterOpts: { rough: .16, metal: .35 }, ...o });
const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: y0 > .5, ...o });
// Ground heights at local points, relative to the anchor.
const ground = (lat, lon, ry, pts, town) => {
  const [X, Z] = latLonToXZ(lat, lon), H = groundAt([[0, 0], ...pts].map(p => { const [a, c] = toWorld(...p, ry); return [X + a, Z + c]; }), town);
  return H.slice(1).map(h => h - H[0]);
};
const front = (x0, x1, z) => wallFrame([x1, z], [x0, z]), back = (x0, x1, z) => wallFrame([x0, z], [x1, z]);
// Paving that starts level at a wall (y0 at z0) and meets the ground at z1.
const apron = (b, at, x0, x1, z0, z1, y0, hex, n = 6) => {
  const g = at(Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z1]));
  sheet(b, (u, v) => { const i = min(n - 1, Math.floor(u * n)), t = u * n - i; return [x0 + (x1 - x0) * u, y0 + ((g[i] * (1 - t) + g[i + 1] * t) + .06 - y0) * v, z0 + (z1 - z0) * v]; }, n, 2, hex);
};
const parasol = (b, x, y, z, hex) => {
  tube(b, [[x, y, z], [x, y + 2.6, z]], .04, '#d8d8d2', { sides: 4 }); lathe(b, x, z, [[1.55, y + 2.1], [.02, y + 2.75]], hex, { sides: 8, smooth: false }); lathe(b, x, z, [[.02, y + 2.7], [1.5, y + 2.08]], hex, { sides: 8, smooth: false });
  lathe(b, x, z, [[.55, y + .7], [.55, y + .76], [.02, y + .76]], '#8f6a48', { sides: 8 });
  for (const s of [-1, 1]) { box(b, x + s * 1.05 - .22, x + s * 1.05 + .22, y + .02, y + .45, z - .55, z + .55, '#7d5b3e'); }
};

// Geumgang: two storeys of timber and full-height glass between the car park and the river, with decks stepping down to the bank.
sites['rest-geumgang'] = async () => {
  const b = builder(61), lat = 36.278977, lon = 127.67211, ry = -2.998, at = pts => ground(lat, lon, ry, pts, false);
  const wood = '#96724f', wood2 = '#7d5d42', pale = '#ae8a64', dark = '#4b4a48', stone = '#a8a196', white = '#d9d8d1', glass = '#5e7276', roofHex = '#6c7173';
  const F = 2.5, F2 = F + 4.7, X0 = -29.6, X1 = 29.6, Z0 = -9.4, Z1 = 11.2, roof = () => F + 10.3;
  // Base and core. The river side shows a stone storey below the hall.
  box(b, X0, X1, -5, F, Z0, Z1, stone); prism(b, rect(X0, X1, Z0, Z1), F, roof() - .3, '#77736b');
  { const f = back(X0, X1, Z0); for (let y = -1; y < F - .6; y += .7) pane(b, f, 0, f.L, y, y + .06, .03, '#8b857a'); }
  // River front: glass from floor to roof, timber mullions, a timber floor band.
  { const f = back(X0, X1, Z0), n = 24, w = f.L / n;
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u, u + w, F + .1, F2 - .35, .06, glass, b.rng() < .55 ? LIT : GLASS); pane(b, f, u, u + w, F2 + .1, roof(Z0) - .8, .06, i % 5 === 2 ? '#5f7a82' : glass, b.rng() < .45 ? LIT : GLASS); }
    for (let i = 0; i <= n; i++) rib(b, f, i * w - .09, i * w + .09, F, roof(Z0) - .4, 0, .34, i % 4 ? wood : wood2, { under: false });
    rib(b, f, 0, f.L, F2 - .4, F2 + .12, 0, .42, pale, { ends: false }); rib(b, f, 0, f.L, F + 2.5, F + 2.6, 0, .16, wood2, { ends: false }); }
  // Balcony of the upper restaurant under the eave.
  box(b, X0 + 7, X1 - 7, F2 - .35, F2, Z0 - 1.7, Z0, pale, { bottom: true });
  { const z = Z0 - 1.65; for (const h of [.45, .75, 1.05]) box(b, X0 + 7, X1 - 7, F2 + h - .04, F2 + h + .03, z - .03, z + .03, wood2, { bottom: true }); for (let x = X0 + 7; x <= X1 - 6.9; x += 2.18) box(b, x - .05, x + .05, F2, F2 + 1.05, z - .05, z + .05, wood2); }
  // Raking glulam columns carry the eave over the deck.
  for (let i = 0; i <= 9; i++) { const x = X0 + 1.2 + i * (X1 - X0 - 2.4) / 9; tube(b, [[x, F, Z0 - 2], [x, roof() - .35, Z0 - 2]], .2, wood2, { sides: 6 }); tube(b, [[x, F2 + 2.2, Z0 - 2], [x, roof(Z0) - .45, Z0 - .2]], .11, wood, { sides: 5 }); }
  // Roof as seen from above, 61 x 23.6 m: a flat brown deck in a pale rim, the river third rising to a ridge, a grey cross strip, a sunk
  // plant yard with one pale box.
  { const R = roof(), xa = -30.6, xb = 30.6, za = -11.8, zb = 11.8, zr = -3, tan = '#8d8773', rim = '#a3a49b', grey = '#8a9190';
    box(b, xa, xb, R - .4, R + .3, za, zb, wood2, { bottom: true, roofHex: tan });
    prism(b, rect(xa + 1.5, xb - 1.5, za + .5, zr), R + .2, (x, z) => R + .35 + (z - za - .5) / (zr - za - .5) * 1.3, rim, { roofHex: '#968c75' });
    for (const [x0, x1, z0, z1, y] of [[xa, xa + 1.5, za, zb, .75], [xb - 1.5, xb, za, zb, .75], [xa + 1.5, xb - 1.5, zb - .5, zb, .75], [xa + 1.5, xb - 1.5, za, za + .5, .4], [xa + 1.5, xb - 1.5, zr, zr + .5, 1.75], [21.5, 22, -2.5, 11.3, 1.1]]) box(b, x0, x1, R + .2, R + y, z0, z1, rim);
    box(b, -15, -9, R + .2, R + .7, -2.5, 11.3, grey); for (let k = 0; k < 5; k++) box(b, -14.6 + k * 1.2, -14.4 + k * 1.2, R + .7, R + .8, -2.5, 11.3, '#a5abaa');
    box(b, 7, 19.4, R + .2, R + 2.7, -.2, 5.4, '#9ea09c', { roofHex: '#c3c4c0' });
    for (const [x, z, w, d, k] of [[18, 8.4, 3, 2, 1.5], [12.5, 8.6, 3.4, 1.8, 1.7], [8.5, 8.4, 2, 2, 1.2], [1, 8.6, 3.6, 2, 1.5], [-3.5, 8.2, 2, 2.4, 1.6], [-6.8, 6.5, 1.6, 5, 1.1], [-1, 3.4, 3, 2, 1.2]]) { box(b, x - w / 2, x + w / 2, R + .2, R + .2 + k, z - d / 2, z + d / 2, '#8e9394'); for (let q = 0; q < 3; q++) pane(b, front(x - w / 2, x + w / 2, z + d / 2), .2, w - .2, R + .5 + q * .28, R + .6 + q * .28, .03, dark); }
    for (let i = 0; i <= 28; i++) { const x = X0 + i * (X1 - X0) / 28; b.pushQuad(WALL, [x - .07, R - .45, za + .1], [x + .07, R - .45, za + .1], [x + .07, R - .45, Z0], [x - .07, R - .45, Z0], pale); } }
  // Side walls: weathered boards with two tall windows.
  for (const [p, q] of [[[X1, Z0], [X1, Z1]], [[X0, Z1], [X0, Z0]]]) { const f = wallFrame(p, q); pane(b, f, 0, f.L, F, F + 9.7, .03, wood); for (let y = F + .4; y < F + 9.6; y += .55) pane(b, f, 0, f.L, y, y + .05, .05, wood2); for (const u of [3.5, 14]) { pane(b, f, u, u + 5.4, F + .5, F + 3.9, .08, glass, GLASS); pane(b, f, u, u + 5.4, F2 + .5, F2 + 3.6, .08, glass, LIT); for (const k of [0, 1.8, 3.6, 5.4]) rib(b, f, u + k - .07, u + k + .07, F + .4, F2 + 3.7, 0, .2, wood2, { under: false }); } }
  // Car park front: glazed shops below, timber louvres over ribbon windows above, a white entrance frame in the middle.
  { const f = front(X0, X1, Z1), n = 18, w = f.L / n;
    for (let i = 0; i < n; i++) { const u = i * w; pane(b, f, u, u + w, F + .15, F + 3.1, .06, i % 3 ? glass : '#c9b487', i % 3 ? GLASS : LIT); rib(b, f, u - .08, u + .08, F, F + 3.2, 0, .22, dark, { under: false }); }
    pane(b, f, 0, f.L, F + 3.1, F2 + .5, .08, wood); pane(b, f, 0, f.L, F2 + .5, F + 8.2, .05, glass, GLASS); for (let i = 0; i < 7; i++) pane(b, f, 2 + i * 8, 5.4 + i * 8, F2 + .6, F + 8.1, .07, '#8a8468', LIT);
    pane(b, f, 0, f.L, F + 8.2, F + 9.9, .08, wood);
    for (let u = .3; u < f.L; u += .82) if (u < 21 || u > 36.4) rib(b, f, u, u + .16, F2 + .1, F + 9.7, .35, .62, b.rng() < .3 ? pale : wood, { under: true });
    for (const y of [F2 + .1, F + 9.5]) rib(b, f, 0, f.L, y, y + .16, .1, .38, wood2, { ends: false }); }
  // Canopy over the snack stalls and the entrance hall.
  for (const [a, c] of [[X0, -8.2], [8.2, X1]]) { box(b, a, c, F + 3.25, F + 3.6, Z1, Z1 + 4, wood2, { bottom: true, roofHex: '#7d8183' }); for (let x = a + 1; x < c; x += 4.6) box(b, x - .11, x + .11, -4, F + 3.25, Z1 + 3.5, Z1 + 3.72, wood); pane(b, front(a, c, Z1 + 4), .2, c - a - .2, F + 3.3, F + 3.55, .02, '#d8c9a0', LIT); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = s * (10.8 + i * 4.1); box(b, x - 1.7, x + 1.7, F, F + 1.05, Z1 + .3, Z1 + 1.3, ['#c7bda8', '#a9583f', '#c39a4a', '#66785c', '#8b7a68'][i]); pane(b, front(x - 1.7, x + 1.7, Z1 + .3), 0, 3.4, F + 2.55, F + 3.1, .05, ['#d8c8a2', '#d99a72', '#e2c98b', '#b9c7a4', '#d8cfc0'][i], LIT); }
  { box(b, -7.6, 7.6, F, F + 8.6, Z1, Z1 + 2.6, glass, { bucket: GLASS, top: false }); flat(b, rect(-8, 8, Z1, Z1 + 3.4), F + 8.6, white, { up: false });
    box(b, -8, 8, F + 8.6, F + 9.2, Z1, Z1 + 3.4, white); for (const x of [-8, 7.4]) box(b, x, x + .6, -4, F + 8.6, Z1, Z1 + 3.4, white);
    const f = front(-7.4, 7.4, Z1 + 2.6); for (let i = 0; i <= 8; i++) rib(b, f, i * 1.85 - .06, i * 1.85 + .06, F, F + 8.6, 0, .16, dark, { under: false }); for (const y of [F + 2.9, F + 5.2]) rib(b, f, 0, f.L, y, y + .14, 0, .18, dark, { ends: false });
    pane(b, f, 3.7, 11.1, F + .1, F + 2.8, .08, '#e0cfa2', LIT); for (const u of [5.55, 7.4, 9.25]) rib(b, f, u - .05, u + .05, F, F + 2.9, 0, .15, dark);
    box(b, -7.2, 7.2, F + 5.5, F + 8.2, Z1 + 2.75, Z1 + 3.05, wood2, { bottom: true }); letters(b, '금강휴게소', { y: F + 5.95, z: Z1 + 3.05, h: 1.85, bucket: LIT, hex: '#f0ece0', depth: .2 }); }
  apron(b, at, X0, X1, Z1, 15.9, F, '#a59f94', 8);
  // Upper deck level with the hall, railing hung with love locks, parasol tables.
  const D0 = -16.8;
  box(b, X0, X1, F - .4, F, D0, Z0, '#9d9080', { bottom: true }); for (let z = D0 + .5; z < Z0; z += .75) box(b, X0, X1, F, F + .012, z, z + .05, '#7b7064', { bottom: false });
  for (let i = 0; i <= 11; i++) { const x = X0 + .4 + i * (X1 - X0 - .8) / 11; box(b, x - .2, x + .2, -5, F - .4, D0 + .1, D0 + .5, stone); }
  const rail = (x0, x1, z0, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = max(1, round(L / 1.9)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; box(b, x - .05, x + .05, y, y + 1.1, z - .05, z + .05, wood2); } for (const h of [.4, .72, 1.08]) tube(b, [[x0, y + h, z0], [x1, y + h, z1]], h > 1 ? .06 : .03, h > 1 ? pale : '#8d8f8e', { sides: 4 }); };
  rail(X0, 17.5, D0, D0, F); rail(22.5, X1, D0, D0, F); for (const x of [X0, X1]) rail(x, x, D0, Z0, F);
  for (let i = 0; i < 90; i++) { const x = -15 + b.rng() * 18, y = F + .35 + b.rng() * .65; pane(b, back(x, x + .11, D0 - .05), 0, .11, y, y + .14, .03, ['#b84d42', '#c9a13f', '#4d7295', '#b7b9ba', '#c06f8c', '#5d8a5f'][i % 6]); }
  // Two rows of white parasols, as in the imagery
  for (let i = 0; i < 11; i++) parasol(b, -20.5 + i * 3.1, F, -12.9, '#e4e3dc'); for (let i = 0; i < 14; i++) parasol(b, -21.5 + i * 3.1, F, -15.4, '#e4e3dc');
  // Lower deck by the riverside lane, stair between the two, and the swing for couples.
  const L0 = .3; box(b, -20, X1, -5, L0, -20.7, D0, '#998c7c'); for (let z = -20.2; z < D0; z += .75) box(b, -20, X1, L0, L0 + .012, z, z + .05, '#7b7064', { bottom: false }); for (let i = 0; i < 9; i++) { const x = -17.5 + i * 4.1; if (x > 14) break; lathe(b, x, -19.7, [[.17, L0], [.16, L0 + 2.9], [0, L0 + 2.92]], ['#9b8a6d', '#8c7c62'][i % 2], { sides: 8 }); } // row of free standing timber posts stairsBack(b, 17.6, 22.4, D0, L0, F, '#8a857b');
  rail(-20, 17.4, -20.6, -20.6, L0); { const x = -8, z = -18.7, y = L0; for (const s of [-1, 1]) { tube(b, [[x + s * 1.7, y, z - 1], [x + s * 1.5, y + 2.7, z]], .08, white, { sides: 5 }); tube(b, [[x + s * 1.7, y, z + 1], [x + s * 1.5, y + 2.7, z]], .08, white, { sides: 5 }); tube(b, [[x + s * .8, y + 2.7, z], [x + s * .8, y + .6, z]], .025, dark, { sides: 3 }); }
    tube(b, [[x - 1.7, y + 2.7, z], [x + 1.7, y + 2.7, z]], .08, white, { sides: 5 }); box(b, x - .9, x + .9, y + .5, y + .58, z - .28, z + .28, '#b3493a', { bottom: true }); box(b, x - .9, x + .9, y + .58, y + 1.15, z + .24, z + .3, '#b3493a', { bottom: true });
    tube(b, Array.from({ length: 17 }, (_, i) => { const t = i / 16 * 2 * PI; return [x + .062 * 16 * sin(t) ** 3, y + 3.7 + .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)), z]; }), .07, '#b3493a', { sides: 5 }); }
  for (const x of [2, 7, 12]) parasol(b, x, L0, -18.7, '#e4e3dc');
  // Low wings on both sides: a long flat link roof on the car park side and a wider block towards the river.
  const wing = (x0, x1, z0, z1, y, H, sign) => { box(b, x0, x1, -4, y + H, z0, z1, '#b8b1a4', { top: false }); box(b, x0 - .4, x1 + .4, y + H, y + H + .5, z0 - .4, z1 + .9, wood2, { bottom: true, roofHex: '#858681' });
    const f = front(x0, x1, z1), m = f.L / 2; pane(b, f, 0, f.L, y + 3, y + H, .05, wood); for (let u = .4; u < f.L - .3; u += 1.1) if (abs(u - m) > 3.6) rib(b, f, u, u + .2, y + .2, y + H - .1, .02, .24, b.rng() < .35 ? pale : wood);
    pane(b, f, m - 3.2, m + 3.2, y, y + 2.9, .08, '#d6c79f', LIT); rib(b, f, m - .2, m + .2, y, y + 2.9, 0, .2, dark); if (sign) letters(b, sign, { x: (x0 + x1) / 2, y: y + 3.1, z: z1 + .06, h: .75, bucket: LIT, hex: '#f0ece0', depth: .12 }); };
  const block = (x0, x1, z0, z1, y, H, top, pads) => { box(b, x0, x1, -4, y + H, z0, z1, '#b8b1a4', { roofHex: '#7f8078' }); parapet(b, rect(x0, x1, z0, z1), y + H, .6, '#a5a69d'); windows(b, [x0, z0], [x1, z0], { y0: y, floors: 1, fh: H, bay: 2.8, sill: .9, glass, frame: dark });
    box(b, x0 + 1, x1 - 1, y + H - .9, y + H - .7, z0 - 2.6, z0, '#9da5a3', { bottom: true }); for (const [u, v, p, q, k] of pads) box(b, u, v, y + H, y + H + k, p, q, top); };
  const E = [-81.6, X0, -1.9, 2.4], W = [X1, 91.6, 1.9, 8];
  wing(...E, F, 4.2, '화장실'); block(-78, -44, -12, E[2], F, 4.6, '#6d726f', [[-75, -58, -6.4, -3, .7], [-55, -47, -6, -3.4, .4]]);
  wing(...W, 1.6, 4.2); block(60, 91.5, -8.6, W[2], 1.6, 4.6, '#c9cecb', [[62, 74.5, -8, -2.6, .9], [79.5, 91, -8, -2.6, .9], [62, 90, -.9, .4, .5]]);
  // blue awning and a white tent between the main building and the west wing
  box(b, 34.5, 50, 4.6, 4.75, -4, 1.4, '#5a6796', { bottom: true }); for (const x of [35, 42, 49.5]) box(b, x - .06, x + .06, -3, 4.6, -3.8, -3.68, dark);
  prism(b, rect(40.4, 45.6, -14.4, -6.2), 3, (x, z) => 4.4 - abs(x - 43) * .5, '#deded8', { bottom: true }); for (const x of [40.6, 45.4]) for (const z of [-14.2, -6.4]) box(b, x - .05, x + .05, -4, 3, z - .05, z + .05, white);
  apron(b, at, E[0], E[1], E[3], 12, F, '#a59f94', 5); apron(b, at, W[0], W[1], W[3], 14, 1.6, '#a59f94', 5);
  { const T = [[-38, -8], [-85, -7], [56, -4], [97, -4], [95, 3]], Y = at(T); T.forEach(([x, z], k) => (k % 2 ? addKoreanPine : addZelkovaTree)(b, { x, z, y: Y[k], scale: .85 + k % 3 * .1, seed: k + 5, detail: 'low' })); }
  await finishSite(b, { id: 'rest-geumgang', name: '금강휴게소', en: 'Geumgang Rest Area', gu: '충북 옥천군', enGu: 'Okcheon, Chungbuk', lat, lon, ry, town: false,
    footprint: [[-82, -12.4], [-31, -12.4], [-30.4, -20.7], [30.4, -20.7], [31, -14.6], [60, -14.6], [60, -11.4], [92, -11.4], [92, 9], [30.6, 15.4], [-30.6, 15.4], [-82, 4]],
    coll: [[X0, X1, Z0, Z1, F + 10.5], [E[0], E[1], E[2], E[3], F + 4.7], [-78, -44, -12, E[2], F + 5.2], [W[0], W[1], W[2], W[3], 6.3], [60, 91.5, -8.6, W[2], 6.8]],
    notes: 'One rest area for both directions, reopened on 26 December 2003 as a two storey building in place of the long single storey one of 1971 (https://namu.wiki/w/%EA%B8%88%EA%B0%95%ED%9C%B4%EA%B2%8C%EC%86%8C). Mainly New Zealand timber and floor to ceiling glass, outdoor deck over the river, restaurant upstairs (https://weekly.khan.co.kr/article/10541). It faces the river with the car park behind, rear terrace with a swing for couples, a railing with love locks and stairs down to the bank (https://m.ekn.kr/view.php?key=452775). Position, heading, the 61 x 24 m roof with its rim, ridge, cross strip and plant yard, both low wings, the parasol rows, the blue awning and the white tent compared with satellite imagery. Heights, facades, bay rhythm, columns, louvres, entrance frame, signs, stall fronts, deck levels, colours of the walls and the use of the wings are estimates. No imagery, brands or logos. River deck compared with a public photograph (https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=563aa891-a14b-4895-8b8f-9baff7294bea): weathered grey boards, a row of free standing round timber posts and a rail of timber posts with thin steel lines.' });
};
for (const [id, make] of Object.entries(sites)) if (!only.length || only.includes(id)) await make();
