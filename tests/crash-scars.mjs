// What a crash leaves besides dents: pieces of glass and lamps on the road, and the scratches, turned bars and broken lamp of a scooter that fell.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { addFall } from '../public/app-ext/scooter-scars.js';
import { findWheels } from '../public/app-ext/fleet-wheels.js';

// Glass captures Math.random at import. Replay the same scatter for the
// single-window sample without changing the fleet's other sources of randomness.
const originalRandom = Math.random;
let seed = 42;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { CAP, FAR, createGlassBits } = await import('../public/app-ext/glass-bits.js').finally(() => {
  Math.random = originalRandom;
});

const dir = new URL('../public/', import.meta.url), read = p => fs.readFileSync(new URL(p, dir));
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = { baseURI: dir.href, getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const specs = setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
const FX = 300000, FZ = -200000, GROUND = 12; // far from the origin, where a 32 bit number cannot hold a centimetre
function game(id) {
  const st = { mode: 'drive', pos: new T.Vector3(FX, GROUND, FZ), yaw: 0, car: { pos: new T.Vector3(FX, GROUND, FZ), yaw: 0 } }, scene = new T.Scene(), vel = new T.Vector3();
  const fleet = createFleetManager({ scene, st, coll: { push: () => null }, heightAt: () => GROUND, clampWorld() {}, onModeChange() {} });
  fleet.selectVehicle(id, true);
  const run = (n = 1) => { for (let i = 0; i < n; i++) fleet.update(1 / 60, new Set(), vel); }; run(3);
  return { st, c: st.car, fleet, scene, run, body: () => fleet.root.getObjectByName('body').geometry, bits: () => scene.getObjectByName('glass-bits') };
}
const pieces = m => { // middle of every piece, in the world
  const p = m.geometry.attributes.position.array, out = [];
  for (let i = 0; i < CAP; i++) { const o = i * 36, v = [0, 0, 0]; for (let k = 0; k < 12; k++) for (let e = 0; e < 3; e++) v[e] += p[o + k * 3 + e] / 12; if (v.some(Boolean)) out.push([v[0] + m.position.x, v[1] + m.position.y, v[2] + m.position.z]); }
  return out;
};

// 1) A door hit: the pieces fall on that side of the car, lie on the ground, stay there and then cost no more writing
for (const side of [-1, 1]) {
  const { c, run, bits, scene } = game('sedan_c'), W = specs.sedan_c.width / 2;
  c.onHit(2.5, side, 0); run(); assert.ok(!bits(), 'a tap breaks nothing and adds no draw');
  c.hitAt = { x: side * W, z: 0, half: .8 }; c.onHit(9, side, 0); run(300);
  const m = bits(), at = pieces(m); assert.ok(m.visible && at.length > 60 && at.length <= CAP, at.length + ' pieces');
  assert.ok(at.every(p => Math.abs(p[1] - GROUND) < .03), 'all on the ground');
  assert.ok(at.filter(p => side * (p[0] - FX) > W - .15).length > at.length * .85, 'beside the broken window');
  const v = m.geometry.attributes.position.version; run(120); assert.equal(m.geometry.attributes.position.version, v, 'lying pieces are not written again');
  assert.ok(m.frustumCulled && m.geometry.boundingSphere.radius < 12);
  c.onHit(9, side, 0); run(200); assert.equal(pieces(m).length, at.length, 'a broken window does not break again');
  c.pos.x += FAR + 5; run(70); assert.ok(!m.visible, 'left behind');
  let n = 0; scene.traverse(o => { n += o.name === 'glass-bits'; }); assert.equal(n, 1);
}
// 2) Nose first: pieces of the head lamps, nothing piles up past the limit
{
  const { c, run, bits } = game('sedan_c'); c.onHit(15, 0, -1); run(300);
  const at = pieces(bits()); assert.ok(at.length > 20 && at.filter(p => p[2] < FZ - 1.5).length > 20, 'in front of the nose');
  for (let i = 0; i < 9; i++) { c.hp = 100; run(2); c.onHit(15, 0, -1); c.onHit(12, 0, 1); } run(300); assert.ok(pieces(bits()).length <= CAP);
}
// 3) The scooter: a light knock leaves nothing, a fall scratches the side it lies on, turns the bars and leaves the wheels and the box alone
{
  const { c, run, body, fleet } = game('scooter_125'), was = body(), P = was.attributes.position, C = was.attributes.color;
  c.onHit(5, -1, 0); run(); assert.ok(body() === was && !c.dents);
  c.onHit(9, -1, 0); const g = body(), p = g.attributes.position, k = g.attributes.color; assert.ok(g !== was && c.eject, 'thrown off');
  let L = 0, R = 0, bar = 0; const w = findWheels(fleet.model('scooter_125')).wheels, spin = i => w.some(q => i * 3 >= q.i && i * 3 < q.end);
  for (let i = 0; i < P.count; i++) {
    const d = Math.abs(k.getX(i) - C.getX(i)) + Math.abs(k.getY(i) - C.getY(i)), moved = Math.hypot(p.getX(i) - P.getX(i), p.getZ(i) - P.getZ(i));
    if (spin(i)) { assert.ok(d < 1e-6, 'wheels keep their colour'); continue; }
    if (d > .05) P.getX(i) > 0 ? L++ : R++;
    if (P.getY(i) > 1 && Math.abs(P.getX(i)) > .3) bar = Math.max(bar, moved); else if (P.getY(i) < .9) assert.ok(moved < .06, 'the frame stays');
  }
  assert.equal(c.dents[0].tip, 1); assert.ok(L > 30 && R < L * .1, `scratched on the left: ${L}, ${R}`); assert.ok(bar > .02 && bar < .3, 'bars turned ' + bar);
  assert.ok(p.array.every(Number.isFinite) && g.index.count / 3 < was.index.count / 3 + 9000, 'triangles ' + g.index.count / 3);
  c.hp = 100; run(); assert.ok(body() === was, 'whole again');
  const list = []; assert.ok(addFall(list, 1, 9, false) && !addFall(list, 1, 7, false) && addFall(list, 1, 7, true) && addFall(list, -1, 7, false)); assert.equal(list.length, 2);
}
// Simulate a skipped draw, ring wrap, and a new spill after leaving the area.
{
  const layer = createGlassBits(T, new T.Scene(), () => 0);
  function spill(sort, count) {
    const bits = [{ sort, x: 1, y: 1, z: 0, half: .3 }];
    layer.spill([], [{ userData: { bits } }], { x: 0, y: 0, z: 0, h: 0 });
    layer.update(.02);
    assert.equal(layer.live, count);
    const g = layer.mesh.geometry;
    assert.deepEqual(g.drawRange, { start: 0, count: count * 12 });
    for (const a of Object.values(g.attributes)) {
      assert.deepEqual(a.updateRanges, [{ start: 0, count: count * 36 }]);
    }
  }
  for (let n = 1; n <= 8; n++) spill(1, Math.min(CAP, n * 80));
  layer.clear();
  assert.equal(layer.mesh.geometry.drawRange.count, 0);
  spill(4, 20);
  layer.dispose();
}

console.log('[PASS] crash scars: glass and lamp pieces stay on the road, fallen scooters are scratched');
