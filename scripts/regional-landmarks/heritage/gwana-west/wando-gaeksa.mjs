// Guesthouse of Wando, 1722, rebuilt 1869: 5 by 2 bays under a hip and gable roof, the board of 1854 in the middle of the front, a public garden before it.
// Nothing is mapped at the official point. The heading follows the grid of the streets round it, front to the low side and the harbour.
import { deck } from '../houses/parts-floor.mjs';
import { bush, oldTree } from '../houses/parts-yard.mjs';
import { path, terrace } from '../halls-south/parts-yard.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { floor, publish, quad, start } from './parts-site.mjs';
import { sash } from './parts-openings.mjs';
import { headRow } from './parts-heads.mjs';
import { rangeHall } from './parts-frame.mjs';
import { board } from './parts-names.mjs';
import { hedge, seatWall, stems } from './parts-yard.mjs';

const at = { lat: 34.312896, lon: 126.755047, ry: 0.97 };
const RED = '#6f2c27', GREEN = '#48705c', PAPER = '#ece7db', BLUE = '#6fa3b5';
const { k } = start({ ...at, seed: 109, wood: 'painted', tint: { timber: RED, red: '#7c4335', greenHi: '#7f9f83', soffit: '#8f8a72', stone: '#b5ada0', board: '#6a3a2e' } });
const Y = 0.28, F = Y + 0.5, bx = [3.1, 2.75, 3.5, 2.75, 3.1], bz = [3.1, 3.1];

// ---- hall: papered sliding panels in dark red frames in the three middle bays, a glazed window in each end bay ---------
const paper = (lit = false) => ({ t: 'door', n: 2, kind: 'none', foot: 0, sill: 0.08, top: 0.62, leaf: RED, wood: RED, paper: PAPER, lit });
const plain = { t: 'wall', fill: '#ded6c6', wood: RED, rails: [0.4, 0.7], posts: 1 };
const h = rangeHall(k, { bx, bz, y: Y, H: 3.35, B: 0.58, r: 0.21, col: RED, beam: '#5e3029', plateCol: '#5e3a30', zone: '#6f5a48', foot: 0.2, colN: 10, fill: { n: [plain, plain, plain, plain, plain], e: [plain, { t: 'plank', n: 2, sill: 0.3, top: 0.8, side: 0.5, leaf: '#6d3a2f', wood: RED, over: '#ded6c6', fill: '#ded6c6' }], w: [plain, plain] } },
  { over: 1.75, rise: 3.05, lift: 0.62, double: true, gable: '#d8d0c0', tiles: 'sew' });
const front = k.at(0, h.Z), P = h.S.s.P, up = h.top - 0.34, mid = F + (up - F) * 0.63;
P.slice(1).forEach((x, i) => {
  const a = P[i] + 0.17, b = x - 0.17;
  if (i === 0 || i === 4) { // window of four panes between white strips
    panel(front, a, b, F, up, { t: 'wall', fill: PAPER, wood: RED, rails: [0.74], posts: 0 });
    const m = (a + b) / 2; sash(front, m - 0.78, m + 0.78, F + 0.3, F + (up - F) * 0.7, { cols: 2, rows: 2, glass: BLUE, lit: i === 4 });
    for (const u of [-1.02, 1.02]) front.box(m + u - 0.05, m + u + 0.05, F, up, 0, 0.065, RED, { skip: 'ntb' }); return;
  }
  panel(front, a, b, F, up, paper(i === 2)); // lower panels, then a second row over the middle rail
  const n = 2, w = (b - a) / n; for (let j = 0; j < n; j++) quad(front, a + w * j + 0.06, a + w * (j + 1) - 0.06, mid + 0.1, up - 0.05, 0.03, PAPER);
  front.box(a, b, mid - 0.04, mid + 0.07, 0, 0.09, RED, { skip: 'new' }); for (let j = 0; j <= n; j++) front.box(a + w * j - 0.05, a + w * j + 0.05, mid, up, 0, 0.07, RED, { skip: 'ntb' });
});
const pal = { seat: '#5a2f28', wing: '#58806a', wing2: '#8c4a3c', arm: '#79503f', block: '#a98a57', beam: '#6a382e' };
headRow(k, h, { pal, sides: 's', between: 2, board: { hex: GREEN, heart: '#b9a05c', w: 0.34 }, corners: [[1, 1], [-1, 1], [1, -1], [-1, -1]] });
headRow(k, h, { pal, sides: 'ewn', wings: 1, fine: false, corners: [] });
board(k, '湖南第一藩', { y: h.top - 0.62, z: h.Z + 0.42, size: 0.44, rim: '#48705c', lean: 0.24, ground: '#e4dccb', ink: '#26221e' });
deck(k, [P[1] - 0.2, P[4] + 0.2], [h.Z + 0.05, h.Z + 0.75], F - 0.05, { hex: '#7a4a37', along: 'z', gap: 0.5, edges: 'sew' });
for (const x of [P[1], P[2], P[3], P[4]]) k.box(x - 0.08, x + 0.08, Y - 0.1, F - 0.2, h.Z + 0.55, h.Z + 0.7, RED, { skip: 'tb' });
quad(front, P[1], P[4], Y, F - 0.2, 0.02, '#231c18'); for (const i of [0, 4]) quad(front, P[i] + 0.2, P[i + 1] - 0.2, Y, F, 0.02, '#c9bfae');

// ---- garden: slab path, seats in low granite walls on both sides of it, beds with hedges and thin bare trees -------------
const EX = h.X + 1.3, EZ = h.Z + 1.35, GX = 11.4, GZ = 14;
terrace(k, -EX, EX, -h.Z - 1.2, EZ, Y, { faces: 'sewn', cope: 0.14, size: 1.4, row: 0.3, dressed: true, top: '#c5b9a2', amt: 0.08 });
path(k, 0, 2.6, EZ + 0.05, GZ, 0.05, { step: 1, cols: 2, hex: '#cbbda2' });
for (const s of [1, -1]) {
  const a = Math.min(s * 1.35, s * GX), b = Math.max(s * 1.35, s * GX); floor(k, a, b, EZ + 0.05, GZ, 0.03, '#a59a72');
  const L = [[s * 2.1, 8.1], [s * 6.2, 8.1], [s * 8, 9.9], [s * 10.8, 9.9]]; seatWall(k, s > 0 ? L : L.reverse(), 0.03, { side: -1 });
  hedge(k, Math.min(s * 2, s * 10.6), Math.max(s * 2, s * 10.6), 5.4, 6.5, 0.03, { hex: '#8b7d4a' }); hedge(k, Math.min(s * 4.6, s * 10.8), Math.max(s * 4.6, s * 10.8), 12.2, 13.4, 0.03, { h: 0.45, hex: '#84814b' });
  [[3.7, 6.9, 3.1], [6.5, 6.8, 3.6], [9.4, 7.4, 3.3]].forEach(([x, z, H], i) => stems(k, s * x, z, 0.03, { h: H, r: 0.8, n: 2, seed: i + (s > 0 ? 2 : 5), midHex: '#8a8150', sunHex: '#a89a62', shadeHex: '#5d5a38' }));
}
oldTree(k, -11.2, -1.5, 0, { h: 8.5, r: 2.5, seed: 6, shadeHex: '#203a24', midHex: '#2f5230', sunHex: '#4c7040' }); bush(k, -10.2, 3.8, 0, 1, { h: 1, seed: 12 });

await publish(k, {
  id: 'wando-gaeksa', name: '완도객사', en: 'Wando Guesthouse', gu: '완도', enGu: 'Wando', ...at, code: '31-0001090000000-36', level: 10.9,
  footprint: [[-13.4, -5], [GX, -5], [GX, GZ + 0.2], [-13.4, GZ + 0.2]],
  coll: [[-EX, EX, -h.Z - 1.2, EZ, Y], [-h.X - 0.2, h.X + 0.2, -h.Z - 0.2, h.Z + 0.2, h.top], [P[1] - 0.2, P[4] + 0.2, h.Z + 0.2, h.Z + 0.75, F - 0.05], ...[1, -1].map(s => [Math.min(s * 2, s * 6.3), Math.max(s * 2, s * 6.3), 7.95, 8.25, 0.65])],
  notes: {
    documented: 'a hall of 1722, rebuilt in 1869, 5 by 2 bays, hip and gable roof, with a board of 1854 that praises the first garrison of Honam.',
    seen: 'dark red frames with white papered panels in two rows, a blue glazed window in each end bay, coloured heads and small boards under double eaves, the garden with granite seats, hedges and thin trees.',
    estimated: 'place and heading (no outline is mapped, the heading follows the street grid with the front to the low side), bay widths, heights, sides and rear, the place and strokes of the board, trees and planting.',
    left: 'a dark opening at the right end of the front, whose use the photograph does not show.',
  },
});
