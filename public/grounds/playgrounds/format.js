// A playground as a row of a tile of public/data/grounds (see ../format.js), shared by the bake and the game:
//   middle x, z, yaw in thousandths, setting + 4 for sand + 8 with a fence + 16 for a surface named by the map, number of corners, the ring as differences,
//   the entrance on the ring (u, v), then for each piece its number in NAMES, its place (u, v) and its quarter turns.
//   u, v are decimetres in the frame of the playground, u along its long side.
import { hash } from '../../nature/kit.js';
import { packPoints, unpackPoints } from '../format.js';
import { NAMES } from './equipment.js';

export const SETTINGS = ['estate', 'park', 'school', 'village'];

export function encodePlayground({ x, z, yaw, setting, sand, fence, named, ring, entrance, pieces }) {
  return [
    Math.round(yaw * 1000), SETTINGS.indexOf(setting) + (sand ? 4 : 0) + (fence ? 8 : 0) + (named ? 16 : 0),
    ring.length, ...packPoints(ring, x, z), ...entrance.map(v => Math.round(v * 10)),
    ...pieces.flatMap(p => [NAMES.indexOf(p.name), Math.round(p.u * 10), Math.round(p.v * 10), p.q]),
  ];
}

export function decodePlayground(row, x, z) {
  const [yaw, flags, n] = [row[2] / 1000, row[3], row[4]];
  const ring = unpackPoints(row, 5, n, x, z);
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  let at = 5 + 2 * n;
  const entrance = [row[at++] / 10, row[at++] / 10];
  const pieces = [];
  for (; at < row.length; at += 4) pieces.push({ name: NAMES[row[at]], u: row[at + 1] / 10, v: row[at + 2] / 10, q: row[at + 3] });
  return {
    x, z, yaw, entrance, pieces, ring,
    /** the ring in the frame of the playground */
    local: ring.map(([px, pz]) => [c * (px - x) - s * (pz - z), s * (px - x) + c * (pz - z)]),
    setting: SETTINGS[flags & 3], sand: !!(flags & 4), fence: !!(flags & 8), named: !!(flags & 16),
    r: Math.max(...ring.map(p => Math.hypot(p[0] - x, p[1] - z))),
    seed: Math.floor(hash(Math.round(x), Math.round(z), 91) * 1e6),
  };
}
