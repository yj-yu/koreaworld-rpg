// Sutasa, Hongcheon: Bonghwangmun, Heunghoeru and Daejeokgwangjeon on one axis, with the halls beside the yard.
// Origin is the yard between Heunghoeru and the main hall, front +Z (down the approach). y follows the slope.
import { Kit, C, hall, stairs, boardDoors, wall } from './regional-landmarks/gangwon/wonju-hanok.mjs';

const k = new Kit({ seed: 1636, emissive: [0.72, 0.52, 0.26] }), GRN = C.green, WOOD = '#6f4c38';
const paint = { painted: true, colCol: '#78392b', beamCol: GRN, wood: C.redDark, panel: '#c9a86a' };
const board = (f, x, y, z, w, h, n) => { f.box(x - w / 2, x + w / 2, y, y + h, z, z + 0.1, '#191b1d', { skip: 'n' }); f.box(x - w / 2 - 0.1, x + w / 2 + 0.1, y + h, y + h + 0.1, z - 0.02, z + 0.14, C.teal); f.box(x - w / 2 - 0.1, x + w / 2 + 0.1, y - 0.1, y, z - 0.02, z + 0.14, C.teal, { skip: '' });
  for (let i = 0; i < n; i++) { const c = x + (i - (n - 1) / 2) * w / (n + 0.3), s = h * 0.8; for (const [dx, dy, a, b] of [[-0.35, 0.1, 0.7, 0.09], [-0.42, 0.42, 0.84, 0.09], [-0.3, 0.75, 0.6, 0.09], [-0.05, 0.08, 0.1, 0.86]]) f.poly([[c + dx * s, y + h * 0.1 + dy * s, z + 0.105], [c + (dx + a) * s, y + h * 0.1 + dy * s, z + 0.105], [c + (dx + a) * s, y + h * 0.1 + (dy + b) * s, z + 0.105], [c + dx * s, y + h * 0.1 + (dy + b) * s, z + 0.105]], '#d9c57c'); } };

// Daejeokgwangjeon, 3 x 3 bays, bracket clusters 1-2-1 between the columns, hip-and-gable roof, tall long-stone base
{
  const f = k.at(0, -13.7, 0, 0.9);
  const h = hall(f, { ...paint, bx: [2.9, 3.7, 2.9], bz: [2.8, 3, 2.8], base: 1.75, podiumOut: 1.3, colH: 3.1, over: 1.85, rise: 3.7, bracket: 'dapo', double: true, r: 0.22, pitch: 0.4, rows: 4, rafters: 0.55, lift: 0.6, split: 0.46, relief: true, gable: '#6d3428',
    faces: { s: ['door', 'door', 'door'], n: 'wall', e: ['door', 'wall', 'wall'], w: ['wall', 'wall', 'door'] }, glow: ['s0', 's1', 's2'], steps: [{ side: 's', at: 0, w: 2.6 }] });
  board(f, 0, 1.75 + 2.95, 4.62, 2.5, 0.85, 4);
  for (const s of [1, -1]) { f.cyl(s * 2.3, 6.1, 1.75, 1.95, 0.3, 0.26, 6, C.stoneHi, { cap: true }); f.cyl(s * 2.3, 6.1, 1.95, 2.5, 0.14, 0.14, 6, C.stoneHi); f.cyl(s * 2.3, 6.1, 2.5, 2.85, 0.28, 0.3, 6, C.stone, { cap: true }); }
}

// Heunghoeru, 5 x 3 bays: boarded toward the approach, open toward the yard
{
  const f = k.at(0, 14.7, 0, -3.4);
  hall(f, { ...paint, panel: C.plaster, bx: [2.9, 2.9, 3.1, 2.9, 2.9], bz: [2.4, 2.5, 2.4], base: 1.75, podiumOut: 0.8, colH: 2.75, over: 1.35, overEnd: 1.2, rise: 3.0, kind: 'matbae', bracket: 'ik', r: 0.19, pitch: 0.46, rows: 3, rafters: 0.7, lift: 0.25,
    faces: { s: 'board', n: 'open', e: 'board', w: 'board' }, steps: [{ side: 's', at: -6, w: 1.6 }] });
  for (let i = 0; i < 5; i++) boardDoors(f.at([-5.9, -3, 0, 3, 5.9][i], 3.72), 1.9, 2.35, 1.6, { open: 0.02, c: '#6e3c2b' });
  f.box(-7.3, 7.3, 1.72, 2.1, -3.6, 3.6, C.board, { skip: 'b', low: 0.6 }); board(f, 0, 4.75, 3.98, 2.1, 0.7, 3);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) for (const z of [-1.25, 1.25]) f.cyl(x, z, 2.1, 5.2, 0.18, 0.17, 6, '#78392b', { low: 0.7 });
}

// Bonghwangmun, 3 x 2 bays, passage through the middle, guardian bays behind rails
{
  const f = k.at(0.2, 40.9, 0, -7.7);
  hall(f, { ...paint, bx: [2.8, 2.9, 2.8], bz: [2.3, 2.3], base: 0.55, podiumOut: 0.8, colH: 3, over: 1.25, overEnd: 1.1, rise: 2.2, kind: 'matbae', bracket: 'ik', r: 0.18, pitch: 0.46, rows: 3, rafters: 0.7, lift: 0.25, sides: 6,
    faces: { s: ['wall', 'open', 'wall'], n: ['wall', 'open', 'wall'], e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 2.3 }] });
  for (const s of [1, -1]) { const x = s * 1.5; for (let i = 0; i <= 8; i++) f.box(x - 0.04, x + 0.04, 0.6, 3.1, -2.1 + i * 0.525 - 0.04, -2.1 + i * 0.525 + 0.04, C.red, { skip: 'bt' }); for (const y of [1.2, 2.6]) f.box(x - 0.06, x + 0.06, y, y + 0.12, -2.2, 2.2, C.redDark); }
  board(f, 0, 3.1, 2.42, 1.5, 0.55, 3);
}

// Simusanbang, the long quarters on the north side of the yard
hall(k.at(-17.7, 1.5, Math.PI / 2, -2.6), { lod: 1, bx: [2.7, 2.7, 2.7, 2.7, 2.7, 2.7], bz: [2.6, 2.6, 1.5], base: 1.5, podiumOut: 0.8, colH: 2.7, over: 1.2, rise: 2.7, bracket: 'none', r: 0.15, pitch: 0.55, rows: 3, rafters: 0.9, lift: 0.35, porch: true, sides: 6, colCol: WOOD, beamCol: WOOD, wood: WOOD,
  faces: { s: ['door', 'door', 'open', 'door', 'door', 'door'], n: ['window', 'wall', 'window', 'door', 'wall', 'window'], e: ['wall', 'window', 'open'], w: ['open', 'window', 'wall'] }, glow: ['s1', 's4'], steps: [{ side: 's', at: 0, w: 1.8 }] });

// Wontongbojeon beside the main hall, 5 x 3 bays
{
  const f = k.at(31.8, -13.8, 0, 1.6);
  hall(f, { ...paint, lod: 1, bx: [3, 3.2, 3.6, 3.2, 3], bz: [2.9, 3, 2.9], base: 2.3, podiumOut: 1.3, colH: 3.3, over: 1.7, rise: 4.1, bracket: 'ik', r: 0.22, pitch: 0.52, rows: 3, rafters: 0.8, lift: 0.55, sides: 7, faces: { s: 'door', n: 'wall', e: ['door', 'wall', 'wall'], w: ['wall', 'wall', 'door'] }, glow: ['s2'], steps: [{ side: 's', at: 0, w: 3 }] });
  board(f, 0, 5.4, 4.62, 2.5, 0.8, 4);
}
// Samseonggak above the yard
hall(k.at(-16, -33.5, 0, 4.2), { ...paint, lod: 2, bx: [2.6, 2.8, 2.6], bz: [2.4, 2.4], base: 1.4, podiumOut: 0.9, colH: 2.6, over: 1.2, overEnd: 1, rise: 2.1, kind: 'matbae', bracket: 'none', r: 0.16, pitch: 0.55, rows: 2, rafters: 1, lift: 0.2, sides: 6, faces: { s: 'door', n: 'wall', e: 'wall', w: 'wall' }, steps: [{ side: 's', at: 0, w: 1.8 }] });

// stone flight from the gate to the yard, passing the north end of Heunghoeru, and low retaining walls
stairs(k.at(0.2, 31.5), 3, -4.6, { y0: -6.2, tread: 0.42 }); stairs(k.at(-10.2, 12), 2.2, -1.0, { y0: -2.8, tread: 0.42 });
for (const [x0, x1, z, y0, y1] of [[-9, 9.5, -5.3, -0.6, 0.95], [10.5, 45, -4.5, 0, 1.75]]) { const n = Math.round((x1 - x0) / 1.4), h = (y1 - y0) / 3; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n; if (Math.abs((a + c) / 2 - (x0 < 0 ? 0 : 31.8)) < 1.7) continue; k.poly([[a + 0.02, y0 + j * h + 0.02, z], [c - 0.02, y0 + j * h + 0.02, z], [c - 0.02, y0 + (j + 1) * h, z], [a + 0.02, y0 + (j + 1) * h, z]], k.v(C.stone, 0.2)); } k.poly([[x0, y0 - 2.5, z - 0.04], [x1, y0 - 2.5, z - 0.04], [x1, y1, z - 0.04], [x0, y1, z - 0.04]], '#57524a'); }
await k.save('hongcheon-sutasa');
