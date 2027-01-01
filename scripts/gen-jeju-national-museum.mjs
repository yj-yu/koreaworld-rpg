// Jeju National Museum (2001). Long halls with softly curved copper roofs,
// drawn from Jeju thatched houses: a round hall at the south-west corner, a
// west wing and a south wing that bridges the way into the court, a cross of
// four vaults round a dome behind it and a small round hall to the north. The
// lower walls are pale granite, the upper ones rough volcanic stone. Plan
// after the aerial picture on the mapped outline; heights are estimates.
// +Z faces south. Pivot ground is y = 6, the court lies at P.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { runFrame } from './lib/jeju-kit.mjs';

const b = startModel(2001, [.74, .6, .38]), id = 'jeju-national-museum', P = 7.5;
const granite = 0xbdb5a6, pale = 0xcac3b5, rough = 0x7b7973, copper = 0x5d7c86, patina = 0x4f7467, flat = 0x76a18d, glass = 0x36464e, metal = 0x4c5356;
const face = (hex, want, ...q) => { const e = q[1].map((v, i) => v - q[0][i]), g = q[2].map((v, i) => v - q[0][i]), c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; if (c[0] * want[0] + c[1] * want[1] + c[2] * want[2] < 0) q.reverse(); (q.length > 3 ? addQuad : addTri)(b, ...q, hex); };

// Stone skins in any wall frame.
const slabs = (f, u0, u1, y0, y1, { w = 2, h = 1.05, d = 0, hex = granite, amount = .05 } = {}) => { const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m; panel(b, f, u0, u1, y0, y1, d, shade(hex, .62));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) panel(b, f, u0 + i * a + .02, u0 + (i + 1) * a - .02, y0 + j * c + .02, y0 + (j + 1) * c - .02, d + .015, jitter(b, hex, amount)); };
const lava = (f, u0, u1, y0, y1, o = {}) => slabs(f, u0, u1, y0, y1, { w: 1.9, h: .8, hex: rough, amount: .2, ...o });
const plain = (f, u0, u1, y0, y1, mid) => { slabs(f, u0, u1, y0, mid, { w: 6.5, h: 2.4 }); slabs(f, u0, u1, mid, y1, { w: 5, h: 1.6, hex: rough, amount: .14 }); bar(b, f, u0, u1, mid - .12, mid + .12, 0, .1, pale); };
const slot = (f, u, y0, y1, w = .45, on = b.rng() < .4) => { bar(b, f, u - w - .12, u + w + .12, y0 - .12, y1 + .12, .01, .1, pale); panel(b, f, u - w, u + w, y0, y1, .11, jitter(b, glass, .12), on ? GLOW : 0); };

// Curved roof over a long hall. Ends are round or cut square; the section is
// an arc that is steep at the eave and flat along the crown.
function vault(cx, cz, A, B, axis, eave, rise, { round = [1, 1], J = 4, n = 5, over = .9, hex = copper, thick = .55 } = {}) {
  const at = (u, v, y) => axis === 'x' ? [cx + u, y, cz + v] : [cx + v, y, cz + u], prof = t => eave + rise * Math.sqrt(1 - (1 - t) ** 2.2);
  const ring = d => { const r = B + over - d, p = [], half = A - (B); for (const [s, k] of [[1, 1], [-1, 0]]) for (let i = 0; i <= n; i++) { const a = (-.5 + i / n) * Math.PI, c = Math.cos(a) * r, w = Math.sin(a) * r * s; p.push(round[k] ? [s * (half + c), w] : [s * (A + over * .5), w]); } return p; };
  const rows = Array.from({ length: J + 1 }, (_, j) => { const t = (j / J) ** 1.35; return [ring((B + over) * t), prof(t)]; }), N = rows[0][0].length, v = (j, i, y = 0) => at(...rows[j][0][i % N], rows[j][1] + y);
  const mid = at(0, 0, eave), out = i => { const p = v(0, i), q = v(0, i + 1); return [(p[0] + q[0]) / 2 - mid[0], 0, (p[2] + q[2]) / 2 - mid[2]]; };
  for (let i = 0; i < N; i++) { const p = v(0, i), q = v(0, i + 1); if (Math.hypot(p[0] - q[0], p[2] - q[2]) < .02) continue;
    for (let j = 0; j < J; j++) { const long = Math.hypot(p[0] - q[0], p[2] - q[2]) > 12, m = long ? 3 : 1; for (let k = 0; k < m; k++) { const l = (a, c, t) => a.map((x, e) => x + (c[e] - x) * t); face(jitter(b, j ? hex : 0x67908f, .05), [0, 1, 0], l(v(j, i), v(j, i + 1), k / m), l(v(j, i), v(j, i + 1), (k + 1) / m), l(v(j + 1, i), v(j + 1, i + 1), (k + 1) / m), l(v(j + 1, i), v(j + 1, i + 1), k / m)); } }
    const o = out(i), low = (a, d) => [a[0], a[1] - d, a[2]], inn = a => { const l = Math.hypot(o[0], o[2]) || 1; return [a[0] - o[0] / l * (over + .2), a[1] - thick - .1, a[2] - o[2] / l * (over + .2)]; };
    face(patina, o, low(p, thick), low(q, thick), q, p); face(pale, [0, -1, 0], low(p, thick), low(q, thick), inn(q), inn(p)); }
  for (const [s, k] of [[1, 1], [-1, 0]]) if (!round[k]) { const o = at(s * 10, 0, 0).map((x, i) => i === 1 ? 0 : x - [cx, 0, cz][i]), i0 = s > 0 ? 0 : n + 1; // arched end wall
    for (let j = 0; j < J; j++) face(jitter(b, rough, .08), o, v(0, i0, -.01).map((x, e) => e === 1 ? eave : v(j, i0)[e]), v(j, i0 + n).map((x, e) => e === 1 ? eave : x), v(j + 1, i0 + n), v(j + 1, i0)); }
}
function dome(cx, cz, R, eave, rise, { N = 24, J = 4, crown = .3, thick = .7, wall = 1.5, hex = copper } = {}) {
  const v = (i, r, y) => [cx + Math.cos(i / N * 6.28319) * r, y, cz + Math.sin(i / N * 6.28319) * r], prof = t => eave + rise * Math.sqrt(1 - (1 - t) ** 2.1);
  for (let i = 0; i < N; i++) { const o = [Math.cos((i + .5) / N * 6.28319), 0, Math.sin((i + .5) / N * 6.28319)];
    for (let j = 0; j < J; j++) { const t0 = (j / J) ** 1.3, t1 = ((j + 1) / J) ** 1.3, r = t => R * (1 - t * (1 - crown)); face(jitter(b, j ? hex : 0x67908f, .05), [0, 1, 0], v(i, r(t0), prof(t0)), v(i + 1, r(t0), prof(t0)), v(i + 1, r(t1), prof(t1)), v(i, r(t1), prof(t1))); }
    const y = prof(1), r = R * crown; face(patina, o, v(i, r, y), v(i + 1, r, y), v(i + 1, r, y + .35), v(i, r, y + .35)); addTri(b, [cx, y + .7, cz], v(i + 1, r, y + .35), v(i, r, y + .35), shade(hex, .92));
    face(patina, o, v(i, R - .25, eave - thick), v(i + 1, R - .25, eave - thick), v(i + 1, R, eave), v(i, R, eave)); face(pale, [0, -1, 0], v(i, R - .25, eave - thick), v(i + 1, R - .25, eave - thick), v(i + 1, R - wall, eave - thick - .25), v(i, R - wall, eave - thick - .25)); }
}
// Drum wall: granite below, rough stone above, with optional slots.
function drum(cx, cz, r, y0, mid, top, { N = 22, skip = () => false, slots = () => 0 } = {}) {
  for (let i = 0; i < N; i++) { const a = -(i / N) * 6.28319, c = -((i + 1) / N) * 6.28319, p = [cx + Math.cos(a) * r, cz + Math.sin(a) * r], q = [cx + Math.cos(c) * r, cz + Math.sin(c) * r]; if (skip((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) continue; const { l, f } = runFrame(p, q), g = (u, y, d = 0) => f(u, y, d);
    slabs(g, 0, l, y0, P, { w: l, h: 3, hex: 0x8d877b }); slabs(g, 0, l, P, mid, { w: l / 2, h: 1.25 }); lava(g, 0, l, mid, top, { w: l / 2, h: .95 }); bar(b, g, 0, l, mid - .1, mid + .12, 0, .1, pale);
    const k = slots(i); if (k & 1) for (const e of [-1, 0, 1]) slot(g, l / 2 + e * .85, P + 1, P + 3, .25); if (k & 2) for (const e of BOTH) bar(b, g, l / 2 + e * .45 - .16, l / 2 + e * .45 + .16, mid + 1.6, mid + 3.8, 0, .14, granite); }
}
const run = (p, q, fn) => { const { l, f } = runFrame(p, q); fn(f, l); };
const box = (x0, x1, z0, z1, y0, y1, mid, sides, windows) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [k, d, l] of [['front', (z1 - z0) / 2, (x1 - x0) / 2], ['back', (z1 - z0) / 2, (x1 - x0) / 2], ['left', (x1 - x0) / 2, (z1 - z0) / 2], ['right', (x1 - x0) / 2, (z1 - z0) / 2]]) if (sides.includes(k[0])) { const f = wallFrame(k, d, cx, cz); plain(f, -l, l, y0, y1, mid); if (windows) { const n = Math.floor(2 * l / 5); for (let i = 0; i < n; i++) slot(f, -l + (i + .5) * 2 * l / n, windows[0], windows[1], .5); } } };
const deck = (x0, x1, z0, z1, y, hex = flat) => { addBox(b, x0, x1, y - .35, y + .35, z0, z1, pale, 0, { bottom: true }); addQuad(b, [x0 + .4, y + .36, z1 - .4], [x1 - .4, y + .36, z1 - .4], [x1 - .4, y + .36, z0 + .4], [x0 + .4, y + .36, z0 + .4], hex); };

// Round corner hall with its oriel, banner and slim windows.
const D = { x: -32.4, z: 34.8, r: 12.3 };
drum(D.x, D.z, D.r, 4, P + 5, P + 10.6, { skip: (x, z) => x > -31.5 && z < 30 || x > -21.4 && z < 41, slots: i => i >= 12 && i <= 19 ? (i % 2 ? 2 : 1) : i > 6 && i < 12 ? 2 : 0 });
dome(D.x, D.z, 14.1, P + 11.3, 3.1, { wall: 1.7 });
{ const a = 1.1, o = [Math.cos(a), Math.sin(a)], t = [-o[1], o[0]], f = (u, y, d = 0) => [D.x + o[0] * (11.6 + d) - t[0] * u, y, D.z + o[1] * (11.6 + d) - t[1] * u]; // oriel to the south-east
  for (const [u0, u1, y0, y1, d] of [[-1.7, 1.7, P + 3.9, P + 9.4, 2.6]]) { slabs(f, u0, u1, y0, y1, { d, w: 1.2, h: 1 }); for (const s of BOTH) { const g = (u, y, e = 0) => f(s * (1.7 + e), y, s > 0 ? 2.6 - u : u); lava(g, 0, 2.6, y0, y1, { w: 1.3, h: .8 }); } face(pale, [0, 1, 0], f(u0, y1, 0), f(u1, y1, 0), f(u1, y1, d), f(u0, y1, d)); face(granite, [0, -1, 0], f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d));
    for (let k = 0; k < 4; k++) panel(b, f, -1, 1, y0 + 1 + k * .95, y0 + 1.87 + k * .95, d + .04, jitter(b, 0x5d7683, .1), k % 2 ? GLOW : 0); panel(b, f, -1.08, 1.08, y0 + .92, y0 + 4.85, d + .025, metal); }
}

// Way into the court under the south wing: granite beam on round columns.
const S0 = 28.8, S1 = 43, B0 = P + 4.5, B1 = P + 6.3, TOP = P + 9.5, X0 = -21.2, X1 = -3.4, XE = 22, sf = wallFrame('front', S1), nf = wallFrame('back', -S0);
addBox(b, X0, X1, B0, TOP - .1, S0 + .1, S1 - 2.4, rough, 0, { bottom: true });
for (const [f, m] of [[sf, 1], [nf, -1]]) { const lo = Math.min(m * X0, m * X1), hi = Math.max(m * X0, m * X1);
  slabs(f, lo, hi, B0, B1, { w: 1.5, h: .9 }); lava(f, lo, hi, TOP - 1.25, TOP); bar(b, f, lo, hi, TOP - 1.4, TOP - 1.2, -.2, .16, pale); }
addBox(b, X0, X1, B0 - .02, B0 + .12, S1 - 2.4, S1, pale, 0, { bottom: true }); addQuad(b, [X0, B1, S1], [X1, B1, S1], [X1, B1, S1 - 2.4], [X0, B1, S1 - 2.4], granite); face(shade(rough, .8), [0, -1, 0], [X0, TOP - 1.2, S1], [X1, TOP - 1.2, S1], [X1, TOP - 1.2, S1 - 2.4], [X0, TOP - 1.2, S1 - 2.4]);
{ const g = wallFrame('front', S1 - 2.4); lava(g, X0, X1, B1, TOP - 1.2, { w: 1.9, h: .8 }); for (const u of [-14, -9.4]) { bar(b, g, u - 1.5, u + 1.5, B1 + .55, B1 + 1.8, 0, .08, metal); for (let i = 0; i < 4; i++) panel(b, g, u - 1.4, u + 1.4, B1 + .64 + i * .29, B1 + .78 + i * .29, .1, 0x22282a); }
  slabs(sf, X0, X0 + 3, B1, TOP - 1.2, { w: 1.5 }); slabs(sf, X1 - .6, X1, B1, TOP - 1.2, { w: .6 }); handrail(b, [[X0 + 3, B1, S1 - .15], [X1 - .6, B1, S1 - .15]], { h: 1, step: 2, rails: 2, hex: 0xa9adab }); }
for (let i = 0; i < 9; i++) for (const e of BOTH) { const u = X0 + 1.6 + i * 2 + e * .28; bar(b, sf, u - .17, u + .17, TOP - .68, TOP - .36, 0, .13, pale); }
signText(b, sf, '국립제주박물관', (X0 + X1) / 2 + .4, B0 + .78, .92, { d: .1, hex: 0x4e4b46, gap: .42, w: .12 });
bar(b, sf, X0 + 5, X1 - 4, B0 + .42, B0 + .5, 0, .05, 0x8e887c);
for (const [x, z] of [[-18.6, S1 - 1], [-5, S1 - 1], [-15.6, S0 + 1.2], [-5, S0 + 1.2]]) { addPolyFrustum(b, { cx: x, cz: z, y0: P - .4, y1: P + .3, r0: .72, r1: .72, sides: 10, hex: granite }); addPolyFrustum(b, { cx: x, cz: z, y0: P + .3, y1: B0, r0: .58, r1: .56, sides: 10, hex: pale, capTop: false }); }
for (let i = 0; i < 6; i++) addBox(b, X0 + 2.6 + i * 2.6, X0 + 3 + i * 2.6, B0 - .06, B0 - .02, 35.6, 36, 0xe6d4a4, GLOW, { bottom: true });
// Lobby doors in the round hall beside the passage.
{ const g = wallFrame('right', 0, X0 + .6, 36); slabs(g, -4.4, 6.4, 4, B0, { w: 1.6, h: 1 }); for (let i = 0; i < 4; i++) { panel(b, g, -2.6 + i * 1.4, -1.28 + i * 1.4, P + .05, P + 3, .05, 0x3a4a50, i % 2 ? GLOW : 0); bar(b, g, -2.68 + i * 1.4, -2.6 + i * 1.4, P, P + 3.1, .03, .14, metal); } bar(b, g, -2.7, 3.1, P + 3, P + 3.2, .03, 1.5, metal); }
// South wing east of the passage, with a colonnade towards the garden.
{ const Lb = TOP; run([X1, S1], [XE, S1], (f, l) => { slabs(f, 0, l, 3.4, P + 5, { w: 2.4, h: 1.5 }); lava(f, 0, l, P + 5, Lb); bar(b, f, 0, l, P + 4.9, P + 5.12, 0, .14, pale); for (let i = 0; i < 7; i++) { const u = (i + .5) * l / 7; for (const e of BOTH) slot(f, u + e * .62, P + .8, P + 3.3, .3); if (i % 2 === 0) slot(f, u, P + 6, P + 8, .8); } });
  run([XE, S0], [X1, S0], (f, l) => { plain(f, 0, l, 4, Lb, P + 5); for (let i = 0; i < 6; i++) slot(f, (i + .5) * l / 6, P + 1, P + 3.4, .7); }); run([X1, S0], [X1, S1], (f, l) => slabs(f, 0, l, P - 1, B0, { w: 2 }));
  const N = 9, cz = (S0 + S1) / 2, r = (S1 - S0) / 2; for (let i = 0; i < N; i++) { const a = Math.PI / 2 - i / N * Math.PI, c = Math.PI / 2 - (i + 1) / N * Math.PI; run([XE + Math.cos(a) * r, cz + Math.sin(a) * r], [XE + Math.cos(c) * r, cz + Math.sin(c) * r], (f, l) => { slabs(f, 0, l, 2.6, P + 5, { w: l, h: 1.4 }); lava(f, 0, l, P + 5, Lb, { w: l / 2 }); if (i % 3 === 1) slot(f, l / 2, P + 1, P + 3.6, .6); }); } }
vault(4.1, (S0 + S1) / 2, 25.6, 7.2, 'x', TOP + .65, 2.2, { over: .8, round: [0, 1] });

// West wing with its pergola, small roof dome and the paved link behind.
box(-37.2, -26.2, -35, 24.4, 3.2, P + 7.4, P + 4, 'lrb', [P + .9, P + 3]);
vault(-31.7, -5.3, 30.4, 5.5, 'z', P + 8, 2.3, { round: [0, 0], over: .8 }); dome(-31.7, -12.6, 3.7, P + 10.1, 1.1, { N: 14, J: 3, thick: .3, wall: .4 });
addBox(b, -41.8, -37.2, 3, P - .1, -35, 22, granite); for (let i = 0; i < 13; i++) { const z = -34 + i * 4.55; addBox(b, -41.4, -40.9, P - .1, P + 3.7, z - .25, z + .25, pale, 0, { top: false }); if (i < 12) addBox(b, -41.4, -37.2, P + 3.75, P + 3.95, z + 1.5, z + 1.9, pale, 0, { bottom: true }); } addBox(b, -41.6, -40.7, P + 3.7, P + 4.25, -34.6, 21, pale, 0, { bottom: true });
box(-26.2, -17.6, -18.6, -7, 3.4, P + 4, P + 3.4, 'fb', [P + .8, P + 2.6]); deck(-26.2, -17.6, -18.8, -6.8, P + 4.1, 0xa29b8f);

// Cross pavilion: dome over four vaults, green flat roofs in the corners.
const C = [13.8, -13.2], E = P + 7.6;
box(-3, 33.6, -32.4, 7.6, .4, P + 4.6, P + 3, 'flrb', [P + .9, P + 2.4]); deck(-3.2, 33.8, -32.6, 7.8, P + 4.7); deck(-7.6, -2.6, -6, 8, P + 2.6); box(-7.4, -3, -6, 7.8, 4, P + 2.4, P + 1.8, 'flb'); deck(5, 22.8, 7, 29, P + 4.1); box(5.2, 22.6, 7, 29, 4, P + 3.9, P + 3, 'lr', [P + .8, P + 2.4]);
vault(-1.4, C[1], 17.5, 5.9, 'x', E, 2.2, { round: [1, 0] }); vault(29.8, C[1], 16, 7.6, 'x', E, 2.6, { round: [0, 0] }); vault(C[0], -30, 15.4, 7, 'z', E, 2.5, { round: [0, 0] }); vault(C[0], 3, 15.4, 5.8, 'z', E, 2.2, { round: [0, 1] });
const arm = (p, q, y0, w) => run(p, q, (f, l) => { plain(f, 0, l, y0, E - .5, P + 3.4); for (let i = 0; i < w; i++) slot(f, (i + .5) * l / w, P + 4.7, P + 6.6, .45); });
arm([21.8, C[1] + 7.4], [45.2, C[1] + 7.4], .4, 5); arm([45.2, C[1] + 7.4], [45.2, C[1] - 7.4], .4, 3); arm([45.2, C[1] - 7.4], [21.8, C[1] - 7.4], .4, 5);
arm([20.6, -20], [20.6, -44.8], 0, 4); arm([20.6, -44.8], [7, -44.8], 0, 2); arm([7, -44.8], [7, -20], 0, 4);
for (const [cx, cz, r, a0, y] of [[-13, C[1], 5.7, Math.PI, 4], [C[0], 12.6, 5.6, Math.PI / 2, P + 4]]) for (let i = 0; i < 8; i++) { const a = a0 + Math.PI / 2 - i / 8 * Math.PI, c = a - Math.PI / 8; run([cx + Math.cos(a) * r, cz + Math.sin(a) * r], [cx + Math.cos(c) * r, cz + Math.sin(c) * r], (f, l) => { if (y < P) slabs(f, 0, l, y, P + 4, { w: l, h: 1.3 }); lava(f, 0, l, P + 4, E - .5, { w: l }); if (i % 2) slot(f, l / 2, P + 4.6, P + 6.4, .4); }); }
for (const s of BOTH) { run(s > 0 ? [-13, C[1] + 5.7] : [3, C[1] - 5.7], s > 0 ? [3, C[1] + 5.7] : [-13, C[1] - 5.7], (f, l) => plain(f, 0, l, 4, E - .5, P + 4)); run(s > 0 ? [C[0] + 5.6, 12.6] : [C[0] - 5.6, -1], s > 0 ? [C[0] + 5.6, -1] : [C[0] - 5.6, 12.6], (f, l) => lava(f, 0, l, P + 4, E - .5, { w: 2.6, h: .9 })); }
drum(C[0], C[1], 12, P + 4.6, P + 4.7, P + 9.3, { N: 20 }); dome(C[0], C[1], 13.2, P + 10, 3.3, { crown: .22 });

// Small round hall to the north and its green link.
drum(-14, -48.3, 8, 1, P + .6, P + 2.4, { N: 18, slots: i => i % 3 === 0 ? 0 : 0 }); dome(-14, -48.3, 9.2, P + 3.1, 2.2, { N: 20, J: 4, crown: .1, wall: 1.3 });
box(-19.6, -8, -42, -20, 1.4, P + 2.6, P + 1.6, 'lr', [P + .1, P + 1.2]); deck(-19.8, -7.8, -42.4, -19.8, P + 2.7);

// Court and forecourt paving in warm slabs with darker bands.
addBox(b, -26.2, 5.2, 4.4, P - .02, -6.8, S1 + 1, 0x8f887c); paving(b, -26, -3, 8.4, S1 + .9, P + .01, { size: 3.8, hex: 0xb0a190 }); addQuad(b, [-26, P + .005, 8.4], [-7.6, P + .005, 8.4], [-7.6, P + .005, -6.8], [-26, P + .005, -6.8], 0xa99b8b);
for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const x0 = -21.6 + i * 3.2, z = j => 44 + j * 2.8, y = j => P - .3 * j; addQuad(b, [x0 + .02, y(j + 1), z(j + 1) - .03], [x0 + 3.17, y(j + 1), z(j + 1) - .03], [x0 + 3.17, y(j), z(j)], [x0 + .02, y(j), z(j)], i === 2 ? 0x8b8072 : jitter(b, 0xb0a190, .05)); }
for (const [x, s] of [[-21.6, -1], [-2.4, 1]]) face(0x8d877b, [s, 0, 0], [x, 3, 44], [x, P, 44], [x, P - 1.5, 58], [x, 3, 58]); face(0x8d877b, [0, 0, 1], [-21.6, 3, 58], [-2.4, 3, 58], [-2.4, P - 1.5, 58], [-21.6, P - 1.5, 58]);
// Dark stone planter before the round hall, shrubs, a notice stand and lamps.
{ const g = [[-41, 47.6], [-34, 51.4], [-26.4, 50.4], [-22.2, 46.6]]; for (let i = 0; i < 3; i++) run(g[i], g[i + 1], (f, l) => { slabs(f, 0, l, 3.6, P + .5, { w: 1.8, h: .7, hex: 0x55585a, amount: .1 }); const m = f(l / 2, P + .5, -1.6); addBlob(b, { x: m[0], y: m[1] + .3, z: m[2], rx: 2.7, ry: .9, rz: 1.5, sub: 1, jit: .2, hex: 0x47582f, seed: 60 + i }); }); }
for (const [x, z, r] of [[2, 47, 1.4], [10, 46.8, 1.3], [1.5, 20, 1.5]]) addBlob(b, { x, y: x > 5 ? P - .9 : P, z, rx: r * 1.3, ry: r * .8, rz: r, sub: 1, jit: .2, hex: 0x4a5a33, seed: Math.round(x * 7 + z) });
addBox(b, -12.4, -10.4, P - .9, P + .15, 49.6, 50, metal); face(0xc9ced0, [0, .6, 1], [-12.6, P - .1, 50.25], [-10.2, P - .1, 50.25], [-10.2, P + .65, 49.6], [-12.6, P + .65, 49.6]);
for (const x of [-22.4, -1.6]) { addPolyFrustum(b, { cx: x, cz: 54, y0: 5, y1: P + 2.6, r0: .1, r1: .07, sides: 6, hex: metal }); addPolyFrustum(b, { cx: x, cz: 54, y0: P + 2.6, y1: P + 3.1, r0: .2, r1: .26, sides: 6, hex: 0xe6dcb8, bucket: GLOW }); }
await finishModel(b, id, { quantum: .002, fine: 1.35 });
