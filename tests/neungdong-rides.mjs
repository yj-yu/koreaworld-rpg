// Exercise a visit on the actual Seoul terrain, collision tile, timetable and wallet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { nearWorld } from '../scripts/lib/near-world.mjs';
import { decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri, pointInPoly } from '../src/streamer.js';
import { rides, booth } from '../public/rides/neungdong/plan.js';
import { createNeungdong, fare } from '../public/rides/neungdong/park.js';
import { THINGS } from '../public/ui/things-to-do.js';
import { spin, add } from '../public/rides/everland/turns.js';

const en = JSON.parse(readFileSync('public/i18n/en.json'));
const world = await nearWorld(),
  tile = await world.around(9335, 1666, 130);
const b = readFileSync('public/chunks/height_9_1.bin');
const t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), 1);
const heightAt = (x, z) => sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
assert.deepEqual([2, 3, 12, 13, 18, 19, 60].map(fare), [0, 26000, 26000, 27000, 27000, 30000, 30000]);
assert.equal(new Set(rides.map((r) => r.kind)).size, 17);
const st = { pos: new THREE.Vector3(), mode: 'walk', camDist: 4, camYaw: 0, camPitch: 0, onGround: true };
let ready = false,
  seconds = 0,
  won = 90000,
  fun = 0;
const wallet = async () => ({
  stats: () => ({ won }),
  addWon: (n) => {
    won += n;
  },
});
const game = (globalThis.__game = {
  st,
  keys: new Set(),
  manifest: world.manifest,
  clockH: 12,
  heightAt,
  ensureQuests: wallet,
  streamer: { terrainHeightAt: heightAt, groundReady: () => ready, collider: world.coll },
});
const scene = new THREE.Scene(),
  ctx = { scene, THREE, signal: new AbortController().signal };
globalThis.dispatchEvent = (e) => {
  if (e.detail?.fx === 'fun') fun++;
};
Date.now = () => seconds * 1000;
const p = await createNeungdong(ctx);
const move = ([x, z]) => st.pos.set(x, heightAt(x, z), z);
const near = () => {
  const out = [];
  p.near(st.pos.x, st.pos.z, out);
  return out;
};
const step = () => p.update(0.6, st.pos, null, true);
move(booth);
step();
assert.equal(near().length, 0);
assert(!p.mesh.visible);
ready = true;
step();
await new Promise((resolve) => setImmediate(resolve));
step();
assert.equal(scene.children.length, 2);
assert.equal(near().length, 1);
assert.ok(world.coll.extra.length > rides.length);
const obstacles = tile.flatMap((c) => c.coll).concat(world.coll.extra);
function free(x, z, label) {
  for (const s of obstacles)
    if (x > s.x0 - 0.32 && x < s.x1 + 0.32 && z > s.z0 - 0.32 && z < s.z1 + 0.32)
      for (const [dx, dz] of [
        [0, 0],
        [0.32, 0],
        [-0.32, 0],
        [0, 0.32],
        [0, -0.32],
      ])
        assert(!pointInPoly(x + dx, z + dz, s.pts), label + ' blocked at ' + x + ',' + z);
}
for (const [, items] of THINGS)
  for (const [name, , places] of items)
    if (name === '서울어린이대공원 놀이동산') {
      assert.equal(places.length, 4);
      const o = world.manifest.origin;
      for (const [label, lat, lon, id] of places) {
        assert.equal(id, 'rides');
        assert(en[label], label);
        const x = (lon - o.lon) * o.kx,
          z = (o.lat - lat) * o.kz;
        free(x, z, label);
        move([x, z]);
        assert.equal(near().length, 1, label);
      }
    }
move(booth);
game.npc = { life: { n: { uuid: 'first' } } };
const earlier = near()[0];
game.npc.life.n.uuid = 'second';
await earlier.run();
assert.equal(won, 90000, 'a ticket desk offer cannot debit the next visitor');
delete game.npc;
const wait = Promise.withResolvers();
game.ensureQuests = () => wait.promise;
const buying = near()[0].run();
move([9306, 1750]);
wait.resolve(await wallet());
await buying;
assert.equal(won, 90000);
game.ensureQuests = wallet;
move(booth);
const beforeTrip = near()[0];
st.tpFrom = [];
await beforeTrip.run();
assert.equal(won, 90000, 'returning to the same booth invalidates the old offer');
await Promise.all([near()[0].run(), near()[0].run()]);
assert.equal(won, 60000);
for (const [i, r] of rides.entries()) {
  assert(en[r.name], r.name);
  const { x, z } = p.gates[i];
  free(x, z, r.kind);
  move([x, z]);
  for (const [a, c] of [
    [-2.56, 5],
    [-2.56, 3.5],
    [2.56, 3.5],
    [2.56, 1.2],
    [0, 1.2],
  ])
    free(...r.front(a, c), r.kind);
  const a = r.pose({ t: 0 }),
    b = r.pose({ t: r.T });
  for (const seat of r.seats) {
    const at = (part) => new THREE.Vector3(...add(part.p, spin(part.q, seat.p)));
    assert(at(a[seat.part]).distanceTo(at(b[seat.part])) < 0.01, r.kind + ' does not close');
  }
  for (let j = 0; j <= 80; j++)
    for (const { q, p } of Object.values(r.pose({ t: (j * r.T) / 80 }))) {
      assert(Math.abs(Math.hypot(...q) - 1) < 1e-6 && p.every(Number.isFinite), r.kind);
    }
  const s = p.now(r.kind);
  if (s.on) seconds += s.left + 0.1;
  const gate = near()[0];
  assert(gate?.label.includes(r.name), r.kind);
  const from = st.pos.clone();
  await gate.run();
  assert.equal(p.player.ride.kind, r.kind);
  const start = seconds + p.now(r.kind).left;
  seconds = start + r.T * 0.28;
  assert(st.seat());
  const during = st.pos.clone();
  seconds = start + r.T * 0.41;
  assert(st.seat());
  assert(during.distanceTo(st.pos) > 0.03, r.kind + ' stationary');
  st.airView.next();
  assert(!st.airView.inside);
  seconds = start + r.T + 0.1;
  assert(!st.seat());
  assert.equal(st.airView, null);
  assert(from.distanceTo(st.pos) < 0.001, r.kind + ' landing');
}
assert.equal(won, 60000);
assert.equal(fun, 17);
move(booth);
seconds = 15 * 3600 - 0.05; // 23:59:59.950 KST on the ticket date
const status = near()[0];
assert.equal(status.label, '오늘 이용권 확인');
seconds += 0.1;
await status.run();
assert.equal(won, 60000, 'checking a pass does not purchase the next day');
assert(!p.ticket.has());
assert(near()[0].label.includes('30,000'), 'a new purchase must show its price');
const fresh = near()[0];
await Promise.all([fresh.run(), fresh.run()]);
assert.equal(won, 30000, 'confirming the new price pays once for the next day');
assert(p.ticket.has());
let bytes = 0,
  tris = 0;
for (const mesh of scene.children) {
  const { index, attributes } = mesh.geometry;
  bytes += index.array.byteLength;
  for (const v of Object.values(attributes)) bytes += v.array.byteLength;
  tris += index.count / 3;
}
console.log('17 rides, fares, landings, entrances and EN labels OK', { tris, bytes });
p.dispose();
assert(!scene.children.length && !world.coll.extra.length);
const again = await createNeungdong(ctx);
again.update(0.6, st.pos, null, true);
assert(again.ticket.has());
again.dispose();
await new Promise((resolve) => setImmediate(resolve));
assert(!scene.children.length && !world.coll.extra.length);
