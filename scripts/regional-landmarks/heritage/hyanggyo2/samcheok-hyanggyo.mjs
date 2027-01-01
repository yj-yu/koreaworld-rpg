// County school of Samcheok: a long lecture hall across the front, a study court behind it, then the shrine court on three stone steps of the
// hillside. Red and salmon walls, grey green doors, large squared blocks in the retaining walls. Front +z is the south.
import { gate3 } from '../academies/parts-gate.mjs';
import { school } from './parts-halls.mjs';
import { MIDDLE, SMALL, seat, site, start } from './parts-site.mjs';

const at = { lat: 37.450021, lon: 129.167552, ry: 0.072 };
const RED = '#702d2a', PINK = '#d78b72', WHITE = '#e9e5da', LEAF = '#5f7a72', GREEN = '#4f7566', ROCK = '#c2a07c';
const { k } = start({ ...at, seed: 1468, wood: 'painted', tint: { timber: RED, red: RED, green: GREEN, greenHi: '#7fa390', board: '#7b302b', plaster: PINK, soffit: '#6b6152' } });
const s = site(k), GATE = 2.8, SIDE = 4.8, blocks = { size: 1.7, row: 0.6, hex: ROCK, amt: 0.3, deep: 5.5, faces: 's', top: '#c6ab88' };
const pal = { col: RED, beam: GREEN, zone: '#8fa694', boards: '#7b302b' };
const pink = { t: 'wall', fill: PINK, wood: RED, rails: [0.3] }, bare = { ...pink, rails: [] };
const door = { t: 'door', n: 2, kind: 'grid', foot: 0.3, sill: 0.1, top: 0.86, side: 0.55, leaf: LEAF, wood: RED, fill: PINK, paper: '#b9c1ae' };
const pane = { t: 'window', n: 2, kind: 'grid', foot: 0, sill: 0.42, top: 0.74, side: 0.6, leaf: LEAF, wood: RED, fill: PINK, paper: '#8e9a8b' };

// ---- shrine court: two walls of blocks with a flight at either end of each, hall of five bays by two ------------------------------------------------
s.yard({ x0: -12.6, x1: 12.6, z0: -40, z1: -13, y: SIDE, low: GATE, walls: 'ewn', ...blocks });
s.put(0, -31, SIDE, 0, f => school(f, {
  bx: [2.8, 2.9, 2.9, 2.9, 2.8], bz: [3.5, 3.5], y: 1, H: 2.95, B: 0.55, r: 0.21, front: [pane, door, door, door, pane], side: [pink], rear: [bare], pal,
  out: 1.3, over: 1.75, rise: 3.1, lod: 2, rearCourse: 1.1, drop: () => 0.55, heads: { wings: 1, reach: 0.5, pal: { seat: '#b9b3a0', wing: GREEN, wing2: '#a7583f', arm: '#47708a', block: '#cfc7ad', beam: '#6b3a30' } },
  sign: { text: '大成殿', size: 0.62, rim: '#1f2a28', ink: '#f4f0e4' }, base: { x: 1.6, front: 2.1, rear: 0.6, ...blocks, size: 1.7, row: 0.5 },
}));
for (const e of [1, -1]) {
  s.stairs({ x: e * 2.9, z: -25.4, w: 1.35, y1: SIDE + 1, y0: SIDE, tread: 0.26, hex: ROCK }, { x: e * 5.2, z: -13, w: 1.9, y1: SIDE, y0: GATE, rise: 0.3, tread: 0.36, hex: ROCK });
  s.put(e * 9.5, -19, SIDE, -e * Math.PI / 2, f => school(f, { bx: [3, 3, 3], bz: [3.1], y: 0.3, H: 2.35, r: 0.15, square: true, ...SMALL, front: [pane, door, pane], side: [pink], rear: [bare], pal, out: 0.8, over: 1, rise: 1.75, base: { x: 0.6, front: 0.6, rear: 0.4, faces: 's', hex: ROCK } }));
}

// ---- inner gate on the edge of the terrace --------------------------------------------------------------------------------
s.yard({ x0: -12.6, x1: 12.6, z0: -13, z1: -6, y: GATE, low: 0, walls: 'sew', gaps: { s: [[-3.6, 3.6]] }, ...blocks });
s.put(0, -7.5, GATE, 0, f => gate3(f, { w: 2.2, s: 1.7, D: 2.2, H: 2.1, square: true, wood: RED, leaf: '#7d3530', beam: GREEN, over: 0.8, rise: 1.05, course: 1, rafters: 1.8, lod: 2, open: [1], rearDoors: false }));
s.stairs({ x: 0, z: -6, w: 5.4, y1: GATE, y0: 0, rise: 0.25, tread: 0.32, hex: ROCK });

// ---- study court: two dormitories and the lecture hall of seven bays --------------------------------------------------------------------------------
for (const e of [1, -1]) s.put(e * 9, -0.5, 0, -e * Math.PI / 2, f => school(f, { bx: [2.4, 2.4, 2.4], bz: [2.9], y: 0.4, H: 2.35, r: 0.15, square: true, ...SMALL, front: [door, door, pink], side: [pink], rear: [bare], pal, out: 0.7, over: 0.95, rise: 1.7, base: { x: 0.5, front: 0.7, rear: 0.4, faces: 's', hex: ROCK } }));
const plain = { t: 'wall', fill: WHITE, wood: RED, rails: [] }, white = { t: 'wall', fill: WHITE, wood: RED, rails: [0.4] }, high = { ...door, fill: WHITE, n: 2, side: 0.6, sill: 0.08 }, sash = { ...pane, fill: WHITE, sill: 0.34, top: 0.78, side: 0.5 };
s.put(0, 9, 0, 0, f => school(f, {
  bx: [3.2, 3.3, 3.3, 3.3, 3.3, 3.3, 3.2], bz: [5.8], y: 0.5, F: 0.35, H: 2.85, B: 0.34, r: 0.19, front: [white, sash, white, high, white, sash, white], side: [sash], rear: [plain, plain, plain, high, plain, plain, plain], pal: { ...pal, zone: WHITE },
  out: 1.2, over: 1.4, rise: 2.95, ...MIDDLE, base: { x: 0.4, front: 1, rear: 0.8, hex: ROCK, size: 1.6, faces: 'sn' },
}));
s.yard({ x0: -12.6, x1: 12.6, z0: -6, z1: 13.2, y: 0, low: -2.6, walls: 'ew', gaps: { e: [[3.3, 5.4]], w: [[4.4, 13.2]] }, ...blocks });

await seat(k, {
  base: 20.8, tiers: [[-12.6, 12.6, -6, 13.2, 0], [-12.6, 12.6, -13, -6, GATE], [-12.6, 12.6, -40, -13, SIDE]],
  id: 'samcheok-hyanggyo', name: '삼척향교', en: 'Samcheok County School (Samcheokhyanggyo)', gu: '삼척', enGu: 'Samcheok', ...at, code: '21-0001020000000-32',
  footprint: [[-12.9, -40.3], [12.9, -40.3], [12.9, 13.5], [-12.9, 13.5]], coll: s.coll,
  notes: {
    documented: 'lecture hall and dormitories in front, shrine hall and two side shrines behind, on this hillside since 1468. Five bays by two with a gabled roof for the shrine hall and seven bays by one for the lecture hall come from the Encyclopedia of Korean Culture (https://encykorea.aks.ac.kr/Article/E0026869).',
    seen: 'dark red columns, salmon walls and grey green lattice doors in the three middle bays, small windows in the outer ones, the white lettered name board, two retaining walls of large squared blocks with a flight at either end, side shrines in the same colours, green bracket heads, the long tiled ranges below the wood.',
    estimated: 'every single place: the map (OpenStreetMap, Overture Maps) holds only one outline round the whole school. Its western edge gives the heading and its rear strip, 25 m wide, the axis; the buildings stand on it at round distances in the usual order of a county school. The front looks south, where the ground falls. Levels of the courts, depth and openings of the lecture hall, the inner gate, dormitories, all heights and the strokes on the board are estimates too.',
    left: 'whatever stands in the eastern part of the mapped outline, the store and library, the red arrow gate and the stone monuments that the encyclopedia names.',
  },
});
