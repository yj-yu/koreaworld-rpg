import assert from 'node:assert/strict';
import { stateOf } from '../../public/grounds/campuses/calendar.js';
import * as theme from '../../public/grounds/campuses/theme.js';
import { buildSite, testEnv } from './countryside.mjs';
import { withSolids } from './grounds-shapes.mjs';

// Inspect the actual triangles and walker outlines in the local frame of each
// decoded gate. The street is at positive z. A swung panel should occupy the
// same strip behind the hinge as its collider, leaving the approach clear.
export async function checkCampusGates(gates) {
  const model = withSolids(theme);
  const day = await testEnv({ dayMs: Date.parse('2027-04-14'), hour: 10 });
  const night = Object.create(day, { hour: { value: 2 } });
  const levels = new Set();
  let panels = 0;
  for (const gate of gates) {
    levels.add(gate.level);
    const c = Math.cos(gate.yaw), s = Math.sin(gate.yaw);
    const half = gate.wide / 2;
    const along = (x, z) => c * (x - gate.x) - s * (z - gate.z);
    const depth = (x, z) => s * (x - gate.x) + c * (z - gate.z);
    for (const env of gate.through ? [night] : [day, night]) {
      const version = stateOf(env, gate);
      assert.equal(!!version, env === day || !!gate.through, gate.k);
      const { shapes, coll } = buildSite(model, { ...gate, version }, env);
      assert.equal(coll.length, 4, gate.k);
      // The middle of the full opening by day, or the pedestrian half at night.
      const path = version ? 0 : half / 2;
      for (const { pts } of coll) {
        const u = [];
        for (let i = 0; i < pts.length; i += 2) u.push(along(pts[i], pts[i + 1]));
        assert(Math.min(...u) > path + .36 || Math.max(...u) < path - .36, gate.k);
      }
      for (const side of version ? [-1, 1] : [1]) {
        const { pts } = coll[side < 0 ? 2 : 3];
        let end = 0;
        for (let i = 0; i < pts.length; i += 2) end = Math.min(end, depth(pts[i], pts[i + 1]));
        assert(Math.abs(end + half - .05) < .04, gate.k);
        // A pillar is at most .45 m deep on the street side. Both LODs
        // must show bars behind it and none reaching into the street.
        for (const { p } of shapes) {
          let back = 0, front = 0;
          for (let i = 0; i < p.length; i += 3) {
            if (Math.abs(along(p[i], p[i + 2]) - side * half) > .12) continue;
            const z = depth(p[i], p[i + 2]);
            back = Math.min(back, z);
            front = Math.max(front, z);
          }
          assert(front < .5 && back <= end * .5 && back >= end - .06, `${gate.k}: leaf [${back},${front}] vs ${end}`);
        }
        panels++;
      }
    }
  }
  assert(levels.size >= 5 && panels >= 4500);
  console.log(`[OK] ${gates.length} double gates, ${panels} swung panels aligned with their walking barriers`);
}
