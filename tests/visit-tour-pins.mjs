// Exercise the stamp prompt and the player's hand, including a return after leaving the site.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createProps } from '../public/journey/visit/props.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { createHands } from '../public/interact/hands.js';
import { createMessages } from '../public/ui/messages.js';
import { createTour } from '../public/journey/visit/tour.js';
import { SITES } from '../public/journey/visit/sites.js';
import { setPin, releasePin } from '../public/journey/map-pins.js';

function cardStub(t) {
  // The transient stamp card needs no actual DOM or timers.
  const doc = globalThis.document;
  globalThis.document = { body: { append() {} }, querySelector() {}, createElement: () => ({ append() {}, remove() {} }) };
  t.after(() => { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; });
  t.mock.method(globalThis, 'setTimeout', () => 0);
}

function visit(id) {
  const P = { x: 0, y: 0, z: 0 }, st = { pos: P, mode: 'walk', onGround: true, walkPhase: 0, yaw: Math.PI };
  const map = { dest: null }, G = { st, map, streamer: { collider: {} } };
  G.hands = createHands({ st, keys: new Set(), velVec: { set() {} }, G: () => G });
  const stamps = new Set(), messages = [], kit = {
    G, P, afoot: () => st.mode === 'walk' && !st.bike && !st.home,
    toXZ: (a,b) => [(b - 126.978) * 88237.38, (37.5665 - a) * 110950],
    has: key => stamps.has(key), done(key) { const first = !stamps.has(key); stamps.add(key); return first; },
    away: p => Math.hypot(P.x - p.x, P.z - p.z), place: (x,z) => ({ x, y: 0, z }),
    props: { add() {} }, say(s) { messages.push(s); }, cue() {}, fun() {},
  };
  const enter = () => createTour(kit, SITES.find(s => s.do.tour === id), id);
  async function press(tour, stop, during, distance = .62) {
    Object.assign(P, { x: stop.x, z: stop.z + distance });
    tour.step();
    const out = [];
    tour.near(out);
    assert.equal(out.length, 1);
    out[0].run();
    assert.ok(G.hands.busy);
    during?.();
    for (let i = 0; i < 240 && st.seat; i++) st.seat(1/60);
    await Promise.resolve();
    assert.ok(!G.hands.busy);
  }
  return { map, enter, press, kit, P, hands: G.hands, messages };
}

test('revisit a stamped post and resume at an unvisited post without stealing another pin', async t => {
  cardStub(t);
  for (const [id, next, later] of [
    ['gamcheon', '하늘마루', '물고기 벽'],
    ['hwaseong', '화성행궁', '봉돈'],
    ['silla', '동궁과 월지', '월정교'],
  ]) {
    const { enter, press, map, hands, messages } = visit(id);
    const first = enter();
    await press(first, first.stops[0]);
    assert.equal(map.dest.label, next);
    first.dispose();
    assert.equal(map.dest, null);
    const again = enter();
    await press(again, again.stops[0], () => hands.stop());
    assert.equal(map.dest, null, 'an interrupted repeat must not add guidance');
    await press(again, again.stops[0]);
    assert.equal(map.dest?.label, next);
    assert.equal(again.info().n, 1);
    assert.ok(messages.at(-1).includes(next));
    await press(again, again.stops.find(s => s.name === next));
    again.dispose();
    const third = enter();
    await press(third, third.stops[0]);
    assert.equal(map.dest?.label, later);
    assert.equal(third.info().n, 2);
    assert.ok(messages.at(-1).includes(later));
    const manual = map.dest = { x: 40, z: 15 };
    await press(third, third.stops[0]);
    assert.equal(map.dest, manual);
    third.dispose();
    assert.equal(map.dest, manual);
  }
});

test('the pin follows the placed post and returns the previous goal on arrival or departure', async t => {
  cardStub(t);
  const { enter, press, map, kit, P } = visit('silla');
  const prior = map.dest = map.phoneGoal = { x: 80, z: 10 }, tour = enter();
  await press(tour, tour.stops[0]);
  const post = tour.stops.find(s => s.name === map.dest.label);
  assert.equal(post.y, null);
  // Synthetic displacement inside the 26 m search. Large enough to pass the 12 m arrival threshold.
  const marker = map.dest, { x, z } = marker, place = kit.place;
  kit.place = (u,v) => ({ x: u + 21, y: 0, z: v });
  Object.assign(P, { x, z });
  tour.step();
  assert.equal(map.dest, marker);
  assert.equal(marker.x, post.x);
  kit.place = place;
  P.x = post.x;
  tour.step();
  assert.equal(map.dest, prior);
  tour.start();
  const covering = setPin(map, null, { x: 1, z: 2 });
  tour.dispose();
  assert.equal(map.dest, covering.marker);
  releasePin(covering);
  assert.equal(map.dest, prior);
  const last = enter();
  last.start();
  map.phoneGoal = null;
  last.dispose();
  assert.equal(map.dest, null, 'do not revive ended phone directions');
  const changing = enter(), chosen = { x: 5, z: 6 };
  await press(changing, changing.stops[1], () => { map.dest = chosen; });
  assert.equal(map.dest, chosen, 'an explicit choice during the hand movement wins');
  changing.dispose();
  const leaving = enter();
  await press(leaving, leaving.stops[4], () => leaving.dispose());
  assert.equal(map.dest, chosen, 'a late completion cannot put the pin back after leaving');
});

test('cancelling before contact or leaving the district cannot stamp or give a reward', async t => {
  cardStub(t);
  const { enter, press, map, hands, kit } = visit('gamcheon');
  const tour = enter(), spot = tour.stops[0];
  const fun = t.mock.method(kit, 'fun');
  const done = t.mock.method(kit, 'done'), cue = t.mock.method(kit, 'cue');
  await press(tour, spot, () => hands.stop());
  assert.equal(tour.info().n, 0);
  assert.equal(map.dest, null);
  await press(tour, spot, () => tour.dispose());
  assert.equal(tour.info().n, 0);
  assert.equal(map.dest, null);
  assert.equal(done.mock.callCount(), 0);
  assert.equal(cue.mock.callCount(), 0);

  assert.equal(fun.mock.callCount(), 0);
  const fresh = enter(), first = fresh.stops[0];
  await press(fresh, first);
  assert.equal(fresh.info().n, 1);
  await press(fresh, first);
  assert.equal(fun.mock.callCount(), 1, 'asking again for directions is not a new stamp');
  assert.equal(done.mock.callCount(), 1);
  fresh.dispose();
});

test('a client without hands can still finish, and the last stop releases its pin', async t => {
  cardStub(t);
  const { enter, map, kit, P } = visit('hwaseong');
  const phone = map.dest = map.phoneGoal = { x: 3, z: 4 };
  delete kit.G.hands;
  const fun = t.mock.method(kit, 'fun');
  const tour = enter();
  for (const stop of tour.stops) {
    Object.assign(P, { x: stop.x, z: stop.z + .62 });
    tour.step();
    const offers = [];
    tour.near(offers);
    assert.equal(offers.length, 1);
    offers[0].run();
    await Promise.resolve();
  }
  assert.ok(tour.info().done);
  assert.equal(fun.mock.callCount(), tour.stops.length, 'the final stamp and the route bonus are one action');
  assert.equal(map.dest, phone);
  tour.dispose();
});

test('hands that time out behind a wall cannot collect from a distance or on another floor', async t => {
  cardStub(t);
  let barrier = true;
  const { enter, press, kit, map, messages } = visit('gamcheon');
  const tour = enter(), s = tour.stops[0];
  // A 20 cm wall at z + 1.4 to 1.6 falls between the 1 m clearance probes.
  // The real 30 cm pedestrian push ends on the outside face plus 1 cm.
  kit.G.hands = createHands({
    st: kit.G.st, keys: new Set(), velVec: { set() {} }, G: () => kit.G,
    coll: { push(p, r) { if (barrier) p.z = Math.max(p.z, s.z + 1.6 + r + .01); } },
  });
  const done = t.mock.method(kit, 'done'), cue = t.mock.method(kit, 'cue');
  await press(tour, s, undefined, 2.92);
  assert.ok(Math.abs(kit.away(s) - 1.91) < .001);
  barrier = false;
  // The prompt disappears on the upper level. A press already under
  // way when the floor changes must still be rejected at touch time.
  await press(tour, s, () => { kit.P.y = 4; });
  const offers = [];
  tour.near(offers);
  assert.equal(offers.length, 0);
  assert.equal(done.mock.callCount(), 0);
  assert.equal(cue.mock.callCount(), 0);
  assert.equal(map.dest, null);
  assert.equal(messages.length, 0);
  kit.P.y = 0;
  await press(tour, s, undefined, 2.92);
  assert.equal(done.mock.callCount(), 1);
  assert.equal(map.dest?.label, '하늘마루');
});

test('starting a different trip or changing citizen during a reach invalidates that touch', async t => {
  cardStub(t);
  const { enter, press, kit, map } = visit('gamcheon');
  const tour = enter(), s = tour.stops[0];
  const prior = map.dest = { x: 4, z: 5 }, done = t.mock.method(kit, 'done');
  kit.G.npc = { life: { n: { uuid: 'A' } } };
  await press(tour, s, () => { kit.G.npc.life.n = { uuid: 'B' }; });
  await press(tour, s, () => { kit.G.st.tpFrom = [1, 2, 3, 'travel']; });
  await press(tour, s, () => interruptVisitors(kit.G.st));
  assert.equal(done.mock.callCount(), 0);
  assert.equal(map.dest, prior);
  await press(tour, s);
  assert.equal(done.mock.callCount(), 1);
  assert.equal(map.dest?.label, '하늘마루');
  tour.dispose();
  assert.equal(map.dest, prior);
});

test('previous action shown before a change of citizen or an interrupted trip', async t => {
  cardStub(t);
  for (const change of ['citizen','travel']) {
    const { enter, press, kit, map, P, hands } = visit('gamcheon');
    const tour = enter(), s = tour.stops[0];
    kit.G.npc = { life: { n: { uuid: 'A' } } };
    Object.assign(P, { x: s.x, z: s.z + .62 });
    tour.step();
    const offers = [];
    tour.near(offers);
    assert.equal(offers.length, 1);
    if (change === 'citizen') kit.G.npc.life.n = { uuid: 'B' };
    else interruptVisitors(kit.G.st);
    const chosen = map.dest = { x: 123, z: 456 };
    const pending = offers[0].run();
    for (let i = 0; i < 240 && kit.G.st.seat; i++) kit.G.st.seat(1/60);
    await pending;
    assert.ok(!hands.busy);
    assert.equal(tour.info().n, 0, change);
    assert.equal(map.dest, chosen);
    await press(tour, s);
    assert.equal(tour.info().n, 1);
    tour.dispose();
    assert.equal(map.dest, chosen);
  }
});

test('revisits offer directions without repeating a reward or its save', async t => {
  cardStub(t);
  const { enter, press, map, kit } = visit('gamcheon');
  const done = t.mock.method(kit, 'done');
  const tour = enter();
  const s = tour.stops[0];
  await press(tour, s);
  assert.equal(done.mock.callCount(), 1);
  map.dest = null;
  await press(tour, s);
  assert.equal(map.dest?.label, '하늘마루');
  assert.equal(done.mock.callCount(), 1);
  for (const stop of tour.stops.slice(1)) await press(tour, stop);
  assert.equal(tour.info().done, true);
  assert.equal(done.mock.callCount(), tour.stops.length + 1);
  await press(tour, s);
  assert.equal(done.mock.callCount(), tour.stops.length + 1);
  assert.equal(map.dest, null);
  tour.dispose();
});

test('do not release a borrowed destination at an unplaced or covered post', async t => {
  cardStub(t);
  for (const situation of ['waiting', 'occupied', 'different floor']) {
    const { enter, press, map, kit, P } = visit('silla');
    const before = map.dest = map.phoneGoal = { x: 500, z: 300 };
    let last;
    kit.props = { add(s) { last = s; }, remove() {} };
    const tour = enter();
    await press(tour, tour.stops[0]);
    const pin = map.dest;
    const post = tour.stops.find(s => s.name === pin.label);
    const { x, z } = pin;
    assert.equal(post.y, null);
    if (situation === 'waiting') kit.place = () => null;
    else {
      Object.assign(P, { x: x + 50, z });
      tour.step();
      assert.equal(post.y, 0);
      if (situation === 'occupied')
        kit.G.streamer.collider.hits = q => q.x === x && q.z === z;
      else P.y = 5;
    }
    Object.assign(P, { x, z: z + 8 });
    tour.step();
    assert.equal(map.dest, pin, situation);
    if (situation === 'occupied') last.redo();
    delete kit.G.streamer.collider.hits;
    kit.place = (x, z) => ({ x: x + 21, y: 0, z });
    if (situation !== 'different floor') {
      tour.step();
      assert.equal(post.x, x + 21);
      assert.equal(pin.x, post.x);
      assert.equal(map.dest, pin);
    }
    Object.assign(P, { x: post.x, y: 0, z: post.z + .62 });
    tour.step();
    assert.equal(map.dest, before);
    assert.equal(tour.info().n, 1);
    tour.dispose();
  }
});

test('a phone destination leaves repeat guidance in the message until a walk is chosen', async t => {
  cardStub(t);
  for (const routed of [false, true]) {
    const { enter, press, map, messages, kit } = visit('gamcheon');
    const tour = enter(), post = tour.stops[0], done = t.mock.method(kit, 'done');
    const goal = { x: 123, z: 456, name: '제주 성산항' };
    // A journey can start directions on the phone without setting the red pin.
    await press(tour, post, () => { map.phoneGoal = goal; });
    assert.equal(map.dest, null, 'a new choice made during the reach wins');
    const dest = map.dest = routed ? goal : null;
    await press(tour, post);
    assert.equal(done.mock.callCount(), 1);
    assert.equal(map.dest, dest);
    assert.equal(map.phoneGoal, goal);
    assert.ok(messages.at(-1).includes(post.name));
    assert.match(messages.at(-1), /하늘마루, 80 m/);
    assert.doesNotMatch(messages.at(-1), /지도에 표시|XP/);
    tour.start();
    assert.equal(map.dest.label, '하늘마루');
    tour.dispose();
    assert.equal(map.phoneGoal, goal);
    assert.equal(map.dest, dest);
  }
});

test('a building covering the desk during the last steps defers the stamp until the new location', async t => {
  cardStub(t);
  const { enter, kit, map, press, P, messages } = visit('silla');
  const phone = map.dest = map.phoneGoal = { x: 80, z: 10 };
  const done = t.mock.method(kit, 'done');
  let desk;
  kit.props = { add(q) { desk = q; }, remove() {} };
  const tour = enter(), stop = tour.stops[0];
  Object.assign(P, { x: stop.x, z: stop.z + 2.86 });
  tour.step();
  const old = stop.x;
  const choices = [];
  tour.near(choices);
  const reach = choices[0].run();
  for (let i = 0; i < 25; ++i) kit.G.st.seat(1/60);
  const blocked = (q, r) => q.x === old && q.z === stop.z && r === .12;
  kit.G.streamer.collider.hits = blocked;
  assert.equal(desk.redo(), false, 'the hand still owns this desk');
  for (let i = 0; i < 240 && kit.G.st.seat; ++i) kit.G.st.seat(1/60);
  await reach;
  assert.equal(done.mock.callCount(), 0);
  assert.equal(messages.length, 0);
  assert.equal(map.dest, phone);
  desk.redo();
  kit.place = (x, z) => ({ x: x + 19, y: 0, z });
  tour.step();
  assert.equal(stop.x, old + 19);
  await press(tour, stop);
  assert.equal(done.mock.callCount(), 1);
  assert.equal(map.dest.label, '동궁과 월지');
  tour.dispose();
  assert.equal(map.dest, phone);
});

test('a stamp answers a deliberate reach even after the quick input window', async t => {
  cardStub(t);
  const { kit, press, enter, map } = visit('silla');
  const gate = createMessages({ store: { getItem: () => 'min' } });
  const received = [];
  // Like the discovery toast, kit.say has no priority of its own.
  const show = (s, priority) => { if (gate.gate(s, priority)) received.push(s); };
  kit.say = s => show(s);
  kit.G.toast = show;
  const phone = map.dest = map.phoneGoal = { x: 30, z: 50 };
  const done = t.mock.method(kit, 'done');
  let frames = 0;
  let tour = enter();
  await press(tour, tour.stops[0], () => {
    for (; frames < 60 && kit.G.st.seat; frames++) kit.G.st.seat(1/60);
    assert.equal(received.length, 0);
  }, 2.92);
  assert.ok(frames > 48);
  assert.equal(received.length, 1);
  assert.match(received[0], /동궁과 월지.*600 m/);
  tour.dispose();
  tour = enter();
  await press(tour, tour.stops[0], undefined, 2.92);
  assert.equal(received.length, 2);
  assert.match(received[1], /다음 도장 동궁과 월지.*600 m/);
  assert.equal(done.mock.callCount(), 1);
  assert.equal(map.dest, phone);
  tour.dispose();
});

test('automatic play and stale stamp actions do not force a reply', async t => {
  cardStub(t);
  let following = true;
  document.querySelector = s => s.includes('npc-life-btn') && following ? {} : null;
  const { kit, press, enter, hands } = visit('gamcheon');
  kit.G.toast = t.mock.fn();
  const tour = enter(), stop = tour.stops[0];
  await press(tour, stop, () => { following = false; });
  await press(tour, stop, () => { following = true; });
  following = false;
  const passive = tour.press(stop);
  for (let i = 0; i < 240 && kit.G.st.seat; i++) kit.G.st.seat(1/60);
  await passive;
  await press(tour, stop, () => hands.stop());
  await press(tour, stop, () => interruptVisitors(kit.G.st));
  kit.G.npc = { life: { n: { uuid: 'A' } } };
  await press(tour, stop, () => { kit.G.npc.life.n = { uuid: 'B' }; });
  tour.step();
  assert.equal(kit.G.toast.mock.callCount(), 0);
  tour.dispose();
});

test('a solid desk lets hands stamp and pins arrive, but still respects other obstacles', async t => {
  cardStub(t);
  const ui = document.createElement;
  document.createElement = tag => tag === 'canvas' ? { getContext: () => ({
    fillRect() {}, strokeRect() {}, fillText() {}, measureText: () => ({ width: 1 }),
  }) } : ui(tag);
  const { enter, press, kit, P, map } = visit('hwaseong');
  const collider = kit.G.streamer.collider = new ChunkCollider();
  const props = kit.props = createProps(THREE, new THREE.Scene(), () => 0, () => collider);
  const tour = enter(), [desk] = tour.stops, fun = t.mock.method(kit, 'fun');
  t.after(() => { tour.dispose(); props.dispose(); });
  const approach = s => {
    Object.assign(P, { x: s.x, z: s.z + .62 });
    tour.step();
    props.step(P.x, P.z);
    assert.ok(collider.hits(s, .12));
  };
  approach(desk);
  const first = [];
  tour.near(first);
  assert.equal(first[0].label, '도장 찍기');
  const wall = collider.extra.filter(b => b.x0 <= desk.x && b.x1 >= desk.x).map(b => ({ ...b }));
  await press(tour, desk, () => collider.addExtra(wall));
  assert.equal(fun.mock.callCount(), 0);
  collider.removeExtra(wall);
  await press(tour, desk);
  assert.equal(fun.mock.callCount(), 1);
  assert.equal(map.dest.label, '화성행궁');
  // At Paldalmun a passing cleaner used to hide return directions even
  // with a hand on the desk. A carried item or an ongoing action still wins.
  const priority = () => {
    const out = [];
    tour.near(out);
    assert.equal(out.length, 1);
    assert.equal(out[0].label, '도장 수첩 보기');
    return out[0].low;
  };
  const { st } = kit.G;
  assert.ok(priority() < 0 && priority() > -1);
  st.yaw = 0;
  assert.equal(priority(), 1.2, 'turn away to talk to the passer-by');
  st.yaw = Math.PI;
  P.z = desk.z + 1.5;
  assert.equal(priority(), 1.2, 'outside hand reach');
  P.z = desk.z - .7;
  st.yaw = 0;
  assert.equal(priority(), 1.2, 'behind the desk');
  st.yaw = Math.PI;
  await press(tour, desk);
  assert.equal(fun.mock.callCount(), 1);
  const next = tour.stops.find(s => s.name === map.dest.label);
  Object.assign(P, { x: next.x, z: next.z + 25 });
  tour.step();
  props.step(P.x, P.z);
  assert.ok(collider.hits(next, .12));
  assert.ok(map.dest);
  approach(next);
  assert.equal(map.dest, null);
  await press(tour, next);
  assert.equal(fun.mock.callCount(), 2);
});
