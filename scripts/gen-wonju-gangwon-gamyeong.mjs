// Gangwon provincial office of the Joseon dynasty, Wonju. Bays, roofs and gate order from the sources in the manifest; heights estimated.
// Origin is the centre of Seonhwadang, front +Z.
import { Kit, C, hall, rail, wall, stairs, boardDoors, podium } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 1395, emissive: [0.72, 0.5, 0.24] });
const TIM = '#6d4432', GRN = C.green;

// Seonhwadang, 7 x 4 bays: open boarded hall on the west, lattice rooms on the east
hall(k, { bx: [2.6, 2.9, 2.9, 3.1, 2.9, 2.9, 2.6], bz: [2.1, 3, 3, 2.1], base: 1.05, colH: 3.35, over: 1.65, rise: 4.0, bracket: 'ik', painted: true, double: true, r: 0.22, sides: 6, rows: 3, pitch: 0.56, rafters: 1.3, lift: 0.5, porch: true,
  colCol: C.red, beamCol: GRN, wood: TIM, faces: { s: ['open', 'open', 'open', 'open', 'open', 'door', 'door'], n: ['door', 'wall', 'door', 'door', 'door', 'wall', 'window'], e: ['open', 'door', 'window', 'wall'], w: ['open', 'open', 'door', 'wall'] },
  glow: ['s5', 's6', 'e1'], steps: [{ side: 's', at: 0, w: 2.6 }, { side: 's', at: -6, w: 2 }, { side: 's', at: 6, w: 2 }] });
{ // inner rear wall of the open hall, boarded floor and four inner posts, name board
  const f = k.at(0, 0, 0, 1.05);
  f.box(-9.8, 4.2, 0.02, 0.42, -5.0, 2.95, C.board, { skip: 'bn', low: 0.55 });
  for (let i = 0; i < 7; i++) f.box(-9.8 + 2 * i, -9.8 + 2 * i + 1.97, 0.42, 0.435, -5.0, 2.95, C.timber, { skip: 'bnew', amt: 0.18 });
  for (const x of [-7.35, -4.45, -1.55, 1.55, 4.45]) f.cyl(x, -2.9, 0.42, 3.4, 0.2, 0.19, 5, C.red, { low: 0.7 });
  f.box(-1.15, 1.15, 3.42, 4.25, 5.18, 5.3, '#1c1d1f', { skip: 'n' }); f.box(-1.28, 1.28, 3.32, 3.42, 5.16, 5.34, C.teal, { skip: '' }); f.box(-1.28, 1.28, 4.25, 4.35, 5.16, 5.34, C.teal);
  for (const [i, x] of [-0.7, 0, 0.7].entries()) for (const [dx, dy, w, h] of [[-0.16, 3.62, 0.32, 0.05], [-0.18, 3.82, 0.36, 0.05], [-0.13, 4.02, 0.26, 0.05], [-0.025, 3.56 + i * 0.03, 0.05, 0.58], [-0.16, 3.6, 0.05, 0.24], [0.11, 3.6, 0.05, 0.24]]) f.poly([[x + dx, dy, 5.305], [x + dx + w, dy, 5.305], [x + dx + w, dy + h, 5.305], [x + dx, dy + h, 5.305]], '#d8c48a');
}

// Pojeongnu, two storeys, 3 x 2 bays, open upper floor with balustrade
{
  const f = k.at(-4.2, 56.5, 0, 1), bx = [2.55, 2.9, 2.55], bz = [2.5, 2.5], X = 4, Z = 2.5, F = 3.3;
  podium(f, X + 0.9, Z + 0.9, 0.35, { steps: [] });
  for (const x of [-4, -1.45, 1.45, 4]) for (const z of [-2.5, 0, 2.5]) { f.cyl(x, z, 0.3, 0.95, 0.31, 0.25, 6, C.stoneHi, { low: 0.8 }); f.cyl(x, z, 0.95, F, 0.22, 0.21, 6, C.red, { low: 0.85 }); }
  for (const z of [-2.5, 0, 2.5]) f.beam([-4.5, F - 0.2, z], [4.5, F - 0.2, z], 0.26, 0.34, GRN, { ends: 'both', endCol: C.ochre });
  for (const x of [-4, -1.45, 1.45, 4]) f.beam([x, F - 0.05, -3.2], [x, F - 0.05, 3.2], 0.22, 0.28, C.red, { ends: 'both', endCol: C.greenHi });
  f.box(-4.75, 4.75, F + 0.09, F + 0.22, -3.25, 3.25, C.board, { skip: '' });
  for (let i = 0; i < 9; i++) f.beam([-4.6 + i * 1.147, F + 0.02, -3.22], [-4.6 + i * 1.147, F + 0.02, 3.22], 0.13, 0.14, C.timber, { ends: 'both', top: false });
  const y = F + 0.22, r = 0.9; for (const [a, c] of [[[-4.6, y, 3.12], [4.6, y, 3.12]], [[4.6, y, 3.12], [4.6, y, -3.12]], [[4.6, y, -3.12], [-3.4, y, -3.12]], [[-4.6, y, -3.12], [-4.6, y, 3.12]]]) rail(f, a, c, r, C.red, 1.15);
  hall(f.at(0, 0, 0, y), { bx, bz, base: 0, colH: 2.65, over: 1.6, rise: 2.6, bracket: 'ik', painted: true, double: true, lift: 0.55, pitch: 0.45, rows: 2, rafters: 0.75, sides: 6, colCol: C.red, beamCol: GRN, faces: { s: 'open', n: 'open', e: 'open', w: 'open' } });
  f.box(-1.3, 1.3, y + 2.05, y + 2.65, 2.74, 2.84, '#1c1d1f'); f.box(-1.4, 1.4, y + 2.65, y + 2.74, 2.72, 2.88, C.teal); f.box(-1.4, 1.4, y + 1.97, y + 2.05, 2.72, 2.88, C.teal, { skip: '' });
  for (const x of [-0.8, 0, 0.8]) for (const [dx, dy, w, h] of [[-0.18, 0.1, 0.36, 0.05], [-0.15, 0.27, 0.3, 0.05], [-0.18, 0.43, 0.36, 0.05], [-0.025, 0.08, 0.05, 0.42]]) f.poly([[x + dx, y + 2.05 + dy, 2.845], [x + dx + w, y + 2.05 + dy, 2.845], [x + dx + w, y + 2.05 + dy + h, 2.845], [x + dx, y + 2.05 + dy + h, 2.845]], '#d8c48a');
  // board doors on the middle line, all three bays, and the ladder stair behind
  for (const x of [-2.72, 0, 2.72]) boardDoors(f.at(x, 0), 2.2, 0.35, 2.35, { open: 1.25 });
  stairs(f.at(-3.95, -3.3, Math.PI), 1.0, F + 0.2, { rise: 0.22, tread: 0.24, cheek: true, color: C.board, y0: 0.05 });
}

// Jungsammun and Naesammun: gable gates of three bays, the middle bay raised
const gate = (x, z, w, d, h, name, g) => {
  const f = k.at(x, z, 0, g);
  hall(f, { lod: 1, bx: [w, 2.9, w], bz: [d], base: 0.3, podiumOut: 0.5, steps: [], colH: h, over: 1, overEnd: 0.75, rise: 1.5, kind: 'matbae', bracket: 'none', painted: true, r: 0.16, pitch: 0.45, rows: 2, rafters: 0.9, lift: 0.18, colCol: C.red, beamCol: GRN, faces: { s: 'open', n: 'open', e: 'wall', w: 'wall' }, sides: 6 });
  for (const [cx, bw] of [[-(w + 2.9) / 2, w], [(w + 2.9) / 2, w], [0, 2.9]]) { if (cx || z > 30) boardDoors(f.at(cx, 0), bw - 0.4, 0.32, h - 0.45, { open: 1.35 }); f.box(cx - bw / 2, cx - bw / 2 + 0.2, 0.3, h + 0.2, -0.1, 0.1, C.red); }
  if (name) f.box(-0.7, 0.7, h + 0.05, h + 0.5, d / 2 + 0.2, d / 2 + 0.28, '#26272a');
};
gate(0, 41, 2.3, 3.2, 3.3, true, 1.05); gate(2, 25.5, 2.2, 3.0, 3.1, true, 0.25);

// Cheongundang, L-shaped living quarters beside the hall
{
  const f = k.at(-25.2, 1.5);
  hall(f.at(0, 0, 0), { lod: 2, bx: [2.4, 2.4, 2.4, 2.4, 2.4], bz: [2.6, 1.6], base: 0.55, podiumOut: 0.7, colH: 2.6, over: 1.05, rise: 2.0, bracket: 'none', r: 0.13, pitch: 0.65, rows: 2, rafters: 1.6, lift: 0.25, porch: true, faces: { s: ['door', 'door', 'open', 'door', 'open'], n: ['window', 'window', 'door', 'window', 'wall'], e: ['wall', 'open'], w: ['window', 'open'] }, glow: ['s0', 's1'], steps: [{ side: 's', at: 0, w: 1.6 }], sides: 6 });
  hall(f.at(-4.4, 6.6, 0), { lod: 2, bx: [3.4], bz: [2.6, 2.6], base: 0.55, podiumOut: 0.7, colH: 2.45, over: 1.0, rise: 1.7, kind: 'paljak', bracket: 'none', r: 0.13, pitch: 0.55, rows: 2, rafters: 1.2, lift: 0.2, faces: { s: 'window', n: 'open', e: ['door', 'door'], w: ['wall', 'window'] }, glow: ['e0'], steps: [{ side: 'e', at: 0, w: 1.4 }], sides: 6 });
}

// side ranges
const range = (x, z, ry, n, w) => hall(k.at(x, z, ry), { lod: 2, bx: Array(n).fill(w), bz: [3.6], base: 0.45, podiumOut: 0.6, colH: 2.5, over: 0.85, overEnd: 0.6, rise: 1.6, kind: 'matbae', bracket: 'none', r: 0.13, pitch: 1.1, rows: 1, rafters: 3, lift: 0.1, faces: { s: Array.from({ length: n }, (_, i) => i % 3 === 1 ? 'window' : 'door'), n: 'wall', e: 'wall', w: 'wall' }, glow: ['s1', 's3'], steps: [{ side: 's', at: 0, w: 1.4 }], sides: 4 });
range(28.7, -13.9, -Math.PI / 2, 4, 4.5); range(-35.4, -20.3, Math.PI / 2, 5, 4.3);

// rear garden: square pond, island pavilion on stone posts, bridge
{
  const px = 1, pz = -37, HX = 11, HZ = 9, f = k.at(px, pz);
  const ring = [[-HX, HZ, HX, HZ, 0], [HX, HZ, HX, -HZ, 0], [HX, -HZ, -HX, -HZ, 0], [-HX, -HZ, -HX, HZ, 0]];
  for (const [x0, z0, x1, z1] of ring) {
    const L = Math.hypot(x1 - x0, z1 - z0), g = f.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.round(L / 3);
    for (let i = 0; i < n; i++) { const a = L * i / n + 0.02, c = L * (i + 1) / n; g.box(a, c, 0.0, 0.42, -0.35, 0.35, C.stoneHi, { amt: 0.12, low: 0.8 }); }
    g.poly([[0, -4, 0.3], [L, -4, 0.3], [L, 0, 0.3], [0, 0, 0.3]], C.stoneDark);
  }
  f.poly([[-HX, 0.14, HZ], [HX, 0.14, HZ], [HX, 0.14, -HZ], [-HX, 0.14, -HZ]], [[0.03, 0.075, 0.07], [0.045, 0.1, 0.09], [0.03, 0.07, 0.075], [0.05, 0.1, 0.08]]);
  for (let i = 0; i < 6; i++) { const a = k.rng() * 6.3, r = 5.5 + k.rng() * 3, x = Math.cos(a) * r * 1.1, z = Math.sin(a) * r * 0.85, s = 0.25 + k.rng() * 0.3, P = []; for (let j = 0; j < 6; j++) P.push([x + Math.sin(j) * s, 0.17, z + Math.cos(j) * s]); f.poly(P, k.v('#4c7a3a', 0.2)); }
  f.box(-3.2, 3.2, -0.2, 0.75, -3.2, 3.2, C.stone, { low: 0.7 });
  const p = f.at(0, 0, 0, 0.75);
  for (const x of [-2.1, 0, 2.1]) for (const z of [-2.1, 0, 2.1]) if (x || z) p.cyl(x, z, 0, 1.1, 0.2, 0.17, 4, C.stoneHi);
  p.box(-2.75, 2.75, 1.1, 1.28, -2.75, 2.75, C.board, { skip: '' });
  for (const [a, c] of [[[-2.65, 1.28, 2.65], [-0.7, 1.28, 2.65]], [[0.7, 1.28, 2.65], [2.65, 1.28, 2.65]], [[2.65, 1.28, 2.65], [2.65, 1.28, -2.65]], [[2.65, 1.28, -2.65], [-2.65, 1.28, -2.65]], [[-2.65, 1.28, -2.65], [-2.65, 1.28, 2.65]]]) rail(p, a, c, 0.75, C.red, 1.7);
  hall(p.at(0, 0, 0, 1.28), { lod: 1, bx: [2.1, 2.1], bz: [2.1, 2.1], base: 0, colH: 2.5, over: 1.35, rise: 2.3, bracket: 'ik', painted: true, double: false, lift: 0.5, split: 0.6, pitch: 0.55, rows: 2, rafters: 1.1, colCol: C.red, beamCol: GRN, r: 0.14, faces: { s: 'open', n: 'open', e: 'open', w: 'open' }, sides: 6 });
  for (let i = 0; i < 8; i++) { const a = 9.4 - i * 0.8, c = a - 0.8, y = t => 0.55 + 1.35 * Math.sin((9.4 - t) / 6.6 * Math.PI / 2); f.beam([0, y(a), a], [0, y(c), c], 1.5, 0.14, C.board, { ends: '' }); }
  for (const s of [-0.72, 0.72]) for (let i = 0; i < 4; i++) { const y = t => 0.55 + 1.35 * Math.sin((9.4 - t) / 6.6 * Math.PI / 2), a = 9.4 - i * 1.65, c = a - 1.65; f.beam([s, y(a) + 0.75, a], [s, y(c) + 0.75, c], 0.08, 0.08, C.red, { ends: '' }); f.beam([s, y(a), a], [s, y(a) + 0.78, a], 0.09, 0.09, C.red); }
}
// garden pavilions on the mapped footprints
const pav = (x, z, ry, bx, bz, o = {}) => hall(k.at(x, z, ry), { lod: 2, bx, bz, base: 0.6, podiumOut: 0.8, colH: 2.7, over: 1.1, rise: 1.9, bracket: 'ik', painted: true, pitch: 0.65, rows: 2, rafters: 1.6, lift: 0.35, r: 0.14, colCol: C.red, beamCol: GRN, sides: 6, faces: { s: 'door', n: 'wall', e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 1.6 }], ...o });
pav(-20.9, -46.3, Math.PI / 2, [2.4, 2.6, 2.4], [2.8], { bracket: 'none', kind: 'matbae', overEnd: 0.7, faces: { s: ['door', 'open', 'door'], n: 'wall', e: 'window', w: 'window' }, glow: ['s0'] });

// yard walls with openings at the gates
const W = (p, o) => wall(k, p, { h: 2.1, seg: 13, ...o });
W([[-14.5, 41, 1], [-3.9, 41, 1]]); W([[3.9, 41, 1], [27, 41, 0.9]]); W([[-14.5, 41, 1], [-14.5, 25.5, 0.7]]); W([[-14.5, 25.5, 0.7], [-1.9, 25.5, 0.3]]); W([[5.9, 25.5, 0.2], [27, 25.5, 0.1]]); W([[27, 41, 0.9], [27, 25.5, 0.1], [27, -2, 0]]);
W([[-14.5, 25.5, 0.7], [-34, 25.5, 1], [-34, -7, 0.2]]); W([[27, -26], [27, -49], [-16, -49]]);
await k.save('wonju-gangwon-gamyeong');
