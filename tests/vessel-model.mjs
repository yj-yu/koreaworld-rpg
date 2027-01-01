import assert from 'node:assert/strict';
import { LINES } from '../public/harbours/ports.js';
import { packed } from '../public/traffic-ext/coastal-ferry-cabin.js';
import { coastalFerry } from '../public/traffic-ext/boat-details.js';
import { vesselFor } from '../public/traffic-ext/vessel-fittings.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';

// Traverse the actual wheelhouse opening from the exposed walkway. The
// cabin test exercises the longer route from the gangway to the sun deck.
function bridge(parts) {
  const world = createSolids();
  world.move(world.add(parts), 0, 0, 0, 0, 1);
  const next = [[0, 8.35]], seen = new Set();
  for (const [x, z] of next) {
    const key = Math.round(x * 10) + ',' + Math.round(z * 10);
    if (seen.has(key) || Math.abs(x) > 3.7 || z > 8.8) continue;
    seen.add(key);
    const y = world.top(x, z, 9.53);
    const p = { x, y, z };
    if (Math.abs(y - 8.33) > 0.02 || world.push(p, 0.35, y + 0.5, y + 0.5, {})) continue;
    if (z < 5.3) return true;
    next.push([x - 0.1, z], [x + 0.1, z], [x, z - 0.1], [x, z + 0.1]);
  }
  return false;
}

const rooms = new Set(), bands = new Set();
for (const { id, ship } of LINES) {
  if (ship === 'cruise') continue;
  const vessel = vesselFor(id);
  assert.ok(vessel, id);
  rooms.add(vessel.room);
  bands.add(vessel.band.join(','));
  for (const make of [undefined, coastalFerry]) {
    const d = packed(make, id);
    const bytes = [d.p, d.c, d.n, d.i, d.s, d.glass].reduce((n, a) => n + a.byteLength, 0);
    assert.ok(d.p.every(Number.isFinite));
    assert.ok(d.i instanceof Uint16Array, id + ' must fit 16-bit indices');
    assert.ok(bytes < 2e6 && d.i.length / 3 < (make ? 55000 : 40000), id);
    assert.ok(bridge(d.parts), id + ' wheel reachable');
    const band = vessel.band.map(v => Math.round(v * 255));
    assert.ok(d.c.some((c, i) => i % 3 === 0 && c === band[0] && d.c[i+1] === band[1] && d.c[i+2] === band[2]), id + ' paint reached mesh');
  }
}
assert.equal(rooms.size, 4);
assert.equal(bands.size, 7);
assert.equal(vesselFor('cruise'), undefined);
console.log('Seven coastal services, standard and detailed models, helm access and memory checks passed.');
