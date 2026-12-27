// Gate of three bays in a yard wall, the middle bay with its own higher roof (soseul gate).
import { range } from '../houses/parts-range.mjs';
import { eaveTiles } from '../halls2-south/parts-roof.mjs';
import { head } from '../gwana-west/parts-heads.mjs';
import { plankDoor } from '../halls-south/parts-doors.mjs';
import { C, quad } from './parts-site.mjs';

/** Passage along z, sill at y 0. mid, side: bay widths, h and up: height of the side bays and how much the middle one is higher. ajar: angle of the middle leaves, null for shut ones. */
export function risenGate(k, { mid = 2, side = 1.6, depth = 1.5, h = 2.3, up = 0.75, rise = 0.85, over = 0.8, wood = C.timber, beam = C.green, leaf = C.board, wall = C.plaster, pal, ajar = 1.2 } = {}) {
  const x1 = mid / 2, x2 = x1 + side, d = depth / 2;
  for (const s of [-1, 1]) for (const [x, top] of [[x1, h + up], [x2, h]]) for (const z of [-d, d]) { k.box(s * x - 0.22, s * x + 0.22, -0.4, 0.14, z - 0.22, z + 0.22, C.stoneHi, { low: 0.8 }); k.cyl(s * x, z, 0.12, top, 0.13, 0.12, 8, wood, { low: 0.75 }); }
  const roofs = [[-x1 - 0.55, x1 + 0.55, h + up, 0], ...[-1, 1].map(s => [Math.min(s * (x1 + 0.02), s * (x2 + 0.5)), Math.max(s * (x1 + 0.02), s * (x2 + 0.5)), h, s])];
  for (const [a, b, top, s] of roofs) {
    const plate = top + (s ? 0.08 : 0.34), r = range(k, { a, b, ends: s ? (s > 0 ? ['joint', 'gable'] : ['gable', 'joint']) : ['gable', 'gable'], Z: d, over, end: 0.45, plate, rise, lift: s ? 0.12 : 0.24, course: 0.36, rows: 2, lod: 1, rafters: 0.5, gable: wall });
    eaveTiles(k.at((a + b) / 2, 0), { EX: (b - a) / 2, EZ: r.EZ, eave: r.eave, lift: s ? 0 : 0.24 }, { sides: 's', pitch: 0.36, r: 0.07 });
    for (const z of [-d, d]) { const p = s ? Math.min(s * x1, s * x2) : -x1, q = s ? Math.max(s * x1, s * x2) : x1; k.beam([p - 0.2, top - 0.12, z], [q + 0.2, top - 0.12, z], 0.15, 0.24, beam, { ends: 'both' }); if (!s) quad(z > 0 ? k.at(0, z) : k.at(0, z, Math.PI), -x1, x1, top, plate + 0.2, -0.02, wall); }
    if (!s) for (const x of [-x1, x1]) head(k, x, d, top, 0.34, { wings: 1, pal, reach: 0.4 });
  }
  // Leaves on the middle line: the two of the wide bay stand open, side bays are shut.
  for (const s of [-1, 1]) {
    for (const [f, y1] of [[k, h - 0.24], [k.at(0, 0, Math.PI), h - 0.24]]) plankDoor(f, s > 0 ? x1 + 0.14 : -x2 + 0.14, s > 0 ? x2 - 0.14 : -x1 - 0.14, 0.16, y1, { n: 2, wood: leaf });
    k.box(Math.min(s * x1, s * x2), Math.max(s * x1, s * x2), -0.4, 0.16, -0.1, 0.1, C.stone);
    const g = k.at(s * (x1 - 0.12), 0, ajar == null ? (s > 0 ? Math.PI : 0) : s > 0 ? Math.PI + ajar : -ajar), L = x1 - 0.14; g.box(0, L, 0.18, h + up - 0.3, -0.03, 0.03, leaf, { skip: '', amt: 0.1 }); for (const y of [0.5, 1.4, 2.3]) g.box(0.03, L - 0.03, y - 0.05, y + 0.05, -0.06, 0.06, beam, { skip: '' });
    k.at(s * x1, 0, s * Math.PI / 2).poly([[-d, h - 0.1, 0.02], [d, h - 0.1, 0.02], [d, h + up, 0.02], [-d, h + up, 0.02]], wall); // cheek between the two roof levels
  }
  k.box(-x1, x1, -0.4, 0.14, -0.1, 0.1, C.stone); return { x1, x2, d, top: h + up };
}
