// One door to the kit and the site helpers that the places of this group share.
export { C, floor, keep, lines, publish, quad, start } from '../gwana-west/parts-site.mjs';

/** Collision of a flight whose top edge lies at z, running down towards +z from y1 to y0 in n steps. */
export const flight = (x, w, z, y1, y0, n, tread) => Array.from({ length: n - 1 }, (_, i) => [x - w / 2, x + w / 2, z + tread * i, z + tread * (i + 1), y1 - (y1 - y0) * (i + 1) / n]);
/** Posts as thin boxes for the collision. */
export const posts = (points, top, r = 0.2) => points.map(([x, z]) => [x - r, x + r, z - r, z + r, top]);
