// Magistrate's hall of Hongsan in Buyeo, 1871: 7 by 2 bays, an open hall of three bays between rooms of different size, painted beams, the board Jegeumdang.
// Mapped: 20 by 10.5 m, taken as the eaves. The hill rises behind it, the front looks east over an earth yard.
import { headRow } from '../gwana-west/parts-heads.mjs';
import { tallStone } from '../gwana-west/parts-base.mjs';
import { openRoof, rangeHall } from '../gwana-west/parts-frame.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { steps, terrace } from '../halls-south/parts-yard.mjs';
import { ridgeEnds } from '../halls2-south/parts-roof.mjs';
import { deck, hollow } from '../houses/parts-floor.mjs';
import { bush, oldTree, stele } from '../houses/parts-yard.mjs';
import { nameBoard } from './parts-names.mjs';
import { flight, posts, publish, quad, start } from './parts-site.mjs';

const at = { lat: 36.214929, lon: 126.754537, ry: 1.6199 };
const RED = '#6d2622', GREEN = '#3b7059', OCHRE = '#d9b56c', DARK = '#4a1f1b';
const { k } = start({ ...at, seed: 141, wood: 'painted', tint: { timber: RED, red: '#4c7a5c', redDark: '#4a1f1b', green: '#356a52', greenHi: '#d8c08a', soffit: '#8c9168', stoneHi: '#c0b8a8', board: '#6d3028' } });
const bx = [2.6, 2.5, 2.5, 2.5, 2.5, 2.5, 1.6], Y = 0.62, D = 3.6, Z = D, F = Y + 0.55, over = 1.65, zi = Z - 1.35;
const pal = { seat: '#7a2f28', wing: '#4b8a69', wing2: '#c08a45', arm: '#3f7a5d', block: '#c9954c', beam: '#8a3a2f' };

const h = rangeHall(k, { bx, bz: [D, D], y: Y + 0.22, H: 2.75, B: 0.46, r: 0.19, col: RED, beam: GREEN, plateCol: '#356a52', zone: '#91a27c', foot: 0, stone: null, colN: 9, inner: [[1, 1], [4, 1]] },
  { over, rise: 3, lift: 0.62, split: 0.43, double: true, gable: '#6d3028', tiles: 'sew', tileHex: '#a9adab', course: 0.38, rafters: 0.46 });
const P = h.S.s.P, X = h.X, up = h.top - 0.22;
for (const F0 of Object.values(h.S)) for (const x of F0.P.slice(1)) { const [px, , pz] = [x, 0, F0.d]; tallStone(F0.f, px, pz, Y - 0.08, Y + 0.23, { r: 0.24, hex: '#bcb2a1', n: 7 }); }
headRow(k, h, { pal, sides: 'se', reach: 0.52, between: 1, board: { hex: '#4b8a69', heart: '#b8543c', w: 0.34 } }); headRow(k, h, { pal, sides: 'nw', wings: 1, fine: false, reach: 0.36, corners: [] });
ridgeEnds(k, { EX: h.L, GX: h.L - 0.43 * h.EZ, eave: h.eave, rise: h.rise, lift: 0.62 }, { size: 0.62 });
for (let i = 0; i < 7; i++) { // second beam under the lintel with painted ends
  const a = P[i] + 0.18, b = P[i + 1] - 0.18; k.beam([a, h.top - 0.5, Z], [b, h.top - 0.5, Z], 0.12, 0.15, RED, { ends: '' });
  for (const [u, c] of [[0.24, '#c9693f'], [0.36, '#e3d9b8'], [0.46, '#34567f']]) for (const x of [P[i] + u, P[i + 1] - u - 0.08]) quad(k, x, x + 0.08, h.top - 0.31, h.top - 0.03, Z + 0.106, c);
}

// ---- floor: a porch along the whole front, open hall in the bays 2 to 4 ----------------------------------------------------------------
deck(k, [-X, X], [-Z + 0.06, Z + 0.04], F, { hex: '#74432f', along: 'z', gap: 0.44, edges: 'sew', under: false });
hollow(k.at(0, Z), -X, X, Y, F - 0.13, -0.3); for (const s of [-1, 1]) hollow(k.at(s * X, 0, s * Math.PI / 2), -Z, Z, Y, F - 0.13, -0.12);
const room = k.at(0, zi), wood = { wood: RED, leaf: DARK, fill: OCHRE }, clay = { t: 'wall', fill: OCHRE, wood: RED, rails: [0.4], posts: 0 };
const pane = (sill, side, o) => ({ t: 'window', n: 2, kind: 'grid', foot: 0, sill, side, top: 0.84, paper: '#c8c6b6', ...wood, ...o });
panel(room, P[0] + 0.1, P[1] - 0.1, F, up, pane(0.3, 0.45)); // small room on the left: a wide window
panel(room, P[4] + 0.1, P[5] - 0.1, F, up, pane(0.26, 0.4, { n: 3, paper: '#aab3b4' })); // large room on the right: window, dark door, plaster strip
panel(room, P[5] + 0.1, P[6] - 0.1, F, up, { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.1, side: 0.5, top: 0.86, paper: '#d8bf8a', ...wood, lit: true });
panel(room, P[6] + 0.1, P[7] - 0.1, F, up, clay);
for (const i of [0, 1, 4, 5, 6, 7]) k.cyl(P[i], zi, Y, h.plate, 0.15, 0.14, 8, RED);
for (const [i, s] of [[1, 1], [4, -1]]) { // rooms seen from the hall
  const f = k.at(P[i], 0, s * Math.PI / 2), span = (z0, z1, o) => panel(f, Math.min(-s * z0, -s * z1), Math.max(-s * z0, -s * z1), F, up, o);
  span(zi - 0.1, 0.12, clay); span(-0.12, -Z + 0.18, { t: 'door', n: 4, kind: 'grid', foot: 0.26, sill: 0.08, side: 0.3, top: 0.84, paper: '#d9cfae', ...wood });
}
// rear wall: in the hall one bright window a bay, shutters folded away, as seen through the front in the photograph
for (let i = 0; i < 7; i++) {
  const hallBay = i > 0 && i < 4, a = P[i], b = P[i + 1], y0 = F + 0.62, y1 = F + 1.72, g = h.S.n.f;
  if (!hallBay) { panel(g.at(0, Z), -b + 0.16, -a - 0.16, Y, h.top - 0.34, i === 5 || i === 0 ? pane(0.46, 0.6) : clay); continue; }
  for (const [f, u0, u1, lo] of [[k.at(0, -Z + 0.05), a + 0.16, b - 0.16, F], [g.at(0, Z), -b + 0.16, -a - 0.16, Y]]) {
    const m = (u0 + u1) / 2, r = 0.62; for (const [p, q, v0, v1] of [[u0, m - r, lo, h.top - 0.32], [m + r, u1, lo, h.top - 0.32], [m - r, m + r, lo, y0], [m - r, m + r, y1, h.top - 0.32]]) quad(f, p, q, v0, v1, 0, '#8a4a38');
    for (const x of [m - r, m + r]) f.box(x - 0.05, x + 0.05, y0, y1, -0.02, 0.07, RED, { skip: 'nbt' }); for (const v of [y0, y1]) f.box(m - r, m + r, v - 0.05, v + 0.05, -0.02, 0.07, RED, { skip: 'new' });
  }
  for (const s of [-1, 1]) g.at(-(a + b) / 2 + s * 0.62, Z + 0.06, s > 0 ? 0.35 : Math.PI - 0.35).box(0, 0.6, y0, y1, -0.025, 0.025, '#7a3f30', { skip: '' });
}
for (const [s, f] of [['e', h.S.e.f], ['w', h.S.w.f]]) {
  const front = s === 'e' ? [-zi + 0.12, -0.14] : [0.14, zi - 0.12], rear = s === 'e' ? [0.14, Z - 0.16] : [-Z + 0.16, -0.14];
  panel(f.at(0, X - 0.02), ...front, Y, h.top - 0.34, pane(0.48, 0.55)); panel(f.at(0, X - 0.02), ...rear, Y, h.top - 0.34, clay);
}
openRoof(k, h, { x0: P[1], x1: P[4], frames: [P[2], P[3]], wood: '#7a4a35', carved: '#4b8a69', plaster: '#d6cba9' });
const xa = (P[2] + P[3]) / 2;
nameBoard(k, '製錦堂', { x: xa, y: h.top - 0.42, z: Z + 0.34, size: 0.56, lean: 0.2, ground: '#221d1b', ink: '#f0ebdd', rim: '#3f5f4c' });

// ---- long low terrace of dressed stone, steps on the axis of the board, shrub, small marker -----------------------------------------------------
const EX = X + 1.55, EZ = Z + 1.35;
terrace(k, -EX, EX, -EZ, EZ, Y, { faces: 'sewn', size: 1.25, row: 0.3, dressed: true, hex: '#a8a294', top: '#bcae92', cope: 0.14, copeHex: '#b7b0a1', amt: 0.14 });
steps(k.at(xa, EZ), 2.2, Y, 0, { cheek: '', rise: 0.21, tread: 0.34, hex: '#b9b2a3' }); steps(k.at(xa, Z + 0.05), 1.6, F, Y, { cheek: '', rise: 0.275, tread: 0.32, hex: '#b9b2a3' });
bush(k, xa + 2.4, EZ + 1.1, 0, 0.95, { h: 0.95, seed: 4, midHex: '#5f7038', sunHex: '#869350' }); stele(k, xa + 4.2, EZ + 0.7, 0, { w: 0.3, h: 0.8, hex: '#d8d5cc' });
oldTree(k, EX + 2.2, EZ + 0.6, 0, { h: 10, r: 2.4, seed: 7, shadeHex: '#5b5230', midHex: '#7d7442', sunHex: '#9a9058' });

await publish(k, {
  id: 'buyeo-hongsan-dongheon', name: '홍산동헌', en: 'Magistrate Hall of Hongsan, Buyeo', gu: '부여', enGu: 'Buyeo', ...at, code: '21-0001410000000-34', level: 31.6,
  footprint: [[-EX - 0.8, -EZ - 0.8], [EX + 0.8, -EZ - 0.8], [EX + 0.8, EZ + 1.9], [-EX - 0.8, EZ + 1.9]],
  coll: [[-EX, EX, -EZ, EZ, Y], [-X, X, -Z, Z, F], ...flight(xa, 2.2, EZ, Y, 0, 3, 0.34), [xa - 0.8, xa + 0.8, Z + 0.05, Z + 0.37, F - 0.275], [P[0] - 0.12, P[1] + 0.08, -Z - 0.12, zi + 0.1, h.top], [P[4] - 0.08, P[7] + 0.12, -Z - 0.12, zi + 0.1, h.top], [P[1], P[4], -Z - 0.12, -Z + 0.12, F + 0.62], ...posts(P.map(x => [x, Z]), h.top)],
  notes: {
    documented: 'a hall of 7 by 2 bays built in 1871 under a hip and gable roof, the open hall in the middle, heated rooms of different size on both sides, repaired in 1984 after use as a police box.',
    seen: 'dark red posts on round stones, green painted beams and brackets, ochre plaster, two rows of rafters, a narrower bay at the right end, three open bays with windows in the rear wall, the board in three characters over the third bay with the steps before it, a long low terrace, a shrub and a white marker in an earth yard.',
    estimated: 'the bay widths fitted to the mapped outline read as the eaves, heights, the porch depth, the partitions, the ends and the rear, the painted patterns (bands only), the level of the yard.',
    left: 'the gate and the office beside it, which the record places in a private house in front.',
  },
});
