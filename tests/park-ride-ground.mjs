// Run with the project's actual regional terrain cache and worker adapters, offline.
// Load the park helper first so its fallback does not use the chunk worker adapter.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createGyeongju } from '../public/rides/regional/gyeongju.js';
import { draken } from '../public/rides/regional/draken.js';
import { SIT } from '../public/rides/passengers.js';
import { STAY } from '../public/rides/cycle.js';
import { spin, add } from '../public/rides/everland/turns.js';
import { createSeoulLand } from '../public/rides/regional/seoulland.js';
import { updateParkRide } from '../src/landmarks/park-motion.js';
import { approachHeight } from '../src/landmarks/ground-reference.js';

const { THREE, S, D, manifest, overviewBuf, createZeroHitch, getJ } = await import('../scripts/stream-test-world.mjs');
D.setSeoulDistrictBoundaries(await getJ('data/seoul-district-boundaries.json'));
const fetchLocal = globalThis.fetch;
globalThis.fetch = (url, opts) => /^https?:/.test(url) ? Promise.resolve(new Response(null, { status: 404 })) : fetchLocal(url, opts);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16/9, 1, 30000);
globalThis.location.search = '?pool=0';
const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
stream.setQuality('low');
await stream.enableKorea();
// Match the seat controller while following all 182 seats through one run each.
// Check the seat centre and estimated foot and head positions against the terrain grid.
function verifySeats(target, schedules) {
  const saved = Date.now, game = globalThis.__game, hour = game.clockH;
  const point = new THREE.Vector3();
  let seconds = 0;
  try {
    Date.now = () => seconds * 1000;
    game.clockH = 12;
    for (const [i, [kind, duration, count, stay = STAY]] of schedules.entries()) {
      let low = Infinity;
      assert.equal(target.gates[i].kind, kind);
      for (let k = 0; k < duration * 10; k++) {
        seconds = 4 * (duration + stay) - i * 37 + stay + k / 10;
        assert.ok(Math.abs(target.now(kind).t - k / 10) < .001);
        target.pose(kind);
        for (let n = 0; n < count; n++) {
          const { p, q } = target.seat(kind, n);
          for (const [up, fwd] of [[0,0], [-SIT,.27], [.96,0]]) {
            point.set(0, up, fwd).applyQuaternion(q).add(p);
            low = Math.min(low, point.y - stream.terrainHeightAt(point.x, point.z));
          }
        }
      }
      assert.ok(low > 0, kind + ' rider clearance ' + low);
    }
  } finally {
    Date.now = saved;
    game.clockH = hour;
    target.pose();
  }
}

const entries = [], data = await getJ('data/landmarks-meta.json'), world = await getJ('data/world-static.json');
for (const id of ['gyeongju-world', 'gyeongju-carousel', 'seoulland-shot-drop', 'seoulland-carousel']) {
  const meta = data.meta.find(m => m.id === id);
  const src = read('public/' + meta.glb);
  const { scene: root } = await new GLTFLoader().parseAsync(src.buffer.slice(src.byteOffset, src.byteOffset + src.length), '');
  const { lat, lon } = meta.inline ? meta : world.heroLandmarks.find(h => h.id === id);
  const { origin: o } = manifest, x = (lon - o.lon)*o.kx, z = (o.lat - lat)*o.kz;
  root.position.set(x, world.landmarkDemY[id], z);
  root.scale.setScalar(meta.scale ?? 1);
  entries.push({ id, x, z, ride: meta.ride, demSynced: false, nearObj: root, nearGroup: root, carriage: root.getObjectByName('Ride') });
}
const [track, merry, shot, horse] = entries, index = track.nearObj.children[0].geometry.index.array, original = index.slice();
const st = { mode: 'walk', pos: new THREE.Vector3(), camYaw: 0, camPitch: 0, camDist: 5, onGround: true };
globalThis.__game = { st, keys: new Set(), manifest, streamer: stream, heightAt: stream.terrainHeightAt, clockH: 2, landmarks: { entries } };
const park = await createGyeongju({ THREE, scene });
const tick = () => {
  park.update(.6, st.pos, null, true);
  updateParkRide(merry.carriage, merry.ride, 0);
};
const gate = park.gates.find(g => g.kind === draken.kind);
const offer = (target = park, at = gate) => {
  const list = [];
  st.pos.set(at.x, at.y, at.z);
  target.near(at.x, at.z, list);
  return list[0];
};
const sync = e => {
  const y = approachHeight(e, stream.terrainHeightAt, stream.groundReady);
  if (y != null) { e.nearObj.position.y = y; e.demSynced = true; }
};
tick();
assert.ok(park.gates.every(g => !stream.groundReady(g.x, g.z)));
assert.ok(!park.mesh.visible && !offer() && !merry.carriage.parkStep);
assert.equal(stream.collider.extra.length, 0);
assert.deepEqual(index, original);

await stream.ensureInitial(203281.28, 191876.93);
for (const g of park.gates) {
  assert.ok(stream.groundReady(g.x, g.z));
  const { tx, tz } = S.getCachedT(g.x, g.z);
  assert.deepEqual([tx, tz], [203, 191]);
}
// A real cached tile can still hold provisional heights. A buried station must not open.
const diff = Math.abs(track.nearObj.position.y - stream.terrainHeightAt(track.x, track.z));
tick();
if (diff >= .25) {
  assert.ok(park.mesh.visible && !offer());
  assert.deepEqual(index, original);
}
sync(track); sync(merry); tick();
assert.ok(merry.carriage.parkStep && offer());
verifySeats(park, [['tornado',74,24], ['klake',88,30], ['peggy',54,20], ['draken',draken.T,24]]);
// Compare the train's leading row with the actual cached terrain at ten frames per second.
let clearance = Infinity;
for (let k = 0; k < draken.T * 10; k++) {
  const frame = draken.pose({ on: true, t: k / 10 });
  for (const seat of draken.seats.slice(0, 8)) {
    const f = frame[seat.part];
    for (const dh of [-.96,.96]) {
      const [dx,dy,dz] = add(f.p, spin(f.q, [seat.p[0], seat.p[1] + dh, seat.p[2]]));
      clearance = Math.min(clearance, track.nearObj.position.y + dy - stream.terrainHeightAt(track.x + dx, track.z + dz));
    }
  }
}
assert.ok(clearance > 0);
assert.equal(stream.collider.extra.length, 2);
assert.equal(index[38041], 25360);
// Admission needs a real balance even after hours. Supplying the wallet
// after a failed attempt must still let the same visitor buy one day pass.
await offer().run();
assert.ok(!st.seat && !st.airView);
let won = 300000, charges = 0;
const wallet = { stats: () => ({ won }), addWon(n) { assert.ok(n < 0 && won + n >= 0); won += n; charges++; return true; } };
globalThis.__game.ensureQuests = async () => wallet;
await offer().run();
assert.ok(st.seat);
assert.equal(charges, 1);
const ref = st.pos.clone();
// Mimic a changed grid without modifying or cloning any of the streamer's terrain buffers.
const height = stream.terrainHeightAt;
stream.terrainHeightAt = (x,z) => height(x,z) + 4;
tick();
assert.ok(!track.demSynced && !st.seat && !st.airView);
assert.ok(Math.abs(st.pos.y - height(gate.x,gate.z) - 4) < .01);
assert.ok(!offer());
assert.deepEqual(index, original);
sync(track); sync(merry); tick();
await offer().run();
assert.ok(st.seat && Math.abs(st.pos.y - ref.y - 4) < .02);
assert.equal(charges, 1, 'resyncing the terrain must not charge for another pass');
const cached = stream.groundReady;
stream.groundReady = () => false;
tick();
assert.ok(!st.seat && !park.mesh.visible && !offer() && !merry.carriage.parkStep);
assert.equal(stream.collider.extra.length, 0);
assert.deepEqual(index, original);
stream.groundReady = cached;
tick();
assert.ok(park.mesh.visible && offer());
park.dispose();
assert.deepEqual(index, original);
stream.terrainHeightAt = height;
const seoul = await createSeoulLand({ THREE, scene });
const step = () => {
  seoul.update(.6, st.pos, null, true);
  for (const e of [horse, shot]) updateParkRide(e.carriage, e.ride, 0);
};
step();
assert.ok(!seoul.mesh.visible && seoul.gates.every(g => !offer(seoul, g)));
await stream.ensureInitial(3670.68, 14656.5);
for (const g of seoul.gates) {
  assert.ok(stream.groundReady(g.x, g.z));
  const { tx, tz } = S.getCachedT(g.x, g.z);
  assert.deepEqual([tx, tz], [3, 14]);
}
sync(shot); sync(horse); step();
assert.ok(seoul.mesh.visible);
verifySeats(seoul, [['top',84,40], ['shot',36,24,34], ['carousel',51,20]]);
for (const g of seoul.gates) {
  await offer(seoul, g).run();
  assert.equal(seoul.player.ride.kind, g.kind);
  assert.ok(st.pos.y > height(st.pos.x, st.pos.z));
  seoul.player.leave();
}
assert.equal(charges, 2, 'all three Seoul Land rides share the second park pass');
const [top, drop] = seoul.gates;
stream.groundReady = (x, z) => x < drop.x - 10 || x > drop.x + 10;
step();
assert.ok(!offer(seoul, drop) && !shot.carriage.parkStep && offer(seoul, top));
stream.groundReady = cached;
step();
assert.ok(offer(seoul, drop));
seoul.dispose();
assert.ok(!shot.carriage.parkStep && !horse.carriage.parkStep);
console.log('Gyeongju 203,191 and Seoul Land 3,14: provisional, cached, adjusted, evicted and restored.',
  'Draken initial mismatch', diff.toFixed(1), 'm, clearance', clearance.toFixed(2), 'm');
process.exit(0);
