// Stay in place while the saved Korean date changes. Exercise the live
// visitor registry, including disposal of old prompts, meshes and solids.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { game, landmark } from './visit-west-kit.mjs';
import { createVisit } from '../public/visit/index.js';
import { PLACES } from '../public/visit/places.js';
import { setGameDay } from '../public/lib/game-day.js';
import { HOUSES, HANDFULS } from '../public/visit/west/nagan/rules.js';
import { PRICE, CUTS, GUARDS } from '../public/visit/west/gongsan/rules.js';

const now = Date.now, timer = performance.now;
const sites = PLACES.slice();
const date = value => setGameDay(value, true);
async function visit(id, g) {
  const site = sites.find(p => p.id === id);
  PLACES.splice(0, PLACES.length, site);
  const scene = new THREE.Scene(), api = createVisit({ THREE }, scene);
  const pos = g.st.pos;
  pos.set(site.x, 30, site.z);
  const tick = (dt = 1) => scene.userData.nearby.step(dt, pos);
  async function ready() {
    tick();
    for (let i = 0; i < 200 && !api.get(id)?.mesh; i++) {
      await new Promise(resolve => setTimeout(resolve, 5));
      tick(.1);
    }
    assert(api.get(id)?.mesh, id);
    return api.get(id);
  }
  async function press(word) {
    const out = [];
    api.get(id).near(pos.x, pos.z, out);
    const choice = out.find(o => o.label.includes(word));
    assert(choice, word);
    await choice.run();
  }
  function close() {
    api.dispose();
    assert.equal(g.streamer.collider.extra.length, 0);
    assert(!scene.children.some(o => o.isMesh));
  }
  return { ready, tick, press, close, pos };
}

try {
  Date.now = () => Date.parse('2026-05-09T11:00:00+09:00');
  const gate = landmark('gongju-gongsanseong-geumseoru', 30);
  const g = game({ ground: () => 30, hour: 11.2, landmarks: [gate] });
  const v = await visit('gongsan', g);
  const spring = await v.ready();
  assert.equal(spring.people.list.length, GUARDS);
  date('2026-11-01'); // last Sunday of the ceremony season
  assert.equal(await v.ready(), spring);
  date('2026-11-02');
  const cart = await v.ready();
  assert.equal(spring.destination(), null);
  assert.match(cart.destination().label, /직접 굽기/);
  assert(cart.c.winter);
  assert(spring.c.K.signal.aborted);
  const buyer = cart.c.spots.buyer;
  v.pos.set(buyer.x, 30, buyer.z);
  const won = g.purse.won;
  await v.press('직접 굽기');
  assert.match(cart.destination().label, /칼집/);
  date('2027-05-08');
  assert.equal(await v.ready(), cart);
  for (let i = 0; i < CUTS; i++) await v.press('칼집');
  for (let i = 0; i < 400 && !cart.needsRefresh(); i++) v.tick(.1);
  assert.equal(g.purse.won, won - PRICE);
  assert.equal(globalThis.__god.s.visit.gongsan.roasts, 1);
  const guards = await v.ready();
  assert.equal(guards.people.list.length, GUARDS);
  assert(cart.c.K.signal.aborted);
  v.close();

  const village = game({ ground: () => 40, hour: 13 });
  village.streamer.collider.byChunk = new Map([['63,590', HOUSES.map(P => {
    const X = P.map(p => p[0]), Z = P.map(p => p[1]);
    return { k: 2, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: 43, pts: P.flat() };
  })]]);
  date('2027-12-31');
  const w = await visit('nagan', village);
  const roof = await w.ready();
  assert.equal(roof.people.list.length, 5);
  const [x, z] = roof.c.spots.mat;
  assert.deepEqual([roof.destination().x, roof.destination().z], [x, z]);
  w.pos.set(x, 40, z);
  let t = 1000;
  performance.now = () => t;
  await w.press('엮어 보기');
  date('2028-01-01');
  assert.equal(await w.ready(), roof);
  for (let i = 1; i < HANDFULS; i++) { t += 700; await w.press('한 줌'); }
  assert.equal(await w.ready(), roof);
  assert.match(roof.destination().label, /올리기/);
  await w.press('올리기');
  assert.equal(roof.destination(), null);
  assert.equal(await w.ready(), roof);
  for (let i = 0; i < 15; i++) w.tick(.1);
  const ropes = await w.ready();
  assert.equal(globalThis.__god.s.visit.nagan.rows, 1);
  assert.notEqual(ropes.c.roof.x, roof.c.roof.x);
  assert.equal(roof.destination(), null);
  assert.match(ropes.destination().label, /새끼/);
  assert.deepEqual([ropes.destination().x, ropes.destination().z], ropes.c.spots.mat);
  assert.equal(ropes.people.list.length, 1);
  village.online = { hour: 13 };
  assert.notEqual(await w.ready(), ropes);
  assert(ropes.c.K.signal.aborted);
  w.close();
} finally {
  PLACES.splice(0, PLACES.length, ...sites);
  Date.now = now;
  performance.now = timer;
  setGameDay(null, true);
}
console.log('Gongju and Nagan renew seasonal activities without losing work');
