// Finds the floors of one placed landmark that nothing carries yet: paved yards, terraces, decks and landings above the smooth terrain.
import path from 'node:path';
import { latLonToXZ, sampleDemPoints } from '../../lib/heritage-park-kit.mjs';
import { toLocal, toWorld } from '../../lib/modern-kit.mjs';
import { trianglesOf } from './mesh.mjs';
import { floorOf, lookDown } from './raster.mjs';
import { rectangles } from './rects.mjs';

const CELL = .25, HIGH = 1.6, ROOM = 1.8, LIFT = .12;
const cm = v => +v.toFixed(2);

function inside(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
}

/** Floors in the form of meta.plat (turned to the world axes, heights above demY), without those `coll` and `plat` give already. */
export async function missingFloors({ hero, demY, meta }, root) {
  const { ry = 0, yOff = 0, coll = [], plat = [] } = meta, tri = await trianglesOf(path.join(root, 'public', meta.glb));
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < tri.length; i += 3) { x0 = Math.min(x0, tri[i]); x1 = Math.max(x1, tri[i]); z0 = Math.min(z0, tri[i + 2]); z1 = Math.max(z1, tri[i + 2]); }
  const grid = lookDown(tri, [x0, x1, z0, z1], CELL), [X, Z] = latLonToXZ(hero.lat, hero.lon);
  const boxes = coll.map(c => (Array.isArray(c) ? { P: [[c[0], c[2]], [c[1], c[2]], [c[1], c[3]], [c[0], c[3]]], h: c[4] ?? Infinity } : { P: c.pts, h: c.h ?? Infinity }));
  const known = plat.map(p => p.pts.map(([x, z]) => toLocal(x, z, ry)));
  const middle = k => [grid.x0 + (k % grid.nx + .5) * CELL, grid.z0 + (Math.floor(k / grid.nx) + .5) * CELL];
  const level = grid.hits.map((h, k) => {
    const y = floorOf(h, HIGH, ROOM);
    if (y == null) return null;
    const [x, z] = middle(k);
    return boxes.some(b => b.h > y + yOff - .1 && inside(x, z, b.P)) || known.some(P => inside(x, z, P)) ? null : y + yOff;
  });
  const cells = level.flatMap((y, k) => (y == null ? [] : [k])), at = cells.map(k => { const [a, b] = toWorld(...middle(k), ry); return [X + a, Z + b]; });
  const ground = cells.length ? sampleDemPoints(at) : [];
  cells.forEach((k, i) => { if (level[k] - (ground[i] - demY) < LIFT) level[k] = null; });
  return rectangles(grid, level).map(r => ({ pts: [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]].map(([x, z]) => toWorld(x, z, ry).map(cm)), h: cm(r.y), area: r.area }));
}
