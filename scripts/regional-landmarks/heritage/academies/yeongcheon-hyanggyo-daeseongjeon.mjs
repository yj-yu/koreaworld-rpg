// Daeseongjeon, shrine hall of the county school of Yeongcheon: five bays by three under a gabled roof, without the usual open aisle in front.
// Nothing is mapped at the official point. The school is said to lie on ground that falls from north to south, the shrine court above the lecture hall.
import { oldTree, stones } from '../houses/parts-yard.mjs';
import { path, terrace } from '../halls-south/parts-yard.mjs';
import { headRow } from '../gwana-west/parts-heads.mjs';
import { block, publish, start, stair } from './parts-site.mjs';
import { gabled, sideRange, sleeves } from './parts-hall.mjs';
import { gate3 } from './parts-gate.mjs';
import { board } from './parts-names.mjs';
import { shift, yard } from './parts-yard.mjs';

const at = { lat: 35.969993, lon: 128.928258, ry: 0.25 };
const RED = '#7c2f28', YELLOW = '#dfae5c', GREEN = '#4c7d66', LEAF = '#8fb9ab', BOARD = '#5d6c74';
const { k } = start({ ...at, seed: 616, wood: 'painted', tint: { timber: RED, timberDark: '#52211b', red: '#8d3a2c', green: GREEN, greenHi: '#c4573d', soffit: '#8aa08a', board: '#7d3a30' } });
const Y = 1.2, F = Y + 0.85, bx = [3.1, 2.9, 3.1, 2.9, 3.1], bz = [2.7, 2.9, 2.7];

// ---- shrine hall: doors in the three middle bays between yellow panels, board windows high in the end bays -----------------------------------
const wall = { t: 'wall', fill: YELLOW, wood: RED, rails: [0.45], posts: 1 };
const door = { t: 'door', n: 2, kind: 'grid', foot: 0.36, sill: 0.16, top: 0.86, side: 0.62, leaf: LEAF, board: '#7fa99b', wood: RED, fill: YELLOW, over: '#8d3a2c', paper: '#dfe5d8' };
const shutter = { t: 'window', n: 4, kind: 'none', foot: 0.02, sill: 0.62, top: 0.92, leaf: BOARD, paper: '#75868d', wood: RED, fill: YELLOW };
const h = gabled(k, { bx, bz, y: F, H: 3.75, B: 0.5, r: 0.23, col: RED, beam: GREEN, plateCol: '#a4552f', zone: '#b9b48f', foot: 0.16, colN: 10, stone: '#a59b89', fill: { s: [shutter, door, door, door, shutter], n: [wall], e: [wall], w: [wall] } },
  { out: 1.35, over: 1.75, rise: 3.15, lift: 0.34, double: true, rafters: 0.62, course: 0.5, rearCourse: 0.85, boards: '#7f3b30', drop: t => 0.5 + 0.25 * t * t, tip: '#c4573d' });
headRow(k, h, { sides: 's', corners: [], wings: 1, between: 1, bud: '#c9cfc0', reach: 0.46, board: { hex: '#5b8f7c', heart: '#b4503c', w: 0.36 }, pal: { seat: '#3f7a78', wing: '#58927e', arm: '#a4492f', block: '#c9a35a', beam: '#cfd2c2' } });
headRow(k, h, { sides: 'n', corners: [], wings: 1, fine: false, pal: { seat: GREEN, wing: '#5d8b75', arm: '#a4492f', block: '#c9a35a', beam: '#a9b59d' } });
sleeves(k, h, { r: 0.22, rings: ['#2f5f8a', '#c9c7b2', '#3c8178'] });
board(k, '大成殿', { y: h.top - 0.5, z: h.Z + 0.5, size: 0.62, lean: 0.24, rim: '#6f7a62', ink: '#efeadc' });

// ---- terrace in two courses of field stones, two short flights, slabs across the lawn ----------------------------------------------------
const TX = h.X + 1.5, z1 = h.Z + 1.7;
terrace(k, -TX, TX, -h.Z - 1.2, z1, F, { bottom: Y, faces: 'sew', size: 0.95, row: 0.42, hex: '#9f9686', top: '#b5a88f', deep: 0 });
stones(k, [[-TX - 1.4, z1 + 0.9, Y], [-3.3, z1 + 0.9, Y]], { size: 1, h: 0.36, hex: '#978d7c' }); stones(k, [[3.3, z1 + 0.9, Y], [TX + 1.4, z1 + 0.9, Y]], { size: 1, h: 0.36, hex: '#978d7c' });
const up = [-2.4, 2.4].flatMap(x => stair(k, { x, z: z1, w: 1.3, y1: F, y0: Y, rise: 0.21, tread: 0.34, hex: '#aca393', deep: 0.3 }));
path(k, 0, 1.7, z1 + 1.4, 17.2, Y + 0.03, { step: 1.5, irregular: true, hex: '#b3a892' });

// ---- the two side halls that face each other across the court -------------------------------------------------------------------------------
const blue = { t: 'door', n: 2, kind: 'straight', foot: 0.4, sill: 0.1, top: 0.88, side: 0.3, leaf: '#4f8192', board: '#5d93a0', wood: RED, fill: YELLOW, paper: '#d5dcd0' };
for (const s of [1, -1]) {
  const f = k.at(s * 10.7, 12.2, -s * Math.PI / 2);
  terrace(f, -4.4, 4.4, -2.2, 2.3, Y + 0.4, { bottom: Y, faces: 'sew', size: 0.8, row: 0.4, top: '#b0a489', deep: 0 });
  sideRange(f, { bx: [2.5, 2.5, 2.5], bz: [2.9], y: Y + 0.4, col: RED, beam: GREEN, front: [blue], wall: { t: 'wall', fill: YELLOW, wood: RED, rails: [0.5] }, boards: '#7f3b30' });
}

// ---- court on a rubble face, inner gate with the emblem, flights in front of it ----------------------------------------------------------------
const GZ = 19.4, X = 14.1, back = -h.Z - 2.6, front = 20.3;
const court = yard(k, { x0: -X, x1: X, z0: back, z1: front, y: Y, hex: '#a2927a', top: '#b3a573', body: '#b39a72', h: 1.55, gaps: { s: [[-3.75, 3.75]] }, deep: 6.5 });
const G = gate3(k.at(0, GZ, 0, Y), { w: 2.7, s: 2.05, D: 2.7, H: 2.55, wood: RED, beam: GREEN, leaf: '#6d2a24', over: 0.95, out: 0.8, rise: 1.45, emblem: true, open: [2], doorZ: -0.5, r: 0.15, rafterCol: '#b5b58c', tip: '#5b9580', gable: '#7f3b30', wall: '#a5432f' });
headRow(k.at(0, GZ, 0, Y), { S: { s: { f: k.at(0, GZ, 0, Y), d: 1.35, P: [-3.4, -1.35, 1.35, 3.4] } }, X: 3.4, Z: 1.35, top: 2.42, plate: 2.75 }, { sides: 's', corners: [], wings: 1, fine: false, reach: 0.36, pal: { seat: '#3f7a78', wing: '#58927e', arm: '#c9a35a', beam: '#c4573d' } });
const wide = stair(k, { x: 0, z: front, w: 7.4, y1: Y, y0: 0, rise: 0.3, tread: 0.62, hex: '#a49a87' });
oldTree(k, 10.4, 25.2, 0, { h: 7.5, r: 2.8, girth: 0.34, seed: 3 });

await publish(k, {
  id: 'yeongcheon-hyanggyo-daeseongjeon', name: '영천향교 대성전', en: 'Daeseongjeon Shrine, Yeongcheon County School', gu: '영천', enGu: 'Yeongcheon', ...at, code: '12-0006160000000-37', level: 99.4,
  footprint: [[-X - 0.4, back - 0.4], [X + 0.4, back - 0.4], [X + 0.4, front + 0.4], [4.4, front + 0.4], [4.4, front + 2.8], [-4.4, front + 2.8], [-4.4, front + 0.4], [-X - 0.4, front + 0.4]],
  coll: [...court, [-TX, TX, -h.Z - 1.2, z1, F], [-h.X - 0.2, h.X + 0.2, -h.Z - 0.2, h.Z + 0.2, h.top], ...up, ...wide, ...shift(G.coll, 0, GZ, Y), ...[1, -1].flatMap(s => [block(s * 10.7, 12.2, 2.3, 4.4, Y + 0.4), block(s * 10.7, 12.2, 1.55, 3.85, Y + 2.8)])],
  notes: {
    documented: 'a hall of five bays by three under a gabled roof, doors in the middle bay and in the bays on both sides of it with a square lattice in their upper part, walls up to the front columns instead of an open aisle.',
    seen: 'red frame and yellow panels, pale green leaves, board windows high in the end bays, painted column heads, the signboard with its three characters, the low rubble terrace, slabs across the lawn, two side halls that face each other, the inner gate with a red and blue emblem on its middle leaves between tiled walls.',
    estimated: 'heading (no outline is mapped; the court is turned to the south, a little towards the fall of the ground), bay widths, all heights, size and distance of side halls, walls and gate, the rear, the tree and the simplified carving.',
    left: 'the painted roof timbers inside, the lecture hall and front pavilion of the school lower on the slope.',
  },
});
