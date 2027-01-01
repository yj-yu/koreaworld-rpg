// Chuncheon Hyanggyo on one axis: Jangsuru gate pavilion, dormitories, Myeongnyundang, inner gate, shrine court, Daeseongjeon.
// Origin is the centre of Myeongnyundang, front +Z (south). Plan positions follow the regional building footprints.
import { Kit, C, hall, wall, stairs, boardDoors } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 1398, emissive: [0.7, 0.5, 0.25] }), WOOD = '#6e4a35';
const shrine = { painted: true, colCol: C.red, beamCol: C.green, wood: C.redDark };
const INK = {
  dae: [[0, .35, 1, .35], [.5, 0, .48, .4], [.48, .4, 0, 1], [.52, .38, 1, 1]],
  seong: [[.1, .22, .95, .22], [.1, .22, 0, 1], [.1, .5, .45, .5], [.45, .5, .4, .85], [.55, 0, 1, 1], [.9, .45, .5, .95], [.72, 0, .86, .1]],
  jeon: [[.05, .1, .5, .1], [.5, .1, .5, .3], [.05, .3, .5, .3], [.05, .1, 0, 1], [.17, .3, .17, .75], [.38, .3, .38, .75], [.08, .52, .5, .52], [.03, .75, .55, .75], [.2, .78, .1, 1], [.38, .78, .5, 1], [.65, .1, .6, .4], [.65, .1, .9, .1], [.9, .1, .94, .4], [.6, .5, .95, .5], [.92, .5, .55, 1], [.65, .6, 1, 1]],
  myeong: [[0, .2, .35, .2], [0, .2, 0, .8], [.35, .2, .35, .8], [0, .5, .35, .5], [0, .8, .35, .8], [.52, .1, .95, .1], [.52, .1, .42, 1], [.95, .1, .95, 1], [.52, .38, .95, .38], [.5, .65, .95, .65]],
  ryun: [[.2, 0, 0, .4], [.12, .3, .12, 1], [.65, 0, .3, .35], [.65, 0, 1, .35], [.5, .4, .8, .4], [.38, .55, .95, .55], [.38, .55, .38, 1], [.95, .55, .95, 1], [.38, .76, .95, .76], [.57, .55, .57, 1], [.76, .55, .76, 1]],
  dang: [[.5, 0, .5, .18], [.2, .03, .3, .17], [.8, .03, .7, .17], [.05, .25, .95, .25], [.05, .25, 0, .4], [.95, .25, 1, .4], [.28, .36, .72, .36], [.28, .36, .28, .55], [.72, .36, .72, .55], [.28, .55, .72, .55], [.5, .58, .5, .98], [.2, .76, .8, .76], [0, .98, 1, .98]],
};
const plaque = (x, y, z, w, h, marks) => {
  k.box(x - w / 2, x + w / 2, y, y + h, z - 0.1, z, '#20242a', { skip: 'nb' });
  for (const [a, b, c, d] of [[-w / 2 - 0.08, w / 2 + 0.08, -0.08, 0], [-w / 2 - 0.08, w / 2 + 0.08, h, h + 0.08], [-w / 2 - 0.08, -w / 2, 0, h], [w / 2, w / 2 + 0.08, 0, h]]) k.box(x + a, x + b, y + c, y + d, z - 0.1, z + 0.05, C.teal, { skip: 'n' });
  // hand-placed brush strokes, read right to left
  marks.forEach((name, i) => { const u = h * 0.74, cx = x + (i - (marks.length - 1) / 2) * w * 0.31 - u / 2, top = y + h / 2 + u / 2; INK[name].forEach(([a, b, c, d], j) => {
    const L = Math.hypot(c - a, d - b) || 1, nx = (b - d) / L * 0.045, ny = (c - a) / L * 0.045, q = [[a - nx, b - ny], [c - nx, d - ny], [c + nx, d + ny], [a + nx, b + ny]].map(([p, r]) => [cx + p * u, top - r * u, z + 0.012 + j * 0.0008]); k.poly(q.reverse(), '#e2dcc6'); }); });
};

// Daeseongjeon, five bays, closed cella behind an open front porch, plain gable roof
const D = k.at(0.2, -26.5, 0, 2.5);
hall(D, { ...shrine, lod: 1, bx: [3.1, 3.1, 3.3, 3.1, 3.1], bz: [6.1, 2.5], base: 1.15, podiumOut: 1.5, colH: 3.35, over: 1.55, overEnd: 1.35, rise: 3.5, kind: 'matbae', bracket: 'ik', r: 0.21, pitch: 1.0, rows: 2, rafters: 1.55, lift: 0.3, porch: true, sides: 6,
  faces: { s: ['wall', 'door', 'door', 'door', 'wall'], n: 'wall', e: ['wall', 'open'], w: ['open', 'wall'] }, glow: ['s2'], steps: [{ side: 's', at: -4.8, w: 1.6 }, { side: 's', at: 4.8, w: 1.6 }] });
for (const x of [-7.85, -4.75, -1.65, 1.65, 4.75, 7.85]) for (const s of [1, -1]) if (Math.abs(x + s * 0.4) < 7.85) for (const [j, c] of [C.ochre, C.teal, '#b8452f'].entries()) {
  const a = x + s * (0.31 + j * 0.17), y = 1.15 + 3.35 - 0.28; D.poly([[a - 0.06, y, 4.42], [a + 0.06, y, 4.42], [a + 0.06, y + 0.28, 4.42], [a - 0.06, y + 0.28, 4.42]], c);
}
plaque(0.2, 7.02, -21.82, 2.3, 0.8, ['jeon', 'seong', 'dae']);

// Dongmu and Seomu, three bays by two
const mu = (x, ry) => hall(k.at(x, -15.05, ry, 1.95), { ...shrine, lod: 2, bx: [1.95, 2.1, 1.95], bz: [2.6, 1.3], base: 0.6, podiumOut: 0.55, colH: 2.35, over: 0.8, overEnd: 0.7, rise: 1.5, kind: 'matbae', bracket: 'none', r: 0.13, pitch: 1.2, rows: 1, rafters: 1.8, lift: 0.14, porch: true, sides: 4,
  faces: { s: ['wall', 'door', 'wall'], n: 'wall', e: ['wall', 'open'], w: ['open', 'wall'] }, steps: [{ side: 's', at: 0, w: 1.3 }] });
mu(-12.9, Math.PI / 2); mu(13.6, -Math.PI / 2);

// inner three-door gate on the terrace edge, middle leaves open
{
  const f = k.at(0.2, -9.35, 0, 1.25), w = 1.75, m = 2.1;
  hall(f, { ...shrine, lod: 2, bx: [w, m, w], bz: [2.1], base: 0.35, podiumOut: 0.55, colH: 2.55, over: 0.9, overEnd: 0.7, rise: 1.35, kind: 'matbae', bracket: 'none', r: 0.15, pitch: 0.8, rows: 1, rafters: 0.9, lift: 0.16, sides: 4, faces: { s: 'open', n: 'open', e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 5, y0: -1.0 }] });
  for (const [x, b] of [[-(w + m) / 2, w], [(w + m) / 2, w], [0, m]]) boardDoors(f.at(x, 0), b - 0.34, 0.36, 2.3, { open: x ? 0.04 : 1.35 });
  for (const x of [-m / 2, m / 2]) f.box(x - 0.09, x + 0.09, 0.35, 2.85, -0.12, 0.12, C.red);
}

// Myeongnyundang, seven bays by two, hip-and-gable roof, boarded hall between heated rooms
hall(k, { lod: 1, bx: [1.85, 1.85, 1.9, 1.9, 1.9, 1.85, 1.85], bz: [2.95, 2.95], base: 0.85, podiumOut: 0.95, colH: 2.95, over: 1.3, rise: 2.75, bracket: 'ik', r: 0.17, pitch: 0.84, rows: 2, rafters: 1.55, lift: 0.42, colCol: WOOD, beamCol: WOOD, wood: WOOD, sides: 6,
  faces: { s: ['window', 'window', 'open', 'open', 'open', 'window', 'window'], n: ['wall', 'wall', 'wall', 'door', 'wall', 'wall', 'wall'], e: ['wall', 'window'], w: ['window', 'wall'] }, glow: ['s0', 's1', 's6'], steps: [{ side: 's', at: 0, w: 2.6 }] });
k.box(-2.85, 2.85, 0.6, 1.25, -2.7, 2.75, C.board, { skip: 'bn', low: 0.5 });
for (const x of [-2.85, 2.85]) k.box(x - 0.05, x + 0.05, 1.25, 3.6, -2.9, 2.6, C.plaster, { skip: 'bt', low: 0.7 });
plaque(0, 4.0, 3.32, 1.9, 0.66, ['dang', 'ryun', 'myeong']);

// Dongjae and Seojae
const jae = (x, ry, g) => hall(k.at(x, 10, ry, -0.35), { lod: 2, bx: [1.95, 2.1, 1.95], bz: [2.6, 1.35], base: 0.6, podiumOut: 0.5, colH: 2.35, over: 0.8, overEnd: 0.7, rise: 1.5, kind: 'matbae', bracket: 'none', r: 0.13, pitch: 1.2, rows: 1, rafters: 1.8, lift: 0.14, porch: true, sides: 4, colCol: WOOD, beamCol: WOOD, wood: WOOD,
  faces: { s: ['door', 'open', 'door'], n: 'wall', e: ['wall', 'open'], w: ['open', 'wall'] }, glow: [g], steps: [{ side: 's', at: 0, w: 1.3 }] });
jae(-11.2, Math.PI / 2, 's0'); jae(10.9, Math.PI / 2, 's2'); // Dongjae opens to the outside

// Jangsuru, a two-storey gate pavilion: stone-footed posts and doors below, upper floor closed with windows
{
  const f = k.at(-0.4, 15.75, 0, -0.3), X = 6.15, Z = 1.85, b = 2.46, F = 2.35;
  f.box(-X - 0.7, X + 0.7, -3, 0.3, -Z - 0.7, Z + 0.7, C.stone, { low: 0.8 });
  for (let i = 0; i <= 5; i++) for (const z of [-Z, Z]) { const x = -X + i * b; f.cyl(x, z, 0.28, 0.72, 0.29, 0.22, 6, C.stoneHi, { cap: true }); f.cyl(x, z, 0.72, F - 0.1, 0.17, 0.17, 6, C.red, { low: 0.8 }); }
  for (const i of [0, 4]) {
    const c = -X + (i + 0.5) * b;
    for (let j = 0; j < 3; j++) for (let h = 0; h < 2; h++) { const a = c - 1.05 + j * 0.7; f.poly([[a + 0.02, 0.3 + h * 0.45, Z - 0.05], [a + 0.67, 0.3 + h * 0.45, Z - 0.05], [a + 0.67, 0.72 + h * 0.45, Z - 0.05], [a + 0.02, 0.72 + h * 0.45, Z - 0.05]], k.v(C.stone, 0.2)); }
    f.box(c - 1.06, c + 1.06, 0.3, F - 0.15, Z - 0.4, Z - 0.07, C.plaster, { skip: 'bt', low: 0.75 });
  }
  // three plank double doors in red; the outer pairs are shut and show a tricolour disc, the middle one stands open
  boardDoors(f.at(0, Z - 0.6), b - 0.36, 0.3, 1.8, { c: '#7a3a2e' });
  for (const x of [-b, b]) {
    f.box(x - b / 2 + 0.17, x + b / 2 - 0.17, 0.3, 2.1, Z - 0.75, Z - 0.7, '#7a3a2e', { skip: 'nb' });
    f.box(x - 0.02, x + 0.02, 0.32, 2.08, Z - 0.7, Z - 0.68, '#4c241d', { skip: 'ntb' });
    for (const y of [0.55, 1.85]) f.box(x - b / 2 + 0.2, x + b / 2 - 0.2, y, y + 0.09, Z - 0.7, Z - 0.66, '#5f2c24', { skip: 'nb' });
    const c = 1.22, R = 0.42;
    for (const [j, col] of ['#b03a34', '#2f55a0', '#d3a63c'].entries()) f.poly([[x, c, Z - 0.65], ...[0, 1, 2, 3].map(t => { const g = Math.PI * (0.1 + j * 2 / 3 + t * 2 / 9); return [x + Math.cos(g) * R, c + Math.sin(g) * R, Z - 0.65]; })], col);
  }
  for (const s of [-1, 1]) f.box(s * (1.5 * b) - 0.1, s * (1.5 * b) + 0.1, 0.3, 2.1, Z - 0.8, Z - 0.1, C.plaster, { skip: 'b', low: 0.8 });
  f.box(-X - 0.35, X + 0.35, F - 0.14, F, -Z - 0.35, Z + 0.35, C.board, { skip: '', low: 0.5 });
  for (const z of [Z, -Z]) f.beam([-X - 0.3, F - 0.26, z], [X + 0.3, F - 0.26, z], 0.2, 0.24, C.green, { ends: 'both' });
  hall(f.at(0, 0, 0, F), { ...shrine, lod: 2, bx: [b, b, b, b, b], bz: [Z * 2], base: 0, colH: 2.0, over: 0.95, rise: 1.75, kind: 'paljak', bracket: 'none', r: 0.15, pitch: 0.84, rows: 2, rafters: 0.8, lift: 0.34, sides: 4, faces: { s: 'window', n: 'wall', e: 'window', w: 'window' }, glow: ['s1', 's3'], steps: [] });
  f.box(-1.0, 1.0, F + 2.08, F + 2.62, Z + 0.12, Z + 0.2, '#20242a', { skip: 'n' });
  for (let i = 0; i < 3; i++) f.box(-0.72 + i * 0.6 - 0.02, -0.72 + i * 0.6 + 0.26, F + 2.2, F + 2.5, Z + 0.2, Z + 0.21, '#d9d2bb', { skip: 'newtb' });
  // boarded stair to the upper floor behind the east bay
  for (let i = 0; i < 8; i++) f.box(3.0 + i * 0.32, 3.36 + i * 0.32, 0.3 + (i + 1) * 0.25 - 0.06, 0.3 + (i + 1) * 0.25, -Z - 1.35, -Z - 0.4, C.board, { skip: '' });
  for (const z of [-Z - 1.38, -Z - 0.37]) f.beam([2.95, 0.3, z], [5.6, F - 0.05, z], 0.08, 0.26, C.timberDark, { ends: 'both' });
  f.box(-X + 0.1, X - 0.1, F + 0.05, F + 0.68, Z, Z + 0.1, '#7d2f27', { skip: 'nbew' });
  // red balustrade in front of the upper windows
  for (const y of [F + 0.5, F + 0.18]) f.beam([-X, y, Z + 0.3], [X, y, Z + 0.3], 0.08, 0.08, C.red, { ends: 'both' });
  for (let i = 0; i <= 10; i++) f.box(-X + i * b / 2 - 0.04, -X + i * b / 2 + 0.04, F, F + 0.5, Z + 0.26, Z + 0.34, C.red, { skip: 'tb' });
  // forecourt terrace of dressed stone with a broad flight of steps right of the centre
  f.box(-X - 2.2, -0.4, -2.6, -0.05, Z + 0.6, Z + 2.6, C.stone, { skip: 'nb', low: 0.9 }); f.box(4.6, X + 2.2, -2.6, -0.05, Z + 0.6, Z + 2.6, C.stone, { skip: 'nb', low: 0.9 });
  for (const [a, c] of [[-X - 2.2, -0.4], [4.6, X + 2.2]]) for (let r = 0; r < 2; r++) { const n = Math.round((c - a) / 1.1); for (let i = 0; i < n; i++) { const p = a + (c - a) * i / n, q = p + (c - a) / n, y = -0.1 - r * 0.5; f.poly([[p + 0.03, y - 0.46, Z + 2.62], [q - 0.03, y - 0.46, Z + 2.62], [q - 0.03, y, Z + 2.62], [p + 0.03, y, Z + 2.62]], k.v(C.stone, 0.22)); } }
  for (let i = 0; i < 6; i++) f.box(-0.4, 4.6, -2.6, -0.05 - i * 0.19, Z + 0.6, Z + 1.9 + i * 0.36, C.stoneHi, { skip: 'nb', amt: 0.1 });
}

// terrace front below the shrine court, paved walks
for (const [a, c] of [[-16.2, -3.6], [4.0, 16.8]]) {
  const n = Math.round((c - a) / 1.4), y0 = -0.1, y1 = 1.25;
  k.poly([[a, -3, -8.32], [c, -3, -8.32], [c, y1, -8.32], [a, y1, -8.32]], '#565149');
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const o = r % 2 ? 0.5 : 0, p = a + (c - a) * (i + o) / n, q = Math.min(c, p + (c - a) / n), h = (y1 - y0) / 3; if (q - p > 0.2) k.poly([[p + 0.03, y0 + r * h + 0.02, -8.27], [q - 0.03, y0 + r * h + 0.02, -8.27], [q - 0.03, y0 + (r + 1) * h - 0.02, -8.27], [p + 0.03, y0 + (r + 1) * h - 0.02, -8.27]], k.v(C.stone, 0.2)); }
  k.box(a, c, y1 - 0.02, y1 + 0.14, -9.2, -8.2, C.stoneHi, { skip: 'nb' });
}
const walk = (x, z0, z1, y0, y1, w) => { const n = Math.round(Math.abs(z1 - z0) / 3.6); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n, y = y0 + (y1 - y0) * (i + 0.5) / n; for (const s of [-1, 0]) k.box(x + s * w / 2 + 0.02, x + (s + 1) * w / 2 - 0.02, y - 0.7, y + 0.07, a + 0.02, c - 0.02, C.stoneHi, { skip: 'nbew', amt: 0.13 }); } };
walk(-0.2, 5.4, 13.0, -0.12, -0.72, 2.2); walk(0.2, -19.5, -11.2, 2.45, 1.45, 2.2);

// tile-capped enclosure with the cross wall at the inner gate
const W = p => wall(k, p, { h: 1.75, seg: 28 });
W([[-17, -34, 3.4], [-17, -8.8, 1.4], [-17, 15.6, -0.6]]); W([[17.6, -34, 2.2], [17.6, -8.8, 0.9], [17.6, 15.6, -1.2]]);
W([[-17, -34, 3.4], [17.6, -34, 2.2]]); W([[-17, -8.8, 1.3], [-3.3, -8.8, 1.3]]); W([[3.7, -8.8, 1.3], [17.6, -8.8, 1.3]]);
W([[-17, 15.6, -0.6], [-7.6, 15.6, -0.7]]); W([[6.8, 15.6, -0.9], [17.6, 15.6, -1.2]]);
// commemorative stones beside the gate
for (const [i, h] of [1.5, 1.9, 1.6, 1.4].entries()) {
  const f = k.at(-9.6 - i * 1.7, 18.6, 0, -1);
  f.box(-0.5, 0.5, -0.8, 0.35, -0.32, 0.32, C.stoneDark); f.box(-0.3, 0.3, 0.35, 0.35 + h, -0.11, 0.11, '#6f6c66'); f.box(-0.42, 0.42, 0.35 + h, 0.62 + h, -0.2, 0.2, C.stoneHi, { skip: '' });
}
await k.save('hyanggyo-chuncheon');
