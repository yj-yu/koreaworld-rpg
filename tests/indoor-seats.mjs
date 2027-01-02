// Seats indoors: the real interaction and what the player is doing (avatar/avatar-motion.js) in their in-game order, with a citizen's skeleton on the chair.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { runInNewContext } from 'node:vm';
import { bufferedDecoder } from '../src/model-module.js';
import * as THREE from 'three';
import { createMotion } from '../public/avatar/avatar-motion.js';
import { personDouble } from './helpers/person-double.mjs';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { createCityInteract, shopEntry } from '../public/interact/city-interact.js';

const ctx = new Proxy({ measureText: () => ({ width: 60 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({
  style: {}, classList: { add() {}, toggle() {}, contains: () => false }, children: [],
  querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, getContext: () => ctx,
});
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL(p, document.baseURI));
globalThis.fetch = async p => new Response(read(p));
const pos = new THREE.Vector3(), person = new THREE.Group(), keys = new Set(), velVec = new THREE.Vector3();
const st = { mode: 'walk', pos, onGround: true, vy: 0, yaw: 0 };
const getPerson = () => person;
const motion = createMotion(), mo = motion.mo, av = { ready: true, sit: height => motion.sit(height) };
const city = await createCityInteract({ st, keys, getPerson, velVec, toXZ: () => [1e6, 1e6], avatar: () => av, npc: () => null, traffic: () => null, toast() {} });

// A cancelled trip leaves the same arrival marker in place. A successful
// outdoor trip replaces it and must not snap back during the next walk tick.
{
  const bench = { kind: 'seat', x: 11, y: 3, z: 2, yaw: .2, seatHeight: .45 };
  st.tpFrom = [9, 7, 123, 'travel'];
  city.run(bench);
  assert.ok(st.seat(1 / 60));
  assert.ok(st.seat(1 / 60));
  assert.deepEqual(pos.toArray(), [11, 3, 2]);
  st.tpFrom = [11, 2, 904, 'search'];
  pos.set(1480, 6, -830);
  assert.equal(st.seat(1 / 60), false);
  assert.deepEqual(pos.toArray(), [1480, 6, -830]);
  assert.equal(st.seat, null);
  city.run({ ...bench, r: 1.75 });
  assert.equal(st.seat, null, 'stale bench action after travel');
  pos.set(11, 3, 2.78);
  city.run({ ...bench, r: 1.75 });
  assert.equal(st.seat(1 / 60), true);
  // Close by nobody jumps onto the bench: the body walks, turns and lowers itself, and gets up before it walks off.
  let last = pos.clone(), sat = 0;
  for (; sat < 240 && pos.distanceTo(new THREE.Vector3(11, 3, 2)) > .001; sat++) { assert.ok(st.seat(1 / 60)); assert.ok(pos.distanceTo(last) < .06); last.copy(pos); }
  assert.ok(sat > 30 && sat < 240, `sat down after ${sat} frames`);
  keys.add('KeyW');
  let up = 0; while (st.seat?.(1 / 60) && up < 120) up++;
  assert.ok(up > 10 && up < 60, `stood up after ${up} frames`);
  keys.delete('KeyW');
  delete st.tpFrom;
  pos.set(0, 0, 0);
  st.yaw = 0;
}

// The top surface under the center of the seat is measured independently of the action.
const J = JSON.parse(read('data/city-interact.json')), seats = {};
const ray = new THREE.Raycaster(undefined, new THREE.Vector3(0, -1, 0));
ray.layers.set(LAYER);
const seated = ['food', 'noodle', 'snack', 'meat', 'chicken', 'pub', 'burger', 'cafe', 'kara', 'pc', 'hair', 'conv', 'bank', 'laundry', 'book', 'hosp'];
for (const sk of new Set([...seated, ...Object.keys(J.rooms)])) {
  const kind = J.rooms[sk], room = buildInterior(THREE, kind, '가게', J.menu[kind], sk, { real: true, low: true });
  // Check every floor plan, including shops with no seats. The flower shop used
  // to put the player's centre only 15 cm from a counter with 30 cm clearance.
  const [x, z] = shopEntry(room);
  assert.ok(z < room.door[1] && room.cast.every(p => Math.hypot(p.x - x, p.z - z) > .6), sk + ' entry');
  for (let i = 0; i <= 6; i++) {
    const u = z - i / 10;
    assert.ok(Math.abs(x) <= room.W / 2 - .35 && Math.abs(u) <= room.D / 2 - .35, sk + ' outside');
    assert.ok(!room.solid.some(([l, f, r, b]) => x > l - .3 && x < r + .3 && u > f - .3 && u < b + .3), sk + ' blocked');
    assert.ok(room.seats.every(([a, b]) => Math.hypot(x - a, u - b) > .6), sk + ' walks through a seat');
  }
  if (!seated.includes(sk)) { room.dispose(); continue; }
  seats[sk] = room.seats;
  assert.ok(room.seats.length > 0, sk);
  room.group.updateMatrixWorld(true);
  for (const [x, z, , h] of room.seats) {
    ray.ray.origin.set(x + .003, .82, z + .002);   // beside the point where the faces of a round seat meet
    const top = ray.intersectObject(room.group)[0]?.point.y;
    assert.ok(h > .3 && Math.abs(top - h) < .001, `${sk} seat at ${x},${z}: mesh ${top}, action ${h}`);
  }
  room.dispose();
}

// The player goes down onto each kind of chair, stays at its height and stands up again when a key is pressed.
const dt = 1 / 60, floor = 37.25, point = new THREE.Vector3(); let poses = 0, worst = 0;
for (const [sex, scale] of [['m', .95], ['m', 1.05], ['f', .94], ['f', 1.04]]) {
  const body = personDouble({ body: sex }, { scale }), c = { gaitMode: 0, st: {} }; body.obj.name = 'seoul-quaternius-avatar'; person.add(body.obj);
  const step = () => { motion.step(dt, st, null, 0, false); c.sit = mo.sitW > .02 && !!mo.seatHeight; c.st.seatHeight = mo.seatHeight; body.step(dt, 0, undefined, c); };
  for (const [x, z, yaw, seatHeight] of [seats.food[0], seats.meat[2], seats.cafe[0]]) {
    city.run({ kind: 'seat', x, z, y: floor, yaw, seatHeight });
    let part = 0; for (let i = 0; i < 240; i++) { assert.ok(st.seat(dt)); step(); city.update(dt); if (mo.sitW > 0 && mo.sitW < 1) part++; }
    assert.ok(part > 3, 'sits down, not all at once');
    assert.deepEqual([mo.sitW, mo.seatHeight], [1, seatHeight]); assert.equal(person.position.y, floor, 'the interaction does not lower the body itself'); assert.equal(person.rotation.y, yaw);
    person.updateMatrixWorld(true);
    // the pelvis joint is some 9 cm above what somebody sits on (people/poser.js)
    const hips = body.obj.getObjectByName('Body').getWorldPosition(point).y - floor - .09, gap = Math.abs(hips - seatHeight); worst = Math.max(worst, gap); assert.ok(gap < .03, `${sex} ${scale}: ${hips.toFixed(3)} on a seat of ${seatHeight}`);
    if (seatHeight <= .47) for (const n of ['FootL', 'FootR']) { const y = body.obj.getObjectByName(n).getWorldPosition(point).y - floor; assert.ok(y > .03 && y < .16, `${sex} ${scale}: ankle at ${y.toFixed(3)}`); }
    keys.add('KeyW'); for (let i = 0; st.seat?.(dt); i++) assert.ok(i < 60, 'stands up within a second'); keys.clear(); for (let i = 0; i < 60; i++) step(); person.updateMatrixWorld(true);
    assert.ok(mo.sitW === 0 && body.obj.getObjectByName('UpperLegL').getWorldPosition(point).y > floor + .7, 'stands after walking'); poses++;
  }
  body.dispose();
}

// A failed first attempt to load the city must not leave both front
// doors missing for the rest of the session.
{
  const { createLife } = await import('../public/life/life.js');
  const calls = [];
  const pos = new THREE.Vector3(), st = { mode: 'walk', pos, onGround: true };
  // Run the actual startup manager. The first request and the later
  // life preload both arrive during the module loader's 1 s cooldown.
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const once = main.slice(main.indexOf('const noop ='), main.indexOf('const mkP ='));
  const city = main.slice(main.indexOf('const ensureInteract ='), main.indexOf('const ensureCj ='));
  const G = { st, teleport: () => calls.push('moved') };
  const original = globalThis.setInterval, timeout = globalThis.setTimeout, timers = [];
  let now = 0, attempts = 0;
  const cityModule = async () => {
    attempts++;
    if (now < 1000) throw Error('city unavailable');
    return { createCityInteract };
  };
  document.querySelector = () => null;
  try {
    globalThis.setInterval = () => 0;
    globalThis.setTimeout = (cb, ms) => timers.push({ cb, ms });
    G.ensureInteract = runInNewContext(once + city + ';ensureInteract', {
      bufferedDecoder, cityModule, setTimeout, R: G, st, keys, scene: null, streamer: { nearestRoad: () => null },
      env: null, getPerson, coll: null, heightAt: null, avatar: av, THREE, camera: null, velVec,
      toLL: null, toast() {}, teleport: G.teleport, toXZ: () => [1e6, 1e6], ensureQuests: async () => ({}),
    });
    const boot = G.ensureInteract();
    boot.catch(() => {});
    await createLife({ G });
    assert.equal(G.ensureInteract(), boot);
    assert.equal(timers.length, 1, 'one shared timer for all the pending requests');
    // Someone went in from the phone and then switched citizens while waiting.
    const visit = G.visitHome({ x: 48, z: 0 });
    G.life.state.room = {};
    assert.deepEqual(calls, [], 'the phone waits for furniture controls before moving');
    now += timers[0].ms;
    timers[0].cb();
    assert.equal(await visit, false);
    assert.equal(await boot, G.interact);
    assert.ok(now < 4000 && attempts === 2 && timers.length === 1);
  } finally { globalThis.setInterval = original; globalThis.setTimeout = timeout; }
  globalThis.__game = G;
  const guest = { id: 'hm-1', x: 48, z: 0, name: 'Ji' };
  globalThis.localStorage = { getItem: key => key.includes('phone') ? '{"home":{"x":0,"z":0}}' : null };
  G.online = { _live: () => ({ atHome: () => [guest] }) };
  G.enterHome = () => calls.push('mine');
  G.visitHome = f => calls.push(f.name);
  const retry = G.interact;
  for (const x of [0, 48]) {
    pos.set(x, 0, 0);
    retry.update(.2);
    assert.equal(retry.current?.kind, 'home', 'the door is offered immediately after retry');
    if (x) assert.equal(retry.current.homeId, guest.id);
    assert.ok(retry.use());
  }
  assert.deepEqual(calls, ['mine', 'Ji']);
  retry.update(.2);
  assert.equal(retry.current?.homeId, 'hm-1');
  G.online = { _live: () => ({ atHome: () => [{ ...guest, id: 'hm-2' }] }) };
  assert.ok(retry.use());
  assert.deepEqual(calls, ['mine', 'Ji'], 'the previous host left between the scan and E');
  retry.update(.2);
  assert.equal(retry.current?.homeId, 'hm-2');
  assert.ok(retry.use());
  assert.deepEqual(calls, ['mine', 'Ji', 'Ji']);
  pos.set(0, 0, 0);
  retry.update(.2);
  globalThis.localStorage.getItem = () => '{"home":{"x":400,"z":0}}';
  assert.ok(retry.use());
  assert.equal(calls.length, 3, 'an old door never teleports to a new address');
  globalThis.localStorage.getItem = () => '{"home":{"x":0,"z":0}}';
  G.home = { active: true };
  retry.update(.2);
  assert.notEqual(retry.current?.kind, 'home', 'no second door inside');
  delete globalThis.__game;
  delete globalThis.localStorage;
}

// A flat can be directly above the shop in today's plan. Crossing the
// threshold must also retire the previous prompt between 150 ms scans.
{
  const { homeControls } = await import('../public/home/home.js');
  const { arrive } = await import('../public/ui/activity-arrival.js');
  const pos = new THREE.Vector3(48, 14, 0), st = { mode: 'walk', pos, onGround: true };
  const life = {}, calls = [];
  let prompt;
  const append = document.body.appendChild;
  document.body.appendChild = el => { if (el.className === 'ci-prompt') prompt = el; };
  const interact = await createCityInteract({
    st, keys, getPerson, velVec, toXZ: () => [1e6, 1e6], env: { tod: 'noon' },
    avatar: () => av, npc: () => ({ life }), traffic: () => null, quests: async () => ({}), toast() {},
  });
  document.body.appendChild = append;
  const input = homeControls({ interact }, () => st.home);
  const shop = { x: 46, z: 0, shop: 'food', name: '1층 식당', cat: '음식점' };
  let label, target;
  const room = { active: true, near(out) {
    if (label) out.push({ kind: 'home', inRoom: true, s: target, label, d: .2, r: .55, run: c => calls.push(c.label) });
  } };
  life.goal = shop;
  interact.update(.2);
  assert.equal(interact.current?.kind, 'shop');
  const trip = arrive({ st, interact }, 'surf', '죽도', pos);
  assert.ok(trip);
  st.home = room;
  delete life.goal;
  assert.equal(interact.current, null, 'no street action between entry and the next frame');
  interact.update(.01);
  assert.equal(st.activityTrip, null, 'the outdoor arrival still cancels on entry');
  interact.update(.2);
  assert.equal(interact.current, null, 'no lingering shop prompt between pieces of furniture');
  // A second thumb on the reused button can span two furniture scans.
  const tap = () => prompt.onclick({ detail: 1 });
  const show = (text, item) => { label = text; target = item; interact.update(.2); };
  const bed = {}, closet = {};
  show('침대', bed);
  prompt.onpointerdown?.();
  show('옷 갈아입기', closet);
  tap();
  assert.deepEqual(calls, [], 'releasing an old bed tap must not open the wardrobe');
  prompt.onpointerdown();
  show('옷 갈아입기', closet);
  tap();
  assert.deepEqual(calls.splice(0), ['옷 갈아입기']);
  show('일어나기', {});
  prompt.onpointerdown();
  show('일어나기', {});
  tap();
  assert.deepEqual(calls, [], 'the old stop button must not interrupt a new pose');
  show('침대', bed);
  prompt.onpointerdown();
  prompt.onpointercancel();
  tap();
  assert.deepEqual(calls, []);
  show('침대', bed);
  prompt.onpointerdown();
  interact.update(.2);
  tap();
  assert.deepEqual(calls.splice(0), ['침대']);
  label = '침대';
  interact.update(.2);
  assert.equal(interact.current?.label, label);
  life.goal = shop;
  // A previous trip can still be settling when the door opens.
  globalThis.__game = { st, visit: { settling: true } };
  for (label of ['침대', '식탁', '일어나기', '현관']) {
    interact.update(.2);
    assert.equal(interact.current?.label, label, 'a remembered shop below cannot take the key');
    assert.ok(input.useHere());
  }
  interact.update(.2);
  delete globalThis.__game;
  st.home = null;
  assert.ok(interact.checkingOffer, 'F is reserved until the first fresh street scan');
  assert.ok(interact.use());
  assert.deepEqual(calls, ['침대', '식탁', '일어나기', '현관'], 'no indoor action after leaving');
  interact.update(.01);
  assert.equal(interact.checkingOffer, false);
  assert.equal(interact.current?.kind, 'shop', 'the outdoor goal is still in place');
  delete life.goal;
  interact.update(.2);
  assert.equal(interact.current?.kind, 'shop', 'a missing sign still gets its grace period outdoors');
}
console.log(`Indoor seats: ${Object.values(seats).flat().length} chair surfaces, ${poses} people on them, hips within ${(worst * 1000).toFixed(0)} mm`);
