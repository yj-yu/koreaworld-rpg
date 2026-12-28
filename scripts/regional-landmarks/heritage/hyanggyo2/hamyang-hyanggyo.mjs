// County school of Hamyang on a steep slope: the gate pavilion Taegeungnu with three painted doors, a study court, the lecture hall on top of
// three walls of stone with a triple flight between white strings, and the shrine two terraces higher. Front +z is the south.
import { gate3 } from '../academies/parts-gate.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { school } from './parts-halls.mjs';
import { pavilion } from './parts-pavilion.mjs';
import { MIDDLE, SMALL, seat, site, start } from './parts-site.mjs';

const at = { lat: 35.529877, lon: 127.726807, ry: 0.03 };
const RED = '#8d3226', BROWN = '#5e4232', WHITE = '#ece8de', GREEN = '#3f7a62', ROCK = '#a79c88', EARTH = '#bda98a', GRASS = '#93955f';
const { k } = start({ ...at, seed: 1603, wood: 'painted', tint: { timber: RED, red: RED, green: GREEN, greenHi: '#9ac4a8', board: '#7a3a2c', plaster: WHITE, soffit: '#4d7360' } });
const s = site(k), HALL = 4, GATE = 6.3, HIGH = 8.2, rock = { hex: ROCK, size: 2, row: 0.7, amt: 0.28 }, big = { size: 2.2, row: 0.8 };
const pal = { col: BROWN, beam: '#6a4c39', zone: WHITE, boards: '#7a3a2c', floor: '#7d634a' };
const white = { t: 'wall', fill: WHITE, wood: BROWN, rails: [0.36] }, bare = { ...white, rails: [] };
const lattice = { t: 'door', n: 3, kind: 'grid', foot: 0.24, sill: 0.1, top: 0.8, side: 0.08, leaf: '#8a6238', wood: BROWN, fill: WHITE, paper: '#c9b48a' };
const room = { ...lattice, n: 2, side: 0.55 }, plank = { t: 'plank', n: 2, sill: 0.1, top: 0.84, side: 0.5, leaf: '#7a3a2c', wood: BROWN, fill: WHITE };

// ---- shrine terrace and the court of the side shrines behind the inner gate ---------------------------------------------------------------------------
s.yard({ x0: -13.2, x1: 8.8, z0: -59, z1: -43.4, y: HIGH, low: GATE, faces: 's', walls: 'ewn', top: GRASS, body: '#cbb48c', ...rock, ...big });
s.put(-2, -51.6, HIGH, 0, f => school(f, {
  bx: [2.5, 2.6, 2.5], bz: [2.7, 2.7], y: 0.7, H: 3, B: 0.5, r: 0.2, front: [{ ...plank, side: 0.5 }, { ...plank, n: 2, side: 0.4 }, { ...plank, side: 0.5 }], side: [white], rear: [bare], pal: { ...pal, col: RED, beam: GREEN },
  out: 1.2, over: 1.55, rise: 2.7, lod: 2, rearCourse: 1.5, drop: () => 0.6, heads: 'plain', base: { x: 1.1, front: 1.3, faces: 's', ...rock, ...big },
}));
s.stairs({ x: -2, z: -47.6, w: 2, y1: HIGH + 0.7, y0: HIGH, hex: ROCK }, { x: -2, z: -43.4, w: 3, y1: HIGH, y0: GATE, rise: 0.24, tread: 0.3, hex: ROCK });
s.yard({ x0: -13.2, x1: 8.8, z0: -43.4, z1: -26, y: GATE, low: HALL, faces: 's', walls: 'sew', gaps: { s: [[-5.6, 1.2]] }, top: EARTH, body: '#cbb48c', ...rock, ...big });
for (const [x, z, turn, deep, over] of [[-9.9, -34.6, 1, 3.2, 0.9], [5.6, -35.4, -1, 2.4, 0.8]]) s.put(x, z, GATE, turn * Math.PI / 2, f => school(f, { bx: [2.3, 2.4, 2.3], bz: [deep], y: 0.08, H: 2.5, r: 0.15, square: true, ...SMALL, rafters: 2.4, front: [bare, plank, bare], side: [bare], pal, out: 0.75, over, rise: 1.6 }));
s.put(-2.2, -27.1, GATE, 0, f => gate3(f, { w: 2.2, s: 1.8, D: 2, H: 2.1, wood: BROWN, leaf: '#7a3a2c', beam: BROWN, over: 0.8, rise: 1.05, course: 1.3, rafters: 2.4, lod: 2, square: true, open: [1], rearDoors: false }));
s.stairs({ x: -2.2, z: -26, w: 3.6, y1: GATE, y0: HALL, rise: 0.24, tread: 0.28, hex: ROCK });

// ---- lecture hall: five bays by three under a hipped roof, lattice doors in the three middle bays, white walls with a window at the ends --------------
s.yard({ x0: -9.7, x1: 9.5, z0: -26, z1: -10.6, y: HALL, low: HALL - 1.4, faces: 's', walls: 'ew', top: EARTH, body: '#cbb48c', ...rock });
s.put(-0.1, -15.7, HALL, 0, f => school(f, {
  bx: [2.6, 2.9, 3, 2.9, 2.6], bz: [2.1, 2.1, 1.9], y: 0.35, F: 0.15, H: 3, B: 0.42, r: 0.2, front: [{ ...white, t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.36, top: 0.74, side: 0.6, leaf: '#8a6238', paper: '#c9b48a' }, lattice, lattice, lattice, { ...white, t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.36, top: 0.74, side: 0.6, leaf: '#8a6238', paper: '#c9b48a' }],
  heads: null, side: [bare], rear: [bare], pal: { ...pal, zone: '#6a4c39' }, end: 'hip', over: 1.4, rise: 3, ...MIDDLE, rafters: 1.7, sign: { text: '明倫堂', size: 0.62, ground: '#2a2420', rim: BROWN }, base: { x: 0.7, front: 1, rear: 0.5, faces: 's', ...rock },
}));
for (const [z1, y] of [[-8.7, HALL - 1.4], [-6.8, HALL - 2.7]]) s.yard({ x0: -9.7, x1: 9.5, z0: z1 - 1.9, z1, y, low: y === HALL - 1.4 ? HALL - 2.7 : 0, faces: 's', walls: '', top: GRASS, ...rock });
s.stairs({ x: -0.1, z: -10.6, w: 6.4, y1: HALL, y0: 0, rise: 0.2, tread: 0.31, hex: '#aea593' });
for (const x of [-3.4, -1.2, 1.2, 3.4]) k.beam([x - 0.1, HALL + 0.24, -10.7], [x - 0.1, 0.2, -4.3], 0.26, 0.24, '#e0ddd4', { ends: 'both' });
for (const e of [1, -1]) for (const [u, z, y] of [[5.4, -9.6, HALL - 1.4], [6.6, -7.7, HALL - 2.7]]) k.cyl(-0.1 + e * u, z, y, y + 0.75, 0.62, 0.36, 7, '#55703a', { cap: true, low: 0.65 }); // clipped shrubs
path(k, 0.2, 2.6, -4, 8, 0.03, { irregular: true, step: 1.4, cols: 2, hex: '#b5ad9c' });

// ---- study court with two dormitories -----------------------------------------------------------------------------------------------------------------
for (const [x, z, turn, w, deep] of [[-7.9, 1.1, 1, 1.95, 1.9], [7.9, -0.3, -1, 2.1, 2.7]]) s.put(x, z, 0, turn * Math.PI / 2, f => school(f, { bx: [w, w, w], bz: [deep], y: 0.4, H: 2.4, r: 0.15, square: true, ...SMALL, front: [bare, room, bare], side: [white], rear: [bare], pal, out: 0.6, over: 0.6, rise: 1.4, rafters: 2.4, base: { x: 0.4, front: 0.5, rear: 0.3, faces: 's', hex: ROCK, size: 1.8 } }));
s.yard({ x0: -10.6, x1: 10.8, z0: -6.8, z1: 12, y: 0, faces: '', walls: 'sew', gaps: { s: [[-3, 4.5]], e: [[7.6, 9.8]] }, body: '#cbb48c' });

// ---- Taegeungnu: red board wall with three painted doors below, open floor with a railing above; three small flights and one between stone posts --------
s.yard({ x0: -8.6, x1: 10, z0: 12, z1: 17.6, y: -0.75, low: -1.75, faces: 's', walls: '', top: EARTH, ...rock });
s.yard({ x0: -3.9, x1: 5.4, z0: 8, z1: 15.6, y: 0, low: -0.75, faces: 's', walls: '', top: EARTH, ...rock });
s.put(0.75, 11.5, 0, 0, f => pavilion(f, {
  bx: [2.2, 2.4, 2.2], bz: [3.1, 3.1], y: 0.05, F: 2.65, H: 2.3, B: 0.45, pal: { col: RED, beam: GREEN, zone: '#5f8f78', boards: '#7a3a2c', door: '#a0302a', rail: '#a63a2e', floor: '#7d634a', ceiling: '#8fae9a' },
  doors: [{ disc: 0.38 }, { disc: 0.54 }, { disc: 0.38 }], doorZ: 3.1, shut: '', over: 1.35, rise: 2.75, ...MIDDLE, rail: 's', bars: 'ewn', stone: ROCK,
}));
s.stairs(...[-2.3, 0, 2.3].map(x => ({ x: 0.75 + x, z: 15.6, w: 1.2, y1: 0, y0: -0.75, hex: ROCK })), { x: 0.75, z: 17.6, w: 3, y1: -0.75, y0: -1.75, hex: ROCK });
for (const x of [-1.9, 1.9]) { k.box(0.75 + x - 0.17, 0.75 + x + 0.17, -3, 0.35, 18.4, 18.7, '#a8a69c', { skip: 'b' }); s.add([0.75 + x - 0.17, 0.75 + x + 0.17, 18.4, 18.7, 0.35]); }

await seat(k, {
  base: 196.1, tiers: [[-10.6, 10.8, -6.8, 15.6, 0], [-8.6, 10, 12, 17.6, -0.75], [-9.7, 9.5, -26, -10.6, HALL], [-13.2, 8.8, -43.4, -26, GATE], [-13.2, 8.8, -59, -43.4, HIGH]],
  id: 'hamyang-hyanggyo', name: '함양향교', en: 'Hamyang County School (Hamyanghyanggyo)', gu: '함양', enGu: 'Hamyang', ...at, code: '21-0002250000000-38',
  footprint: [[-13.5, -59.3], [9.1, -59.3], [9.1, -25.8], [9.8, -25.8], [9.8, -7], [11.1, -7], [11.1, 12.3], [10.3, 12.3], [10.3, 19.4], [-8.9, 19.4], [-8.9, 12.3], [-10.9, 12.3], [-10.9, -7], [-10, -7], [-10, -25.8], [-13.5, -25.8]], coll: s.coll,
  notes: {
    documented: 'the gate pavilion Taegeungnu, the lecture hall with the two dormitories before it, the shrine hall with its side shrines behind. That the lecture hall lies lower in front, the shrine higher behind and that pavilion, study court and shrine court miss one common axis comes from the Cultural Heritage Wiki of the Academy of Korean Studies (https://dh.aks.ac.kr/~heritage/wiki/index.php/함양향교).',
    seen: 'red board doors with three discs across the ground floor of the pavilion, green painted beams, the red railing, three small flights and a lower one between two stone posts, the lecture hall of five bays high on three walls of stone with shrubs on the ledges, the triple flight between white strings, flagstones in the court, lattice doors in the three middle bays, white end bays with a window, the name board.',
    estimated: 'what each of the mapped outlines of OpenStreetMap and Overture Maps stands for: 9.5 by 9 m the pavilion, 7 by 3 and 7.5 by 4 m the dormitories, 16.6 by 9 m the lecture hall, 8.5 by 5 and 8.5 by 4 m the side shrines, 10 by 8.5 m the shrine. Their places are kept, the headings, which differ by a few degrees, are evened out. The inner gate fills the gap between two small outlines that a wall replaces. Levels, heights, depth and number of bays (the pavilion is drawn with three by two, the dormitories with three), fronts of shrine, side shrines and dormitories, the strokes on the board; the letters cut into the stone posts are not drawn.',
    left: 'the red arrow gate on the road, the store, the ritual house and the caretaker house.',
  },
});
