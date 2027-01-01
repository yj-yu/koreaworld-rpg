import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createHarbours } from '../public/harbours/runtime.js';
import { lines, poseAt, STAY, OUT } from '../public/harbours/service.js';

// Possession changes the purse without replacing the game or the player
// state. Dispatch the same event as the game, including the outgoing id.
function client(t) {
  const events = new EventTarget();
  const previous = globalThis.__game;
  const add = globalThis.addEventListener, remove = globalThis.removeEventListener;
  globalThis.addEventListener = events.addEventListener.bind(events);
  globalThis.removeEventListener = events.removeEventListener.bind(events);
  const pos = new THREE.Vector3(), charges = [], loads = [], advances = [];
  let id = 'me';
  const purse = {
    stats: () => ({ won: 2e6 }),
    addWon: n => { charges.push([id, n]); return true; },
  };
  const game = globalThis.__game = {
    st: { pos, mode: 'walk', yaw: 0, camYaw: 0 }, hour: 12, weekday: 3, // no weekend or holiday surcharge, whatever day the test runs
    cruise: { pose() {}, hide() {} },
    streamer: { hasTerrainAt: () => true },
    npc: { advClock: minutes => advances.push(minutes) },
    ensureQuests: async () => purse,
    teleport(x, z) { loads.push([x, z]); pos.set(x, 0, z); },
  };
  const boats = { find: () => 0, steer() {}, clear: () => [], free() {} };
  const api = createHarbours({ THREE, scene: new THREE.Scene(), boats });
  t.after(() => {
    api.dispose();
    Object.assign(globalThis, { __game: previous, addEventListener: add, removeEventListener: remove });
  });
  function change(next, fresh = false) {
    const prev = id;
    id = next;
    events.dispatchEvent(new CustomEvent('koop:body', { detail: { id, prev, fresh } }));
  }
  function seek(p, u) {
    api.clock.now = () => 1000 * (p.l.shift + p.l.P * 5 + u);
  }
  function board(p, u) {
    seek(p, u);
    const loc = poseAt(p.l, p.e, api.now(p.l));
    pos.set(loc.x, 5, loc.z);
    api.update(.016, pos, 12);
    assert.equal(api.ride?.P, p);
  }
  return { api, pos, game, charges, loads, advances, change, seek, board, purse };
}

test('unused fares follow the original passenger at every actual port', async t => {
  const { api, charges, change, seek } = client(t);
  assert.equal(api.ports.length, 2 * lines.length);
  for (const p of api.ports) {
    seek(p, OUT + 5);
    await api.buy(p);
  }
  const tickets = api.ports.map(p => p.ticket);
  const last = api.ticket;
  change('resident', true);
  assert.equal(api.ticket, null);
  assert.ok(api.ports.every(p => p.ticket === null));
  globalThis.__game.weekday = 3; // Weekday return tariff from Yeokpo to Yeosu.
  const selected = api.ports.find(p => p.id === 'yeondo');
  seek(selected, OUT + 5);
  await api.buy(selected);
  const local = api.ticket;
  assert.deepEqual(charges.at(-1), ['resident', -21200]);
  assert.ok(api.ports.every(p => p === selected || !p.ticket));
  change('me');
  assert.equal(api.ticket, last);
  for (const [i, p] of api.ports.entries()) {
    assert.equal(p.ticket, tickets[i]);
    seek(p, OUT + 5);
    await api.buy(p);
  }
  assert.equal(charges.length, tickets.length + 1);
  change('resident');
  assert.equal(api.ticket, local);
  change('me');
  change('resident', true);
  assert.equal(api.ticket, null, 'a newly seeded body inherited a forgotten ticket');
});

test('a Jawol ticket keeps its purchase fare when the passenger or weekday changes', async t => {
  const { api, game, charges, change, seek } = client(t);
  const p = api.ports.find(p => p.id === 'jawol');
  game.weekday = 2;
  seek(p, OUT + 5);
  await api.buy(p);
  const first = p.ticket;
  assert.deepEqual(charges, [['me', -19300]]);
  for (const [day, id] of [[6, 'saturday'], [0, 'sunday']]) {
    game.weekday = day;
    change(id, true);
    await api.buy(p);
    assert.deepEqual(charges.at(-1), [id, -21200]);
    change('me');
    await api.buy(p);
    assert.equal(p.ticket, first);
  }
  assert.equal(charges.length, 3, 'no second charge for the weekday ticket');
});

test('a late counter sale cannot debit the next wallet or unlock another purchase', async t => {
  const { api, charges, game, purse, change, seek } = client(t);
  const p = api.ports.find(p => p.id === 'pohang');
  seek(p, OUT + 5);
  const requests = [];
  game.ensureQuests = () => new Promise(resolve => requests.push(resolve));
  const first = api.buy(p);
  change('guest', true);
  const second = api.buy(p);
  assert.equal(requests.length, 2);
  requests[0](purse);
  await first;
  assert.deepEqual(charges, []);
  assert.equal(api.ticket, null);
  const repeat = api.buy(p);
  assert.equal(requests.length, 2);
  requests[1](purse);
  await Promise.all([second, repeat]);
  assert.equal(charges.length, 1);
  assert.equal(charges[0][0], 'guest');
});

test('returning to the same body does not revive its earlier onboard payment', async t => {
  const { api, charges, game, purse, change, board } = client(t);
  const p = api.ports.find(p => p.id === 'jeodong2');
  const requests = [];
  game.ensureQuests = () => new Promise(resolve => requests.push(resolve));
  board(p, STAY - 4);
  change('guest', true);
  change('me');
  board(p, STAY - 4);
  assert.equal(requests.length, 2);
  requests[0](purse);
  await new Promise(setImmediate);
  assert.deepEqual(charges, []);
  requests[1](purse);
  await new Promise(setImmediate);
  assert.equal(charges.length, 1);
  assert.equal(api.ticket, p.ticket);
});

for (const loading of [false, true]) {
  test('switching bodies during ' + (loading ? 'streaming' : 'fade') + ' cancels the original crossing', async t => {
    const { api, pos, advances, loads, charges, change, seek, board } = client(t);
    const p = api.ports.find(p => p.id === 'mokpo');
    seek(p, OUT + 5);
    await api.buy(p);
    const saved = api.ticket;
    board(p, OUT + 5);
    seek(p, STAY + p.l.T + 5);
    api.update(.016, pos, 12);
    assert.equal(api.jump?.from, p);
    if (loading) api.update(.7, pos, 12);
    change('guest', true);
    pos.set(1200, 4, 800);
    const here = pos.clone();
    await new Promise(setImmediate);
    api.update(.7, pos, 12);
    api.update(21, pos, 12);
    assert.equal(api.ride, null);
    assert.equal(api.jump, null);
    assert.deepEqual(pos, here);
    assert.deepEqual(advances, loading ? [p.l.min] : []);
    assert.equal(loads.length, Number(loading));
    change('me');
    assert.equal(api.ticket, saved);
    assert.equal(charges.length, 1);
  });
}

for (const reason of ['wind', 'fog', 'end']) {
  test('pending counter payment respects a new service hold: ' + reason, async t => {
    const { api, game, charges, purse, seek } = client(t);
    const p = api.ports.find(p => p.id === 'mokpo');
    seek(p, OUT + 5);
    let release;
    game.ensureQuests = () => new Promise(resolve => { release = resolve; });
    const purchase = api.buy(p);
    if (reason === 'end') game.hour = 21;
    else game.weather = reason === 'wind' ? { mode: 'wind' } : { liveOn: true, foggy: true };
    assert.equal(api.goes(p), false);
    release(purse);
    await purchase;
    assert.deepEqual(charges, []);
    assert.equal(p.ticket, null);
    game.weather = null;
    game.hour = 12;
    game.ensureQuests = async () => purse;
    await api.buy(p);
    assert.equal(charges.length, 1);
    assert.ok(p.ticket);
  });
}

test('a confirmed sailing keeps its fare when weather changes offshore', async t => {
  const { api, game, charges, purse, seek } = client(t);
  const p = api.ports.find(p => p.id === 'yeosu');
  seek(p, STAY + 2);
  let release;
  game.ensureQuests = () => new Promise(resolve => { release = resolve; });
  const purchase = api.buy(p);
  game.weather = { mode: 'wind' };
  assert.equal(api.goes(p), true);
  release(purse);
  await purchase;
  assert.equal(charges.length, 1);
  assert.ok(p.ticket);
});
