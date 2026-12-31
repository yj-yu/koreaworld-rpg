// Check both street plans as each one is registered. Run from the repository root.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MARKETS } from '../public/markets/list.js';
import { layout } from '../public/markets/port-lane.js';
import { loadTable } from '../public/markets/kit/sheets.js';
import { makeKit } from '../public/visit/kit.js';
import { table } from '../public/markets/mangwon-eat.js';
import { isOpen } from '../public/markets/mangwon-plan.js';
import { cellOf, inPoly, segD } from '../scripts/lib/korea-cells.mjs';

const entries = MARKETS.filter(([id]) => ['market-goraesa', 'market-osulloc'].includes(id));
assert.ok(entries.length);
for (const [id, lat, lon, , load] of entries) {
  const { site } = await load();
  assert.equal(site.id, id);
  assert.ok(Math.hypot((lon - 126.978) * 88237.38 - site.x, (37.5665 - lat) * 110950 - site.z) < .1);
  const buildings = [], roads = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const cell = cellOf(Math.floor(site.x / 500) + i, Math.floor(site.z / 500) + j);
    buildings.push(...cell.b);
    for (const [w, a, k, bridge] of cell.r) if (k <= 5 && !bridge)
      for (let b = 2; b < a.length; b += 2) roads.push([w, a.slice(b - 2, b + 2)]);
  }
  await Promise.all(site.sheets.map(loadTable));
  const ground = (x, z) => 2 + .01 * (x - site.x) + .02 * (z - site.z);
  const day = layout(site, ground, true), night = layout(site, ground, false);
  assert.ok(day.parts.index.length > 0 && day.parts.index.length < 30000);
  assert.ok(night.parts.index.length < 30000);
  assert.notDeepEqual(day.parts.uv, night.parts.uv, id + ' closed shutters');
  assert.equal(day.shops.length, 1);
  assert.equal(new Set(day.shops.map(a => a.q.id)).size, day.shops.length);
  for (const plan of [day, night]) {
    assert.ok(plan.parts.position.every(Number.isFinite));
    for (const { pts } of plan.solids) for (let i = 0; i < pts.length; i += 2) {
      const [x, z] = pts.slice(i, i + 2);
      assert.ok(!roads.some(([w, a]) => segD(x, z, ...a) < w), id + ' road ' + [x,z]);
      assert.ok(!buildings.some(b => inPoly(x,z,b)), id + ' building ' + [x,z]);
    }
  }
  const prev = globalThis.__game, save = globalThis.__god, paid = [];
  const st = { mode: 'walk', pos: new THREE.Vector3() };
  let hour = 13;
  globalThis.__god = { s: {}, sv() {} };
  globalThis.__game = { st, clockH: () => hour, heightAt: ground, surfaceAt: ground,
    ensureQuests: async () => ({ stats: () => ({ won: 50000 }), addWon: n => paid.push(n) }) };
  const kit = makeKit({ THREE, scene: new THREE.Scene(), place: { id } });
  const orders = table(kit, day.shops, () => null);
  try {
    for (const { q, P } of day.shops) {
      const [x,z] = P.at(0,1.9);
      for (const f of [.46,1.9]) assert.ok(!buildings.some(b => inPoly(...P.at(0,f),b)), q.id);
      st.pos.set(x, P.y, z);
      const out = [];
      orders.near(x, z, out, a => isOpen(a, hour, 3));
      assert.equal(out[0].s, q.id);
      const pending = out[0].run();
      hour = 2;
      await pending;
      assert.deepEqual(paid, []);
      hour = 13;
      await out[0].run();
      assert.deepEqual(paid.splice(0), [-(q.bag || q.menu)[1]]);
      if (q.menu) assert.ok(st.seat);
      else assert.ok(kit.kept.bag[q.trade]);
    }
  } finally {
    orders.dispose(); kit.clear();
    globalThis.__game = prev;
    globalThis.__god = save;
  }
  console.log(id, day.parts.index.length / 3, 'triangles', day.shops.length, 'counters');
}
