// County school of Jangheung on a slope that falls to the east: a gate with a raised middle roof over a broad flight of steps, the lecture hall
// with lattice doors under a long gabled roof, two dormitories round a lawn, and the shrine high behind the inner gate. Front +z is the east south east.
import { gate3 } from '../academies/parts-gate.mjs';
import { taegeuk } from '../gwana-east/parts-gate.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { school } from './parts-halls.mjs';
import { MIDDLE, SMALL, seat, site, start } from './parts-site.mjs';

const at = { lat: 34.67448, lon: 126.893398, ry: 1.19 };
const RED = '#8a3029', DARK = '#4b382c', WHITE = '#e9e5da', TAN = '#a98352', GREEN = '#41705f', ROCK = '#aca08a', LAWN = '#8d9d54';
const { k } = start({ ...at, seed: 1630, wood: 'painted', tint: { timber: RED, red: '#7a3a2e', green: GREEN, greenHi: '#c9b98f', board: '#96392e', plaster: WHITE, soffit: '#5c5246' } });
const s = site(k), HIGH = 4.8, FRONT = -2.6, FOOT = -5.6, rock = { hex: ROCK, size: 1.6, row: 0.6, amt: 0.3, deep: 15 };
const pal = { col: DARK, beam: '#5a4334', zone: WHITE, boards: '#96392e', floor: '#7b634b' };
const white = { t: 'wall', fill: WHITE, wood: DARK, rails: [0.42] }, bare = { ...white, rails: [] };
const tan = { t: 'door', n: 4, kind: 'grid', foot: 0.2, sill: 0.06, top: 0.76, side: 0.06, leaf: TAN, wood: DARK, fill: WHITE, paper: '#e3dcc8' };
const room = { t: 'door', n: 2, kind: 'grid', foot: 0.2, sill: 0.08, top: 0.84, side: 0.75, leaf: '#4a382c', wood: DARK, fill: WHITE, paper: '#b9ad95' };

// ---- shrine court: five bays by two under a gabled roof, reached through a three bay gate -------------------------------------------------------------
s.yard({ x0: -12, x1: 12, z0: -32, z1: -9, y: HIGH, low: 0, faces: 's', walls: 'sewn', gaps: { s: [[-3.2, 3.2]] }, top: LAWN, ...rock, size: 1.9, row: 0.7 });
s.put(0, -24, HIGH, 0, f => school(f, {
  bx: [2.6, 2.7, 2.8, 2.7, 2.6], bz: [2.6, 2.6], y: 0.8, H: 2.95, B: 0.5, r: 0.2, front: [bare, { ...room, side: 0.5, leaf: '#7a3a2e' }, { ...room, side: 0.5, leaf: '#7a3a2e' }, { ...room, side: 0.5, leaf: '#7a3a2e' }, bare], side: [white], rear: [bare], pal: { ...pal, col: RED, beam: GREEN },
  out: 1.25, over: 1.6, rise: 2.8, lod: 2, rearCourse: 1.6, drop: () => 0.6, base: { x: 1, front: 1.3, faces: 's', ...rock, row: 0.4 },
}));
s.stairs({ x: 0, z: -20.1, w: 2, y1: HIGH + 0.8, y0: HIGH, hex: ROCK }, { x: 0, z: -9, w: 3.4, y1: HIGH, y0: 0, rise: 0.24, tread: 0.3, hex: ROCK });
s.put(0, -10.2, HIGH, 0, f => gate3(f, { w: 2.2, s: 1.7, D: 2, H: 2.1, wood: RED, leaf: '#96392e', beam: GREEN, over: 0.8, rise: 1.05, course: 1.2, rafters: 2, lod: 2, square: true, open: [1], rearDoors: false }));

// ---- lawn with two dormitories: three wide bays, a gallery whose posts stand on stones, hipped roofs ---------------------------------------------------
s.yard({ x0: -16, x1: 16, z0: -9, z1: 17.5, y: 0, low: FRONT, faces: 's', walls: 'ewn', gaps: { n: [[-12, 12]] }, top: LAWN, ...rock });
for (const e of [1, -1]) s.put(e * 12.5, 2, 0, -e * Math.PI / 2, f => school(f, {
  bx: [3, 3.1, 3], bz: [2.7, 1.3], y: 0.5, F: 0.45, H: 2.6, r: 0.15, aisle: true, ...SMALL, colN: 6, front: [room], side: [white], rear: [bare], pal, end: 'hip', over: 1.1, rise: 2.1, stone: '#b9b1a0', foot: 0.36, base: { x: 0.8, front: 0.9, rear: 0.3, faces: 's', ...rock, size: 1.5, row: 0.45 },
}));
path(k, 0, 1.9, -2.4, 7.2, 0.03, { irregular: true, step: 1.2, cols: 2 });

// ---- lecture hall: board floor, four leaves of fine lattice in each of the middle bays, panels over them, rubble base ----------------------------------
s.put(0, 12, 0, 0, f => school(f, {
  bx: [2.9, 3.1, 3.3, 3.1, 2.9], bz: [2.9, 2.7], y: 0.85, F: 0, H: 3, B: 0.44, r: 0.2, front: [white, tan, tan, tan, white], side: [{ ...white, rails: [0.36, 0.7] }], rear: [bare, bare, { ...room, side: 0.6 }, bare, bare], pal,
  out: 1.3, over: 1.45, rise: 2.9, ...MIDDLE, drop: () => 0.55, sign: { text: '明倫堂', size: 0.6, ground: '#23201d', rim: '#23201d', lean: 0.1 }, base: { x: 0.6, front: 1, rear: 0.6, ...rock, size: 1.1, row: 0.42 },
}));

// ---- front yard, outer gate, broad flight between walls of stone ---------------------------------------------------------------------------------------
s.yard({ x0: -14, x1: 14, z0: 17.5, z1: 30, y: FRONT, low: FOOT, faces: 's', walls: 'sew', gaps: { s: [[-3.7, 3.7]] }, top: '#b3a68a', body: '#c8b48e', ...rock });
s.stairs({ x: -12, z: 17.5, w: 2.4, y1: 0, y0: FRONT, rise: 0.24, tread: 0.3, hex: ROCK }, { x: 0, z: 30, w: 7.6, y1: FRONT, y0: FOOT, rise: 0.2, tread: 0.32, hex: '#a79f8f' });
s.put(0, 28.7, FRONT, 0, f => {
  const g = gate3(f, { w: 2.7, s: 2, D: 2.3, H: 2.55, up: 0.75, r: 0.16, wood: RED, leaf: '#8a2f2b', beam: GREEN, over: 0.95, out: 0.7, rise: 1.15, course: 0.7, rafters: 0.7, lod: 2, open: [0], rearDoors: false, rafterCol: '#5d8a78', tip: '#cfc7a8' });
  for (const [x, y, r] of [[0, 1.55, 0.55], [2.35, 1.3, 0.4]]) taegeuk(f, x, y, 0.08, r, { red: '#d2b444', blue: '#2f4f93', rim: '#e5dcbc', n: 8 });
  for (const x of [-3.35, -1.35, 1.35, 3.35]) f.cyl(x, 1.15, 0, 0.55, 0.27, 0.23, 8, '#cbc4b4', { cap: true, low: 0.8 });
  return g;
});
s.yard({ x0: -5.7, x1: 5.7, z0: 30, z1: 37.4, y: FOOT, low: FOOT - 1.8, faces: 'sew', walls: '', top: '#b3a68a', ...rock });

await seat(k, {
  base: 62, tiers: [[-16, 16, -9, 17.5, 0], [-12, 12, -32, -9, HIGH], [-14, 14, 17.5, 30, FRONT], [-5.7, 5.7, 30, 37.4, FOOT]],
  id: 'jangheung-hyanggyo', name: '장흥향교', en: 'Jangheung County School (Jangheunghyanggyo)', gu: '장흥', enGu: 'Jangheung', ...at, code: '21-0001070000000-36',
  footprint: [[-12.3, -32.3], [12.3, -32.3], [12.3, -9.3], [16.3, -9.3], [16.3, 17.8], [14.3, 17.8], [14.3, 30.3], [6, 30.3], [6, 37.7], [-6, 37.7], [-6, 30.3], [-14.3, 30.3], [-14.3, 17.8], [-16.3, 17.8], [-16.3, -9.3], [-12.3, -9.3]], coll: s.coll,
  notes: {
    documented: 'the slope with outer gate, lecture hall and two dormitories in front and the shrine hall behind the inner gate, which parts the two courts. The side shrines were taken down in 1970 and are not shown.',
    seen: 'the outer gate with a raised middle roof, green painted timbers, red board leaves with discs in yellow and blue, a broad flight of steps between walls of stone, the lecture hall with dark posts, four leaves of light lattice in each middle bay, white panels, its name board, a rubble base and red gable boards, the dormitory of three wide bays with a gallery and a hipped roof, the lawn with its path of slabs.',
    estimated: 'every single place: the map has no outline of these halls. The court lies on the official point, the heading is that of the one mapped outline beside it (OpenStreetMap, Overture Maps, an angled house 23 m to the south, which stays as it is), and the front looks east south east, where the ground falls. The buildings follow the order of the record at round distances. All levels and heights on the smooth game ground, which falls more steeply than the photographs suggest, sizes and bays of the halls, the shrine hall, the inner gate, the second dormitory, the backs of all halls and the strokes on the board are estimates too.',
    left: 'the upright board on the gate post, the ritual house of 1981 and the store.',
  },
});
