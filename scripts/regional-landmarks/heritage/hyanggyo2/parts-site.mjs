// Whole axes of county schools on a slope: the parts of a yard and their collision in one list, and a seat that lets the ground of the game
// climb with the terraces instead of one level pad.
import fs from 'node:fs';
import path from 'node:path';
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { koreaGround } from '../../../lib/korea-ground.mjs';
import { toWorld } from '../../../lib/modern-kit.mjs';
import { BESPOKE_DIR } from '../../../lib/bespoke-sites.mjs';
import { publish, stair } from '../academies/parts-site.mjs';
import { yard } from '../academies/parts-yard.mjs';

export { C, block, floor, posts, quad, slab, start, stair } from '../academies/parts-site.mjs';

/** Coarse tiles and rafters for the buildings of a yard with many roofs. */
export const LIGHT = { rows: 2, rafters: 1.05, course: 0.7, rearCourse: 1.5 };
/** The plainest roof for side buildings: few rafters, no round tile ends, no beam ends, no stones under the columns. */
export const SMALL = { tiles: '', lod: 2, course: 0.9, rearCourse: 1.15, rafters: 1.8, heads: null, colN: 4, stone: null };
/** Roof and columns of middle size: study halls and pavilions of a school that has many buildings. */
export const MIDDLE = { lod: 2, course: 0.9, rearCourse: 1.1, rafters: 1.35, colN: 6 };

/** A collision box drawn in a frame at x, z, y that is turned by a multiple of 90 degrees. */
function moved([a, b, c, d, top, u, under], x, z, y, turn) {
  const q = Math.round(Math.cos(turn)), s = Math.round(Math.sin(turn)), P = [[a, c], [b, d]].map(([p, r]) => [x + p * q + r * s, z - p * s + r * q]), [X, Z] = [0, 1].map(i => P.map(p => p[i]).sort((m, n) => m - n));
  return [...X, ...Z, top + y, ...(under == null ? [] : [u, under + y])];
}

/** Collects the collision of everything that is put on the site. put() hands a frame at x, z, y to a part that returns { coll }. */
export function site(k) {
  const coll = [], count = () => k.b.buckets.reduce((n, o) => n + o.idx.length / 3, 0);
  return {
    coll,
    put(x, z, y, turn, draw) { const from = count(), part = draw(k.at(x, z, turn, y)); if (process.env.TRIS) console.log(`  part at ${x}, ${z}: ${count() - from} triangles`); coll.push(...part.coll.map(c => moved(c, x, z, y, turn))); return part; },
    stairs: (...all) => all.forEach(o => coll.push(...stair(k, { hex: '#a8a092', rise: 0.21, ...o }))),
    yard: o => coll.push(...yard(k, { seg: 16, ...o })),
    add: (...boxes) => coll.push(...boxes),
  };
}

/**
 * publish() with ground that follows the slope. base: metres above the sea of y 0, tiers: [x0, x1, z0, z1, y] of the level yards. Every 10 m node takes the lowest
 * yard that its triangles touch (a hand below raised ones), nodes away from the yards keep the natural ground. The origin has to lie in a yard at y 0.
 */
export async function seat(k, { base, tiers, ...o }) {
  await publish(k, o);
  const [X, Z] = latLonToXZ(o.lat, o.lon), R = 30 + Math.max(...tiers.flatMap(([a, b, c, d]) => [a, b].flatMap(x => [c, d].map(z => Math.hypot(x, z))))), c = Math.cos(o.ry), s = Math.sin(o.ry);
  const { H } = await koreaGround(X - R, Z - R, X + R, Z + R, { natural: true }), nodes = [], near = (i, j) => Math.max(Math.abs(i * 10 - X), Math.abs(j * 10 - Z)) <= 10;
  for (let i = Math.floor((X - R) / 10); i * 10 < X + R; i++) for (let j = Math.floor((Z - R) / 10); j * 10 < Z + R; j++) {
    let low = Infinity;
    for (let a = -10; a <= 10; a += 2) for (let b = -10; b <= 10; b += 2) {
      const dx = i * 10 + a - X, dz = j * 10 + b - Z, x = dx * c - dz * s, z = dx * s + dz * c;
      for (const [x0, x1, z0, z1, y] of tiers) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) low = Math.min(low, y > 0.1 ? y - 0.25 : y);
    }
    if (near(i, j)) low = 0;
    if (low < Infinity) nodes.push([i * 10, j * 10, Math.round(low * 10)]);
  }
  const file = path.join(BESPOKE_DIR, o.id + '.json'), entry = JSON.parse(fs.readFileSync(file, 'utf8')), edge = o.footprint.map(([x, z]) => { const [p, q] = toWorld(x, z, o.ry); return H(X + p, Z + q) - base; });
  Object.assign(entry, { demY: base, pads: [{ level: base, nodes }] }); fs.writeFileSync(file, JSON.stringify(entry, null, 1) + '\n');
  console.log(`  seat ${base} m, natural ground at the origin ${(H(X, Z) - base).toFixed(1)}, at the outline ${edge.map(v => v.toFixed(1)).join(' ')}; ${nodes.length} nodes`);
}
