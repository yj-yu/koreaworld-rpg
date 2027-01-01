// Floors above the ground: boarded decks on short posts, the posts of raised halls, the railing that runs round them.
import { C, floor, quad } from './parts-site.mjs';
import { balustrade } from '../halls-south/parts-hall.mjs';

/** Boarded deck with its edge beams. along: direction of the joints, edges: sides whose beam is seen. */
export function deck(k, [x0, x1], [z0, z1], y, { t = 0.16, hex = '#86694c', joint = '#4f3d2c', along = 'z', gap = 0.36, edges = 'sewn', under = true } = {}) {
  floor(k, x0, x1, z0, z1, y, k.v(hex, 0.05));
  const n = Math.max(1, Math.round((along === 'z' ? x1 - x0 : z1 - z0) / gap)), w = 0.011;
  for (let i = 1; i < n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; if (along === 'z') floor(k, x - w, x + w, z0, z1, y + 0.005, joint); else floor(k, x0, x1, z - w, z + w, y + 0.005, joint); }
  k.box(x0, x1, y - t, y - 0.002, z0, z1, hex, { skip: 't' + (under ? '' : 'b') + [...'sewn'].filter(s => !edges.includes(s)).join(''), low: 0.55 });
}

/** Posts from the ground up to y, each on a stone. ground(x, z) gives the level of the ground. */
export function stilts(k, points, y, ground, { r = 0.13, hex = C.timber, stone = C.stoneHi, square = false, high = 0.12 } = {}) {
  for (const [x, z] of points) {
    const g = ground(x, z);
    if (stone) k.cyl(x, z, g - 0.3, g + high, r * 1.9, r * 1.6, 6, stone, { cap: true, low: 0.7 });
    if (square) k.box(x - r, x + r, g + high, y, z - r, z + r, hex, { skip: 'tb', low: 0.7 }); else k.cyl(x, z, g + high - 0.01, y, r, r * 0.95, 8, hex, { low: 0.7 });
  }
}

/** Railing along a line of corners [x, z]. */
export const railing = (k, line, y, o) => line.slice(1).forEach((p, i) => balustrade(k, line[i], p, y, o));

/** Dark space below a floor, set back behind its edge, on the plane z of frame f. */
export const hollow = (f, x0, x1, y0, y1, z) => quad(f, x0, x1, y0, y1, z, '#241d17');
