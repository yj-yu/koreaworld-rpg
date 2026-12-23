// Routes of the Han boats (public/hanriver/boat-routes.js on public/data/hangang-lanes.json): they keep clear of bridge piers, banks and
// pontoons, lie parallel to their pontoon, never jump or spin, and the timetable says where a boat is. Run: node tests/boat-routes.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { obstacles } from '../scripts/lib/han-obstacles.mjs';
import { routes, boatAt, berth, KIND, GAP } from '../public/hanriver/boat-routes.js';

const data = JSON.parse(fs.readFileSync('public/data/hangang-water.json')), nav = JSON.parse(fs.readFileSync('public/data/hangang-lanes.json'));
const R = routes(data, nav), low = obstacles(data), high = obstacles(data, { air: 11.4 }), out = [];
for (const [name, r] of Object.entries(R)) {
  const k = r.k, O = name === 'cruise' ? high : low, half = k.half; let least = 1e9, where, turn = 0, jump = 0, p = null;
  for (let t = 0; t <= r.T; t += .5) {
    const o = boatAt(r, t, {}), len = name === 'cruise' ? 33 : 17;
    if (p) { const d = Math.hypot(o.x - p.x, o.z - p.z); jump = Math.max(jump, d); const a = Math.abs(Math.atan2(Math.sin(o.h - p.h), Math.cos(o.h - p.h))); if (a > turn) turn = a; }
    p = o;
    // the hull as a line of points, away from the berths (there the pontoon itself is close)
    if (o.pier < 0 && o.v > .8) for (let u = -len; u <= len; u += 5.5) { const x = o.x + Math.cos(o.h) * u, z = o.z + Math.sin(o.h) * u, c = O.clear(x, z); if (c < least) { least = c; where = [x, z, t].map(Math.round); } }
  }
  out.push(`${name} ${(r.T / 60).toFixed(1)} min, clearance ${least.toFixed(1)} m at ${where}, turn ${(turn * 114.6).toFixed(1)} deg/s, step ${jump.toFixed(2)}`);
  assert.ok(jump <= k.v * .5 + .1, `${name} jumps ${jump} m`); assert.ok(turn < .5 * k.v / 32 * 1.4, `${name} turns ${turn}`);
  assert.ok(least > half - .1, `${name} touches something: ${out.at(-1)}`);
  for (const g of r.legs) {
    const o = boatAt(r, g.at + 1, {}), q = data.piers[g.pier], b = berth(q, half); assert.equal(o.pier, g.pier); assert.ok(o.left > k.dwell - 1.5);
    assert.ok(Math.abs(Math.cos(o.h) * q.u[1] - Math.sin(o.h) * q.u[0]) < 1e-3, 'parallel to the pontoon'); assert.ok(Math.abs((o.x - q.c[0]) * b.n[0] + (o.z - q.c[1]) * b.n[1] - q.hw - 2.5 - half - GAP) < .02, 'gap');
    const e = boatAt(r, g.at - .01, {}); assert.ok(Math.hypot(e.x - o.x, e.z - o.z) < .1 && Math.cos(e.h - o.h) > .9999, 'arrives as it lies');
  }
}
assert.ok(R.cruise.T > 25 * 60 && R.cruise.T < 50 * 60, 'a trip of about forty minutes');
console.log('[PASS] boat routes: ' + out.join('; '));
