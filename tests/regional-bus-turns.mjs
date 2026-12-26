// Actual bus bodies, routes and regional road packs. Ground is flat in this
// test. An intact graph alone used to pass even when two buses hit the island.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeRounds } from '../public/structs/roundabouts/codec.js';
import { regionalCity } from './helpers/regional-city.mjs';

const list = decodeRounds(fs.readFileSync(new URL('../public/data/regional-roundabouts.bin', import.meta.url)));
const site = list.find(q => Math.hypot(q.x - 30388.61, q.z - 119066.3) < 1);
assert.ok(site, 'four-arm Sejong roundabout');
const { x, z, inner, outer } = site;
const city = await regionalCity({ hour: 12 });
const active = new Map();
let passed = 0, tightest = Infinity, step = 0, yaw = 0;
try {
  await city.go([x,z]);
  // Wait for two complete passages. Do not count despawns, pool slot
  // reuse, or the very first frame of a bus already on the ring.
  for (let tick = 0; tick < 90 * 30 && passed < 2; tick++) {
    city.traffic.update(1/30, city.st.pos, null, null);
    for (const b of city.traffic.agents) {
      if (!b.active || !b.isBus || b.len < 10 || !b.edge?.kr) { active.delete(b); continue; }
      const m = b.motion, X = m[4] - x, Z = m[6] - z;
      if (Math.hypot(X,Z) > outer + 25) { active.delete(b); continue; }
      const on = !!b.edge.ring, prev = active.get(b);
      const same = prev && prev.spawn === b.spawnN;
      const entered = same && (prev.entered || !prev.on && on);
      if (entered && !on && Math.hypot(X,Z) > outer + 8) {
        passed++;
        active.delete(b);
        continue;
      }
      const turn = on || !!b.cv;
      if (turn || same && prev.turn) {
        if (same) {
          step = Math.max(step, Math.hypot(X - prev.X, Z - prev.Z));
          yaw = Math.max(yaw, Math.abs(Math.atan2(m[8]*prev.u - m[7]*prev.v, m[7]*prev.u + m[8]*prev.v)));
        }
        // Physical tangent and the smoothed direction shown to the player.
        const gap = (u, v) => Math.hypot(
          Math.max(0, Math.abs(X*u + Z*v) - b.len/2),
          Math.max(0, Math.abs(X*v - Z*u) - b.wid/2)) - inner;
        tightest = Math.min(tightest, gap(m[7],m[8]), gap(Math.sin(m[9]), Math.cos(m[9])));
        assert.ok(tightest >= 0, 'bus entered the island by ' + -tightest + ' m');
      }
      active.set(b, { X, Z, u: m[7], v: m[8], on, turn, entered, spawn: b.spawnN });
    }
  }
  assert.ok(passed >= 2, 'buses must get through, not wait forever');
  assert.ok(Number.isFinite(tightest));
  assert.ok(step < .65 && yaw < .08, 'jump while turning at 30 Hz');
  console.log('regional bus turns', { passed, tightest, step, yaw });
} finally {
  city.close();
}
