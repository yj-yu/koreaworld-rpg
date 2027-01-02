// Seoul Battleship Park: hours and fares, the triangles of the one mesh, the ships in the water and over the ground of the game, and a walk from the
// bank over the gangway to the quarterdeck, up the stair and along the upper deck to the bow; no way on board without a ticket.
// Run: node tests/sights-seoulham.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import * as M from '../public/sights/seoulham-ships.js';
import { create, closedOn, hours, openAt, fare } from '../public/sights/seoulham.js';

const { ground: H, wet } = hanGround(new URL('..', import.meta.url).pathname), spot = ({ at: [x, z], way: [fx, fz] }, a, b) => [x + a * fz + b * fx, z - a * fx + b * fz];
{ // rules
  assert.ok(closedOn(1, 5, 4) && closedOn(4, 1, 1) && !closedOn(2, 5, 5)); assert.deepEqual(hours(0, 12), [10, 18]); assert.deepEqual(hours(0, 6), [10, 20]); assert.deepEqual(hours(3, 10), [10, 19]);
  assert.ok(openAt(10, 2, 7, 1) && !openAt(9.9, 2, 7, 1) && !openAt(19, 2, 7, 1) && openAt(19, 6, 7, 1) && !openAt(12, 1, 7, 1)); assert.deepEqual([5, 6, 12, 13, 18, 19, null].map(fare), [0, 1000, 1000, 2000, 2000, 3000, 3000]);
}
// the frigate floats off the bank and is as long as the real one, the other two stand on land
for (const z of [-50, -25, 0, 25, 44]) { const [x, y] = spot(M.FRIGATE, 0, z); assert.ok(wet(x, y) && H(x, y) < M.WATER - .5, `water under the frigate at ${z}: ${H(x, y)}`); }
for (const z of [-18, 0, 18]) assert.ok(!wet(...spot(M.BOAT, 0, z)), 'the patrol boat stands on land'); assert.ok(!wet(...M.HOME) && !wet(...spot(M.FRIGATE, M.QUAY[1], M.QUAY[0])), 'the gangway ends on land');

// the game round it
const scene = new THREE.Scene(), solids = createSolids(), said = [], store = {}; let won = 5000, paid = 0;
const pos = new THREE.Vector3(...spot(M.FRIGATE, M.QUAY[1] + .8, M.QUAY[0]).flatMap((v, i) => i ? [0, v] : [v]));
const citizen = { age: 30, uuid: 'A' };
const game = globalThis.__game = {
  streamer: { collider: { solids } }, st: { pos, mode: 'walk' },
  heightAt: H, env: { tod: 'day' }, npc: { life: { n: citizen } },
};
let awards = 0;
const ctx = { THREE, scene, G: () => game, P: pos, foot: true, hour: 12,
  tr: (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o?.[k]), say(s, o) { said.push(this.tr(s, o)); }, cue() {}, keep() {},
  xp(n) { awards += n; }, save: () => store,
  async pay(n, _, __, valid) {
    await Promise.resolve(); // the shared wallet loads before it checks the offer
    if (!valid() || won < n) return false;
    won -= n; paid += n; return true;
  },
};
const real = Date.now; Date.now = () => Date.parse('2026-12-27T12:00:00+09:00'); // a Sunday
const s = create(ctx), mesh = scene.children[0], tris = mesh.geometry.drawRange.count / 3, size = new THREE.Box3().setFromObject(mesh);
assert.equal(scene.children.length, 1, 'one draw'); { mesh.onBeforeShadow(); const R = mesh.geometry.drawRange, n = R.count / 3; assert.ok(R.start === 0 && n > 3000 && n < 6000, `${n} triangles in the shadow map`); mesh.onAfterShadow(); assert.equal(R.count / 3, tris); } // rails cast no shadow and are not drawn from afar
  assert.ok(tris < 18000, `${tris} triangles`); for (const v of mesh.geometry.attributes.position.array) assert.ok(Number.isFinite(v)); assert.ok(size.max.y > M.WATER + 24 && size.max.y < M.WATER + 29);
const hull = [M.deckAt(49), M.deckAt(0), M.deckAt(-50)]; assert.ok(hull[0] > hull[1] && hull[1] > hull[2] && hull[2] > 3);
// walk in steps of 0.1 m; answers where it ended
const walk = pts => {
  const p = { x: pts[0][0], y: 0, z: pts[0][1] }, floor = y => Math.max(H(p.x, p.z), solids.top(p.x, p.z, y + .45)); p.y = floor(H(p.x, p.z) + .3);
  for (const [x, z] of pts.slice(1)) { const l = Math.hypot(x - p.x, z - p.z), ux = (x - p.x) / l, uz = (z - p.z) / l; for (let k = 0; k < l / .1; k++) { p.x += ux * .1; p.z += uz * .1; const y = p.y; solids.push(p, .3, y + .45, y, {}); const f = floor(p.y); if (f < p.y - .6) return p; p.y = f; } } return p;
};
const F = (a, b) => spot(M.FRIGATE, a, b), way = [F(M.QUAY[1] + 2, M.QUAY[0]), F(3, M.QUAY[0]), F(-4.2, -36), F(-4.2, -25.8)], top = [...way, F(-3.3, -25.4), F(-3.3, 16.6), F(-3.2, 24)];
let q = walk(way); assert.ok(Math.hypot(q.x - way[0][0], q.z - way[0][1]) < 4, 'the way is shut without a ticket');
// Travel through the phone. The old pin landed 58 m from a 4.5 m entrance.
const [title, , [pin]] = THINGS.flatMap(([, rows]) => rows).find(([name]) => name === '서울함 갑판 관람');
game.scene = scene;
game.ensureSearch = async () => ({ visit([,,, x, z]) { pos.set(x, 0, z); } });
assert.ok(await goThing(game, title, pin));
const list = []; s.near(pos.x, pos.z, list);
const gap = Math.hypot(pos.x - way[0][0], pos.z - way[0][1]);
assert.equal(list.length, 1, `phone to gangway: ${gap.toFixed(2)} m`);
assert.ok(!wet(pos.x, pos.z) && gap < .25, 'begin the tested walk on land');
let trip = game.st.activityTrip;
const earlier = trip.select([]);
assert.match(earlier.label, /준비/);
assert.equal(paid, 0);
scene.userData.sights = { destination: id => id === 'seoulham' ? s.destination() : null };
assert.equal(trip.select([{ kind: 'ride', d: 0, r: 4 }, ...list]), list[0]);
assert.match(list[0].label, /3,000/);
// A visitor arriving just before opening presses the information prompt
// just after ten. It is not a purchase, even if the gate has since changed.
ctx.hour = 9.999; s.poll(pos);
const closed = []; s.near(pos.x, pos.z, closed);
const info = { ...trip.select(closed) }; // sights snapshot each offer
assert.match(info.label, /안내/);
ctx.hour = 10.001;
await info.run(info);
assert.equal(paid, 0); assert.equal(awards, 0); assert.ok(!store.day);
assert.match(said.pop(), /다시 누르면 3,000원이 결제/, 'quote the price, then wait for a new tap');
s.poll(pos); list.length = 0; s.near(pos.x, pos.z, list);
const offer = { ...trip.select(list) };
assert.match(offer.label, /3,000/);
citizen.age = 15;
await offer.run(offer);
assert.match(said.pop(), /2,000/, 'a different fare needs a new decision');
assert.equal(paid, 0); assert.equal(awards, 0); assert.ok(!store.day);
citizen.age = 5;
await offer.run(offer);
assert.match(said.pop(), /다시 누르면 무료/, 'do not ask for a payment for free admission');
assert.equal(paid, 0); assert.equal(awards, 0); assert.ok(!store.day);
citizen.age = 30;
await info.run(info);
assert.equal(paid, 0); assert.match(said.pop(), /3,000/, 'the old information offer is still informational');
const before = pos.clone();
for (const cancel of [
  () => { citizen.uuid = 'B'; }, () => { pos.x += 50; }, () => { ctx.hour = 18; },
  () => { ctx.foot = false; }, () => { game.st.tpFrom = {}; }, () => { citizen.age = 15; },
]) {
  const pending = list[0].run();
  cancel(); await pending;
  assert.equal(paid, 0, String(cancel)); assert.equal(awards, 0); assert.ok(!store.day);
  citizen.uuid = 'A'; citizen.age = 30; pos.copy(before); ctx.foot = true; ctx.hour = 12;
}
assert.ok(await goThing(game, title, pin));
trip = game.st.activityTrip;
won = 9200;
await Promise.all([list[0].run(), list[0].run()]);
assert.equal(paid, 3000); assert.equal(won, 6200); assert.equal(awards, 20);
assert.equal(said.length, 1, 'one receipt');
list.length = 0; s.near(pos.x, pos.z, list); assert.equal(list.length, 0, 'a ticket is bought once');
assert.ok(!trip.select([])); assert.ok(trip.waypoint, 'walk to the quarterdeck after paying');
const landing = trip.waypoint;
assert.ok(Math.hypot(landing.x - way[1][0], landing.z - way[1][1]) < .25);
const start = pos.clone(); pos.set(landing.x, 0, landing.z);
assert.ok(!trip.select([])); assert.ok(!game.st.activityTrip, 'do not lead visitors back to the gangway');
pos.copy(start);
q = walk(way.slice(0, 2)); assert.ok(Math.abs(q.y - M.WATER - M.deckAt(-42)) < .15, `on the quarterdeck: ${q.y - M.WATER}`);
q = walk(way); assert.ok(Math.abs(q.y - M.WATER - M.UPPER) < .1, `up the stair: ${q.y - M.WATER}`);
// closes at six: the rope is back for whoever comes later, nobody is pushed off
ctx.hour = 18.2; s.poll(pos); q = walk(way); assert.ok(q.y < M.WATER + 2, 'closed in the evening'); s.near(pos.x, pos.z, list); await list[0].run(); assert.match(said.at(-1), /시까지/); assert.equal(paid, 3000);
s.dispose(); assert.equal(scene.children.length, 0); assert.equal(solids.list.length, 0); Date.now = real;
// every line the visitor reads has its English
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')), src = fs.readFileSync(new URL('../public/sights/seoulham.js', import.meta.url), 'utf8');
for (const [, t] of src.matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)) assert.ok(en[t], t);
console.log(`seoulham ok: ${tris} triangles, ${size.max.y.toFixed(1)} m high`);
