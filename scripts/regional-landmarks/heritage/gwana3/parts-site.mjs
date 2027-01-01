// Start of a site of this group: the kit, the streamed ground under it and one list of collision shapes filled from the frames of its buildings.
import fs from 'node:fs';
import path from 'node:path';
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { BESPOKE_DIR } from '../../../lib/bespoke-sites.mjs';
import { levelGround } from '../../../lib/level-ground.mjs';
import { toWorld } from '../../../lib/modern-kit.mjs';
import { publish as publishAt } from '../gwana-east/parts-site.mjs';
import { compound } from '../houses2/parts-site.mjs';
import { open as openAt } from '../pavilions/parts-site.mjs';

export { C, floor, keep, lines, quad } from '../gwana-east/parts-site.mjs';

/**
 * Returns { k, coll, block, sea, ground, high, low, solid, treads, poles }.
 * sea: height of the origin above the sea, ground(x, z): streamed ground over the origin, high() and low(): its extremes under a rectangle given by middle and half sizes.
 * solid(f, x0, x1, z0, z1, top, under): box or floor in the frame f, levels counted from the level of f, under: free height below a raised floor.
 */
export async function open(site) {
  const { ground, sea } = await openAt(site), s = compound(site), spots = (x, z, a, b) => [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => ground(x + i * a, z + j * b)));
  const solid = (f, x0, x1, z0, z1, top, under = null) => {
    s.block(f, x0, x1, z0, z1, f.m[1] + top, under == null ? null : f.m[1] + under);
    const last = s.coll.at(-1); if (under != null && last.pts) last.low = f.m[1] + under;
  };
  return {
    ...s, ground, sea, solid, high: (...r) => Math.max(...spots(...r)), low: (...r) => Math.min(...spots(...r)),
    /** Steps drawn by steps() of ../halls-south: the top edge at the origin of f, down along its +z. */
    treads(f, w, y1, y0, { rise = 0.18, tread = 0.32 } = {}) { const n = Math.max(1, Math.round((y1 - y0) / rise)); for (let i = 0; i < n; i++) solid(f, -w / 2, w / 2, tread * i, tread * (i + 1), y1 - (y1 - y0) * i / n); },
    poles(f, points, top, r = 0.2, under = null) { for (const [x, z] of points) solid(f, x - r, x + r, z - r, z + r, top, under); },
  };
}

/** publish() of the older groups. yards: [{ level, outline, edge, reach }] levels only parts of a sloping site, level in metres above the sea. */
export async function publish(k, { yards = [], ...site }) {
  const entry = await publishAt(k, site), [X, Z] = latLonToXZ(site.lat, site.lon);
  for (const { level, outline, edge = 2, reach = 12 } of yards) {
    const { pads } = await levelGround(outline.map(([x, z]) => { const [a, c] = toWorld(x, z, site.ry); return [X + a, Z + c]; }), reach, [], { level, edge });
    entry.pads = [...entry.pads ?? [], ...pads];
  }
  if (yards.length) fs.writeFileSync(path.join(BESPOKE_DIR, site.id + '.json'), JSON.stringify(entry, null, 1) + '\n');
  return entry;
}
