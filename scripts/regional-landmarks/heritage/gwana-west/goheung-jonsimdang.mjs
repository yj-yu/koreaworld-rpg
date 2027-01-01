// Government office of Goheung, 1765: Jonsimdang, a hall of 5 by 3 bays with boarded walls and white sashes, and Amun, the gate of three bays with a raised middle roof.
// Nothing is mapped at the official point; heading and distance of the two follow the buildings round it.
import { plankDoor } from '../halls-south/parts-doors.mjs';
import { path, steps, terrace } from '../halls-south/parts-yard.mjs';
import { notice, spearFence } from '../industry/parts-fence.mjs';
import { boardBay } from '../houses/parts-glazed.mjs';
import { oldTree } from '../houses/parts-yard.mjs';
import { publish, quad, start } from './parts-site.mjs';
import { apron } from './parts-base.mjs';
import { headRow } from './parts-heads.mjs';
import { rangeHall } from './parts-frame.mjs';
import { board, verseBoard } from './parts-names.mjs';
import { sash } from './parts-openings.mjs';
import { hedge, rockBed } from './parts-yard.mjs';

const at = { lat: 34.611071, lon: 127.285129, ry: -0.27 };
const RED = '#7e2f22', BOARD = '#8c3626', GATE = '#a5402a', WHITE = '#e8e5dc', LIME = '#cdc8bd';
const { k } = start({ ...at, seed: 53, wood: 'painted', tint: { timber: RED, red: '#7a3a2a', redDark: '#54251c', greenHi: '#c9b9a0', soffit: '#7d6a58', board: BOARD, tile: '#5b5348', tileHi: '#8d8370', ridge: '#6d6252', stone: '#a59c8f' } });
const Y = 0.45, F = Y + 0.55, B = 3.02, bz = [2.3, 2.6, 2.3];
const mortar = (f, h, y, s = 0.3) => { for (const e of [-1, 1]) { const x = h.mid + e * h.L; f.box(x - s * 0.7, x + s * 0.7, y, y + s * 1.7, -s * 0.55, s * 0.55, '#e7e1d4', { skip: 'b' }); } }; // white lime blocks that close the ridges

// ---- Jonsimdang: upright boards, wide sashes in the outer bays, two pairs of glazed doors in the middle -------------------------
const pal = { seat: '#6a2c20', wing: '#8a4030', wing2: '#8a4030', arm: '#7a3527', block: '#96543c', beam: '#74301f' };
const h = rangeHall(k, { bx: Array(5).fill(B), bz, y: Y, H: 3.35, B: 0.4, r: 0.2, col: RED, beam: '#74301f', plateCol: '#6d3123', zone: '#8d4230', foot: 0.12, colN: 9 },
  { over: 1.6, rise: 2.95, lift: 0.6, gable: '#93503a', tiles: 'sew', tileHex: '#ece7db', rows: 2, rafters: 0.95, rearCourse: 0.95 });
headRow(k, h, { pal, sides: 's', wings: 1, reach: 0.42, corners: [[1, 1], [-1, 1]] });
for (const s of 'sewn') { const { f, d, P } = h.S[s], g = f.at(0, d); P.slice(1).forEach((x, i) => { boardBay(g, P[i] + 0.17, x - 0.17, F, h.top - 0.3, { wood: BOARD, width: s === 's' ? 0.4 : 0.9 }); if (s !== 's') { const m = (P[i] + x) / 2; if (s !== 'n' || i % 2) sash(g, m - 0.7, m + 0.7, F + 1.15, F + 2.15, { cols: 2, rows: 2, z: 0.04 }); } }); apron(h.S[s], Y, F, { hex: LIME, skip: s === 's' ? [3] : [], holes: s === 's' ? 1 : 0, sill: RED, high: 0.1 }); }
const front = k.at(0, h.Z), P = h.S.s.P, c = i => (P[i] + P[i + 1]) / 2, y0 = F + 0.95, y1 = F + 2.05;
sash(front, c(0) - 1.12, c(0) + 1.12, y0, y1, { cols: 4, rows: 4, z: 0.04 }); sash(front, c(1) - 1.12, c(1) + 1.12, y0, y1, { cols: 2, rows: 3, z: 0.04, blind: 1 });
sash(front, c(4) - 1.12, c(4) + 1.12, y0, y1, { cols: 6, rows: 3, z: 0.04, lit: true });
sash(front, c(2) - 0.85, c(2) + 0.85, F + 0.06, y1 - 0.05, { cols: 4, rows: 3, z: 0.04, apron: 0.95 }); sash(front, c(3) - 0.75, c(3) + 0.75, F + 0.06, y1, { cols: 4, rows: 3, z: 0.04, apron: 0.95, lit: true });
board(k, '存心堂', { x: c(2) + 0.1, y: h.top - 0.62, z: h.Z + 0.3, size: 0.52, lean: 0.2, ground: '#d9d1bd', ink: '#292421', rim: '#5d2a1f' });
for (const x of [c(1) + 1.32, P[3] - 0.02 - B + 0.42, P[4] - 0.42]) verseBoard(front, x, F + 0.35, F + 2, 0.09, { w: 0.17 });
quad(front, c(2) - 0.35, c(2) + 0.35, y1 + 0.12, y1 + 0.27, 0.05, WHITE); quad(front, P[3] + 0.23, P[3] + 0.4, y1 - 0.45, y1 + 0.1, 0.05, WHITE);

// ---- low rooms added at both ends under roofs of their own ------------------------------------------------------------------------
for (const s of [-1, 1]) {
  const f = k.at(s * (h.X + 1.85), -0.4), w = rangeHall(f, { bx: [3.3], bz: [4.6], y: Y, H: 2.35, B: 0.12, r: 0.13, col: RED, beam: '#74301f', zone: BOARD, foot: 0.1, square: true, skipCol: i => i === (s > 0 ? 0 : 1) },
    { ends: s > 0 ? ['joint', 'hip'] : ['hip', 'joint'], out: s > 0 ? [0.15, 0.85] : [0.85, 0.15], over: 0.85, rise: 1.15, lift: 0.22, rows: 2, rafters: 1.1, course: 0.52, rearCourse: 0.9, gable: BOARD, tileHex: '#ece7db', tiles: 's' });
  for (const n of ['s', 'n', s > 0 ? 'e' : 'w']) { const { f: q, d, half } = w.S[n], g = q.at(0, d); boardBay(g, -half + 0.12, half - 0.12, F, w.top - 0.2, { wood: BOARD, width: n === 's' ? 0.4 : 0.9 }); quad(g, -half, half, Y - 0.2, F, 0.04, LIME); }
  const g = f.at(0, 2.3); if (s > 0) { sash(g, -0.15, 1.35, F + 0.8, F + 1.7, { cols: 4, rows: 3, z: 0.04 }); quad(g, -1.45, -0.75, F, F + 1.75, 0.06, '#dcdad3'); } else sash(g, -0.75, 0.75, F, F + 1.75, { cols: 4, rows: 3, z: 0.04, apron: 0.7 });
  steps(f.at(s > 0 ? -1.1 : 0, 2.34), 0.95, F, Y, { cheek: '', tread: 0.26, hex: '#b1a899' });
}
const EX = h.X + 4, EZ = h.Z + 1.5; terrace(k, -EX, EX, -h.Z - 1.3, EZ, Y, { faces: 'sew', size: 1.1, row: 0.22, hex: '#a0968a', top: '#b3a998', amt: 0.18 });
for (const x of [c(2), c(3)]) steps(k.at(x, h.Z + 0.12), 1.6, F, Y, { cheek: '', tread: 0.28, hex: '#b9b1a4' });
steps(k.at(c(2) + B / 2, EZ), 4.2, Y, 0, { cheek: '', tread: 0.32, hex: '#aba294' });
hedge(k, -h.X, c(1) + 1, EZ - 0.75, EZ - 0.2, Y, { h: 0.42, hex: '#41542f' }); hedge(k, c(4) - 0.7, h.X + 1.5, EZ - 0.75, EZ - 0.2, Y, { h: 0.42, hex: '#41542f' });
rockBed(k, 0.4, 11.2, 4, 2, 0, { seed: 3, n: 11 }); oldTree(k, 11.6, 9.6, 0, { h: 8.5, r: 2.7, seed: 7 });

// ---- Amun: three boarded gates of two leaves, the middle one wider and higher ------------------------------------------------------
const zg = 22, gate = k.at(0.4, zg), GW = 3.1, SW = 2.65, D = 1.15, gy = 0.25, col = '#8a3524';
const tall = rangeHall(gate, { bx: [GW], bz: [2 * D], y: gy, H: 3.75, B: 0.3, r: 0.19, col, beam: '#6f2c1f', zone: '#7a3324', foot: 0.2, ext: 0.45, colN: 9 }, { ends: ['gable', 'gable'], out: [0.95, 0.95], over: 1, rise: 1.1, lift: 0.22, rows: 2, rafters: 0.62, rearCourse: 0.6, gable: '#7a3324', tiles: 's', tileHex: '#ece7db', course: 0.42 });
mortar(gate, tall, tall.ridge - 0.1, 0.36); board(gate, '高興衙門', { y: tall.top - 0.62, z: D + 0.22, size: 0.56, lean: 0.12, ground: '#6d3a28', ink: '#f0ebde', rim: '#4a241a', weight: 0.13 });
const leafs = (f, w, top, rear) => { plankDoor(f, -w / 2, w / 2, gy + 0.18, top, { n: 2, wood: GATE, rails: rear ? [0.5] : [0.14, 0.5, 0.86], z: 0.02 }); f.box(-w / 2, w / 2, gy - 0.1, gy + 0.18, -0.12, 0.12, col, { skip: 'bew' }); };
for (const r of [0, Math.PI]) { leafs(gate.at(0, 0, r).at(0, r ? 0.05 : D - 0.1), GW - 0.36, tall.top - 0.62, r); quad(gate.at(0, 0, r), -GW / 2, GW / 2, tall.top - 0.62, tall.top, r ? 0.05 : D - 0.1, '#8a3826'); }
for (const s of [-1, 1]) {
  const f = gate.at(s * (GW + SW) / 2, 0), w = rangeHall(f, { bx: [SW], bz: [2 * D], y: gy, H: 2.75, B: 0.22, r: 0.15, col, beam: '#6f2c1f', zone: '#7a3324', foot: 0.16, skipCol: i => i === (s > 0 ? 0 : 1), colN: 9 },
    { ends: s > 0 ? ['joint', 'gable'] : ['gable', 'joint'], out: s > 0 ? [-0.2, 0.9] : [0.9, -0.2], over: 0.95, rise: 0.95, lift: 0.2, rows: 2, rafters: 0.62, rearCourse: 0.6, gable: '#7a3324', tiles: 's', tileHex: '#ece7db', course: 0.42 });
  f.box(s * (SW / 2 + 0.9) - 0.2, s * (SW / 2 + 0.9) + 0.2, w.ridge - 0.1, w.ridge + 0.5, -0.19, 0.19, '#e7e1d4', { skip: 'b' });
  for (const r of [0, Math.PI]) { leafs(f.at(0, 0, r).at(0, r ? 0.05 : D - 0.1), SW - 0.32, w.top - 0.42, r); quad(f.at(0, 0, r), -SW / 2, SW / 2, w.top - 0.42, w.top, r ? 0.05 : D - 0.1, '#8a3826'); }
  boardBay(f.at(s * SW / 2, 0, s * Math.PI / 2), -D + 0.12, D - 0.12, gy, w.plate, { wood: '#86392a', width: 0.6 });
}
const GX = GW / 2 + SW + 0.9; terrace(gate, -GX, GX, -D - 0.8, D + 0.9, gy, { faces: 'sewn', size: 1.1, row: 0.25, dressed: true, top: '#aaa396', hex: '#a69d8f' });
spearFence(gate, [[-GX - 0.6, D - 0.2], [-GX - 0.6, D + 2.1], [GX + 2.6, D + 2.1], [GX + 2.6, D - 0.2]], { h: 0.95, post: 3.6, bar: 0.7, hex: '#2b2b2a' });
notice(gate, GX + 1, D + 0.7, 0, { w: 1.4, h: 1, foot: 0.7, hex: '#3a3835', face: '#e6e4dc', lines: 6 }); path(k, 0.4, 2, 14.2, zg - D - 0.9, 0.03, { step: 1.4, cols: 1, hex: '#b9b1a3' });

const gx = 0.4;
await publish(k, {
  id: 'goheung-jonsimdang-amun', name: '고흥존심당및아문', en: 'Jonsimdang Hall and Amun Gate, Goheung', gu: '고흥', enGu: 'Goheung', ...at, code: '21-0000530000000-36', level: 39.1,
  footprint: [[-EX - 0.6, -5.8], [EX + 0.6, -5.8], [EX + 1.2, 12.6], [gx + GX + 2.9, zg + 3.6], [gx - GX - 0.9, zg + 3.6], [-EX - 0.6, 12.6]],
  coll: [[-EX, EX, -h.Z - 1.3, EZ, Y], [-h.X - 0.2, h.X + 0.2, -h.Z - 0.2, h.Z + 0.2, h.top], ...[-1, 1].map(s => [s > 0 ? h.X : -h.X - 3.6, s > 0 ? h.X + 3.6 : -h.X, -2.8, 2, 3]), [c(2) - 0.8, c(3) + 0.8, h.Z, h.Z + 0.5, Y + 0.28], [c(2) + B / 2 - 2.1, c(2) + B / 2 + 2.1, EZ, EZ + 0.32, 0.22],
    { h: 0.5, pts: Array.from({ length: 8 }, (_, i) => [0.4 + 4.2 * Math.cos(i * Math.PI / 4), 11.2 + 2.2 * Math.sin(i * Math.PI / 4)]) }, [gx - GX, gx + GX, zg - D - 0.8, zg + D + 0.9, gy], [gx - GW / 2 - SW, gx + GW / 2 + SW, zg - D, zg + D, 3], [gx - GX - 0.65, gx + GX + 2.65, zg + D + 2.05, zg + D + 2.15, 0.95]],
  notes: {
    documented: 'Jonsimdang of 5 by 3 bays with a hip and gable roof and the gate Amun of three bays, the roof of the middle bay higher than the others, two board leaves in each bay; both of about 1765.',
    seen: 'dark red boarded walls with white sashes, two pairs of glazed doors, the names on both boards, yellow verse boards, white tile ends and lime blocks on the ridges, low rooms added at both ends, the bed of rocks and shrubs, the iron railing and notice at the gate.',
    estimated: 'place and heading of both (no outline is mapped) and their distance of 22 m, bay widths, heights, sides and rear, the depth of the added rooms, the simplified strokes of the names.',
    left: 'the pattern of the railing and the unreadable verses.',
  },
});
