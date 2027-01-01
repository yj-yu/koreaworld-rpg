// Halls with gabled roofs as schools use them: wind boards that hang below the verge, painted sleeves on the columns, small plain ranges.
import { rangeHall } from '../gwana-west/parts-frame.mjs';
import { C } from './parts-site.mjs';

/**
 * hall() under a gabled roof with wind boards on both ends. out: how far the verge stands beyond the end columns.
 * drop(t): how far the boards hang below the eaves, t runs from -1 to 1 across the gable. ends: letters of the gables with boards.
 */
export function gabled(k, frame, { out = 1.2, boards = C.board, drop = () => 0.45, ends = 'we', ...o }) {
  const h = rangeHall(k, frame, { ends: ['gable', 'gable'], out: [out, out], gable: boards, ...o });
  for (const e of ends) {
    const s = e === 'e' ? 1 : -1, f = k.at(h.mid + s * (h.L - 0.3), 0, s * Math.PI / 2), z = Math.min(h.EZ, h.Z + 0.35), y = h.eave - 0.08, n = Math.max(6, Math.round(z / 0.6));
    for (let i = 0; i < n; i++) {
      const a = -z + 2 * z * i / n, b = -z + 2 * z * (i + 1) / n, p = y - drop(a / z), q = y - drop(b / z), c = f.v(boards, 0.18);
      f.poly([[a, p, 0.01], [b, q, 0.01], [b, y, 0.01], [a, y, 0.01]], c); f.poly([[b, q, -0.03], [a, p, -0.03], [a, y, -0.03], [b, y, -0.03]], c.map(v => v * 0.6));
      f.poly([[a, p, -0.03], [b, q, -0.03], [b, q, 0.01], [a, p, 0.01]], c.map(v => v * 0.4));
    }
  }
  return h;
}

/** Painted sleeves on the heads of the outer columns: rings of colour under the lintel. */
export function sleeves(k, h, { sides = 's', r = 0.2, rings = ['#d9d5c4', '#3b6d86', '#4d8f78'], high = 0.17, z = null } = {}) {
  for (const s of sides) for (const x of h.S[s].P) rings.forEach((c, i) => h.S[s].f.cyl(x, z ?? h.S[s].d, h.top - 0.36 - high * (i + 1), h.top - 0.36 - high * i, r + 0.012, r + 0.01, 8, c));
}

/** Short beam ends that come out of the wall over the columns, without carving: the plain order of side buildings. */
export function beamEnds(h, { sides = 'sn', hex = C.timber, reach = 0.42, w = 0.17, high = 0.24 } = {}) {
  for (const s of sides) for (const x of h.S[s].P) h.S[s].f.box(x - w / 2, x + w / 2, h.top - 0.06, h.top - 0.06 + high, h.S[s].d, h.S[s].d + reach, hex, { skip: 'nt', low: 0.6 });
}

/** Side building in the yard: gabled, one row of tile ends, coarse tiles. bays: fillings of the front from left to right. */
export function sideRange(k, { bx, bz = [3], y, H = 2.35, r = 0.14, col = C.timber, beam = col, front, wall, stone = C.stoneHi, over = 0.95, out = 0.7, rise = 1.7, boards = C.board, square = true, ends = 'we', drop = () => 0.2, tiles = 's', lod = 1 }) {
  const h = gabled(k, { bx, bz, y, H, B: 0.12, r, col, beam, zone: C.plaster, square, stone, foot: 0.14, colN: 6, fill: { s: front, n: [wall], e: [wall], w: [wall] } },
    { out, over, rise, boards, ends, drop, tiles, lift: 0.2, course: 0.62, rearCourse: 1.1, rafters: 0.95, rows: 2, lod });
  beamEnds(h, { sides: 's', hex: beam, reach: 0.3 });
  return h;
}
