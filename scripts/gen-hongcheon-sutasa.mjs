// Sutasa, Hongcheon: Bonghwangmun, Heunghoeru and Daejeokgwangjeon on one axis, Wontongbojeon and the quarters beside the yard.
// Origin is the yard between Heunghoeru and the main hall, front +Z (down the approach). y follows the slope.
import { Kit, C, stairs, wall } from './regional-landmarks/gangwon/wonju-hanok.mjs';
import { lite } from './regional-landmarks/gangwon/hall-fronts.mjs';

const k = new Kit({ seed: 1636, emissive: [0.72, 0.52, 0.26] }), GRN = C.green, WOOD = '#6f4c38';
const board = (f, x, y, z, w, h, n) => { f.box(x - w / 2, x + w / 2, y, y + h, z, z + 0.1, '#191b1d', { skip: 'n' }); f.box(x - w / 2 - 0.1, x + w / 2 + 0.1, y + h, y + h + 0.1, z - 0.02, z + 0.14, C.teal); f.box(x - w / 2 - 0.1, x + w / 2 + 0.1, y - 0.1, y, z - 0.02, z + 0.14, C.teal, { skip: '' });
  for (let i = 0; i < n; i++) { const c = x + (i - (n - 1) / 2) * w / (n + 0.3), s = h * 0.8; for (const [dx, dy, a, b] of [[-0.35, 0.1, 0.7, 0.09], [-0.42, 0.42, 0.84, 0.09], [-0.3, 0.75, 0.6, 0.09], [-0.05, 0.08, 0.1, 0.86]]) f.poly([[c + dx * s, y + h * 0.1 + dy * s, z + 0.105], [c + (dx + a) * s, y + h * 0.1 + dy * s, z + 0.105], [c + (dx + a) * s, y + h * 0.1 + (dy + b) * s, z + 0.105], [c + dx * s, y + h * 0.1 + (dy + b) * s, z + 0.105]], '#d9c57c'); } };


const FINE = { lod: 1, stones: 2.4, post: '#78392b', beam: GRN, rafterCol: C.red, tip: C.greenHi, gable: '#a5281f' };
// bracket band under the eaves: capitals and a stepped arm at even spacing on the front and the ends
const arms = (f, X, Z, y, n, sides = [0, 1, -1]) => { for (const s of sides) { const g = f.at(0, 0, s * Math.PI / 2), d = s ? X : Z, w = s ? Z : X, m = s ? Math.round(n * Z / X) : n; for (let i = 0; i < m; i++) { const x = -w + 2 * w * i / (m - 1); g.box(x - 0.22, x + 0.22, y + 0.02, y + 0.3, d + 0.05, d + 0.42, i % 2 ? C.greenHi : C.teal, { skip: 'ntb', low: 0.7 }); g.poly([[x - 0.12, y - 0.24, d + 0.12], [x + 0.12, y - 0.24, d + 0.12], [x + 0.2, y + 0.04, d + 0.3], [x - 0.2, y + 0.04, d + 0.3]], C.red); } } };

// Daejeokgwangjeon, 3 x 3 bays, bracket clusters between the columns, hip-and-gable roof, stairs either side of the front
{
  const f = k.at(3, -12.7, 0, 1.1);
  lite(f, { ...FINE, bx: [2.9, 3.7, 2.9], bz: [2.8, 3, 2.8], base: 2.1, podiumOut: 1.3, colH: 3.5, over: 1.95, rise: 3.7, pitch: 0.76, rafters: 1.25, lift: 0.7, split: 0.46, steps: [{ side: 's', at: -3.4, w: 1.7 }, { side: 's', at: 3.4, w: 1.7 }] }, { s: 'ddd', n: '-', e: 'd--', w: '--d' }, { glow: 1, wood: C.redDark, bars: true });
  arms(f, 4.75, 4.3, 5.6, 9); board(f, 0, 4.95, 4.75, 1.5, 0.95, 3);
}
// Wontongbojeon, the broad 5 bay hall south of it, teal beams, three flights of stairs
{
  const f = k.at(34.6, -12.8, 0, 1.7);
  lite(f, { ...FINE, lod: 2, beam: '#2f7a72', bx: [4.3, 4.6, 4.9, 4.6, 4.3], bz: [3.9, 4.1, 3.9], base: 2.6, podiumOut: 1.6, colH: 4.2, over: 1.95, rise: 5, pitch: 1.5, rafters: 1.9, lift: 0.75, steps: [-8, 0, 8].map(at => ({ side: 's', at, w: 2.8 })) }, { s: 'd', n: '-', e: 'd--', w: '--d' }, { glow: 2, wood: C.redDark, bars: true });
  for (let i = 0; i < 6; i++) { const x = [-11.35, -7.05, -2.45, 2.45, 7.05, 11.35][i]; f.box(x - 0.13, x + 0.13, 3.2, 6, 6.1, 6.16, '#27304f', { skip: 'nb' }); f.box(x - 0.09, x + 0.09, 3.3, 5.9, 6.1, 6.175, '#e5dfd0', { skip: 'nbtew' }); }
  arms(f, 11.35, 5.95, 6.85, 12); board(f, 0, 6.15, 6.12, 2.6, 0.8, 4);
}
// Heunghoeru, 5 x 3 bays under a straight gable roof: green shutters toward the gate, open toward the yard, red gable boards
{
  const f = k.at(1.6, 13.7, 0, -3.5);
  lite(f, { ...FINE, lod: 2, kind: 'matbae', bx: [3, 3.1, 3.2, 3.1, 3], bz: [3, 3, 3], base: 2.2, colH: 2.9, over: 1.4, overEnd: 1.3, rise: 3.3, pitch: 0.95, rafters: 1.5, lift: 0.3, steps: [{ side: 's', w: 2.2 }] }, { s: 'o', n: 'o', e: 'b', w: 'b' }, { panel: '#3f7d63' });
  let x = -7.7; for (const w of [3, 3.1, 3.2, 3.1, 3]) { const c = x + w / 2, a = w / 2 - 0.17, y = 2.2; x += w;
    f.box(c - a, c + a, y, y + 0.85, 4.4, 4.5, '#3f7d63', { skip: 'newb' }); f.box(c - a, c + a, y + 0.78, y + 0.9, 4.4, 4.58, C.red, { skip: 'new' });
    for (const s of [1, -1]) f.box(c + s * a * 0.7 - a * 0.29, c + s * a * 0.7 + a * 0.29, y + 0.9, y + 2.6, 4.48, 4.56, '#4c9474', { skip: 'nbt' }); }
  f.box(-7.6, 7.6, 2.18, 2.24, -4.4, 4.4, C.board, { skip: 'b', low: 0.6 }); board(f, 0, 4.78, 4.72, 1.5, 0.5, 3);
}
// Bonghwangmun, 3 x 2 bays, red plank walls either side of the passage
{
  const f = k.at(3.9, 38.8, 0, -7.4);
  lite(f, { ...FINE, lod: 2, kind: 'matbae', bx: [3.4, 3.3, 3.4], bz: [2.9, 2.9], base: 0.5, colH: 3, over: 1.3, overEnd: 1.1, rise: 2.5, pitch: 0.8, rafters: 1.2, lift: 0.3, steps: [{ side: 's', w: 3 }] }, { s: 'bob', n: 'bob', e: 'b', w: 'b' }, { panel: '#8e2f27' });
  for (const s of [1, -1]) { const x = s * 1.65; f.box(x - 0.06, x + 0.06, 0.5, 3.5, -2.8, 2.8, '#6a241d', { skip: 'tbsn' }); }
  board(f, 0, 3.05, 3.08, 1.4, 0.45, 3);
  for (const s of [1, -1]) wall(k, [[3.9 + s * 6.2, 38.4, -7.3], [3.9 + s * 13, 38.4, s > 0 ? -7.7 : -6.9]], { h: 1.9, seg: 7 });
}
// quarters: Simusanbang with its cross wing, and the long house behind it
const Q = { pitch: 3, colH: 2.7, over: 1.2, post: WOOD }, HALL = { pitch: 3.1, colH: 3, post: '#78392b', gable: '#a5281f', kind: 'paljak' }, WD = { wood: WOOD };
lite(k.at(-13.4, 0.3, Math.PI / 2, -2.4), { ...Q, bx: [2.7, 2.7, 2.7, 2.7, 2.7, 2.7], bz: [3.5, 3.5], base: 1.7, rise: 2.8, steps: [{ side: 's', w: 2.2 }] }, { s: 'dwddwd', n: 'w-wd-w', e: '-w', w: 'w-' }, { ...WD, glow: 2 });
lite(k.at(-20.3, 6.2, 0, -3.1), { ...Q, bx: [3, 3, 3], bz: [2.3, 2.3], base: 1.9, podiumOut: 0.5, over: 1.05, rise: 2 }, { s: 'dwd', n: '-', e: '-', w: 'w-' }, WD);
lite(k.at(-39.5, -6.5, Math.PI / 2, -3), { ...Q, bx: [4, 4, 4, 4, 4], bz: [4.7, 4.7], base: 1.6, over: 1.4, rise: 3.3, steps: [{ side: 's', w: 2.5 }] }, { s: 'dwdwd', n: 'w', e: '-', w: 'w' }, WD);
// the two shrines on the slope behind
lite(k.at(-10.6, -29.6, 0, 3.7), { ...HALL, kind: 'matbae', beam: GRN, bx: [3.9, 4.2, 3.9], bz: [3.7, 3.7], base: 1.7, over: 1.5, overEnd: 1.2, rise: 2.9, steps: [{ side: 's', w: 1.8 }] }, { s: 'd', n: '-', e: '-', w: '-' }, { wood: C.redDark });
lite(k.at(18.8, -25.8, 0, 5.4), { ...HALL, kind: 'matbae', beam: GRN, bx: [2.7, 2.8, 2.7], bz: [2.4, 2.3], base: 1.2, colH: 2.4, over: 1, overEnd: 0.9, rise: 1.9, steps: [{ side: 's', w: 1.6 }] }, { s: 'd', n: '-', e: '-', w: '-' }, { wood: C.redDark });
// halls round the outer yard
lite(k.at(54, 4.6, -Math.PI / 2, -2.4), { ...HALL, bx: [4.5, 4.8, 4.5], bz: [3.6, 3.8, 3.6], base: 2.6, over: 1.6, rise: 4, steps: [{ side: 's', w: 2.4 }] }, { s: 'd', n: '-', e: 'wdw', w: '-' }, { wood: C.redDark });
lite(k.at(30.8, 31.6, 0, -6.2), { ...HALL, bx: [4.4, 4.6, 4.4], bz: [3.5, 3.7, 3.5], base: 1.4, over: 1.6, rise: 3.9, steps: [{ side: 'n', w: 2.2 }] }, { s: 'w', n: 'd', e: '-', w: '-' }, { wood: C.redDark });
lite(k.at(47.6, 31, Math.PI / 2, -6), { ...HALL, kind: 'matbae', bx: [3.5, 3.6, 3.5], bz: [2.8, 2.8], base: 0.9, colH: 2.7, over: 1.2, overEnd: 1, rise: 2.5 }, { s: 'b', n: '-', e: '-', w: '-' }, { panel: '#8e2f27' });
lite(k.at(-19.6, 36, 0, -6.3), { ...HALL, beam: GRN, bx: [3, 3], bz: [3, 3], base: 0.8, over: 1.4, rise: 2.7 }, { s: 'd', n: '-', e: '-', w: '-' }, { wood: C.redDark });
lite(k.at(-39, 29.5, Math.PI / 2, -5.6), { ...Q, kind: 'matbae', bx: [4.3, 4.3, 4.3, 4.3], bz: [2.9, 2.9], base: 0.9, colH: 2.6, over: 1.1, overEnd: 1, rise: 2.3 }, { s: 'dwdw', n: 'w', e: '-', w: '-' }, WD);

// stone flights beside Heunghoeru and up from the gate
stairs(k.at(12.3, 9.5), 2.6, -0.9, { y0: -2.9, tread: 0.46, cheek: false }); stairs(k.at(3.9, 24.5), 4, -3.7, { y0: -5, tread: 0.6 });
await k.save('hongcheon-sutasa');
