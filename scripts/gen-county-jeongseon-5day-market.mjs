// Jeongseon market: four vaulted arcades that meet under a star shaped canopy, their entrance gates, the two tent roofs
// beside them and the fair stalls. Evidence and estimates: contributions/assets/county-jeongseon-5day-market.json.
// Model +X is east, +Z is south, the origin is the middle of the star canopy.
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';
import { range, Site } from './gen-taebaek-kit.mjs';

const s = new Site('county-jeongseon-5day-market', { seed: 52, emissive: [.95, .74, .42] });
const C = { steel: '#5d6a6e', white: '#e6dfb9', film: '#e9ebe6', film2: '#d9ddd6', louver: '#8f979a', pane: '#cfdcdc', pane2: '#b9cccd', red: '#a8372b', wood: '#7a5638', wood2: '#96714a', cloth: '#c9bfa7', stone: '#8c867b', dark: '#2f2d2a', green: '#3f6d55', tile: '#454a51' };
const goods = ['#4f6b35', '#6f8a3a', '#8a5a2f', '#c98a2c', '#b8442c', '#d9c9a0', '#5b3a2a', '#e0b84a', '#7c2f36', '#3c5530'];
// Sewn striped awning, parasol, tub and heap pieces.
function heap(x, y, z, r, h, c) { s.turn(x, z, [[y, r], [y + h * .6, r * .72], [y + h, 0]], c, { sides: 4, cap: false, vary: .12, shade: [.7, 1, 1.15], phase: s.rng() }); }
function tub(x, y, z, r, h, c, fill) { s.turn(x, z, [[y, r * .8], [y + h, r]], c, { sides: 6, cap: false, vary: .08, shade: [.7, 1] }); heap(x, y + h * .75, z, r * .95, h * .75, fill); }
// Walkable collision of the solid pieces, in model metres.
const coll = [], foot = (x0, x1, z0, z1, h) => { const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => s.f([x, 0, z])); coll.push({ pts: p.map(q => [+q[0].toFixed(2), +q[2].toFixed(2)]), h: +(p[0][1] + h).toFixed(2) }); };
const pick = () => goods[s.rng() * goods.length | 0];
// Stall along +x facing +z in its own frame.
function stall(kind, w = 2.5) {
  const y = .62; foot(-w / 2, w / 2, -.5, .5, .75);
  s.box(0, y - .08, 0, w, y, .95, C.wood2, { bottom: true, vary: .12 }); for (const x of [-w / 2 + .1, w / 2 - .1]) for (const z of [-.4, .4]) s.box(x, -.3, z, .07, y - .06, .07, C.wood, { top: false });
  s.face([[-w / 2, .12, .485], [w / 2, .12, .485], [w / 2, y - .02, .485], [-w / 2, y - .02, .485]], ['#5a6f86', '#8c4a3c', C.cloth, C.green][s.rng() * 4 | 0], { shade: [.6, .6, 1, 1], vary: .1 });
  if (kind === 0) for (let i = 0; i < 4; i++) for (const z of [-.24, .22]) tub(-w / 2 + .3 + i * (w - .6) / 3, y, z, .21, .12, ['#a8623a', '#c23d30', '#7a5638'][i % 3], pick());
  else if (kind === 1) for (let i = 0; i < 4; i++) { const x = -w / 2 + .36 + i * (w - .72) / 3; s.box(x, y, 0, .56, y + .2, .84, C.wood, { vary: .15 }); const c = pick(); for (const z of [-.2, .22]) heap(x, y + .18, z, .27, .2, c); }
  else if (kind === 2) { for (let i = 0; i < 3; i++) { const x = -w / 2 + .5 + i * (w - 1) / 2; s.turn(x, 0, [[y, .4], [y + .1, .42]], '#2b2b2b', { sides: 8, vary: .1 }); s.turn(x, 0, [[y + .1, .34], [y + .13, .3]], ['#d8b36a', '#8f9a55', '#cf9d52'][i], { sides: 8 }); } s.box(w / 2 - .14, y, -.3, .2, y + .34, .24, '#c23d30'); }
  else for (let i = 0; i < 6; i++) { const x = -w / 2 + .25 + i * (w - .5) / 5; s.box(x, y, -.1, .22, y + .1 + .12 * (i % 3), .7, ['#b9a47c', '#8a5a2f', '#d9d2c0'][i % 3], { vary: .15 }); s.bar([x, 2.1, -.38], [x, 1.45, -.38], .13, .1, ['#6b7a3a', '#8b6a3d', '#a8372b'][i % 3], { vary: .15 }); }
  if (kind === 3) { s.bar([-w / 2, 2.12, -.38], [w / 2, 2.12, -.38], .05, .05, C.wood); for (const x of [-w / 2, w / 2]) s.box(x, -.3, -.38, .06, 2.12, .06, C.wood); }
  for (const x of [-w / 4, w / 4]) if (s.rng() < .6) tub(x, -.02, .82, .26, .24, ['#b23a2e', '#2f5f8a', '#8a8f91'][s.rng() * 3 | 0], pick());
}

const lerp = (a, b, t) => a + (b - a) * t;
/* One arm from the canopy at p to its gate at q, g0 and g1 the ground at the ends. */
function arcade(p, q, g0, g1, { half = 3.15, wall = 3.7, eave = 7.4, rise = 3, bay = 5.9, seed = 0, gate, start = 0 }) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round((L - start) / bay), A = 6, turn = Math.atan2(q[0] - p[0], q[1] - p[1]);
  const at = d => [lerp(p[0], q[0], d / L), lerp(g0, g1, d / L), lerp(p[1], q[1], d / L)], arc = (t, r = 1) => [-half * r * Math.cos(Math.PI * t), eave + rise * r * Math.sin(Math.PI * t)];
  const st = d => { const o = at(d), c = Math.cos(turn), k = Math.sin(turn); return (u, y) => [o[0] + u * c, o[1] + y, o[2] - u * k]; };
  for (let i = 0; i <= n; i++) {
    const d = start + (L - start) * i / n, W = st(d);
    for (let j = 0; j < A; j++) { const a = arc(j / A, .995), b = arc((j + 1) / A, .995), e = arc(j / A, .93), f = arc((j + 1) / A, .93); s.face([W(...a), W(...b), W(...f), W(...e)], C.white); }
    if (i % 3 === 0) { s.bar(W(-half, eave - .1), W(half, eave - .1), .12, .14, C.white); s.bar(W(-half, eave + .75), W(half, eave + .75), .08, .1, C.white, { open: true }); for (const k of [-2, 0, 2]) s.face([W(k - .75, eave), W(k - .63, eave), W(k + .35, eave + .75), W(k + .23, eave + .75)], C.white); }
    for (const k of [-1, 1]) s.at(...W(k * half, 0), turn, () => { s.box(0, -1.4, 0, .3, eave, .3, i % 2 ? '#d9c56a' : C.white, { top: false, lo: .75, skip: k > 0 ? 'r' : 'l' }); });
    if (i === n) break;
    const V = st(d + (L - start) / n), M = st(d + (L - start) / n / 2);
    for (let j = 0; j < A; j++) { const a = arc(j / A, 1.03), b = arc((j + 1) / A, 1.03); s.face([W(...a), V(...a), V(...b), W(...b)], (i + j) % 2 ? C.film : C.film2, { vary: .03, shade: [1.05, 1.05, 1.15, 1.15] }); }
    // Louvred metal side walls over the shops with the blue and yellow band.
    for (const k of [-1, 1]) {
      const F = (y0, y1, o0, o1, c, sh) => { const f = [W(k * (half - o0), y0), V(k * (half - o0), y0), V(k * (half - o1), y1), W(k * (half - o1), y1)]; s.face(k > 0 ? f.reverse() : f, c, { vary: .05, shade: sh }); };
      const m = 3; for (let r = 0; r < m; r++) { const y0 = wall + (eave - wall) * r / m, y1 = wall + (eave - wall) * (r + 1) / m; F(y0, y1 + .1, .13, .02, C.louver, [1.1, 1.1, .7, .7]); }
      F(wall + (eave - wall) * .58, wall + (eave - wall) * .7, .19, .19, '#2f6ea0');
      F(wall + (eave - wall) * .7, wall + (eave - wall) * .77, .2, .2, '#dcbf3c');
      { const g = [W(k * (half - .03), eave - .12), V(k * (half - .03), eave - .12), V(k * (half - .03), eave + .12), W(k * (half - .03), eave + .12)]; s.face(k > 0 ? g.reverse() : g, C.white); }
      // Shop fascia with a blank coloured sign, and a canvas awning.
      const c = ['#d8d2c0', '#c65a3a', '#3f7fa8', '#dcb64c', '#6c8f5a', '#7b4a5e'][(i * 5 + (k > 0) * 2 + seed) % 6], glow = (i + (k > 0)) % 4 === 1; const g = [W(k * (half - .16), 2.85), V(k * (half - .16), 2.85), V(k * (half - .24), wall), W(k * (half - .24), wall)]; s.face(k > 0 ? g.reverse() : g, c, { vary: .08, glow });
      const w = [W(k * half, 2.8), V(k * half, 2.8), V(k * (half - .95), 2.3), W(k * (half - .95), 2.3)]; s.face(k > 0 ? w : w.reverse(), ['#4f7a5c', '#b9493a', '#d8d2c0', '#3b6f9a'][(i + seed + (k > 0)) % 4], { vary: .1 });
    }
    if (i % 2) s.at(...M(0, 0), turn, () => { s.box(0, eave - .6, 0, .3, eave - .45, 1.2, '#fff0cf', { glow: true, bottom: true }); });
    if (i % 3 === 1) s.at(...M(0, 0), turn, () => { s.face([[-.5, 4.3, 0], [.5, 4.3, 0], [.62, 6.2, 0], [-.62, 6.2, 0]], '#2b3558'); s.bar([0, 6.2, 0], [0, eave, 0], .04, .04, C.dark); });
    if (i % 4 === 2) { const k = (i + seed) % 2 ? 1 : -1; s.at(...M(k * (half - .62), 0), turn - k * Math.PI / 2, () => stall((i + seed) % 4, 3)); }
  }
  s.at(...at(L), turn, () => gateway(half, eave, rise, gate));
}
// Arched entrance: timber faced frame on brown steel posts, the round name board and the gate plate.
function gateway(half, eave, rise, name) {
  const R = half + .35, r = 2.15, brown = '#8a5433', dark = '#69392f', gold = '#c8862e', N = 8, top = eave + .2, low = 4.1, H = t => [-Math.cos(Math.PI * t), Math.sin(Math.PI * t)];
  for (const k of [-1, 1]) { foot(k * R - .25, k * R + .25, -.35, .15, top); s.box(k * R, -1.4, -.1, .42, top, .42, '#8a4b2e', { lo: .8 }); s.box(k * R, 3.3, -.1, .62, 3.6, .62, brown); s.box(k * (R + r) / 2, low, .1, R - r, top, .3, brown, { bottom: true });
    for (let j = 0; j < 3; j++) { const x = k * (R + r) / 2, y = low + .7 + j * .95; for (const o of [-.17, 0, .17]) for (const [a, b, c, d] of [[x + o - .035, x + o + .035, y - .3, y + .3], [x - .3, x + .3, y + o - .035, y + o + .035]]) s.face([[a, c, .28], [b, c, .28], [b, d, .28], [a, d, .28]], '#eee9dc'); } }
  for (let i = 0; i < N; i++) {
    const [c0, s0] = H(i / N), [c1, s1] = H((i + 1) / N), K = rise + .35, q = 2.1, P = (c, v, a, b, z) => [c * a, top + v * b, z];
    for (const z of [.25, -.05]) { const f = [P(c0, s0, r, q, z), P(c0, s0, R, K, z), P(c1, s1, R, K, z), P(c1, s1, r, q, z)]; s.face(z > 0 ? [...f].reverse() : f, i % 2 ? brown : dark, { vary: .05 }); }
    s.face([P(c0, s0, r, q, -.05), P(c1, s1, r, q, -.05), P(c1, s1, r, q, .25), P(c0, s0, r, q, .25)].reverse(), gold, { shade: [.6, .6, .8, .8] });
    s.bar(P(c0, s0, R, K, .1), P(c1, s1, R, K, .1), .75, .16, '#8a4b2e'); s.bar(P(c0, s0, r, q, .3), P(c1, s1, r, q, .3), .08, .08, gold);
  }
  s.at(0, eave + .35, .5, 0, () => { const D = (rad, z, c, glow) => s.face(range(18, i => [Math.cos(i / 9 * Math.PI) * rad, Math.sin(i / 9 * Math.PI) * rad, z]), c, { glow }); D(1.72, 0, '#b88a1c'); D(1.6, .03, '#e8c22c', true); s.face(range(18, i => [Math.cos(-i / 9 * Math.PI) * 1.72, Math.sin(-i / 9 * Math.PI) * 1.72, -.12]), brown); write(s, '정선', 0, .55, .06, .85, '#2d1d18', { w: .1 }); write(s, '장터', 0, -.55, .06, .85, '#b03020', { w: .1 }); });
  s.box(0, 5.05, .2, 2.5, 5.8, .14, dark, { bottom: true }); write(s, name, 0, 5.43, .28, .5, '#f0e6cc', { w: .06 }); s.bar([-r, 5.4, .1], [r, 5.4, .1], .12, .16, '#59605c');
}
arcade([.2, -8], [-8.6, -57], -.35, -1.5, { gate: '북문', seed: 0 });
arcade([1.4, 8.5], [9.2, 78.5], .1, -.35, { gate: '남문', seed: 1 });
arcade([-7.8, 3], [-77, 13.6], .1, .35, { gate: '서문', seed: 2 });
arcade([8.6, .6], [72.5, -7.4], .1, -1.1, { gate: '동문', seed: 3 });
// Star canopy: stretched fabric in eight points over the crossing, rising to a steel mast.
s.at(.5, 0, 1.2, 0, () => {
  const P = range(16, i => { const a = i / 16 * Math.PI * 2 + .12, o = i % 2 === 0; return [Math.cos(a) * (o ? 9 : 7.7), o ? 10.3 : 11.1, Math.sin(a) * (o ? 9 : 7.7)]; }), Q = P.map(p => [p[0] * .45, 12.3, p[2] * .45]), T = [0, 14.6, 0];
  P.forEach((p, i) => { const j = (i + 1) % 16; s.face([P[j], p, Q[i], Q[j]], C.film, { shade: i % 2 ? [.98, .86, .9, 1.02] : [.86, .98, 1.02, .9] }); s.face([Q[j], Q[i], T], C.film, { shade: i % 2 ? [1, .9, 1.05] : [.9, 1, 1.05] }); s.face([p, P[j], Q[j], Q[i]].map(v => [v[0], v[1] - .06, v[2]]), '#eeebd6', { shade: [.9, .9, .8, .8] }); s.face([Q[i], Q[j], T].map(v => [v[0], v[1] - .06, v[2]]), '#eeebd6', { shade: [.8, .8, .7] }); if (i % 2 === 0) { s.bar(p, T, .1, .1, C.white, { open: true }); s.box(p[0] * .97, -1.4, p[2] * .97, .34, 10.3, .34, C.white, { top: false, lo: .7 }); } s.bar(p, P[j], .14, .18, C.white, { open: true }); });
  s.turn(0, 0, [[14.2, .3], [15.1, .12]], C.steel, { sides: 6 });
});
// Performance yard with a twin peaked tent, and the long curved tent east of the south arm.
s.at(-8.5, 0, 49.6, -.07, () => {
  const X = [-10, -5, 0, 5, 10], y = (x, z) => 6.2 + (Math.abs(x) === 5 ? 3 : Math.abs(x) === 10 ? 0 : .7) * (1 - Math.abs(z) / 13), Z = [-8, 0, 8];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const f = [[X[i], y(X[i], Z[j + 1]), Z[j + 1]], [X[i + 1], y(X[i + 1], Z[j + 1]), Z[j + 1]], [X[i + 1], y(X[i + 1], Z[j]), Z[j]], [X[i], y(X[i], Z[j]), Z[j]]]; s.face(f, C.film, { shade: i % 2 ? [1, .86, .86, 1.03] : [.86, 1, 1.03, .86] }); s.face(f.map(p => [p[0], p[1] - .08, p[2]]).reverse(), '#e6e2d0', { shade: [.8, .8, .8, .8] }); }
  for (const x of X) for (const z of [-8, 8]) { s.box(x, -1.2, z, .22, y(x, z), .22, '#dfe3e1', { top: false }); } for (const x of X) s.bar([x, y(x, 0) - .1, 0], [x, y(x, 8) - .1, 8], .12, .16, '#c9cdca', { open: true });
  s.box(0, -1, -6.4, 9, .7, 3.4, '#8a6a4a'); for (const x of [-4, 0, 4]) s.box(x, 0, 5.4, 3.2, .45, .5, C.wood2);
});
s.at(52.2, 1.3, 47.5, -.13, () => {
  const Z = [-14, -7, 0, 7, 14], hw = z => 9.4 - Math.abs(z + 2) * .12, A = 6, p = (i, z) => { const t = i / A * Math.PI; return [-Math.cos(t) * hw(z), 4.2 + Math.sin(t) * 3.4, z]; };
  for (let j = 0; j < 4; j++) for (let i = 0; i < A; i++) { const f = [p(i, Z[j + 1]), p(i + 1, Z[j + 1]), p(i + 1, Z[j]), p(i, Z[j])]; s.face(f, C.film, { shade: j % 2 ? [.93, .93, 1.02, 1.02] : [1.02, 1.02, .93, .93] }); s.face(f.map(v => [v[0] * .99, v[1] - .06, v[2]]).reverse(), '#e6e2d0', { shade: [.8, .8, .8, .8] }); }
  for (const z of Z) for (const k of [-1, 1]) s.box(k * hw(z), -2, z, .24, 4.25, .24, '#dfe3e1', { top: false });
});
// Canvas booths and parasols spilling out of the gates.
function parasol(x, y, z, c) { s.box(x, y - .5, z, .06, y + 2.7, .06, C.film); s.turn(x, z, [[y + 2.18, 1.35], [y + 2.72, .12], [y + 2.8, 0]], c, { sides: 8, cap: false, flat: true, vary: .1 }); s.turn(x, z, [[y + 2.16, .1], [y + 2.18, 1.35]], c, { sides: 8, cap: false, shade: [.5, .6] }); }
for (const [x, y, z, r, c, k] of [[-13, -1.5, -58.6, Math.PI, '#b23a2e', 0], [-3.4, -1.5, -60, Math.PI, '#2f6b9a', 1], [4.6, -.35, 80, 0, '#d9a53a', 3], [13.8, -.35, 79.4, 0, '#4f8a5a', 2]]) { s.at(x, y, z, r, () => stall(k, 2.4)); parasol(x, y, z + (r ? .4 : -.4), c); }
await s.save(); console.log(JSON.stringify(coll));
