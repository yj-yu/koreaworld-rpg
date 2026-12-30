// County school of Jecheon above Chilseong-ro: a gate pavilion over a broad flight of steps, two dormitories with hipped roofs, the lecture
// hall on its terrace, and a wide lawn inside a wall with the small shrine hall. Front +z looks down to the street in the south west.
import { gate3 } from '../academies/parts-gate.mjs';
import { path } from '../halls-south/parts-yard.mjs';
import { school } from './parts-halls.mjs';
import { pavilion } from './parts-pavilion.mjs';
import { MIDDLE, SMALL, quad, seat, site, start } from './parts-site.mjs';

const at = { lat: 37.14165, lon: 128.218039, ry: -0.6 };
const RED = '#7e3a2c', OCHRE = '#dcb878', PALE = '#e4dcc6', TEAL = '#4d7f80', GREEN = '#46705f', LAWN = '#7f9a4e';
const { k } = start({ ...at, seed: 1590, wood: 'painted', tint: { timber: RED, red: RED, green: GREEN, greenHi: '#93b9a4', board: '#7d3b2f', plaster: OCHRE, soffit: '#6e5d4b' } });
const s = site(k), MID = 1.5, HIGH = 3.7;
const pal = { col: RED, beam: '#6a4a3a', zone: OCHRE, boards: '#7d3b2f', floor: '#86694c' };
const wall = { t: 'wall', fill: OCHRE, wood: RED, rails: [0.4] }, bare = { ...wall, rails: [] };
const door = { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.1, top: 0.82, side: 0.4, leaf: '#7a4b34', wood: RED, fill: OCHRE, paper: '#d8c79c' }, teal = { ...door, n: 4, side: 0.12, leaf: TEAL, paper: '#9fb7ad' };

// ---- shrine: three bays by two under a gabled roof, alone on a walled lawn --------------------------------------------------------------------------
s.yard({ x0: -14, x1: 14, z0: -39.6, z1: -17, y: HIGH, low: MID, faces: 's', walls: 'sewn', gaps: { s: [[-3.3, 3.3]] }, top: LAWN, body: '#d9cfba', seg: 14 });
s.put(0, -28.5, HIGH, 0, f => school(f, {
  bx: [2.8, 3, 2.8], bz: [2.6, 2.6], y: 0.55, H: 2.9, B: 0.5, r: 0.2, front: [{ ...teal, n: 2, side: 0.5 }, teal, { ...teal, n: 2, side: 0.5 }], side: [wall], rear: [bare], pal: { ...pal, beam: GREEN },
  out: 1.25, over: 1.6, rise: 2.75, lod: 2, rearCourse: 1.1, drop: () => 0.6, heads: { wings: 1, reach: 0.5, pal: { seat: '#46705f', wing: '#4c8a76', arm: '#5b7a8a', block: '#cfc5a8', beam: '#6a4a3a' } },
  sign: { text: '大成殿', size: 0.5, rim: '#5a2d25' }, base: { x: 1.1, front: 1.4, size: 1.6, dressed: true, faces: 's', top: '#c3b79e' },
}));
s.stairs({ x: 0, z: -24.5, w: 2.4, y1: HIGH + 0.55, y0: HIGH });
s.put(0, -18.2, HIGH, 0, f => gate3(f, { w: 2.1, s: 1.75, D: 2, H: 2.05, wood: RED, leaf: '#a4512f', beam: GREEN, emblem: true, over: 0.8, rise: 1.05, course: 1, rafters: 1.8, lod: 2, square: true, open: [0], rearDoors: false }));
s.stairs({ x: 0, z: -17, w: 4.4, y1: HIGH, y0: MID, tread: 0.3 });

// ---- lecture hall of three bays by two under a hipped roof, blue green doors over the whole front ---------------------------------------------------
s.yard({ x0: -14, x1: 14, z0: -17, z1: -3.5, y: MID, faces: 's', walls: 'ew', top: LAWN, body: '#d9cfba', size: 1.1, seg: 14 });
s.put(0, -8.5, MID, 0, f => school(f, {
  bx: [2.9, 3.1, 2.9], bz: [2.5, 2.5], y: 0.4, F: 0.1, H: 2.75, B: 0.4, r: 0.19, front: [teal], side: [wall, { ...door, side: 0.7 }], rear: [bare, door, bare], pal,
  end: 'hip', over: 1.45, rise: 2.7, ...MIDDLE, base: { x: 0.7, front: 1, rear: 0.5, size: 1.3, faces: 'sew' },
}));
s.stairs({ x: 0, z: -3.5, w: 2.6, y1: MID, y0: 0 });
path(k, 0, 1.5, -1.6, 6, 0.03, { step: 1.1, cols: 2 });

// ---- dormitories of four bays by one with a narrow gallery to the yard ------------------------------------------------------------------------------
for (const e of [1, -1]) s.put(e * 10.5, 1.5, 0, -e * Math.PI / 2, f => school(f, {
  bx: [2.3, 2.4, 2.4, 2.3], bz: [2.7, 1.1], y: 0.35, F: 0.35, H: 2.4, r: 0.14, square: true, aisle: true, ...SMALL, front: [door, bare, door, bare], side: [wall], rear: [bare], pal, end: 'hip', over: 1, rise: 2, base: { x: 0.5, front: 0.6, rear: 0.3, faces: 's' },
}));
s.yard({ x0: -14, x1: 14, z0: -3.5, z1: 7.6, y: 0, low: -1, faces: 's', walls: 'sew', gaps: { s: [[-4.3, 4.3]] }, top: LAWN, body: '#d9cfba', seg: 14 });

// ---- gate pavilion: three bays, free passage below, boarded floor with a railing above, a flight over its full width ---------------------------------
s.yard({ x0: -5.5, x1: 5.5, z0: 7.6, z1: 13.1, y: 0, low: -1.3, faces: 'sew', walls: '', top: '#bdb5a3', dressed: true, size: 1.4 });
s.put(0, 10, 0, 0, f => pavilion(f, {
  bx: [2.9, 3.1, 2.9], bz: [2.2, 2.2], y: 0.02, F: 2.7, H: 2.3, pal: { ...pal, door: '#8a4030', rail: '#c9b79a' }, doors: [{ disc: 0 }, { open: true }, { disc: 0 }], doorZ: -2.2, over: 1.35, rise: 2.5, ...MIDDLE, foot: 0.34, rail: 's', bars: 'ewn', stone: '#b4ac9c',
}));
s.stairs({ x: 0, z: 13.1, w: 8.4, y1: 0, y0: -1.3, rise: 0.2, tread: 0.34, hex: '#c4bdae' });
for (const x of [-4.45, 0, 4.45]) k.beam([x, 0.08, 13.1], [x, -1.2, 15.4], 0.3, 0.3, '#b7b0a1', { ends: 'both' });

await seat(k, {
  base: 275.3, tiers: [[-14, 14, -3.5, 13.1, 0], [-14, 14, -17, -3.5, MID], [-14, 14, -39.6, -17, HIGH]],
  id: 'jecheon-hyanggyo', name: '제천향교', en: 'Jecheon County School (Jecheonhyanggyo)', gu: '제천', enGu: 'Jecheon', ...at, code: '21-0001050000000-33',
  footprint: [[-14.3, -39.9], [14.3, -39.9], [14.3, 7.9], [5.8, 7.9], [5.8, 15.6], [-5.8, 15.6], [-5.8, 7.9], [-14.3, 7.9]], coll: s.coll,
  notes: {
    documented: 'shrine hall, lecture hall with the two dormitories before it. Three bays by two with a gabled roof for the shrine hall, three bays by two with a hip and gable roof for the lecture hall and four bays by one for the dormitories come from the Encyclopedia of Korean Culture (https://encykorea.aks.ac.kr/Article/E0051503). It gives the dormitories gabled roofs; the official drone photograph shows small lower slopes under their gables, which are modelled.',
    seen: 'in the official drone photograph the axis of gate pavilion, study court with a dormitory on either side, lecture hall, small gate and shrine, the broad flight, the pavilion on tall red posts with a pale railing under a hipped roof, blue green doors of the lecture hall and the shrine, ochre walls, the lawn, the wall round the shrine court.',
    estimated: 'every single place: the map (OpenStreetMap, Overture Maps) holds one outline of 56 by 30 m round the school, which gives the heading and the axis. The buildings stand on it in the order of the drone photograph at round distances. The front looks to the road, where the ground falls. Bay widths, levels and heights, the ground floor doors of the pavilion, the emblem on the inner gate (taken from the older street gate of the first photograph) and the strokes on the board are estimates too.',
    left: 'the small house beside the shrine court.',
  },
});
