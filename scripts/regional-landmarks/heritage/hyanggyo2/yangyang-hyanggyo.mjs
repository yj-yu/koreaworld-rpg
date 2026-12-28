// County school of Yangyang, rebuilt from 1952 on: a red arrow gate at the foot of the slope, long steps, a lecture hall of seven bays, two
// dormitories that face each other over a narrow court, and the shrine hall with an open aisle on top. Front +z looks down the slope to the south.
import { gate3 } from '../academies/parts-gate.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { arrowGate } from './parts-arrow.mjs';
import { school } from './parts-halls.mjs';
import { MIDDLE, SMALL, quad, seat, site, start } from './parts-site.mjs';

const at = { lat: 38.078698, lon: 128.60613, ry: -0.25 };
const RED = '#9c3a2c', PINK = '#dc9a86', MINT = '#7fb5a6', GREEN = '#3f7565', EDGE = '#f0d9cd';
const { k } = start({ ...at, seed: 1682, wood: 'painted', tint: { timber: RED, red: RED, green: GREEN, greenHi: '#9fc7b4', board: '#a14234', plaster: PINK, soffit: '#5d6b60' } });
const s = site(k), HIGH = 1.7;
const pal = { col: RED, beam: GREEN, zone: '#6d8f80', boards: '#a14234', floor: '#7a5a44' };
const wall = { t: 'wall', fill: PINK, wood: RED, rails: [0.42] }, bare = { ...wall, rails: [] };
const door = { t: 'door', n: 2, kind: 'grid', foot: 0.26, sill: 0.1, top: 0.84, side: 0.55, leaf: MINT, wood: RED, fill: PINK, paper: '#d5ddd0' };
const light = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.56, top: 0.92, side: 0.75, leaf: MINT, wood: RED, fill: PINK, paper: '#d5ddd0' };

// ---- shrine hall: three wide bays, the front row of round columns stands free before mint doors between framed panels --------------------------------
s.yard({ x0: -14, x1: 14, z0: -38, z1: -10, y: HIGH, faces: 's', walls: 'sewn', gaps: { s: [[0.9, 7.4]] }, top: '#c2ad8c' });
s.put(0, -30, HIGH, 0, f => {
  const h = school(f, {
    bx: [2.9, 3.2, 2.9], bz: [2.1, 2.1, 1.7], y: 0.85, H: 3, B: 0.5, r: 0.22, aisle: true, front: [{ ...door, side: 0.62 }, { ...door, n: 4, side: 0.2 }, { ...door, side: 0.62 }], side: [wall], rear: [bare], pal,
    out: 1.2, over: 1.55, rise: 2.9, lod: 2, rearCourse: 1.1, drop: () => 0.75, colN: 8, foot: 0.1, heads: { wings: 1, reach: 0.5, pal: { seat: '#46705f', wing: '#4c8a76', arm: '#47708a', block: '#d8cfb4', beam: '#8d3a2d' } },
    sign: { text: '大成殿', size: 0.62, rim: GREEN, ink: '#f1ead6' }, base: { x: 1.4, front: 1.5, size: 1.5, row: 0.42, hex: '#bfae94', faces: 's' },
  });
  for (const x of [-4.03, -2.07, 2.07, 4.03]) for (const y of [0.3, 1.45]) f.at(x, h.zw).box(-0.2, 0.2, h.floor + y, h.floor + y + 0.95, 0.01, 0.03, EDGE, { skip: 'n' }), quad(f, x - 0.14, x + 0.14, h.floor + y + 0.07, h.floor + y + 0.88, h.zw + 0.04, PINK); // pale frames round the panels beside the doors
  return h;
});
for (const e of [1, -1]) {
  s.stairs({ x: e * 4, z: -25.55, w: 1.3, y1: HIGH + 0.85, y0: HIGH, tread: 0.3 });
  s.put(e * 10, -20, HIGH, -e * Math.PI / 2, f => school(f, { bx: [2.5, 2.6, 2.5], bz: [1.9, 1.9], y: 0.3, H: 2.25, r: 0.15, square: true, ...SMALL, front: [wall, door, wall], side: [bare], pal, out: 0.7, over: 0.9, rise: 1.8, base: { x: 0.5, front: 0.6, rear: 0.3, faces: 's' } }));
}
s.put(4.15, -11, HIGH, 0, f => gate3(f, { w: 2.2, s: 1.8, D: 2, H: 2.1, wood: RED, leaf: '#a14234', beam: GREEN, over: 0.8, rise: 1.05, course: 1, rafters: 1.8, lod: 2, square: true, open: [1], rearDoors: false }));
s.stairs({ x: 4.15, z: -10, w: 4, y1: HIGH, y0: 0 });

// ---- study court: dormitories of four bays with closed rooms at the ends and a recessed floor in the middle, lecture hall of seven bays -------------
for (const e of [1, -1]) s.put(4.15 + e * 5, -0.2, 0, -e * Math.PI / 2, f => {
  const h = school(f, { bx: [1.8, 1.75, 1.75, 1.8], bz: [2.5, 1.7], y: 0.42, F: 0.38, H: 2.45, r: 0.15, square: true, aisle: true, ...SMALL, front: [bare, door, door, bare], side: [bare], pal, out: 0.7, over: 0.9, rise: 1.9, base: { x: 0.5, front: 0.7, rear: 0.3, faces: 's', size: 0.8 } });
  return h;
});
s.put(0.5, 12, 0, 0, f => school(f, {
  bx: [2.7, 2.8, 2.9, 2.9, 2.9, 2.8, 2.7], bz: [2.9, 2.9], y: 0.45, H: 2.75, B: 0.34, r: 0.18, front: [light, wall, door, door, door, wall, light], side: [wall], rear: [bare, door, bare, door, bare, door, bare], pal,
  out: 1.15, over: 1.35, rise: 2.7, ...MIDDLE, base: { x: 0.5, front: 1, rear: 0.7, faces: 's' },
}));
s.yard({ x0: -14, x1: 14, z0: -10, z1: 16.4, y: 0, low: -0.9, faces: 's', walls: 'ew', gaps: { w: [[7.2, 16.4]] }, top: '#c2ad8c' });

// ---- way up: slabs, long steps, the red arrow gate --------------------------------------------------------------------------------------------------
s.stairs({ x: 0.5, z: 16.4, w: 3.4, y1: 0, y0: -0.9, tread: 0.34 }, { x: 0.5, z: 21, w: 3.2, y1: -0.95, y0: -2.75, rise: 0.18, tread: 1.2 });
path(k, 0.5, 3, 17.4, 21, -0.92, { irregular: true, cols: 2 });
s.put(0.5, 40, -3.4, 0, f => arrowGate(f, { w: 5, h: 6.6, arrows: 7 }));

await seat(k, {
  base: 29.5, tiers: [[-14, 14, -10, 16.4, 0], [-14, 14, -38, -10, HIGH]],
  id: 'yangyang-hyanggyo', name: '양양향교', en: 'Yangyang County School (Yangyanghyanggyo)', gu: '양양', enGu: 'Yangyang', ...at, code: '31-0001050000000-32',
  footprint: [[-14.3, -38.3], [14.3, -38.3], [14.3, 16.7], [2.7, 16.7], [2.7, 34], [4.1, 41], [-3.1, 41], [-1.7, 34], [-1.7, 16.7], [-14.3, 16.7]],
  coll: s.coll,
  notes: {
    documented: 'a shrine hall of three bays by three, side shrines of three bays by two on either side, dormitories of four bays by two in front of them and a lecture hall of seven bays by two at the very front, rebuilt in 1952 and 1953.',
    seen: 'the free row of round red columns before the shrine, mint green lattice doors (four leaves in the middle), salmon panels in pale frames, red gable boards, a base of long stones with a small flight at either side, the dormitories with closed ends and a raised floor in the two middle bays over a rubble base, the red arrow gate with its disc, the steps behind it.',
    estimated: 'what the mapped outlines of OpenStreetMap and Overture Maps stand for: 11.5 by 9 m the shrine, 22 by 8.5 m the lecture hall 42 m before it, 8.5 by 6 m between them one dormitory. The second dormitory is set 10 m beside it, the side shrines 10 m from the axis, the arrow gate 28 m before the lecture hall, all without an outline. Heights, openings of lecture hall and side shrines, the inner gate, the straight walls and the slope of the steps, flatter than in the photographs because the game ground is smooth, are estimates too.',
    left: 'the stone monuments beside the steps.',
  },
});
