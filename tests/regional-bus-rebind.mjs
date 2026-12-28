import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBusBoarding } from '../public/traffic-ext/bus-boarding.js';

const road = () => ({ kr: true, L: 200, el: -1 });
const element = () => ({ style: {}, setAttribute() {}, addEventListener() {}, append() {}, replaceChildren() {}, remove() {} });
globalThis.document = { createElement: element, head: element(), body: element(), getElementById: () => null };

function station() {
  const first = road(), stop = { ...road(), b: true, w: 10, stopS: 100, sn: '터미널', nbs: {} };
  const routes = [], buses = [], schedule = { due: () => [], of: () => null };
  const route = (k, turn = road()) => {
    const call = { e: stop };
    stop.nbs[k] = null;
    return routes[k] = { seq: [first, turn, stop], loop: -1, calls: [call], stop: new Map([[stop, call]]) };
  };
  const vehicle = krt => {
    const motion = new Float64Array(16);
    motion[7] = 1;
    const bus = { active: true, isBus: 1, krt, len: 11, wid: 2.5, slot: buses.length, edge: first,
      spawnN: 1, motion, doorAt: null, waitUntil: 0 };
    buses.push(bus);
    return bus;
  };
  const api = createBusBoarding({
    THREE, scene: { userData: {}, add() {} }, st: { mode: 'walk', onGround: true, pos: new THREE.Vector3(100, 10, 6) },
    fleet: () => buses, routes: () => routes, service: () => schedule, uBusDoor: { value: new Float32Array(96) },
    eachNear: (x, z, f) => f(stop), sample(e, [s], o) { o[0] = s; o[2] = 1; },
    no: () => '101', name: () => '', rider: () => null, trip: () => null, now: () => 1, night: () => 0,
  });
  api.wait();
  const wait = () => { for (let i = 0; i < 20; i++) api.frame(.1); };
  return { api, route, vehicle, schedule, first, stop, wait };
}

test('a streamed replacement keeps the wait but forgets directions even if both road edges and route index survive', () => {
  const { api, route, vehicle, first, wait } = station();
  const before = route(0), bus = vehicle(0);
  wait();
  assert.equal(bus.way.get(first), before.seq[1]);
  const after = route(0);
  api.frame(.1);
  assert.equal(bus.way, null);
  assert.equal(api.armed, true);
  api.frame(.1);
  assert.equal(bus.way.get(first), after.seq[1]);
  api.dispose();
  assert.equal(bus.way, null);
});

test('a reassigned bus terminating here is no longer guided. A recycled vehicle owns its own way', () => {
  const { api, route, vehicle, wait } = station();
  route(1);
  const bus = vehicle(1);
  wait();
  assert.equal(api.call.bus, bus);
  const replacement = route(3);
  replacement.end = true;
  bus.krt = 3;
  wait();
  assert.equal(bus.way, null);
  assert.equal(api.call, null);
  replacement.end = false;
  wait();
  assert.equal(api.call.bus, bus);
  bus.spawnN++;
  const other = bus.way = new Map();
  api.frame(.1);
  assert.equal(bus.way, other);
  api.dispose();
});

test('scheduled service never traces idle routes and preserves numeric tie order despite fleet order', () => {
  const { api, route, vehicle, wait } = station();
  for (let i = 0; i < 120; i++) {
    Object.defineProperty(route(i), 'seq', { get() { assert.fail('tracing idle route ' + i); } });
  }
  vehicle(20).off = true;
  vehicle(30).skid = true;
  vehicle(40).yard = true;
  wait();
  assert.equal(api.call, null);
  route(10);
  route(2);
  vehicle(10);
  const earlier = vehicle(2);
  wait();
  assert.equal(api.call.bus, earlier);
  api.dispose();
});

test('only coaches serving the selected destination are candidates, even when indices go missing', () => {
  const { api, route, vehicle, schedule, wait } = station();
  route(0);
  route(1);
  const good = route(2);
  vehicle(0);
  vehicle(1).kind = 'coach';
  const coach = vehicle(2);
  coach.kind = 'coach';
  schedule.wish = '광주';
  schedule.goesTo = r => r === good;
  wait();
  assert.equal(api.call.bus, coach);
  coach.krt = 3;
  wait();
  assert.equal(api.call, null);
  assert.equal(coach.way, null);
  api.dispose();
});
