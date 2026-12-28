// A name stone or cairn can appear after arrival.js has already settled
// the player. Measure the actual gate geometry once at build time.
import { sculpt } from '../../public/nature/kit.js';
import { build } from '../../public/countryside/village/index.js';
import { customsOf } from '../../public/countryside/village/customs.js';
import { clear } from '../lib/country/ground.mjs';
import { nearRail } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { villages } from './hamlets.mjs';

// Gate footprints are independent of height, seasonal flowers and paper.
const env = { H: () => 0, day: 180, hour: 12, xz: lat => [0, -lat] };
function obstacles(v) {
  const [sido, county, town] = v.area.split('|');
  const names = { sido, county, town };
  const customs = customsOf(v, names);
  if (!customs.gate) return [];
  const solids = [];
  const out = {
    near: sculpt(), far: sculpt(), text() {},
    solid(x, z, r) { solids.push([x, z, r]); },
  };
  for (const _ of build({ ...v.gate, v, town: names, customs }, env, out)) { /* finish the gate */ }
  return solids;
}

function touches(solids, x, z, radius) {
  return solids.some(([u, v, r]) =>
    Math.hypot(Math.max(0, Math.abs(x - u) - r), Math.max(0, Math.abs(z - v) - r)) < radius);
}

export function attachGateStarts(rows, areas) {
  // Include small adjacent settlements even if only one qualified as a
  // search result. Never infer a safe side for shared or ambiguous gates.
  const nearby = new Map();
  const key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
  for (const row of rows) {
    const [, x, z] = row;
    const k = key(x,z);
    if (!nearby.has(k)) nearby.set(k, []);
    nearby.get(k).push({ row, matches: [] });
  }
  for (const v of villages()) {
    const { x, z } = v.gate;
    for (let a = -8; a <= 8; a += 8) for (let b = -8; b <= 8; b += 8) {
      const list = nearby.get(key(x+a,z+b));
      if (list) for (const entry of list) {
        if (Math.hypot(x - entry.row[1], z - entry.row[2]) < 7) entry.matches.push(v);
      }
    }
  }
  const locate = boundaryTowns();
  for (const list of nearby.values()) for (const { row, matches } of list) {
    const [, x, z, kind, id] = row;
    if (kind !== 'hamlet' || !id || row.length !== 5 || matches.length !== 1) continue;
    const v = matches[0], g = v.gate;
    if (Math.round(g.x) !== x || Math.round(g.z) !== z) continue;
    const solids = obstacles(v);
    if (!touches(solids, x, z, .4)) continue;
    // Two metres in front of the sign, within the surveyed free circle.
    // Preserve the original integer pin for navigation and saved links.
    const u = Math.round(g.x + 2 * Math.sin(g.yaw)), w = Math.round(g.z + 2 * Math.cos(g.yaw));
    if (Math.hypot(u-x,w-z) > 3 || touches(solids,u,w,.6) || !clear(u,w,.6) ||
        nearRail([[u,w]], 4) || !groundAt(u,w).every(c => [0,1,2,11,12].includes(c)) ||
        areas.at(u,w) !== id || locate(u,w) !== v.area) continue;
    // A single index into a 7 by 7 grid avoids a nested array per
    // entrance on a phone. Only displayed results need the offset pair.
    row.push((w - z + 3) * 7 + (u - x + 3));
  }
}
