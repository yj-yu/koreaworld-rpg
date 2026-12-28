// County school of Yeongwol: gate pavilion Punghwaru, study court and shrine court one behind the other, looking west to the river town.
// Only the shrine hall outlived the war of 1950. Front +z is the west.
import { nameBoard } from '../pavilions/parts-names.mjs';
import { school } from './parts-halls.mjs';
import { pavilion } from './parts-pavilion.mjs';
import { apron } from './parts-walls.mjs';
import { MIDDLE, SMALL, seat, site, start } from './parts-site.mjs';

const at = { lat: 37.18545, lon: 128.475272, ry: -1.5708 };
const RED = '#8a3f2c', DARK = '#3a332f', WHITE = '#e6e3da', BRICK = '#cdbb98';
const { k } = start({ ...at, seed: 1398, wood: 'painted', tint: { timber: RED, red: RED, board: '#8d4136', plaster: WHITE, soffit: '#6c5a49' } });
const s = site(k), HIGH = 0.6;
const pal = { col: RED, beam: '#5b4336', zone: WHITE, boards: '#8d4136', floor: '#7d634a' };
const white = { t: 'wall', fill: WHITE, wood: RED, rails: [0.42] }, lattice = { t: 'door', n: 2, kind: 'grid', foot: 0.28, sill: 0.12, top: 0.8, side: 0.4, leaf: '#5d4a3c', wood: RED, fill: WHITE, paper: '#c9bd9f' };
const plank = { t: 'plank', n: 2, sill: 0.1, top: 0.84, side: 0.5, leaf: '#6b3a2c', wood: RED, fill: WHITE }, bare = { ...white, rails: [] }, room = { ...lattice, kind: 'none', side: 0.5 };

// ---- shrine court: hall of five bays with an open aisle, dark doors behind stout red columns, brick skin on the sides ---------------------------
s.yard({ x0: -20.2, x1: 13.3, z0: -17.8, z1: -3.9, y: HIGH, faces: 's', walls: 'sewn', gaps: { s: [[-12, -9], [9, 11.6]] }, body: '#c9b796', top: '#8f9a5c' });
s.put(-3.3, -11.8, HIGH, 0, f => {
  const dark = { t: 'door', n: 2, side: 0.55, kind: 'grid', foot: 0.34, sill: 0.1, top: 0.84, leaf: '#40352e', wood: '#33291f', fill: '#4a3c31', paper: '#8f897a', over: '#372c25' }, narrow = { ...dark, side: 0.4 };
  const h = school(f, {
    bx: [2.7, 2.9, 3.1, 2.9, 2.7], bz: [2, 2, 1.7], y: 0.62, H: 3.05, B: 0.62, r: 0.25, aisle: true, front: [narrow, dark, dark, dark, narrow], side: [{ ...white, rails: [0.66] }], rear: [bare], pal: { ...pal, beam: '#3f4650', plate: DARK, zone: '#5a4c3f' },
    out: 1.35, over: 1.4, rise: 2.9, lod: 2, rearCourse: 1.1, drop: t => 1.05 + 0.35 * t * t, foot: 0.08, colN: 7, double: false, stone: '#b7ad98',
    heads: { wings: 2, reach: 0.55, pal: { seat: '#3f3630', wing: '#4b5a5a', wing2: '#6a4a3a', arm: '#44576a', block: '#8b8573', beam: '#4a3d33' } },
    sign: { text: '大成殿', x: -1.4, size: 0.62, rim: '#46606e' }, base: { x: 1.5, front: 1.3, size: 2.1, faces: 's', dressed: true, cope: 0.18, copeHex: '#cfc8b8', hex: '#bdb5a4', row: 0.44 },
  });
  apron(h, { sides: 'ew', y: 0.62, high: 1.85, hex: BRICK });
  return h;
});
s.stairs({ x: -6.7, z: -7.65, w: 1.5, y1: HIGH + 0.62, y0: HIGH, tread: 0.34 }, { x: 0.1, z: -7.65, w: 1.5, y1: HIGH + 0.62, y0: HIGH, tread: 0.34 }, { x: -10.5, z: -3.9, w: 2.6, y1: HIGH, y0: 0 }, { x: 10.3, z: -3.9, w: 2.4, y1: HIGH, y0: 0 });
for (const e of [1, -1]) s.put(-3.3 + e * 14.1, -12.5 + 0.8 * (1 - e), HIGH, -e * Math.PI / 2, f => school(f, { bx: [1.9, 2, 1.9], bz: [2.2], y: 0.32, H: 2.3, r: 0.15, square: true, ...SMALL, front: [white, plank, white], side: [white], rear: [bare], pal, out: 0.65, over: 0.65, rise: 1.4, base: { x: 0.4, front: 0.5, rear: 0.4, faces: 's' } }));

// ---- study court: lecture hall of three bays by two and the two dormitories ---------------------------------------------------------------------
s.put(0, 0, 0, 0, f => school(f, {
  bx: [3.5, 3.7, 3.5], bz: [2.1, 2.1], y: 0.5, F: 0.42, H: 2.75, r: 0.19, front: [{ ...lattice, side: 0.75 }], side: [white, white], rear: [white, plank, white], pal,
  out: 1.25, over: 0.9, rise: 2.1, ...MIDDLE, base: { size: 1.3, rear: 0.4 },
}));
s.stairs({ x: 0, z: 3.2, w: 2.2, y1: 0.5, y0: 0 });
for (const e of [1, -1]) s.put(-1.4 + e * 12.2, 10.6, 0, -e * Math.PI / 2, f => school(f, {
  bx: [2, 2, 2, 2], bz: [2.1, 1.1], y: 0.4, F: 0.35, H: 2.4, r: 0.15, aisle: true, square: true, ...SMALL, front: [room, white, room, white], side: [white], rear: [bare], pal, out: 0.75, over: 0.9, rise: 1.75, base: { x: 0.6, front: 0.7, rear: 0.4, faces: 's' },
}));
s.yard({ x0: -16.8, x1: 13.3, z0: -3.9, z1: 15.7, y: 0, faces: '', walls: 'swe', gaps: { s: [[-7, 4.2]] }, body: '#c9b796' });

// ---- Punghwaru: three bays, board doors below, open floor above -------------------------------------------------------------------------------------
s.put(-1.4, 15.3, 0, 0, f => {
  const h = pavilion(f, { bx: [3.4, 3.8, 3.4], bz: [2.3, 2.3], y: 0.15, F: 2.75, H: 2.35, pal: { ...pal, door: '#7d3428', rail: RED }, rail: 's', bars: 'ewn', doors: [{ disc: 0.5 }, { disc: 0.62, open: true }, { disc: 0.5 }], doorZ: 0, over: 1.35, rise: 2.4, ...MIDDLE, stone: '#b0a693' });
  nameBoard(f, '風化樓', { y: h.top - 0.42, z: h.Z + 0.36, size: 0.44, lean: 0.3, ground: '#24211f', ink: '#ece6d6', rim: '#54382c' });
  return h;
});

await seat(k, {
  base: 213, tiers: [[-16.8, 13.3, -3.9, 18.6, 0], [-20.2, 13.3, -17.8, -3.9, HIGH]],
  id: 'yeongwol-hyanggyo', name: '영월향교', en: 'Yeongwol County School (Yeongwolhyanggyo)', gu: '영월', enGu: 'Yeongwol', ...at, code: '21-0001000000000-32',
  footprint: [[-20.5, -18.1], [13.6, -18.1], [13.6, 16], [6, 16], [6, 19.4], [-8.8, 19.4], [-8.8, 16], [-17.1, 16], [-17.1, -3.6], [-20.5, -3.6]], coll: s.coll,
  notes: {
    documented: 'the shrine hall Daeseongjeon, the only building that survived 1950, and the gate pavilion Punghwaru. The side shrines and dormitories are named by the Encyclopedia of Korean Culture (https://encykorea.aks.ac.kr/Article/E0037613). Five bays by three for the shrine and three by two with a gabled roof for the lecture hall in front of it come from a tourism text (https://www.ktriptips.com/kor/tourspot/125783). That text gives the shrine a hip and gable roof; the official photograph shows a gable closed with red boards, which is modelled.',
    seen: 'six stout red columns before an open aisle, dark lattice doors, bracket heads in blue and grey, name board to the left of the middle, white plaster over a skin of light brick on the side, a low terrace of long stones, a lawn in front.',
    estimated: 'which building each of the mapped outlines of OpenStreetMap and Overture Maps stands for: 17 by 8.5 m the shrine, 13.5 by 6 m before it the lecture hall, 9.5 by 5 m and 7.1 by 3.5 m a dormitory and a side shrine, the pavilion inside the one of 15.6 by 13 m. The partners of dormitory and side shrine are mirrored without an outline. The front looks west, where the ground falls. Bay widths, heights, walls, all colours but those of the shrine, the doors of the pavilion and the strokes on the boards are estimates too.',
    left: 'the caretaker house and the stone monuments.',
  },
});
