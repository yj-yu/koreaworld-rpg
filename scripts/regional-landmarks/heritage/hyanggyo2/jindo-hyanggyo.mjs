// County school of Jindo: a lecture hall of seven bays whose front stands on tall stone drums while rubble closes the sides, and high above the
// court the inner gate with a raised middle roof before the shrine. Front +z looks down the valley to the south.
import { gate3 } from '../academies/parts-gate.mjs';
import { tallBase } from '../gwana-east/parts-gate.mjs';
import { school } from './parts-halls.mjs';
import { apron } from './parts-walls.mjs';
import { MIDDLE, SMALL, seat, site, start } from './parts-site.mjs';

const at = { lat: 34.490825, lon: 126.261049, ry: 0.16 };
const RED = '#7c3029', WHITE = '#ece8dc', OCHRE = '#d9b36c', TEAL = '#5c8a86', ROCK = '#a39a8a', LAWN = '#8c9c58';
const { k } = start({ ...at, seed: 1437, wood: 'painted', tint: { timber: RED, red: RED, green: '#4a6f62', greenHi: '#d8cfb4', board: '#80352c', plaster: WHITE, soffit: '#78624f' } });
const s = site(k), LOW = -1.3, HIGH = 3.9, rubble = { hex: ROCK, size: 1.4, row: 0.6, amt: 0.3, deep: 5.5 };
const pal = { col: RED, beam: RED, zone: WHITE, boards: '#80352c', floor: '#7b5741' };
const white = { t: 'wall', fill: WHITE, wood: RED, rails: [0.45] }, bare = { ...white, rails: [] };
const board = { t: 'door', n: 2, kind: 'grid', foot: 0.45, sill: 0.06, top: 0.86, side: 0.3, leaf: '#8a3c30', wood: RED, fill: WHITE, paper: '#5e2a24' };
const teal = { ...board, foot: 0.3, top: 0.82, side: 0.5, leaf: TEAL, fill: OCHRE, paper: '#a9bdb2' }, ochre = { ...white, fill: OCHRE };

// ---- shrine court on a high wall of rubble: hall of three bays by three, two small side shrines -----------------------------------------------------
s.yard({ x0: -22, x1: 4, z0: -34, z1: -11, y: HIGH, low: 0, faces: 's', walls: 'sewn', gaps: { s: [[-12.2, -5.8]] }, top: LAWN, ...rubble, size: 1.6, row: 0.65 });
s.put(-9, -27, HIGH, 0, f => school(f, {
  bx: [3.6, 3.9, 3.6], bz: [2.6, 2.6, 2.1], y: 1.1, H: 3, B: 0.5, r: 0.21, aisle: true, front: [teal, { ...teal, n: 4, side: 0.35 }, teal], side: [ochre], rear: [{ ...ochre, rails: [] }], pal: { ...pal, zone: '#b98b57' },
  out: 1.3, over: 1.65, rise: 3.2, lod: 2, rearCourse: 1.1, drop: () => 0.6, heads: { wings: 1, fine: false, reach: 0.5, pal: { seat: '#7c3029', wing: '#4a6f62', arm: '#56788a', block: '#d8cfb4', beam: '#7c3029' } }, base: { x: 1.2, front: 1.5, faces: 's', ...rubble },
}));
s.stairs({ x: -9, z: -21.85, w: 2.2, y1: HIGH + 1.1, y0: HIGH, hex: ROCK });
for (const e of [1, -1]) s.put(-9 + e * 10, -19.5, HIGH, -e * Math.PI / 2, f => school(f, { bx: [2.3, 2.4, 2.3], bz: [3.2], y: 0.3, H: 2.2, r: 0.14, square: true, ...SMALL, front: [ochre, teal, ochre], side: [{ ...ochre, rails: [] }], pal, out: 0.7, over: 0.9, rise: 1.75, base: { x: 0.4, front: 0.5, rear: 0.3, faces: 's', hex: ROCK } }));

// ---- inner gate: posts on tapered stones, the red and blue disc on the closed middle pair, the outer pairs open ---------------------------------
s.put(-9, -12.2, HIGH, 0, f => {
  const g = gate3(f, { w: 2.4, s: 1.8, D: 2.3, H: 2.55, up: 0.75, wood: RED, leaf: '#8d3a30', emblem: true, over: 0.85, rise: 1.05, course: 0.9, rafters: 1.2, lod: 2, open: [0, 2], rearDoors: false });
  for (const x of [-3, -1.2, 1.2, 3]) tallBase(f, x, 1.15, 0, 0.95, { w0: 0.5, w1: 0.36, hex: '#cfc8b8', deep: 0.3 });
  return g;
});
s.stairs({ x: -9, z: -11, w: 6.2, y1: HIGH, y0: 0, rise: 0.26, tread: 0.34, hex: '#9a907f' });

// ---- court with a dormitory that stands parallel behind the lecture hall -------------------------------------------------------------------------------------
s.yard({ x0: -22, x1: 13, z0: -11, z1: 4, y: 0, low: LOW, faces: 's', walls: 'ew', top: LAWN, ...rubble });
const room = { ...board, foot: 0.3, kind: 'none', paper: '#d9ceb0', leaf: '#6f4a37' };
s.put(3.4, -3.7, 0, 0, f => school(f, { bx: [3.1, 3.1, 3.1, 3.1], bz: [3.3, 1.5], y: 0.4, F: 0.35, H: 2.4, r: 0.15, aisle: true, ...SMALL, front: [room, white, room, white], side: [white], rear: [bare], pal, out: 1.05, over: 1.1, rise: 2.1, base: { x: 0.5, front: 0.6, rear: 0.3, faces: 's', hex: ROCK } }));
s.stairs({ x: -14, z: 4, w: 2.4, y1: 0, y0: LOW, hex: ROCK });

// ---- lecture hall: floor at the height of a man's hip, open gallery in front, stone drums under the corner posts, rubble below white panels ---------
s.yard({ x0: -22, x1: 13, z0: 4, z1: 14.4, y: LOW, low: LOW - 1.2, faces: 's', walls: 'ew', top: LAWN, ...rubble });
s.put(0, 8, LOW, 0, f => {
  const y = 0.35, plank = { ...board, side: 0.5 }, h = school(f, {
    bx: [2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5], bz: [3.7, 1.9], y, F: 1.15, H: 3.75, B: 0.36, r: 0.18, aisle: true, front: [bare, plank, plank, { ...board, n: 4, side: 0.1 }, plank, plank, bare],
    side: [{ ...white, rails: [0.45, 0.72], posts: 2 }], rear: [bare, bare, bare, { ...plank, foot: 0.62 }, bare, bare, bare], pal,
    end: 'hip', over: 1.45, rise: 2.75, ...MIDDLE, stone: null, foot: 0.02, base: { x: 0.7, front: 0.9, rear: 0.5, faces: 's', ...rubble },
  });
  apron(h, { sides: 'ew', y, high: 1.55, kind: 'rubble', hex: '#b3aa99', joint: '#cfc6b2', from: 0.34, size: 0.75 });
  for (const x of h.S.s.P) f.cyl(x, h.Z, y, y + (Math.abs(x) > 8 ? 1.75 : 0.6), 0.3, 0.27, 8, '#c4bcab', { cap: true });
  return h;
});
s.stairs({ x: 0, z: 11.7, w: 1.6, y1: LOW + 0.35, y0: LOW, hex: ROCK });

await seat(k, {
  base: 63.6, tiers: [[-22, 13, -11, 4, 0], [-22, 13, 4, 14.4, LOW], [-22, 4, -34, -11, HIGH]],
  id: 'jindo-hyanggyo', name: '진도향교', en: 'Jindo County School (Jindohyanggyo)', gu: '진도', enGu: 'Jindo', ...at, code: '31-0001270000000-36',
  footprint: [[-22.3, -34.3], [4.3, -34.3], [4.3, -11.3], [13.3, -11.3], [13.3, 14.7], [-22.3, 14.7]], coll: s.coll,
  notes: {
    documented: 'the lecture hall of seven bays by two with a hip and gable roof in front, the shrine hall of three bays by three with a gabled roof on a high terrace behind, small side shrines, a dormitory and the inner gate.',
    seen: 'round stone drums under the front posts of the lecture hall, a gallery with a high boarded floor, sides of rubble in light mortar below white panels, red board doors, the gate with a raised middle roof, tapered stones under its posts, board leaves with the red and blue disc (three pairs in the photograph, here only the closed middle one shows it), a broad flight of rough stones up to it on the left of the lower buildings, the rubble wall of the upper court, a tiled house between lecture hall and wall, ochre walls and blue green doors behind the gate.',
    estimated: 'the two mapped outlines of OpenStreetMap and Overture Maps are taken as the lecture hall (20.6 by 8.5 m) and that house, here a dormitory (14.5 by 7 m). Gate, shrine and side shrines have no outline: they stand 9 m left of the lecture hall, as the photograph suggests, at round distances up the slope. Levels, all heights, the shrine hall but for its colours, side shrines and the front of the dormitory are estimates too.',
    left: 'the second dormitory, whose place nothing shows, the outer gate and the stone monument in the court.',
  },
});
