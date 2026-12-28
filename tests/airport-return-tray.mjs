import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { airports, local } from '../public/airports/layout.js';
import { buildAirport } from '../public/airports/render.js';
import { beltSeconds, claimLine } from '../public/airports/checkpoint.js';
import { schedule } from '../public/airports/service.js';

const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const ctx = new Proxy({
  measureText: s => ({ width: s.length * 48 }),
  createLinearGradient: gradient, createRadialGradient: gradient
}, { get: (o, k) => o[k] ?? noop });
const saved = globalThis.document;
const clock = { now: () => 1800000000000 };
let checked = 0;
try {
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  for (const field of airports.filter(f => !['ICN', 'GMP'].includes(f.code))) {
    const model = buildAirport(T, new T.Scene(), { addExtra: noop, removeExtra: noop }, field, clock);
    for (const stand of model.standsAt) {
      const t = stand.t, run = schedule(field, t, clock.now());
      const panel = { screened: true, checking: beltSeconds, arrival: true, reclaim: true };
      const g = stand.security.geometry, pos = g.attributes.position;
      const count = model.root.children.length;
      const rest = pos.array.slice();
      for (const elapsed of [.4, 1.1, 2.3, beltSeconds, 1.2, .5, 0]) stand.moveCheckpoint(elapsed);
      assert.deepEqual(pos.array, rest, 'a reversed scan restores both doors and trays exactly');
      stand.status(run, panel);
      assert.equal(g.drawRange.count, Infinity);
      const revision = pos.version;
      // The last face belongs to the white tag on the orange bag.
      const vertex = pos.count - 1;
      const [x, z] = local(t, model.root.position.x + pos.getX(vertex), model.root.position.z + pos.getZ(vertex));
      assert.ok(Math.abs(x - t.door - 2.66) < .1 && Math.abs(z - claimLine) < .35, field.code);
      for (let i = 0; i < 90; i++) stand.status(run, panel);
      panel.reclaim = false;
      stand.status(run, panel);
      assert.ok(g.drawRange.count > 0 && g.drawRange.count < g.index.count);
      assert.equal(g.drawRange.count % 6, 0);
      const tray = g.index.getX(g.drawRange.count - 1);
      assert.ok(pos.getY(tray) < 1.04 && pos.getY(tray) > .9, 'tray remains visible');
      assert.equal(pos.version, revision, 'waiting and collection do not upload vertices');
      assert.equal(model.root.children.length, count);
      panel.arrival = false;
      stand.status(run, panel);
      assert.equal(g.drawRange.count, Infinity);
      const [, outbound] = local(t, model.root.position.x + pos.getX(vertex), model.root.position.z + pos.getZ(vertex));
      assert.ok(Math.abs(z - outbound - 4.84) < .001, 'outbound baggage moves through the scanner');
      checked++;
    }
    model.dispose();
  }
} finally { globalThis.document = saved; }
assert.equal(checked, 14);
console.log('Airport tray pickup and scanner reset passed at all 14 regional terminal entries');
