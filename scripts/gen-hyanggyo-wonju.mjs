// Wonju Hyanggyo: shrine above, lecture hall below, on terraces that follow the hillside.
// Origin is the centre of Daeseongjeon, front +Z (south). Heights are relative to the ground there.
import { Kit, C, hall, wall, stairs, boardDoors } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 1422, emissive: [0.7, 0.5, 0.25] }), GRN = C.green, WOOD = '#6b4a36';
const shrine = { painted: true, colCol: C.red, beamCol: GRN, wood: C.redDark };

// Daeseongjeon, 3 x 3 bays, gable roof, open front porch
hall(k.at(0, 0, 0, -1.3), { ...shrine, bx: [3.1, 3.4, 3.1], bz: [2.8, 2.8, 2.4], base: 2.3, podiumOut: 1.05, colH: 3.3, over: 1.45, overEnd: 1.25, rise: 3.6, kind: 'matbae', bracket: 'ik', double: true, relief: true, r: 0.2, pitch: 0.4, rows: 4, rafters: 0.7, lift: 0.3, porch: true,
  faces: { s: ['door', 'door', 'door'], n: 'wall', e: ['wall', 'wall', 'open'], w: ['open', 'wall', 'wall'] }, glow: ['s1'], steps: [{ side: 's', at: -3.2, w: 1.7 }, { side: 's', at: 3.2, w: 1.7 }] });
k.box(-0.95, 0.95, 4.25, 4.95, 4.12, 4.24, '#20242a', { skip: '' }); k.box(-1.05, 1.05, 4.95, 5.04, 4.08, 4.28, C.teal); k.box(-1.05, 1.05, 4.16, 4.25, 4.08, 4.28, C.teal, { skip: '' });
for (const x of [-0.6, 0, 0.6]) for (const [dx, dy, w, h] of [[-0.15, 0.1, 0.3, 0.05], [-0.18, 0.28, 0.36, 0.05], [-0.13, 0.46, 0.26, 0.05], [-0.025, 0.08, 0.05, 0.5]]) k.poly([[x + dx, 4.3 + dy, 4.245], [x + dx + w, 4.3 + dy, 4.245], [x + dx + w, 4.3 + dy + h, 4.245], [x + dx, 4.3 + dy + h, 4.245]], '#ddd6c0');

// Dongmu and Seomu face each other across the shrine court
const mu = (x, y, ry) => hall(k.at(x, 5.5, ry, y), { ...shrine, lod: 1, bx: [3.1, 3.1, 3.1, 3.1, 3.1, 3.1], bz: [3.2, 1.5], base: 1.3, podiumOut: 0.8, colH: 2.6, over: 0.95, overEnd: 0.75, rise: 1.8, kind: 'matbae', bracket: 'none', r: 0.14, pitch: 0.58, rows: 2, rafters: 1.1, lift: 0.18, porch: true, sides: 5,
  faces: { s: ['door', 'wall', 'door', 'door', 'wall', 'door'], n: 'wall', e: ['wall', 'open'], w: ['open', 'wall'] }, steps: [{ side: 's', at: 0, w: 1.5 }] });
mu(-11, -2.7, Math.PI / 2); mu(14.5, -1.1, -Math.PI / 2);

// three-bay inner gate in the cross wall
const gate = (x, z, y, w, m, h, o = {}) => {
  const f = k.at(x, z, 0, y);
  hall(f, { ...shrine, lod: 1, bx: [w, m, w], bz: [2.3], base: 0.4, podiumOut: 0.6, colH: h, over: 0.95, overEnd: 0.7, rise: 1.45, kind: 'matbae', bracket: 'none', r: 0.15, pitch: 0.46, rows: 2, rafters: 0.7, lift: 0.18, sides: 6, faces: { s: 'open', n: 'open', e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 2 }], ...o });
  for (const [cx, bw] of [[-(w + m) / 2, w], [(w + m) / 2, w], [0, m]]) boardDoors(f.at(cx, 0), bw - 0.36, 0.42, h - 0.25, { open: cx ? 0.05 : 1.35 });
  for (const cx of [-m / 2, m / 2]) for (const s of [1, -1]) k.at(x, z, 0, y).box(cx - 0.09, cx + 0.09, 0.4, h + 0.3, -0.12, 0.12, C.red);
};
gate(2.2, 18.4, -2.2, 1.7, 2.1, 2.5);

// Myeongnyundang, 5 bays, open boarded middle with rooms at both ends
hall(k.at(2.5, 25, 0, -3.7), { bx: [2.6, 2.6, 2.8, 2.6, 2.6], bz: [2.3, 2.3], base: 1.5, podiumOut: 0.9, colH: 2.9, over: 1.2, rise: 2.5, bracket: 'ik', r: 0.17, pitch: 0.46, rows: 3, rafters: 0.62, lift: 0.4, colCol: WOOD, beamCol: WOOD, wood: WOOD, sides: 8,
  faces: { s: ['window', 'open', 'open', 'open', 'window'], n: ['wall', 'door', 'door', 'door', 'wall'], e: ['wall', 'window'], w: ['window', 'wall'] }, glow: ['s0', 's4'], steps: [{ side: 's', at: 0, w: 2.2 }] });
k.box(-4, 9, -2.2, -1.85, 22.8, 27.2, C.board, { skip: 'bn', low: 0.6 });

// Dongjae and Seojae
const jae = (x, y, ry) => hall(k.at(x, 34.8, ry, y), { lod: 1, bx: [2.5, 2.7, 2.5], bz: [2.6, 1.6], base: 1.0, podiumOut: 0.7, colH: 2.5, over: 1.05, overEnd: 0.8, rise: 1.8, kind: 'matbae', bracket: 'none', r: 0.14, pitch: 0.5, rows: 2, rafters: 0.9, lift: 0.18, porch: true, sides: 6, colCol: WOOD, beamCol: WOOD, wood: WOOD,
  faces: { s: ['door', 'open', 'door'], n: ['window', 'door', 'window'], e: ['wall', 'open'], w: ['open', 'wall'] }, glow: ['s0'], steps: [{ side: 's', at: 0, w: 1.4 }] });
jae(-10.5, -7.6, Math.PI / 2); jae(18, -5.0, -Math.PI / 2);

// outer gate
gate(3.5, 45.5, -8.7, 1.9, 2.4, 2.9, { rise: 1.7, over: 1.1 });

// terrace fronts and flights on the axis
const terrace = (x0, x1, z, y0, y1) => { const n = Math.round((x1 - x0) / 1.1), rows = Math.max(2, Math.round((y1 - y0) / 0.42)); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? 0.5 : 0, a = x0 + (x1 - x0) * (i + o) / n, c = Math.min(x1, a + (x1 - x0) / n), h = (y1 - y0) / rows; if (c - a > 0.2) k.poly([[a + 0.02, y0 + j * h + 0.015, z], [c - 0.02, y0 + j * h + 0.015, z], [c - 0.02, y0 + (j + 1) * h - 0.015, z], [a + 0.02, y0 + (j + 1) * h - 0.015, z]], k.v(C.stone, 0.18)); }
  k.poly([[x0, y0 - 3, z - 0.05], [x1, y0 - 3, z - 0.05], [x1, y1, z - 0.05], [x0, y1, z - 0.05]], '#4e4a43'); k.box(x0, x1, y1 - 0.02, y1 + 0.16, z - 1.4, z + 0.05, C.stoneHi, { skip: 'nb' }); };
terrace(-7.2, 1.1, 30.6, -5.0, -3.5); terrace(3.9, 14.3, 30.6, -5.0, -3.3); stairs(k.at(2.5, 30.5), 2.6, -3.5, { y0: -5.3 });
stairs(k.at(3.5, 40.2), 2.4, -6.4, { y0: -7.6 });

// boundary and cross walls, stepped with the slope
const W = p => wall(k, p, { h: 1.85, seg: 4.4 });
W([[-15.5, -8.5, 0.4], [-15.5, 18.4, -4.2], [-15.5, 45.5, -8.8]]); W([[21, -8.5, 2.6], [23, 18.4, 0.1], [23.5, 45.5, -6.4]]); W([[-15.5, -8.5, 0.4], [3, -8.5, 1.4], [21, -8.5, 2.4]]);
W([[-15.5, 18.4, -4.2], [-1.3, 18.4, -2.6]]); W([[5.7, 18.4, -1.6], [23, 18.4, 0.1]]); W([[-15.5, 45.5, -8.8], [-0.4, 45.5, -8.7]]); W([[7.4, 45.5, -8.2], [23.5, 45.5, -6.4]]);
await k.save('hyanggyo-wonju');
