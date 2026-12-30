// Start and finish of a site in this group: the kit on the streamed ground, a level yard at the height that the front of the hall has there.
import { sum } from '../halls-south/parts-site.mjs';

export { open } from '../pavilions/parts-site.mjs';
export { publish } from '../gwana-west/parts-site.mjs';
export { C, floor, keep, lines, quad, sum } from '../halls-south/parts-site.mjs';

/** Even ground for terraces: every yard of the group is levelled at y 0. */
export const EVEN = () => 0;
/** Walls of a hall over its floor as one collision box. */
export const walls = (h, y, high = 5) => [-h.X, h.X, -h.Z, h.Z, y + high];
/** Collision of steps that go down along +z from the edge z at x, one box a tread. */
export const treads = (x, z, w, y1, y0, { rise = 0.18, tread = 0.33 } = {}) => { const n = Math.max(1, Math.round((y1 - y0) / rise)); return Array.from({ length: n }, (_, i) => [x - w / 2, x + w / 2, z + tread * i, z + tread * (i + 1), y1 - (y1 - y0) * i / n]); };
/** Places for bracket sets: the columns of a row of bays and m[i] more between them. */
export const spread = (bays, m) => { let x = -sum(bays) / 2; const out = [x]; bays.forEach((w, i) => { for (let j = 1; j <= m[i] + 1; j++) out.push(x + w * j / (m[i] + 1)); x += w; }); return out; };
