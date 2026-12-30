// Yeongbojeong, Yeongam: meeting hall of a village compact, five bays by three on an unusually high floor.
// Documented: 5 by 3 bays, hip and gable roof, props under the four eave corners, very high floor, a separate room in the middle of the
// rear row, doors at the back and railings at the sides that set front, sides and rear apart, wing brackets and flower blocks, board by a known hand.
// From the photograph: red brown timber, white plaster between the upper rails, boarded railings at the sides, stone stands of the props, white gable.
import { hall } from '../halls-south/parts-hall.mjs';
import { panel } from '../halls-south/parts-doors.mjs';
import { path, terrace } from '../halls-south/parts-yard.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { deck, hollow, stilts } from '../houses/parts-floor.mjs';
import { oldTree, prop } from '../houses/parts-yard.mjs';
import { C, KHS, finish, lines, open, posts, quad, slab, stair } from './parts-site.mjs';
import { blocks, ceiling, frames, wings } from './parts-frame.mjs';
import { boardWall, paperDoors } from './parts-doors.mjs';
import { nameBoard } from './parts-names.mjs';

const at = { lat: 34.829554, lon: 126.732207, ry: -1.5217 };
const { k, sea } = await open({ ...at, seed: 2054, wood: 'painted', tint: { red: '#6b3328', redDark: '#4f261d', green: '#6a3a2c', greenHi: '#d9d0bb', ochre: '#cfc4a9', timber: '#87452f', timberDark: '#4d2a20', board: '#6f4534', soffit: '#8d7a62', tile: '#474b4d', tileHi: '#74777a' } });
const WHITE = '#e4dfd2', bx = [3, 3, 3, 3, 3], bz = [2.8, 2.8, 2.8], X = 7.5, Z = 4.2, T = 0.42, F = T + 1.05, r = 0.2, rise = 3.15, split = 0.46, lift = 0.6;

terrace(k, -X - 1.45, X + 1.45, -Z - 1.45, Z + 1.45, T, { faces: 'sewn', size: 1.5, row: 0.42, dressed: true, hex: '#b7ae9c', cope: 0.16, copeHex: '#c3baa7', top: '#ab9c80', deep: 3 });
const h = hall(k, { bx, bz, y: T, H: 3.5, B: 0.56, r, zone: C.timber, over: 1.9, rise, foot: 0.3, stone: '#b3a78f', inner: [[1, 1], [4, 1]], roofing: { split, lift, rows: 3, double: 'all', rafters: 0.56, pitch: 0.45, gable: WHITE } });
eaveTiles(k, { EX: h.EX, EZ: h.EZ, eave: h.eave, lift, split }, { sides: 'snew', hex: '#b9b4a6', pitch: 0.45 });
wings(h, h.top, { n: 2, L: 0.42, c: '#6f3a2d', tip: '#d2c7ab', block: '#7f4a36' });
blocks(h, h.top + 0.02, 0.5, { sides: 'sew', c: '#8a5340', w: 0.62 }); // carved blocks on the show sides, plain ones behind
blocks(h, h.top + 0.02, 0.5, { sides: 'n', c: '#7c4836', kind: 'plain', per: 2 });
const top = ceiling(k, h, { rise, split, wood: '#5f3a2c', pitch: 0.62 });
frames(k, h, [-4.5, -1.5, 1.5, 4.5], top, { wood: '#6d3b2d', carved: '#7d4a37' });

// ---- high floor: joists on short posts, dark below ------------------------------------------------------------------
deck(k, [-X - 0.12, X + 0.12], [-Z - 0.12, Z + 0.3], F, { hex: '#85684d', t: 0.26, gap: 0.5 });
stilts(k, lines([3, 3, 3, 3]).flatMap(x => [Z - 0.1, 0, -Z + 0.5].map(z => [x, z])), F - 0.24, () => T, { r: 0.12, hex: C.timberDark });
hollow(k, -X, X, T, F - 0.25, -1.4);

// ---- sides: boarded railing below, white panels between two rails above ------------------------------------------------
for (const s of ['e', 'w', 'n']) {
  const { f, d, P } = h.S[s];
  P.slice(1).forEach((x, i) => {
    const a = P[i] + r, b = x - r, hi = h.top - 0.34, g = f.at(0, d);
    for (const y of [hi - 0.5]) g.box(a, b, y - 0.08, y + 0.08, -0.07, 0.07, C.timber, { skip: 'ew', low: 0.7 });
    for (const q of [1, -1]) { const P4 = [[a, hi - 0.42, q * 0.03], [b, hi - 0.42, q * 0.03], [b, hi, q * 0.03], [a, hi, q * 0.03]]; g.poly(q > 0 ? P4 : P4.reverse(), k.v(WHITE, 0.03)); }
    if (s === 'n') { // rear: board doors in the outer bays, the wall of the room in between
      if (i === 0 || i === 4) panel(g, a, b, F, hi - 0.56, { t: 'plank', n: 4, sill: 0.1, top: 0.98, leaf: '#7b5a44', fill: WHITE });
      else panel(g, a, b, F, hi - 0.56, { t: 'plank', n: 2, sill: 0.5, side: 0.55, top: 0.9, leaf: '#7b5a44', fill: WHITE, below: WHITE });
      return;
    }
    if (i === (s === 'e' ? 2 : 0)) boardWall(g, a, b, F, hi - 0.58, { hex: '#6f4534', rails: [0.03, 0.4, 0.97] }); // rearmost bay of the side is boarded
    else {
      g.box(a, b, F + 0.42, F + 0.52, -0.07, 0.09, C.timber, { skip: 'ew', low: 0.7 }); g.box(a, b, F + 0.04, F + 0.42, -0.03, 0.04, '#7d4635', { skip: 'ewt', low: 0.75 });
      for (const t of [1 / 3, 2 / 3]) g.box(a + (b - a) * t - 0.05, a + (b - a) * t + 0.05, F, F + 0.42, -0.05, 0.065, C.timber, { skip: 'tb' });
    }
  });
}

// ---- room in the middle of the rear row -----------------------------------------------------------------------------
const zR = -Z + 2.8, xR = 4.5, hR = h.top - 0.2, hangs = { n: 4, top: 2.05, kind: 'grid', foot: 0.24, over: WHITE, paper: '#ddd3bb', wood: '#7a4a39' };
lines([3, 3, 3]).slice(1).forEach((x, i) => paperDoors(k.at(0, zR), x - 3 + r * 0.8, x - r * 0.8, F, hR, { ...hangs, lit: i === 1 }));
for (const x of [-1.5, 1.5]) k.cyl(x, zR, F, h.top, 0.17, 0.16, 8, C.timber, { low: 0.8 });
for (const s of [1, -1]) panel(k.at(s * xR, 0, s * Math.PI / 2), s > 0 ? -zR + 0.2 : -Z + 0.2, s > 0 ? Z - 0.2 : zR - 0.2, F, hR, { t: 'plank', n: 1, side: 0.75, sill: 0.2, top: 0.7, leaf: '#7b5a44', fill: WHITE });
k.beam([-xR, hR, zR], [xR, hR, zR], 0.2, 0.3, C.timber, { ends: 'both' });
quad(k, -xR, xR, h.top - 0.05, top(zR) - 0.12, zR, k.v(WHITE, 0.03).map(v => v * 0.8));

nameBoard(k, '永保亭', { y: h.top - 0.62, z: h.Z + 0.5, size: 0.52, lean: 0.3 });
const G = 0, steps = stair(k, { x: 0, z: Z + 0.32, w: 2.4, y1: F - 0.24, y0: T, rise: 0.21, tread: 0.36, hex: '#b3a78f' }), low = stair(k, { x: 0, z: Z + 1.45, w: 3, y1: T - 0.18, y0: G, rise: 0.2, tread: 0.36, hex: '#b7ae9c' });
for (const sx of [1, -1]) for (const sz of [1, -1]) { // props of the eave corners on tall stones that stand outside the terrace
  const x = sx * (X + 1.25), z = sz * (Z + 1.25), yT = h.eave + lift * 0.62 - 0.3;
  k.cyl(x, z, T - 0.02, T + 0.62, 0.21, 0.17, 8, '#c2b493', { cap: true }); prop(k, [x, z], [sx * (h.EX - 0.6), yT, sz * (h.EZ - 0.6)], T + 0.42, { r: 0.09 });
}
path(k, 0, 1.7, Z + 1.9, Z + 6.2, G + 0.04, { irregular: true, step: 0.85, cols: 2, hex: '#a79d8b' });
oldTree(k, -11.6, Z + 4.6, G, { h: 9.5, r: 3.1, girth: 0.4, seed: 4, bark: '#6e6050' });

await finish(k, {
  id: 'yeongam-yeongbojeong', name: '영암 영보정', en: 'Yeongbojeong Pavilion, Yeongam', gu: '영암', enGu: 'Yeongam', ...at,
  yard: { level: sea - 0.05, outline: [[-12, -8], [11, -8], [11, 11], [-12, 11]], edge: 1, reach: 12 },
  footprint: [[-9.8, -6.4], [9.8, -6.4], [9.8, 6.4], [-9.8, 6.4]],
  coll: [[-X - 1.45, X + 1.45, -Z - 1.45, Z + 1.45, T], slab([-X - 0.12, X + 0.12], [-Z - 0.12, Z + 0.3], F, F - T), ...posts(lines(bx).flatMap(x => (Math.abs(x) > 7 ? [Z, 1.4] : [Z]).map(z => [x, z])), h.top), [-xR, xR, -Z, zR, h.top], [-X, X, -Z - 0.1, -Z + 0.1, h.top], ...steps, ...low, ...[1, -1].flatMap(s => [[s * X - 0.1, s * X + 0.1, -Z, zR, h.top]])],
  notes: `Pavilion modelled from the ${KHS('Treasure 2054, 12-0020540000000-36')}: rebuilt about 1635, large size, exceptionally high floor, separate room in the middle of the rear row, openings and railings that differ between front, sides and rear, wing brackets, carved blocks and boards of the roof frame. Five by three bays, hip and gable roof and props at the four corners follow the Encyclopedia of Korean Culture (encykorea.aks.ac.kr, E0037396). Red brown timber, white panels between the upper rails, boarded side railings and the stands of the props are read from the one official photograph. Centre, heading and the 19 by 12 m of the eaves follow the mapped outline. Estimated: bay widths, the floor height of 1.05 m over the terrace, the size of the room (three bays by one), every door, all brackets in detail, place and strokes of the name board, steps, path and tree. The yard is levelled.`,
});
