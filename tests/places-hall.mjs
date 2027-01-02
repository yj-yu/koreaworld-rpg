// 실내 진입 중 취소, 이전 방문의 늦은 완료, 정상 출입을 실제 hall.js로 확인한다.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { getEventListeners } from 'node:events';
import { mock } from 'node:test';
import * as THREE from 'three';

const noop = () => {}, fade = { style: {} }, timers = [], clock = globalThis.setTimeout, doc = globalThis.document;
const hooks = registerHooks({ load(url, ctx, next) {
  if (!url.endsWith('/public/interact/indoor-ui.js')) return next(url, ctx);
  return { format: 'module', shortCircuit: true, source: 'export function indoorUi() { return { draw() {} }; }' };
} });
try {
  globalThis.document = { getElementById: () => fade, body: { classList: { add: noop, remove: noop } }, head: { append: noop }, createElement: () => ({}) };
  const { openHall, hallNow } = await import('../public/places/hall.js');
  globalThis.setTimeout = (f, ms) => timers.push({ f, ms });
  const advance = async ms => {
    const i = timers.findIndex(t => t.ms === ms); assert.ok(i >= 0);
    timers.splice(i, 1)[0].f(); await new Promise(setImmediate);
  };
  const pos = new THREE.Vector3(7, 3, 9), st = { mode: 'walk', pos, yaw: .24, camYaw: .81, camPitch: .43, camDist: 7 };
  const g = { camera: new THREE.PerspectiveCamera(), scene: new THREE.Scene(), st, renderer: { render: noop }, getPerson: () => null };
  const K = { THREE, g, cue: noop, tr: s => s, hour: () => 12 };
  let builds = 0, enters = 0, releases = 0, drops = 0, finish;
  const build = () => {
    builds++;
    const group = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    mesh.geometry.addEventListener('dispose', () => drops++); group.add(mesh);
    return { group, start: { x: 2, z: 3, yaw: 1 }, dispose() { releases++; } };
  };
  const open = (f = build) => openHall(K, { name: '대합실', build: f, onEnter() { enters++; } });
  const outside = () => {
    assert.ok(!hallNow() && !st.home && !st.seat); assert.equal(g.renderer.render, noop);
    assert.equal(g.camera.layers.mask, 1); assert.equal(st.camDist, 7); assert.equal(st.camPitch, .43);
  };
  // The phone can switch back to the original citizen without teleporting.
  // The event fires while the room still belongs to the outgoing one.
  const events = new EventTarget(), listenerNames = ['addEventListener', 'removeEventListener'];
  const descriptors = listenerNames.map(k => Object.getOwnPropertyDescriptor(globalThis, k));
  const enter = () => openHall(K, { name: '관람석', build: () => ({ group: new THREE.Group(), start: { x: 2, z: 3 } }) });
  try {
    for (const k of listenerNames) globalThis[k] = events[k].bind(events);
    const visiting = enter(); await advance(360);
    const room = await visiting;
    room.move(6, -5, 2);
    assert.deepEqual(pos.toArray(), [11, 5, 1]);
    events.dispatchEvent(new Event('koop:body-save'));
    assert.equal(st.home, room, 'a save can still be cancelled');
    events.dispatchEvent(new Event('koop:body'));
    outside();
    assert.deepEqual(pos.toArray(), [7, 3, 9], 'leave through the door before changing citizens');
    assert.equal(getEventListeners(events, 'koop:body').length, 0);

    const travel = enter(); await advance(360);
    (await travel).move(6, -5, 2);
    pos.set(101, 5, 18);
    events.dispatchEvent(new Event('koop:body'));
    outside();
    assert.deepEqual(pos.toArray(), [101, 5, 18], 'an independent move wins over the door');

    const takeover = enter(); await advance(360);
    await takeover;
    Object.assign(st, { seat: noop, camDist: 8.45, camPitch: .48, camYaw: .75 });
    events.dispatchEvent(new Event('koop:body'));
    assert.ok(!hallNow() && !st.home);
    assert.equal(st.seat, noop);
    assert.deepEqual([st.camDist, st.camPitch, st.camYaw], [8.45, .48, .75]);
    Object.assign(st, { seat: null, camDist: 7, camPitch: .43 });
    const interrupted = enter();
    events.dispatchEvent(new Event('koop:body'));
    outside();
    await advance(360);
    assert.equal(await interrupted, null);
    assert.equal(getEventListeners(events, 'koop:body').length, 0);
  } finally {
    listenerNames.forEach((k, i) => descriptors[i] ? Object.defineProperty(globalThis, k, descriptors[i]) : delete globalThis[k]);
  }
  const fading = open(); K.closed = true; await advance(360);
  assert.equal(await fading, null); assert.equal(builds, 0); assert.equal(await open(), null); outside();
  K.closed = false;
  const pending = open(() => new Promise(r => { finish = r; })); await advance(360);
  K.closed = true; finish(build()); assert.equal(await pending, null); outside();
  assert.equal(drops, 1); assert.equal(releases, 1);
  // 셰이더가 다 될 때까지 막을 열지 않고, 그 사이 거리는 그대로 그려진다. 기다리다 지역을 떠나면 실내는 버려진다.
  // The timer queue is manual. Make the first compile cross the 6 ms
  // budget in roomShaders, then test the fast path on the next visit.
  let now = 0;
  mock.method(performance, 'now', () => now);
  let ready = false, orders = 0; const program = { isReady: () => ready };
  const order = { isWebGLRenderer: true, extensions: { has: () => true }, properties: { get: () => ({ currentProgram: program }) }, compile(at) { if (!orders) now += 8; const made = new Set(); at.traverse(o => { orders++; made.add(o.material); }); return made; } };
  K.closed = false; Object.assign(g.renderer, order);
  const tick = async () => { const i = timers.findIndex(t => t.ms >= 16 && t.ms <= 100); assert.ok(i >= 0, 'the hall waits for its shaders'); timers.splice(i, 1)[0].f(); await new Promise(setImmediate); };
  const old = open(); await advance(360); assert.equal(orders, 1);
  assert.equal(enters, 0); assert.equal(fade.style.opacity, 1);
  await advance(0); // yield before polling, even on a fast test machine
  await tick(); await tick();
  assert.ok(hallNow() && !st.home && !st.seat); assert.equal(g.renderer.render, noop); assert.equal(fade.style.opacity, 1); assert.equal(enters, 0);
  K.closed = true; pos.set(31, 2, 8); await tick(); assert.equal(await old, null); outside();
  assert.deepEqual(pos.toArray(), [31, 2, 8]); assert.equal(drops, 2); assert.equal(releases, 2);
  // 셰이더가 다 되면 들어간다.
  K.closed = false;
  const yaw = st.yaw, camYaw = st.camYaw, next = open(); await advance(360); await tick(); assert.equal(enters, 0); ready = true; await tick();
  const hall = await next; assert.equal(enters, 1); assert.equal(fade.style.opacity, 0); assert.ok(st.home.active); assert.notEqual(g.renderer.render, noop);
  hall.move(8, 9, 0); hall.exit(); hall.exit(); outside();
  assert.deepEqual(pos.toArray(), [31, 2, 8]); assert.equal(st.yaw, yaw + Math.PI); assert.equal(st.camYaw, camYaw + Math.PI);
  assert.equal(builds, 3); assert.equal(releases, 3); assert.equal(drops, 3);
  // 로딩이 끝나기 전에도 즉시 다음 방문을 허용하고 늦은 결과는 폐기한다.
  const visit = new AbortController(); K.signal = visit.signal;
  const late = open(() => new Promise(r => { finish = r; })); await advance(360);
  visit.abort(); outside(); assert.equal(fade.style.opacity, 0);
  const newer = new AbortController(); K.signal = newer.signal;
  const later = open(); finish(build()); assert.equal(await late, null);
  assert.equal(fade.style.opacity, 1); await advance(360); const active = await later;
  assert.ok(active.active); newer.abort(); outside(); assert.equal(drops, 5);
  K.signal = undefined;
  const moved = open(); st.tpFrom = []; await advance(360);
  assert.equal(await moved, null); outside(); assert.equal(builds, 5);
  // The door was chosen by the previous player. A subway round trip
  // can also put the same person at the door without changing tpFrom.
  const { interruptVisitors } = await import('../public/lib/visitor.js');
  g.npc = { life: { n: { uuid: 'customer' } } };
  for (const interruption of ['body', 'metro', 'seat']) {
    const waiting = open();
    const other = () => true;
    if (interruption === 'body') g.npc.life.n.uuid = 'next';
    if (interruption === 'metro') interruptVisitors(st);
    if (interruption === 'seat') st.seat = other;
    await advance(360);
    assert.equal(await waiting, null, interruption);
    if (interruption === 'seat') { assert.equal(st.seat, other); st.seat = null; }
    outside();
  }
  assert.equal(builds, 5, 'no room work on a cancelled entry');

  const entering = open(); await advance(360);
  const shop = await entering;
  const offer = { x: 2, z: 3, r: 1.5, label: '차', run: () => ++teaOrders };
  let teaOrders = 0;
  const first = [];
  shop.offer(first, offer);
  assert.equal(first[0].run(first[0]), 1);
  shop.move(7, 3);
  first[0].run(first[0]);
  assert.equal(teaOrders, 1);
  shop.move(2, 3);

  let openForOrders = true;
  const teaOptions = [];
  shop.offer(teaOptions, { ...offer, ok: () => openForOrders });
  openForOrders = false;
  teaOptions[0].run(teaOptions[0]);
  assert.equal(teaOrders, 1);

  // The same stop key must not release the next activity.
  shop.pose({ x: 2, z: 3 });
  const stops = [];
  shop.near(stops);
  const nextPose = shop.pose({ x: 2, z: 3 });
  stops[0].run(stops[0]);
  assert.equal(shop.posed, nextPose);
  shop.stand();

  const queued = [];
  shop.offer(queued, offer);
  g.npc.life.n.uuid = 'later';
  queued[0].run(queued[0]);
  assert.equal(teaOrders, 1, 'a stale indoor purchase');
  assert.equal(st.seat(.02), false);
  outside();
  const lastRoom = open(); await advance(360);
  const loaded = await lastRoom;
  const nextSeat = () => true;
  st.seat = nextSeat; st.camDist = 9; st.camPitch = .55;
  pos.set(90, 0, 50);
  g.renderer.render(g.scene, g.camera);
  assert.equal(loaded.closed, true);
  assert.equal(st.seat, nextSeat);
  assert.equal(st.camDist, 9);
  assert.equal(st.camPitch, .55);
  assert.deepEqual(pos.toArray(), [90, 0, 50]);
  assert.equal(g.renderer.render, noop);
  assert.ok(!hallNow() && !st.home);
  assert.equal(releases, 7);
  assert.equal(drops, 7);

  // Exercise the real prompts, renderer wrapper and game input. Only the
  // canvas, clock and wallet are stand-ins for the browser.
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ({ width: 10, addColorStop() {} })) });
  const screen = Object.assign(new EventTarget(), { width: 800, height: 600 });
  const keys = new EventTarget(), saved = new Map();
  const draw = () => g.renderer.render(g.scene, g.camera);
  const flush = () => new Promise(setImmediate);
  const received = [];
  const promptAt = (room, x, z, y, icon) => {
    const out = [];
    room.move(x, z, y); room.near(out);
    const q = out.find(a => a.icon === icon);
    assert.ok(q, 'missing ' + icon);
    return q.run(q);
  };
  try {
    for (const [k, v] of Object.entries({ window: { __game: g }, addEventListener: keys.addEventListener.bind(keys),
      removeEventListener: keys.removeEventListener.bind(keys), innerWidth: 800, innerHeight: 600 })) {
      saved.set(k, globalThis[k]); globalThis[k] = v;
    }
    g.renderer.domElement = screen;
    document.createElement = () => ({ getContext: () => ctx, style: {}, setAttribute: noop, remove: noop });
    document.getElementById = name => name === 'sl-pic' ? null : fade;
    document.body.classList.contains = () => false;
    let photos = 0;
    document.body.append = c => { if (c.id === 'sl-pic') photos++; };
    Object.assign(K, { x: 0, z: 0, low: true, ground: () => 0, dark: () => 0, add: noop, solid: noop,
      reward: (id, xp, opt) => received.push([id, opt?.fx]), toast: noop, ask: async () => 0, prompt: (out, q) => out.push(q) });
    const { create } = await import('../public/places/starfield-library.js');
    const { PHOTO, LO } = await import('../public/places/starfield-library-hall.js');
    await import('../public/street/encounters.js');
    const site = await create(K), doors = [];
    site.near(0, 0, doors);
    const visit = doors[0].run();
    await flush(); await advance(360); await visit;
    const library = hallNow();
    assert.ok(library?.active);
    received.length = 0;
    for (const action of ['timeout', 'cancel', 'draw']) {
      const taking = promptAt(library, PHOTO.x, PHOTO.z, LO, '📸');
      await flush();
      for (const ms of [900, 900, 900, 500]) await advance(ms);
      if (action === 'timeout') await advance(1500);
      if (action === 'cancel') library.stand();
      draw(); await flush();
      if (library.posed) await advance(700);
      await taking;
      assert.equal(photos, action === 'draw' ? 1 : 0, action);
      assert.deepEqual(received, action === 'draw' ? [['photo', 'fun']] : [], action);
    }
    library.exit(); site.dispose();

    // The real terminal uses one prompt for whichever seat is closest and vacant.
    const terminal = await import('../public/places/express-terminal-hall.js');
    const { BAYS } = await import('../public/places/express-terminal-plan.js');
    const id = 'gyeongbu', bays = BAYS[id];
    const cell = Object.fromEntries(bays.map(b => [id + b.n, [0, 0, 1, 1]]));
    const enteringTerminal = terminal.enter(K, id, 1, { pic: { cell, map: new THREE.Texture() },
      yards: [{ y: { id }, list: bays.map(() => ({ on: false })) }] });
    await advance(360);
    const hall = await enteringTerminal, { seats, V } = hall.plan.test;
    const seatOffer = ([x, z]) => {
      hall.move(x, z, 0);
      const options = [];
      hall.near(options);
      return options.find(q => q.icon === '🪑');
    };
    V.list.length = 0;
    const left = seats[0], right = seats.find(s => {
      const d = Math.hypot(s[0] - left[0], s[1] - left[1]);
      return d > .5 && d < 1.2;
    });
    assert.ok(right);
    const stale = seatOffer(left);
    const fresh = seatOffer(right);
    stale.run(stale);
    assert.equal(hall.posed, null, 'the old prompt must not choose the next chair');
    V.list.push({ x: right[0], z: right[1] });
    seatOffer(right);
    fresh.run(fresh);
    assert.equal(hall.posed, null, 'the seat has been taken');
    V.list.pop();
    const current = seatOffer(right);
    current.run(current);
    assert.deepEqual(hall.posed.at, { x: right[0], z: right[1], yaw: right[2] });
    hall.stand();
    assert.ok([hall.at.x, hall.at.z].every(Number.isFinite));
    const again = seatOffer(right);
    again.run(again);
    // A pending stand-up normally steps half a metre into the aisle.
    // An independent move has already placed us outside the room.
    pos.set(101, 5, 18);
    keys.dispatchEvent(new Event('koop:body'));
    assert.equal(hall.closed, true);
    assert.deepEqual(pos.toArray(), [101, 5, 18]);
    hall.exit();


    const { enter } = await import('../public/places/haebangchon-market.js');
    const arcade = enter(K, { coin: 1 }, noop);
    await advance(360);
    const room = await arcade, game = K.market.W.game;
    let calls = 0, debits = 0, approve;
    K.pay = async (won, { valid } = {}) => {
      assert.equal(won, 500); calls++;
      if (!await new Promise(r => { approve = r; }) || valid && !valid()) return false;
      debits++; return true;
    };
    const round = promptAt(room, -13, 2.75, 0, '🕹️');
    approve(true); await round;
    const tap = () => screen.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'touch' }));
    game.state.over = true; game.ev = 'over'; draw();
    now += 1000;
    tap(); tap(); assert.equal(calls, 2);
    approve(false); await flush(); assert.ok(game.over);
    tap(); assert.equal(calls, 3, 'retry a declined payment');
    approve(true); await flush(); assert.ok(game.on && !game.over);
    game.state.over = true; game.ev = 'over'; draw();
    now += 1000;
    tap(); assert.equal(calls, 4);
    room.stand();
    const otherPose = room.pose({ x: -13, z: 2.75 });
    approve(true); await flush();
    assert.equal(debits, 2);
    assert.equal(room.posed, otherPose);
    assert.equal(game.on, false);
    room.exit();
    tap(); assert.equal(calls, 4);
  } finally {
    for (const [k, v] of saved) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  }

  console.log('[PASS] 실내 로딩 취소와 재방문');
} finally {
  mock.restoreAll(); hooks.deregister(); globalThis.setTimeout = clock;
  if (doc === undefined) delete globalThis.document; else globalThis.document = doc;
}
