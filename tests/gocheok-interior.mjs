// No browser or GPU required. Use the game's trimmed Three namespace.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { arrivalLevels, canLeave, settleArrival } from '../src/arrival.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { mountNearby, nearbyActions } from '../public/ui/nearby.js';
import { arrive } from '../public/ui/activity-arrival.js';
import { create as createDome, threshold } from '../public/places/gocheok.js';
import { buildDome } from '../public/places/gocheok-hall.js';
import { layout, seat } from '../public/places/gocheok-seats.js';
import { DECK, PLATE, POLE, blocked, level, locate, point, panels, lifts } from '../public/places/gocheok-plan.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b);
close(Math.hypot(POLE, POLE), 99);
close(PLATE, 18.44);
close(locate(0, 122).d, 0);
close(level(0, PLATE, 0), 0.254);

// All six independently sloping landing bays work. Approaching underneath,
// outside the landing, or before the landmark is ready does not open the hall.
const pts = Array.from({ length: 7 }, (_, i) => [i * 6, -97 + i * 0.5]);
const site = { x: 12, y: 3, z: 150, nearLoaded: true, plat: [{ pts }] };
for (let i = 0; i < 6; i++) {
  const p = { x: 15 + 6 * i, y: 3 + DECK, z: 52.25 + i * 0.5 };
  close(threshold(site, p).depth, 1);
  assert.ok(!threshold(site, { ...p, y: 3 }));
  assert.ok(!threshold({ ...site, nearLoaded: false }, p));
  assert.ok(!threshold(site, { ...p, z: p.z - 4 }));
}

// Cross a bay boundary during the curtain, then retry and change visitors
// without teleporting. Neither admission should start building a stadium.
{
  const { document, setTimeout } = globalThis;
  const pos = { x: 17.98, y: site.y + DECK, z: 52.25 }, st = { pos, mode: 'walk' };
  const citizen = { uuid: 'A' }, fade = { style: {} };
  const g = { st, landmarks: { get: () => site }, npc: { life: { n: citizen } },
    cj: { nearCar: { motion: [0, 0, 0, 0, pos.x, 0, pos.z] } } };
  const car = { style: { display: 'block' }, childNodes: [{ textContent: 'F 차 타기' }] };
  const doc = { querySelector: () => null, getElementById: id => id === 'pl-fade' ? fade : id === 'cj-prompt' ? car : null };
  let builds = 0;
  const part = createDome({ g, p: pos, onFoot: () => true, cue() {}, toast: assert.fail,
    hour() { builds++; return 12; },
    prompt(out, q) { out.push({ ...q, kind: 'place', placeId: 'gocheok', d: q.depth / 2 }); } });
  g.places = { live: new Map([['gocheok', { part }]]) };
  const trip = arrive(g, 'gocheok', '고척돔 구장 투어', pos);
  const scan = () => { const out = []; part.near(pos.x, pos.z, out); return trip.select(out); };
  try {
    globalThis.document = doc;
    const { hallNow } = await import('../public/places/hall.js');
    for (const change of [() => { pos.x += .06; }, () => { citizen.uuid = 'B'; }]) {
      const paused = Promise.withResolvers();
      globalThis.setTimeout = (fn, ms, ...args) => ms === 360 ? paused.resolve(fn) : setTimeout(fn, ms, ...args);
      const door = scan();
      assert.equal(door.bay, threshold(site, pos).bay);
      const opening = door.run();
      const resume = await Promise.race([paused.promise, opening]);
      assert.equal(typeof resume, 'function', 'the gate can be tried again');
      assert.ok(trip.pending() && trip.preparing());
      assert.equal(scan().icon, '⌛');
      assert.deepEqual(nearbyActions(g, doc), [], 'do not offer the car while entering');
      change();
      resume();
      await opening;
      assert.equal(builds, 0);
      assert.equal(hallNow(), null);
      assert.equal(fade.style.opacity, 0);
      assert.ok(!trip.pending());
      assert.equal(nearbyActions(g, doc)[0].id, 'vehicle', 'cancel releases the hand button');
    }
  } finally {
    Object.assign(globalThis, { document, setTimeout });
  }
}

const rows = layout();
let count = 0;
for (const r of rows) {
  assert.ok(r.pitch >= 0.62);
  for (let j = 0; j < r.count; j++) {
    const a = seat(r, j),
      y = a.y + DECK,
      q = locate(a.x, a.z);
    assert.equal(q.p, r.p);
    close(q.d, r.d);
    close(level(a.x, a.z, y), y);
    assert.ok(blocked(a.x, a.z, y));
    // A person can stand in front of every chair, including ones directly
    // beside the elevator or above another row on an overlapping deck.
    const [x, , z] = point(r.p, q.t, r.d - 0.48, 0);
    assert.ok(!blocked(x, z, y));
    close(level(x, z, y), y);
    count++;
  }
}
assert.equal(count, 16601);

let y = DECK;
for (let i = 0; i < 3150; i++) {
  const z = -36 + i * 0.05;
  assert.ok(!blocked(0, z, y), 'centre stair to outfield ' + z);
  const h = level(0, z, y);
  assert.ok(Math.abs(h - y) < 0.25, 'no gap or high step at ' + z);
  y = h;
}
assert.ok(blocked(0, 122.1, 0));
assert.ok(blocked(0, -43, DECK));
for (const p of panels) {
  for (const [d, y] of [
    [15, DECK],
    [23.5, 20.8],
  ]) {
    if (y > DECK ? !p.upper : p.eye) continue;
    for (let i = 1; i < 20; i++) {
      const [x, , z] = point(p, i / 20, d, 0);
      close(level(x, z, y), y);
      assert.ok(!blocked(x, z, y), 'aisle ' + p.i + ' on ' + y);
    }
  }
}

// Skip texture painting only. Check actual GPU instances, near detail,
// seated view, stand-up recovery and both directions of each lift.
const doc = globalThis.document;
try {
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  const st = { mode: 'walk', camDist: 4, camYaw: Math.PI, camPitch: 0.16 };
  let pose, move;
  const H = {
    K: { closed: false },
    origin: { x: 0, z: 0 },
    offer(out, q) {
      out.push(q);
    },
    move(...args) {
      move = args;
    },
    pose(a, p) {
      pose = { a, ...p };
      st.pos = { ...a };
    },
  };
  const hall = buildDome(T, { low: true }, () => H, st);
  let instances = 0;
  hall.group.traverse((m) => {
    if (m.name.startsWith('gocheok-seats-')) {
      assert.ok(m.isInstancedMesh);
      instances += m.count;
    }
    if (m.geometry) {
      m.geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(m.geometry.boundingSphere.radius), m.name);
    }
  });
  assert.equal(instances, count);
  const chair = hall.group.getObjectByName('gocheok-seats-0-low');
  hall.tick(0.1, { x: 0, y: -DECK, z: 60 });
  const far = chair.geometry.index.count;
  const pos = { x: 1.1, z: -23.26 };
  pos.y = hall.floor(pos.x, pos.z, 0);
  hall.tick(0.1, pos);
  assert.ok(chair.geometry.index.count > far);
  const prompts = [];
  hall.near(pos, prompts);
  prompts.find((o) => o.label.includes('앉기')).run();
  assert.ok(pose.seat && st.camDist < 0.45);
  pose.onEnd();
  assert.deepEqual(move, [pos.x, pos.z, pos.y]);
  assert.equal(st.camDist, 4);
  move = null;
  prompts.find((o) => o.label.includes('앉기')).run();
  const other = () => true;
  Object.assign(st, { seat: other, camDist: 8.45, camPitch: .48, camYaw: .75 });
  pose.onEnd();
  assert.equal(move, null, 'a new controller owns the position');
  assert.deepEqual([st.camDist, st.camPitch, st.camYaw], [8.45, .48, .75]);
  Object.assign(st, { seat: null, camDist: 4, camPitch: .16, camYaw: Math.PI });
  move = null;
  prompts.find((o) => o.label.includes('앉기')).run();
  st.pos.z += 900;
  pose.onEnd();
  assert.equal(move, null, 'standing during a jump must preserve the destination');
  for (const lift of lifts) {
    const lower = [],
      upper = [];
    hall.near({ ...lift, y: 0 }, lower);
    lower.find((o) => o.x === lift.x).run();
    const [x, z, y] = move;
    assert.ok(!hall.hit(x, z, y));
    close(hall.floor(x, z, y), y);
    hall.near({ x, z, y }, upper);
    upper.find((o) => o.x === x).run();
    assert.deepEqual(move, [lift.x, lift.z, 0, 0]);
  }
  hall.dispose();
} finally {
  globalThis.document = doc;
}
// Follow the activity pin onto the actual landing. A prompt must survive a
// scan between touch-down and release, but only at the same door on this trip.
const { fetch, window } = globalThis;
let landmarks;
try {
  const el = () => ({ classList: { toggle() {}, contains: () => true }, style: { setProperty() {} }, dataset: {},
    append() {}, matches: () => false, querySelector: () => ({}), setAttribute() {},
    getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) }) });
  const nodes = { 'use-action': el(), 'use-more': el(), 'use-list': el() }, button = nodes['use-action'];
  let taps = 0, provider;
  const sign = { style: { display: 'block' }, click() { taps++; } };
  const base = new URL('../public/', import.meta.url);
  globalThis.document = { baseURI: base.href, body: el(), createElement: el, addEventListener() {},
    getElementById: k => nodes[k], querySelector: k => k === '.ci-prompt' ? sign : null };
  await import('../scripts/lib/world-static.mjs');
  const pack = JSON.parse(readFileSync(new URL('data/landmarks-meta.json', base)));
  pack.meta = pack.meta.filter(m => m.id === 'gocheok-dome');
  globalThis.fetch = async url => { assert.equal(url, 'data/landmarks-meta.json'); return Response.json(pack); };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider(), p = new T.Vector3(), st = { mode: 'walk', pos: p };
  landmarks = createLandmarkManager({ scene: new T.Scene(), coll, heightAt: () => 12 });
  const dome = landmarks.get('gocheok-dome');
  dome.nearLoaded = true;
  const surface = (x, z, y) => Math.max(12, landmarks.platformAt(x, z, y));
  const g = { st, map: {}, landmarks, interact: { register(q) { provider = q; } },
    ensureSearch: async () => ({ visit(row) {
      st.tpFrom = [];
      p.set(row[3], 0, row[4]);
      settleArrival(coll, p, surface);
      const [floor, roof] = arrivalLevels(coll, p, surface);
      assert.ok(roof <= floor + .5 && canLeave(coll, p, surface), 'no diversion to the nearest road');
      return true;
    } }) };
  globalThis.window = { __game: g, addEventListener() {} };
  const { start } = await import('../public/places/places.js');
  assert.ok(start());
  const [what, , [pin]] = THINGS.flatMap(row => row[1]).find(([s]) => s === '고척돔 구장 투어');
  await goThing(g, what, pin);
  assert.ok(threshold(dome, p), 'arrive at the door without having to find the stairs');
  g.places.look(p.x, p.z);
  await new Promise(resolve => setImmediate(resolve));
  const scan = () => {
    const out = [];
    provider.near(p.x, p.z, out);
    assert.equal(out[0]?.placeId, 'gocheok');
    const selected = st.activityTrip?.select(out);
    if (st.activityTrip) assert.equal(selected, out[0], 'live entrance takes priority over the loading message');
    g.interact.current = out[0];
    sign.childNodes = [{ textContent: out[0].label }];
  };
  assert.equal(st.activityTrip?.id, 'gocheok');
  scan();
  const hud = mountNearby(g);
  assert.equal(button.title, '고척스카이돔 들어가기');
  const tap = move => {
    button.onpointerdown({ button: 0 });
    move();
    scan();
    hud.update(.16);
    button.onpointerup();
    button.onclick({ detail: 1 });
  };
  tap(() => {});
  assert.equal(taps, 1, 'same landing through a scan');
  const bay = threshold(dome, p).bay, oldDoor = g.interact.current;
  tap(() => { p.x += 6; });
  assert.notEqual(threshold(dome, p).bay, bay);
  assert.equal(taps, 1, 'other bay has the same label but is a different door');
  const stale = oldDoor.run();
  scan(); // A stale city action cannot start loading the hall at the next door.
  await stale;
  const firstVisit = g.interact.current;
  tap(() => { st.tpFrom = []; });
  assert.equal(taps, 1, 'a later trip to the same door cannot receive a delayed tap');
  assert.equal(firstVisit.run(), false, 'a delayed action cannot start opening the hall after travel');
  const other = g.interact.current;
  tap(() => { g.npc = { life: { n: { uuid: 'another' } } }; });
  assert.equal(taps, 1);
  assert.equal(other.run(), false, 'check the original visitor even when the bay and caption still match');
  g.places.below();
} finally {
  landmarks?.dispose();
  Object.assign(globalThis, { document: doc, fetch, window });
}
console.log('[PASS] Gocheok activity arrival, touch across scans, six entrances, 16601 seats, aisle access, lifts, field, sitting and standing');
