// Jeongseon market: the arcaded lanes between the mapped shop rows, the entrance gate on the main road and the
// five day fair stalls below. Evidence and estimates: contributions/assets/county-jeongseon-5day-market.json.
// Model +X is east, +Z is south; the gate faces north to the road.
import { mix, range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('county-jeongseon-5day-market', { seed: 52, emissive: [.95, .74, .42] });
const C = { steel: '#5d6a6e', white: '#dfe3e1', pane: '#cfdcdc', pane2: '#b9cccd', red: '#a8372b', wood: '#7a5638', wood2: '#96714a', cloth: '#c9bfa7', stone: '#8c867b', dark: '#2f2d2a', green: '#3f6d55', tile: '#454a51' };
const goods = ['#4f6b35', '#6f8a3a', '#8a5a2f', '#c98a2c', '#b8442c', '#d9c9a0', '#5b3a2a', '#e0b84a', '#7c2f36', '#3c5530'];
// Sewn striped awning, parasol, tub and heap pieces.
function heap(x, y, z, r, h, c) { s.turn(x, z, [[y, r], [y + h * .6, r * .72], [y + h, 0]], c, { sides: 5, cap: false, vary: .12, shade: [.7, 1, 1.15], phase: s.rng() }); }
function tub(x, y, z, r, h, c, fill) { s.turn(x, z, [[y, r * .8], [y + h, r]], c, { sides: 7, cap: false, vary: .08, shade: [.7, 1] }); heap(x, y + h * .75, z, r * .95, h * .75, fill); }
const pick = () => goods[s.rng() * goods.length | 0];
// Stall along +x facing +z in its own frame.
function stall(kind, w = 2.5) {
  const y = .62;
  s.box(0, y - .08, 0, w, y, .95, C.wood2, { bottom: true, vary: .12 }); for (const x of [-w / 2 + .1, w / 2 - .1]) for (const z of [-.4, .4]) s.box(x, -.3, z, .07, y - .06, .07, C.wood, { top: false });
  s.face([[-w / 2, .12, .485], [w / 2, .12, .485], [w / 2, y - .02, .485], [-w / 2, y - .02, .485]], ['#5a6f86', '#8c4a3c', C.cloth, C.green][s.rng() * 4 | 0], { shade: [.6, .6, 1, 1], vary: .1 });
  if (kind === 0) for (let i = 0; i < 4; i++) for (const z of [-.24, .22]) tub(-w / 2 + .3 + i * (w - .6) / 3, y, z, .21, .12, ['#a8623a', '#c23d30', '#7a5638'][i % 3], pick());
  else if (kind === 1) for (let i = 0; i < 4; i++) { const x = -w / 2 + .36 + i * (w - .72) / 3; s.box(x, y, 0, .56, y + .2, .84, C.wood, { vary: .15 }); const c = pick(); for (const z of [-.24, .02, .27]) heap(x, y + .18, z, .22, .2, c); }
  else if (kind === 2) { for (let i = 0; i < 3; i++) { const x = -w / 2 + .5 + i * (w - 1) / 2; s.turn(x, 0, [[y, .4], [y + .1, .42]], '#2b2b2b', { sides: 8, vary: .1 }); s.turn(x, 0, [[y + .1, .34], [y + .13, .3]], ['#d8b36a', '#8f9a55', '#cf9d52'][i], { sides: 8 }); } s.box(w / 2 - .14, y, -.3, .2, y + .34, .24, '#c23d30'); }
  else for (let i = 0; i < 6; i++) { const x = -w / 2 + .25 + i * (w - .5) / 5; s.box(x, y, -.1, .22, y + .1 + .12 * (i % 3), .7, ['#b9a47c', '#8a5a2f', '#d9d2c0'][i % 3], { vary: .15 }); s.bar([x, 2.1, -.38], [x, 1.45, -.38], .13, .1, ['#6b7a3a', '#8b6a3d', '#a8372b'][i % 3], { vary: .15 }); }
  if (kind === 3) { s.bar([-w / 2, 2.12, -.38], [w / 2, 2.12, -.38], .05, .05, C.wood); for (const x of [-w / 2, w / 2]) s.box(x, -.3, -.38, .06, 2.12, .06, C.wood); }
  for (const x of [-w / 4, w / 4]) if (s.rng() < .6) tub(x, -.02, .82, .26, .24, ['#b23a2e', '#2f5f8a', '#8a8f91'][s.rng() * 3 | 0], pick());
}
// Arcade along a path: arched frames on slim posts with a translucent roof over the lane and shop eaves.
function arcade(path, { half = 1.75, over = 2.85, eave = 7.7, rise = 1.7, bay = 5, seed = 0, end = true } = {}) {
  let total = 0; const seg = path.slice(1).map((q, i) => { const p = path[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); total += L; return [p, q, L]; });
  const pos = d => { for (const [p, q, L] of seg) { if (d <= L + 1e-6) return [p[0] + (q[0] - p[0]) * d / L, p[1] + (q[1] - p[1]) * d / L, Math.atan2(q[0] - p[0], q[1] - p[1])]; d -= L; } };
  const n = Math.round(total / bay), A = 5, arc = t => [-over * Math.cos(Math.PI * t), eave + rise * Math.sin(Math.PI * t) ** .8];
  const W = (f, u, y, w = 0) => { const c = Math.cos(f[2]), k = Math.sin(f[2]); return [f[0] + u * c + w * k, y, f[1] - u * k + w * c]; };
  for (let i = 0; i <= n; i++) {
    const f = pos(total * i / n);
    for (let j = 0; j < A; j++) { const [u0, y0] = arc(j / A), [u1, y1] = arc((j + 1) / A); s.bar(W(f, u0, y0), W(f, u1, y1), .14, .2, C.white); }
    s.bar(W(f, -over, eave), W(f, over, eave), .1, .12, C.white); s.bar(W(f, 0, eave), W(f, 0, eave + rise), .07, .07, C.white);
    for (const k of [-1, 1]) { s.at(f[0], 0, f[1], f[2], () => { s.box(k * half, -1.2, 0, .2, eave - .1, .2, C.steel, { top: false, lo: .7 }); s.box(k * half, -1, 0, .42, .24, .42, C.stone); }); s.bar(W(f, k * half, eave - 1), W(f, k * over, eave), .1, .1, C.steel); s.bar(W(f, k * half, eave - 1), W(f, k * .8, eave), .08, .08, C.steel); }
    if (i === n) break;
    const g = pos(total * (i + 1) / n), m = pos(total * (i + .5) / n);
    for (let j = 0; j < A; j++) { const [u0, y0] = arc(j / A), [u1, y1] = arc((j + 1) / A), P = [W(f, u0, y0 + .12), W(g, u0, y0 + .12), W(g, u1, y1 + .12), W(f, u1, y1 + .12)]; s.face(P, (i + j) % 2 ? C.pane : C.pane2, { vary: .04 }); s.face(P.map(p => [p[0], p[1] - .04, p[2]]).reverse(), C.pane, { shade: [.86, .86, .86, .86] }); s.bar(W(f, u0, y0 + .12), W(g, u0, y0 + .12), .07, .09, C.white); }
    s.bar(W(f, over, eave + .12), W(g, over, eave + .12), .12, .16, C.white); for (const k of [-1, 1]) s.bar(W(f, k * half, eave - .5), W(g, k * half, eave - .5), .1, .14, C.steel);
    // Lamps, and a hanging banner every other bay.
    s.at(m[0], 0, m[1], m[2], () => { s.box(0, eave - .62, 0, .24, eave - .46, 1.5, C.steel); s.box(0, eave - .68, 0, .2, eave - .62, 1.4, '#fff0cf', { glow: true, bottom: true });
      if (i % 2) { const col = [C.red, '#2f5f8a', C.green, '#c98a2c'][(i >> 1) % 4]; s.box(0, eave - 2.5, .02, 1.9, eave - 1.2, .05, col, { bottom: true }); s.box(0, eave - 2.05, .02, 1.5, eave - 1.65, .08, C.cloth); s.bar([0, eave - 1.2, .02], [0, eave, .02], .03, .03, C.dark); }
      // Shop signs over the lane, blank, and rolled canopies.
      for (const k of [-1, 1]) { const col = ['#d8d2c0', '#c65a3a', '#4d7f94', '#dcb64c', '#6c8f5a'][(i * 3 + (k > 0) * 2 + seed) % 5]; s.box(k * (half - .02), 3.05, 0, .16, 3.75, 3.7, col, { vary: .06, bottom: true }); s.face([[k * half, 2.95, -1.9], [k * half, 2.95, 1.9], [k * (half - .85), 2.5, 1.9], [k * (half - .85), 2.5, -1.9]].slice()[k > 0 ? 'reverse' : 'slice'](), ['#4f7a5c', '#b9493a', '#d8d2c0'][(i + seed + (k > 0)) % 3], { vary: .1 }); }
      const side = (i + seed) % 2 ? 1 : -1; s.at(side * (half - .52), 0, 0, -side * Math.PI / 2, () => stall((i + seed) % 4, 3)); 
    });
  }
}
arcade([[-3.45, -26.8], [-2.1, -3.1], [1.5, 34.6]], { half: 1.62, bay: 4.7 });
arcade([[1.4, -11.4], [27.2, -13.3]], { half: 1.7, eave: 7, rise: 1.3, over: 2.4, seed: 1, bay: 5.2 });
arcade([[29.6, -8.6], [33.2, 21.6]], { half: 1.45, eave: 7.7, over: 2.4, seed: 2, bay: 5 });
// Entrance gate: tiled roof on red posts over a broad name board.
s.at(-3.6, 0, -29.5, Math.PI + .03, () => {
  for (const x of [-4, 4]) { s.box(x, -1.2, 0, 1.1, .7, 1.1, C.stone, { lo: .7 }); s.turn(x, 0, [[.7, .33], [6.1, .29]], C.red, { sides: 12, cap: false, vary: .03 }); s.turn(x, 0, [[5.3, .34], [6.1, .33]], C.green, { sides: 12, cap: false }); }
  s.box(0, 6.05, 0, 9.4, 6.4, .5, C.red, { bottom: true }); s.box(0, 6.4, 0, 9.9, 6.62, .62, C.green, { bottom: true }); s.box(0, 4.35, 0, 7.5, 4.55, .34, C.green, { bottom: true });
  for (let i = -5; i <= 5; i++) { s.box(i * .9, 6.62, 0, .34, 6.95, 1.25, i % 2 ? '#4b7b68' : '#b98a4a', { bottom: true }); }
  s.box(0, 4.62, 0, 7.1, 6, .3, '#e4d8bb', { bottom: true }); for (const z of [.16, -.16]) for (const y of [4.62, 5.92]) s.box(0, y, z, 7.2, y + .08, .06, C.wood);
  // Seven syllables drawn as plain strokes on a 10 unit square.
  const G = { jeong: [[1, .5, 5.4, .5], [3.2, .5, 1, 4.6], [3.2, 2.4, 5.4, 4.6], [9, 0, 9, 5.2], [6.4, 2.4, 9, 2.4], [3, 6.4, 7.6, 6.4], [7.6, 6.4, 8.4, 8.2], [8.4, 8.2, 7.4, 9.8], [7.4, 9.8, 3.2, 9.8], [3.2, 9.8, 2.2, 8.2], [2.2, 8.2, 3, 6.4]], seon: [[3.2, 0, 1, 4.6], [3.2, 2, 5.4, 4.6], [9, 0, 9, 6.2], [6.2, 2.4, 9, 2.4], [2.6, 6.4, 2.6, 9.8], [2.6, 9.8, 9.2, 9.8]], a: [[2.2, 2, 4.2, 2], [4.2, 2, 5.4, 4.8], [5.4, 4.8, 4.2, 7.6], [4.2, 7.6, 2.2, 7.6], [2.2, 7.6, 1, 4.8], [1, 4.8, 2.2, 2], [8, 0, 8, 10], [8, 4.6, 10, 4.6]], ri: [[1, 1.4, 5.6, 1.4], [5.6, 1.4, 5.6, 4.6], [5.6, 4.6, 1, 4.6], [1, 4.6, 1, 8], [1, 8, 6, 8], [9, 0, 9, 10]], rang: [[1, .3, 5, .3], [5, .3, 5, 2.5], [5, 2.5, 1, 2.5], [1, 2.5, 1, 5], [1, 5, 5.4, 5], [8, 0, 8, 5.8], [8, 2.8, 10, 2.8], [3.4, 6.6, 7.4, 6.6], [7.4, 6.6, 8.2, 8.3], [8.2, 8.3, 7.4, 9.9], [7.4, 9.9, 3.4, 9.9], [3.4, 9.9, 2.6, 8.3], [2.6, 8.3, 3.4, 6.6]], si: [[3.4, 1, 1, 8.4], [3.4, 4, 6, 8.4], [9, 0, 9, 10]], jang: [[1, .5, 5.2, .5], [3.2, .5, 1, 5], [3.2, 2.6, 5.2, 5], [8, 0, 8, 5.8], [8, 2.8, 10, 2.8], [3.4, 6.6, 7.4, 6.6], [7.4, 6.6, 8.2, 8.3], [8.2, 8.3, 7.4, 9.9], [7.4, 9.9, 3.4, 9.9], [3.4, 9.9, 2.6, 8.3], [2.6, 8.3, 3.4, 6.6]] };
  ['jeong', 'seon', 'a', 'ri', 'rang', 'si', 'jang'].forEach((g, i) => G[g].forEach(([x, y, u, v]) => { const k = .074, cx = -2.82 + i * .94, P = (a, b) => [cx + (a - 5.2) * k, 5.31 + (5 - b) * k], A = P(x, y), B = P(u, v), d = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / d * .05, ny = (B[0] - A[0]) / d * .05; s.face([[A[0] + nx, A[1] + ny, .165], [A[0] - nx, A[1] - ny, .165], [B[0] - nx, B[1] - ny, .165], [B[0] + nx, B[1] + ny, .165]], '#2c2420'); }));
  s.giwa({ hx: 5.7, hz: 1.75, eave: 6.95, crest: 8.5, kind: 'gable', lift: .35, pitch: .4, rows: 4, rafterPitch: .5, round: .06 });
  for (const x of [-3.2, 3.2]) { s.bar([x, 4.35, 0], [x, 3.95, 0], .03, .03, C.dark); s.turn(x, 0, [[3.3, .12], [3.42, .24], [3.85, .24], [3.97, .12]], '#f0a35a', { sides: 10, glow: true }); }
});
// South end: a light steel arch, and parasol stalls spilling to both roads.
s.at(1.9, 0, 35.9, .09, () => { for (const x of [-2.6, 2.6]) s.box(x, -1.2, 0, .3, 5.4, .3, C.red); s.box(0, 5.2, 0, 5.6, 6.1, .26, C.red, { bottom: true }); s.box(0, 5.36, 0, 4.9, 5.94, .32, '#e4d8bb'); });
function parasol(x, z, c) { s.box(x, -.3, z, .06, 2.7, .06, C.white); s.turn(x, z, [[2.18, 1.35], [2.72, .12], [2.8, 0]], c, { sides: 8, cap: false, flat: true, vary: .1 }); s.turn(x, z, [[2.16, .1], [2.18, 1.35]], c, { sides: 8, cap: false, shade: [.5, .6] }); }
for (const [x, z, r, c, k] of [[-8.6, -29.2, Math.PI, '#b23a2e', 0], [3.7, -29.4, Math.PI, '#2f6b9a', 1], [7.6, -30.2, Math.PI, '#d9a53a', 3], [-12.6, -29, Math.PI, '#4f8a5a', 2]]) { s.at(x, 0, z, r, () => stall(k, 2.4)); parasol(x, z + .5, c); }
await s.save();
