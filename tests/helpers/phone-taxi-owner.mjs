// Call the taxi from the same entry point as the phone button. Isolate the phone UI and clock.
// Both the traffic promise and the actual dispatch search can outlive the owner of the phone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createService } from '../../public/traffic-ext/called-taxi.js';
import { boardPhoneTaxi } from '../../public/phone/taxi.js';

const noop = () => {}, events = new EventTarget(), tick = () => new Promise(r => setImmediate(r));
const node = () => ({
  style: {}, classList: { contains: () => false, add: noop, remove: noop, toggle: noop }, getAnimations: () => [],
  setAttribute: noop, addEventListener: noop, querySelector: node, contains: () => false, appendChild(el) { if (el.onload) queueMicrotask(el.onload); },
});
let fade, expire, tripCount = 0;
const fares = [], clock = [];
const globals = {
  window: globalThis, addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events),
  localStorage: { getItem: () => null, setItem(k, v) {
    if (k === 'seoulworld-rpg.phone.v1') tripCount = JSON.parse(v).cnt?.taxi ?? 0;
  } },
  // Only the local phone table is needed. Optional, dynamically imported apps are absent.
  document: { baseURI: new URL('./absent/', import.meta.url).href, body: node(), head: node(), createElement: node, getElementById: () => null, querySelector: () => null },
  fetch: async url => ({ json: async () => String(url).endsWith('/data/phone.json') ?
    JSON.parse(readFileSync(new URL('../../public/data/phone.json', import.meta.url), 'utf8')) : {} }),
  setInterval: noop, setTimeout(f, ms) { if (ms === 450) fade = f; if (ms === 20000) expire = f; },
};
const old = new Map(Object.keys(globals).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
Object.assign(globalThis, globals);
try {
  const { createPhone } = await import('../../public/phone/phone.js');
  const st = { mode: 'walk', pos: new THREE.Vector3(0, 0, 10) }, moves = [], charges = [];
  let resolve, active = 'a';
  const wallet = { state: { won: 50000 }, addWon(n) { if (n < 0) { charges.push(active); fares.push([active, -n]); } return true; } };
  const G = { st, npc: { advClock(n) { clock.push([active, n]); } }, manifest: { origin: {} }, env: { tod: 'day' }, renderer: { domElement: node() },
    ensureTraffic: () => new Promise(r => { resolve = r; }), ensureQuests: async () => wallet };
  let land, wait = false, refuse = false, settle, building = false;
  const safeTeleport = async (x, z, name, lat, lon, options) => {
    if (refuse) return false;
    if (wait) await new Promise(r => { land = r; });
    if (options?.signal?.aborted) return false;
    if (options?.beforeMove?.() === false) return false;
    st.tpFrom = [st.pos.x, st.pos.z]; // the taxi's own teleport changes the marker before onMove
    moves.push(active);
    options?.onMove?.(); // first position sync, before onTeleport and the wait for buildings
    if (building) return new Promise(r => { settle = r; });
  };
  const cancelled = [], cancelText = JSON.parse(readFileSync(new URL('../../public/data/phone.json', import.meta.url), 'utf8')).t.taxiCancelled;
  const phone = await createPhone({ G, THREE, toast: text => { if (text === cancelText) cancelled.push(active); }, safeTeleport });
  const taxi = createService({ THREE, st, dispatch: { call: () => null }, eachNear: noop });
  const call = async () => {
    const to = { x: 0, z: 2010, name: 'park' };
    if (!phone.callTaxi(to)) { await tick(); assert.ok(phone.callTaxi(to)); } // first wallet load
    assert.ok(phone.trip);
  };
  const connect = async () => { resolve({ dispatch: { taxi } }); await tick(); };
  const change = id => {
    active = id;
    events.dispatchEvent(new CustomEvent('koop:body', { detail: { id, at: Date.now() } }));
  };
  await call(); change('b'); await connect();
  assert.ok(!phone.trip && !taxi.busy, 'a pending phone request cannot dispatch for another citizen');
  await call(); await connect(); taxi.frame(.1);
  assert.equal(taxi.job.state, 'search');
  change('c');
  assert.ok(!phone.trip && !taxi.busy, 'the previous search releases the service immediately');
  const noRoad = async () => {
    await call(); await connect(); fade = null;
    for (let i = 0; i < 300 && taxi.busy; i++) taxi.frame(.1);
    assert.equal(typeof fade, 'function');
  };
  assert.deepEqual([fares, clock, tripCount], [[], [], 0]);
  // The same player can start another outing while the app still owns
  // its request. Even a return to these coordinates is a different trip.
  const travel = () => { st.tpFrom = [st.pos.x, st.pos.z]; };
  await call(); travel(); await connect();
  assert.ok(!phone.trip && !taxi.busy, 'a later teleport wins before dispatch');
  await call(); await connect(); taxi.frame(.1);
  travel(); taxi.frame(.1);
  assert.ok(!phone.trip && !taxi.busy, 'a later teleport releases an active search');
  await noRoad(); travel(); fade(); await tick();
  assert.ok(!phone.trip, 'a stale fade cannot move the rider');
  wait = true;
  await noRoad(); fade(); await tick();
  travel(); land(); await tick();
  wait = false;
  assert.ok(!phone.trip);
  assert.deepEqual([fares, clock, tripCount, moves, cancelled], [[], [], 0, [], []]);
  await noRoad(); change('d'); fade(); await tick();
  assert.deepEqual([charges, moves], [[], []], 'the old ride cannot charge or move d');
  await noRoad(); fade(); await tick();
  assert.deepEqual([charges, moves], [['d'], ['d']], 'the new citizen can still call and travel');
  assert.ok(!phone.trip && !taxi.busy);
  charges.length = moves.length = 0;
  wait = true;
  await noRoad(); fade(); await tick();
  assert.equal(typeof land, 'function');
  change('e');
  await noRoad(); // A late arrival must leave the next taxi's fade alone.
  land(); await tick();
  assert.ok(phone.trip, 'current ride still active');
  assert.deepEqual([charges, moves], [[], []], 'a late tile cannot take e to the previous stop');
  fade(); await tick();
  assert.deepEqual(cancelled, [], 'changing riders never notifies the new citizen');
  expire(); await tick(); // no terrain within the timeout
  assert.deepEqual(cancelled, ['e'], 'explain the cancelled ride to the waiting rider');
  assert.ok(!phone.trip);
  land(); await tick();
  assert.deepEqual([charges, moves], [[], []], 'timed out ride stays cancelled');
  wait = false; refuse = true;
  await noRoad(); fade(); await tick();
  assert.ok(!phone.trip);
  assert.deepEqual([charges, moves], [[], []], 'refused travel has no fare');
  assert.deepEqual([fares.length, clock.length, tripCount], [1, 1, 1], 'no completed trip while waiting for terrain');
  assert.deepEqual(cancelled, ['e', 'e'], 'refused travel also explains the cancellation once');
  refuse = false;
  await noRoad(); fade(); await tick();
  assert.deepEqual([charges, moves], [['e'], ['e']], 'next ride works');
  // Finishing the screen is distinct from moving the rider. A late cancellation,
  // timeout or change of body must neither erase the fare nor pay it twice.
  building = true;
  for (const after of ['cancel', 'timeout', 'body', 'complete']) {
    const rider = active, n = fares.length;
    settle = null;
    await noRoad();
    const { fare, min } = phone.trip;
    fade(); await tick();
    assert.equal(typeof settle, 'function');
    const chargedOnce = () => {
      assert.deepEqual(fares.slice(n), [[rider, fare]], after);
      assert.deepEqual(clock.slice(n), [[rider, min]], after);
      assert.equal(tripCount, n + 1, after);
    };
    chargedOnce();
    if (after === 'body') change('f');
    if (after === 'timeout') expire();
    await tick();
    settle(after !== 'complete' ? false : undefined); await tick();
    assert.ok(!phone.trip && !taxi.busy, after);
    chargedOnce();
  }
  assert.deepEqual(cancelled, ['e', 'e'], 'a trip already made is not a cancellation');
  // A bike stays active until a fallback actually leaves. A full device
  // cannot save a pause, so the same player can retry without two fares.
  building = false;
  const n = fares.length, m = moves.length;
  // A late dispatch failure must not eject someone from a different ride.
  await call(); await connect();
  const seat = st.seat = () => true;
  for (let i = 0; i < 300 && taxi.busy; i++) taxi.frame(.1);
  assert.deepEqual([!!phone.trip, st.seat, moves.length, fares.length], [false, seat, m, n]);
  st.seat = null;
  wait = true; await noRoad(); fade(); await tick();
  st.seat = seat; land(); await tick();
  assert.deepEqual([!!phone.trip, st.seat, moves.length, fares.length], [false, seat, m, n]);
  st.seat = null; wait = false;
  let parks = 0;
  st.bike = true;
  st.parkBike = () => { parks++; return false; };
  refuse = true; await noRoad(); fade(); await tick();
  assert.equal(parks, 0, 'a refused destination leaves the bike running');
  refuse = false; await noRoad();
  assert.equal(parks, 0, 'calling a taxi does not stop the bike');
  fade(); await tick();
  assert.deepEqual([parks, moves.length, fares.length, !!phone.trip], [1, m, n, false]);
  st.parkBike = () => { parks++; st.bike = false; st.parkBike = null; return true; };
  await noRoad(); fade(); await tick();
  assert.deepEqual([parks, moves.length, fares.length, st.bike], [2, m + 1, n + 1, false]);
  taxi.dispose();

  // On an online fallback, not even switching vehicles should happen after a change during loading.
  let ready = false, boarded = 0;
  const traffic = { apm: { AP: {} }, prepareAutopilot: noop, autopilot(on) { this.autopiloting = on; return true; } };
  const fleet = { prepareTaxi: noop, boardTaxi() { boarded++; return this.phoneTaxi = true; }, returnTaxi() { this.phoneTaxi = false; } };
  Object.assign(G, { online: { hour: 0 }, ensureTraffic: async () => traffic, ensureFleet: async () => fleet, setMode: mode => { st.mode = mode; } });
  // Exercise the actual fallback import, with online car loading delayed.
  // Returning null from the boarding helper must not start another hop.
  const absent = document.baseURI;
  document.baseURI = new URL('../../public/', import.meta.url).href;
  traffic.dispatch = { taxi: { call: () => null } };
  let release;
  fleet.prepareTaxi = () => new Promise(r => { release = r; });
  fade = null;
  const before = [moves.length, fares.length, tripCount];
  await call();
  for (let i = 0; !release && i < 20; i++) await tick();
  assert.equal(typeof release, 'function');
  travel(); release(); await tick();
  assert.deepEqual([boarded, st.mode, fade, !!phone.trip], [0, 'walk', null, false]);
  assert.deepEqual([moves.length, fares.length, tripCount], before);
  document.baseURI = absent;
  fleet.prepareTaxi = noop;
  const board = () => boardPhoneTaxi(G, { x: 750, z: 8 }, () => G.setMode('drive'), () => ready);
  ready = true;
  const pending = board(); ready = false;
  assert.equal(await pending, null);
  assert.equal(boarded, 0);
  ready = true;
  const seatPending = board(); st.seat = seat;
  assert.equal(await seatPending, null);
  assert.equal(boarded, 0);
  st.seat = null;
  st.parkBike = () => false;
  assert.equal(await board(), false);
  assert.ok(!traffic.autopiloting && !fleet.phoneTaxi && st.mode === 'walk');
  delete st.parkBike;
  let retries = 0;
  const launch = traffic.autopilot;
  traffic.autopilot = () => false;
  const failRide = () => boardPhoneTaxi(G, { x: 750, z: 8 }, () => G.setMode('drive'), () => true, () => retries++);
  assert.equal(await failRide(), null);
  assert.equal(retries, 0, 'a manually parked pass stays parked');
  st.parkBike = () => true;
  assert.equal(await failRide(), null);
  assert.equal(retries, 1, 'only an automatic pause can be restored on a failed trip');
  delete st.parkBike;
  traffic.autopilot = launch;
  const live = await board();
  assert.equal(live(), 'riding');
  assert.equal(live(true), 'exit');
  assert.ok(!traffic.autopiloting && !fleet.phoneTaxi && st.mode === 'walk');
  console.log('called taxi ok: ownership during dispatch, fallback and boarding');
} finally {
  for (const [k, descriptor] of old) if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];
}
