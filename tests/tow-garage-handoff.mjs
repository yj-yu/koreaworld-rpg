// Run the actual duty generator from an offered job through winching.
// Only replace the renderer, driver animation and interactive card.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { setImmediate as flush } from 'node:timers/promises';
import * as THREE from 'three';
import { mkEdge } from '../src/traffic/road-graph.js';
import { pack } from '../scripts/regional-services/tow-garages.mjs';

const mocks = {
  'emergency-crew.js': `export function createCrew() {
    return { add: () => ({ go(){}, remove(){} }), frame(){}, dispose(){} };
  }`,
  'tow-kit.js': `export { BAR, TOP, REEL } from '${new URL('../public/traffic-ext/tow-kit.js', import.meta.url)}';
    export const openTruck = THREE => ({ o: new THREE.Object3D(), step(){}, set(){}, lock(){}, unlock(){}, dispose(){} });
    export const openWreck = () => ({ o: {}, light(v){ this.signal = v; }, pose(){}, dispose(){} });
    export const createProps = () => ({ at(){}, step(){}, cable(){}, dispose(){} });`,
  'carried.js': `export const card = { show: o => o.onPress(), hide(){} };`,
};
const hooks = registerHooks({
  resolve(specifier, ctx, next) {
    const mock = mocks[specifier.split('/').at(-1)];
    if (ctx.parentURL?.endsWith('/jobs/tow.js') && mock)
      return { url: 'data:text/javascript,' + encodeURIComponent(mock), shortCircuit: true };
    return next(specifier, ctx);
  }
});
const { create } = await import('../public/jobs/tow.js');
hooks.deregister();

async function run(regional, forbidden) {
  const edges = [mkEdge(0, 0, 1, 3, 8, [-45, 0, 80, 0]), mkEdge(1, 1, 2, 3, 8, [80, 0, 590, 0])];
  if (regional) for (const e of edges) e.kr = 1;
  const graph = { edges, nodes: [null, [80, 0, null, [1]]] };
  const ag = { kind: 'sedan', active: true, spawnN: 1, edge: edges[0], lane: 0, wid: 2, len: 4.6, im: {},
    motion: Float64Array.of(45, 0, 0, 0, 0, 0, 0, 1, 0, Math.PI / 2) };
  const st = { mode: 'walk', pos: new THREE.Vector3(140, 0, 0), yaw: 0,
    car: { speed: 0, yaw: -Math.PI / 2, pos: new THREE.Vector3(6.6, 0, 0) } };
  let checks = 0, requests = 0, loss;
  const c = { THREE, scene: new THREE.Scene(), st, agents: [ag, { kind: 'tow', slot: 0, im: { sigA: {} } }],
    surf: () => 0, veil(){}, laneCount: () => 1, banned(a, b) {
      checks++;
      assert.equal(a, edges[0]); assert.equal(b, edges[1]);
      return forbidden;
    } };
  globalThis.__game = { fleet: { currentId: 'truck_1t', root: new THREE.Group() }, traffic: { graph },
    fuelStations: { nearest: () => ({ x: 800, z: 0, d: 800 }) } };
  globalThis.fetch = async () => {
    requests++;
    assert.ok(ag.respawn, 'load only once hooked');
    return new Response(pack([{ x: 420, z: 0 }]));
  };
  const role = create(c, { here(){}, show(){}, me: () => st.pos,
    move(x, z) { st.pos.set(x, 0, z); }, lost(reason) { loss = reason; } });
  const job = role.offer({ x: 0, z: 0, roll: () => 0 });
  assert.equal(job.kind, 'tow');
  role.begin(job);
  st.pos.copy(st.car.pos);
  for (let i = 0; i < 240 && role.job && !role.job.haul; i++) {
    role.frame(.1, i * .1);
    if (ag.respawn) ag.edge = edges[1]; // traffic has recycled the agent
    await flush();
  }
  assert.equal(loss, undefined);
  assert.ok(role.job?.haul);
  assert.ok(role.job.body.signal < 4, 'no parked snow layer on winch pickup');
  assert.equal(role.job.x, regional && !forbidden ? 420 : 800);
  assert.equal(role.job.z, 0);
  assert.equal(role.job.garages, null);
  assert.equal(requests, +regional);
  assert.equal(checks, +regional);
  const { w, F, N, out } = role.job;
  const before = w.x;
  st.mode = 'drive';
  st.car.pos.x += 4;
  role.frame(.1, 25);
  assert.ok(Math.abs(w.x - before - 4) < .001 && N.x > F.x);
  for (let i = 1; i <= 15; i++) {
    st.car.yaw += .04;
    st.car.pos.x -= Math.sin(st.car.yaw) * .5;
    st.car.pos.z -= Math.cos(st.car.yaw) * .5;
    role.frame(.1, 25 + i / 10);
    const [x, z] = role.place(0, -3.8 - out);
    assert.ok(Math.hypot(x - N.x, z - N.z) < .001, 'axle stays on rear crossbar through a bend');
    assert.ok(Math.abs(Math.hypot(x - F.x, z - F.z) - w.base) < .001);
  }
  role.stop();
}

const { fetch, __game } = globalThis;
try {
  await run(true, false);
  await run(true, true);
  await run(false, false);
} finally {
  Object.assign(globalThis, { fetch, __game });
}
console.log('Tow role dispatch, pickup, agent reuse, winch, banned turn and Seoul fallback verified.');
