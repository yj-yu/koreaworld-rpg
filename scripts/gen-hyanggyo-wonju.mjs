// Wonju Hyanggyo: shrine above, lecture hall below, on terraces that follow the hillside. Plan measured on satellite pictures, finishes from photographs.
// The front is +Z (south). Heights are relative to the ground at the origin, just south west of the shrine centre.
import { Kit, C, hall, stairs } from './regional-landmarks/gangwon/wonju-hanok.mjs';
import { shed, wall } from './regional-landmarks/gangwon/wonju-light.mjs';

const k = new Kit({ seed: 1422, emissive: [0.7, 0.5, 0.25] }), PINK = '#cf918c', JADE = '#3d9c88', FRAME = '#7a2c27', GRN = '#2f7f70', BLUE = '#2747b8', FIRE = '#e0592f';
const quad = (f, a, b, y0, y1, z, c, u = 0) => f.poly([[a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z]], c, u);
// jade louvred leaves in a dark red frame, on the +z wall of f
const door = (f, x, w, y0, y1, z, lit) => { quad(f, x - w / 2 - 0.1, x + w / 2 + 0.1, y0 - 0.1, y1 + 0.1, z + 0.02, FRAME); quad(f, x - w / 2, x + w / 2, y0, y1, z + 0.035, lit ? '#f0d9a6' : JADE, lit ? 2 : 0); quad(f, x - 0.03, x + 0.03, y0, y1, z + 0.05, FRAME); for (const t of [0.12, 0.5, 0.88]) quad(f, x - w / 2, x + w / 2, y0 + (y1 - y0) * t - 0.025, y0 + (y1 - y0) * t + 0.025, z + 0.05, '#2c7a6b'); };
const post = (f, x, y0, y1, z, r = 0.15) => f.box(x - r, x + r, y0, y1, z - r, z + r, FRAME, { skip: 'bt' });
// red and blue roundel on a gate leaf
const disc = (f, x, y, z, r) => { const n = 14, P = i => [x + Math.cos(i * 2 * Math.PI / n) * r, y + Math.sin(i * 2 * Math.PI / n) * r, z], S = t => [x + (t * 2 - 1) * r, y + Math.sin(t * 2 * Math.PI) * r * -0.36, z]; const m = [0, 0.25, 0.5, 0.75, 1].map(S);
  for (const [s, c] of [[1, FIRE], [-1, BLUE]]) { const arc = []; for (let i = 0; i <= n / 2; i++) arc.push(s > 0 ? P(i) : P(n - i)); for (let i = 0; i < n / 2; i++) { const e = q => m[Math.min(4, Math.max(0, Math.round((1 - q / (n / 2)) * 4)))], q = [arc[i], arc[i + 1], e(i + 1), e(i)]; f.poly(s > 0 ? q : q.reverse(), c); } } };
const sign = (f, xs, y, z, c) => { for (const [i, x] of xs.entries()) for (const [dx, dy, w, h] of [[-0.17, 0.03 + i * 0.03, 0.34, 0.06], [-0.13, 0.21, 0.28, 0.05], [-0.18, 0.38, 0.36, 0.05], [-0.03, 0, 0.06, 0.46]]) quad(f, x + dx, x + dx + w, y + dy, y + dy + h, z, c); };

// Daeseongjeon, 3 x 3 bays, gable roof, open front porch
{
  const f = k.at(1.7, -2.4, 0, -0.9);
  hall(f, { lod: 1, painted: true, colCol: FRAME, beamCol: GRN, wood: JADE, panel: PINK, gable: PINK, bx: [3.3, 3.7, 3.3], bz: [3.1, 3.1, 2.9], base: 1.9, podiumOut: 1.05, colH: 3.3, over: 1.35, overEnd: 1.2, rise: 3.7, kind: 'matbae', bracket: 'ik', double: true, r: 0.2, sides: 6, pitch: 0.62, rows: 3, rafters: 0.8, lift: 0.3, porch: true,
    faces: { s: 'door', n: 'wall', e: ['wall', 'wall', 'open'], w: ['open', 'wall', 'wall'] }, glow: ['s1'], steps: [{ side: 's', at: -3.4, w: 1.8 }, { side: 's', at: 3.4, w: 1.8 }] });
  f.box(-1, 1, 5.05, 5.75, 4.65, 4.77, '#20242a', { skip: 'n' }); sign(f, [-0.6, 0, 0.6], 5.15, 4.78, '#ddd6c0');
}

// Dongmu and Seomu face each other across the shrine court, seven bays each
const mu = (x, y, ry) => {
  const f = k.at(x, 2.5, ry, y); shed(f, 11.2, 2.4, 2.7, { base: 1.2, rise: 1.8, over: 0.95, pitch: 1.05, rafters: 1.3, body: PINK, gable: PINK, trim: FRAME, beam: GRN });
  for (let i = 0; i < 7; i++) { const c = -9.6 + i * 3.2; if (i) post(f, c - 1.6, 1.2, 3.8, 2.38); if (i % 3 !== 2) door(f, c, 1.5, 1.45, 3.35, 2.4); } quad(f, -11, 11, 2.3, 2.4, 2.42, FRAME); quad(f, -11, 11, 1.2, 1.32, 2.42, FRAME); stairs(f.at(0, 2.96), 1.6, 1.2, { rise: 0.24, cheek: false });
};
mu(-12.2, -2.7, Math.PI / 2); mu(16, -0.6, -Math.PI / 2);

// raised middle bay gate with lower side bays, roundels on every leaf
const gate = (x, z, y, w, m, h, { leaf, open }) => {
  const f = k.at(x, z, 0, y), o = { base: 0.4, open: true, ends: false, trim: FRAME, beam: GRN, gable: FRAME };
  shed(f, m / 2, 1.35, h + 0.75, { ...o, over: 1.05, overEnd: 0.75, rise: 1.45, pitch: 0.62, rafters: 0.62, rows: 2 });
  for (const s of [1, -1]) {
    const g = f.at(s * (m / 2 + w / 2 + 0.1), 0); shed(g, w / 2 + 0.05, 1.2, h - 0.35, { ...o, over: 0.95, overEnd: 0.5, rise: 1.15, pitch: 0.62, rafters: 0.62, rows: 1 });
    f.box(s * (m / 2 + w + 0.1) - 0.05, s * (m / 2 + w + 0.1) + 0.05, 0.4, h + 0.1, -1.2, 1.2, PINK, { skip: 'btns' });
    if (open) g.at(-s * w / 2 + 0.05, 0, s > 0 ? -1.2 : Math.PI + 1.2).box(0, w - 0.25, 0.5, h - 0.2, -0.04, 0.04, leaf, { skip: 'b' }); else { g.box(-w / 2 + 0.1, w / 2 - 0.1, 0.5, h - 0.2, -0.04, 0.04, leaf, { skip: 'b' }); disc(g, 0, 1.55, 0.06, 0.62); }
  }
  f.box(-m / 2 + 0.14, m / 2 - 0.14, 0.5, h, -0.04, 0.04, leaf, { skip: 'b' }); disc(f, 0, 1.75, 0.06, 0.78); disc(f.at(0, 0, Math.PI), 0, 1.75, 0.06, 0.78); quad(f, -m / 2, m / 2, h, h + 0.8, 0.02, GRN); f.box(-m / 2, m / 2, h - 0.02, h + 0.12, -0.08, 0.08, FRAME, { skip: 'ew' });
  stairs(f.at(0, 2.0), m, 0.4, { rise: 0.2, cheek: false });
};
gate(1.2, 13.3, -1.9, 1.9, 2.2, 2.6, { leaf: '#8a3029', open: false });

// Myeongnyundang, five bays, pink walls and jade shutters on a low rubble terrace
{
  const f = k.at(3.5, 21.6, 0, -3.3);
  shed(f, 8.4, 2.7, 3.0, { kind: 'paljak', base: 0.95, over: 1.25, rise: 2.5, pitch: 0.75, rafters: 0.7, rows: 2, lift: 0.45, body: PINK, trim: FRAME, beam: GRN });
  for (const n of [0, 1]) { const g = f.at(0, 0, n * Math.PI); for (const x of [-4.9, -1.65, 1.65, 4.9]) post(g, x, 0.95, 3.95, 2.7, 0.17); for (const [i, x] of [-6.6, -3.25, 0, 3.25, 6.6].entries()) door(g, x, i === 2 ? 2.7 : 1.35, 1.55, 3.3, 2.7, !n && i === 1); quad(g, -8.4, 8.4, 0.95, 1.2, 2.73, C.stoneHi); quad(g, -8.4, 8.4, 1.2, 1.32, 2.73, FRAME); }
  f.box(-1.15, 1.15, 3.55, 4.05, 2.95, 3.05, FRAME); sign(f, [-0.65, 0, 0.65], 3.58, 3.06, '#3a49b0');
  // rubble front of the terrace
  for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) { const a = -9.3 + i * 1.16 + (j % 2) * 0.4; quad(f, a, a + 1.1, -0.1 + j * 0.33, 0.2 + j * 0.33, 3.9, k.v('#b9a689', 0.2)); } f.box(-9.4, 9.8, -4, 0.92, 3, 3.86, '#8a7d68', { skip: 'b' }); for (const x of [-4.9, 4.9]) stairs(f.at(x, 3.95), 1.5, 0.95, { rise: 0.24, cheek: false });
}

// Dongjae and Seojae with a timber lean-to in front
const jae = (x, y, ry) => {
  const f = k.at(x, 31.8, ry, y); shed(f, 5.4, 2.5, 2.6, { base: 0.8, rise: 1.9, over: 1.0, overEnd: 0.8, pitch: 0.95, rafters: 1.2, body: PINK, gable: PINK, trim: FRAME, beam: GRN });
  for (const i of [-1, 0, 1]) { door(f, i * 3.5, 1.5, 1.1, 3.0, 2.5, i === -1); if (i) post(f, i * 1.8, 0.8, 3.4, 2.48); } quad(f, -5.3, 5.3, 1.9, 2.0, 2.51, FRAME); for (const e of [1, -1]) { const g = f.at(0, 0, e * Math.PI / 2); quad(g, -2.5, 2.5, 1.95, 2.07, 5.42, FRAME); post(g, 0, 0.8, 3.4, 5.36); }
  for (const u of [-5, 0, 5]) f.box(u - 0.11, u + 0.11, -0.4, 2.75, 4.3, 4.52, '#4a3a30', { skip: 'b' }); f.poly([[-5.6, 2.8, 4.9], [5.6, 2.8, 4.9], [5.6, 3.55, 2.5], [-5.6, 3.55, 2.5]], '#4c5358'); f.poly([[-5.6, 2.72, 4.9], [5.6, 2.72, 4.9], [5.6, 2.86, 4.9], [-5.6, 2.86, 4.9]], '#4a3a30'); f.box(-4.6, 4.6, 0.8, 1.2, 2.55, 3.0, '#4a3a30', { skip: 'nb' });
};
jae(-9.8, -6.1, Math.PI / 2); jae(19, -2.8, -Math.PI / 2);

// outer gate at the head of the long granite stair, three lanes above and one wide flight below
gate(4, 44.4, -7.7, 2.3, 2.6, 2.9, { leaf: JADE, open: true });
{
  const f = k.at(4, 46.6), n = 29, Y = i => -7.3 - 0.125 * Math.min(i, 18) - 0.165 * Math.max(0, i - 18);
  for (let i = 0; i < n; i++) { const wide = i > 17, W = wide ? 3.6 : 2.7, z = i * 0.66 + (wide ? 1.2 : 0), t = Y(i + 1); f.box(-W, W, t - 0.7, t, z, z + 0.67 + (i === 17 ? 1.2 : 0), k.v(C.stoneHi, 0.08), { skip: 'nbew' }); }
  for (const x of [-2.75, -0.9, 0.9, 2.75]) f.beam([x, Y(0) + 0.05, 0], [x, Y(18) + 0.05, 11.9], 0.28, 0.4, '#d5d0c4', { ends: 'both' }); for (const x of [-3.7, 3.7]) f.beam([x, Y(18) + 0.05, 13], [x, Y(29), 20.4], 0.34, 0.6, '#d5d0c4', { ends: 'both' });
  for (const s of [1, -1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = s * (3.1 + i * 1.5), b = s * (4.54 + i * 1.5), q = [Math.min(a, b), Math.max(a, b)]; quad(f, q[0], q[1], -11.4 + j * 0.62, -10.82 + j * 0.62, 12.1, k.v('#b9a689', 0.2)); }
  for (const s of [1, -1]) f.box(Math.min(s * 3, s * 12.2), Math.max(s * 3, s * 12.2), -13, -10.15, 10.6, 12.06, '#8a7d68', { skip: 'nb' });
}
// red arrow gate on the approach
{
  const f = k.at(4.4, 72, 0, -13); for (const x of [-3, 3]) { f.cyl(x, 0, -0.6, 0.5, 0.42, 0.36, 6, C.stoneHi, { cap: true }); f.cyl(x, 0, 0.5, 6.6, 0.19, 0.17, 6, FRAME); f.cyl(x, 0, 6.6, 6.95, 0.22, 0.05, 6, FRAME); }
  for (const y of [5.3, 5.95]) f.beam([-3.7, y, 0], [3.7, y, 0], 0.14, 0.17, FRAME, { ends: 'both' }); for (let i = 0; i < 11; i++) f.box(-2.5 + i * 0.5 - 0.025, -2.5 + i * 0.5 + 0.025, 5.1, i === 5 ? 7.1 : 6.8, -0.025, 0.025, '#5a2a26', { skip: 'b' }); f.cyl(0, 0, 6.15, 6.5, 0.02, 0.2, 5, FIRE); f.cyl(0, 0, 6.5, 6.8, 0.2, 0.02, 5, BLUE);
}

// boundary and cross walls, sloping with the hill
const W = (p, h = 1.9) => wall(k, p, h, '#b7ad99');
W([[-16, -9.4, 0.2], [-15.8, 15.2, -4.1], [-16, 26, -5.3], [-18.5, 39.8, -8.1], [-7.4, 45.4, -8.4], [-0.5, 45.2, -7.9]]); W([[8.5, 45.2, -7.2], [22.4, 44.8, -5.9], [21, 15.2, 0.3], [20.4, -9.6, 2.5], [1.7, -9.7, 1.6], [-16, -9.4, 0.2]]);
W([[-15.8, 15.2, -4.1], [-2.6, 15.2, -2.2]]); W([[5, 15.2, -1.4], [21, 15.2, 0.3]]);
await k.save('hyanggyo-wonju');
