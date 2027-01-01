// Run with node tests/open-rooms.mjs. One sign, its window and the light on
// the pavement must agree with the action at the door, including after a swap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shopTrades } from '../public/interact/city-interact.js';
import { createShopClock, paintHours } from '../public/props-ext/shop-clock.js';
import * as THREE from 'three';
import { createShopFrames, shopShut } from '../public/props-ext/shop-frames.js';
import { isOpenAt } from '../public/lib/shop-hours.js';
import { emptied, emptiedTile } from '../public/lib/emptied-zones.js';
import { nextGameDay } from '../public/lib/game-day.js';
import { planChunkSigns, setSignBrands } from '../src/signs.js';

const json = key => JSON.parse(readFileSync(new URL('../public/data/' + key + '.json', import.meta.url)));
const J = json('city-interact'), { brands, look } = json('sign-brands');
setSignBrands(brands, look);
const { shopSchedule, tradeOf } = shopTrades(J);
const samples = [[4, '보람은행'], [0, '아람호프'], [2, '아람의원'], [1, 'CU 성수'], [1, '이름표']];
const list = samples.map(([cat, name], i) => [i * 5 + 2.5, 11, 0, cat, name]);
const ctx = {
  blds: [{ pts: [0, 0, 25, 0, 25, 10, 0, 10], x0: 0, x1: 25, z0: 0, z1: 10, top: 15, k: 3 }],
  shop: {
    pos: new Float32Array([0, 0, 10, 25, 0, 10, 25, 4.2, 10, 0, 4.2, 10]),
    norm: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uv: new Float32Array([37, 1024, 42, 1024, 42, 1025, 37, 1025]),
  },
  heightAt: () => 0, pip: (x, z) => x >= 0 && x <= 25 && z >= 0 && z <= 10,
};
// Outside the Seoul register a shop can also occupy the spare windows
// around it. They follow the same door, with no extra business or hours.
{
  const wide = [];
  let windows;
  const shops = planChunkSigns(list.slice(0, 2), { ...ctx, trackRooms: true, wide,
    rooms(rooms, open, pairs) { windows = { rooms, open, occupants: new Uint32Array(pairs) }; },
  }).filter(p => p[6] < 5);
  assert.equal(shops.length, 2);
  assert.ok(wide.length >= 3);
  const indices = new Map();
  for (let i = 0; i < windows.occupants.length; i += 2) {
    const [slot, sign] = windows.occupants.subarray(i, i + 2);
    assert.ok(!indices.has(slot));
    indices.set(slot, sign);
  }
  assert.equal(indices.size, shops.length + wide.length / 3);
  for (let i = 0; i < wide.length; i += 3) {
    const bay = Math.floor(wide[i] / 5), name = wide[i + 2];
    assert.equal(shops[indices.get(bay)][8], name);
    const door = list.find(s => s[4] === name);
    assert.equal(indices.get(bay), indices.get(Math.floor(door[0] / 5)));
  }
}

let data;
const plain = planChunkSigns(list, ctx);
const placed = planChunkSigns(list, { ...ctx, trackRooms: true,
  rooms(rooms, open, pairs) { data = { rooms, open, occupants: new Uint32Array(pairs) }; },
});
assert.deepEqual(plain.map(p => p.slice(1)), placed.map(p => p.slice(1)));
const info = placed.filter(p => p[6] < 5).map(([f, t, , , y, , fl, cat, name]) =>
  [f[0] + f[8] * t, f[1] + f[9] * t, y, name, cat, f[6], f[7], fl]);
assert.equal(data.occupants.length, samples.length * 2);
const original = data.rooms.slice(), night = [...data.open], slots = new Map();
for (let i = 0; i < data.occupants.length; i += 2) {
  const slot = data.occupants[i], sign = info[data.occupants[i + 1]];
  assert.equal(sign[3], samples[slot][1]);
  slots.set(tradeOf(sign).k, [slot, sign]);
}
assert.equal(slots.size, samples.length);
assert.equal(shopSchedule(slots.get('info')[1]), null);
const word = a => new Uint32Array(a.buffer, a.byteOffset, a.length);
const panel = (dir, count = 5) => [0, 0, 1, 0, 0, 1, 0, 4.2, 5, 37, dir, count, 0, 0, 0];
const stamp = day => Date.parse(day + 'T12:00:00+09:00');
const realNow = Date.now, friday = stamp('2027-03-12');
const pos = { x: 12, z: 8 }, mesh = { id: 2, userData: { signInfo: info } };
const geo = { id: 1, userData: data }, tile = { tx: 0, tz: 0, group: { userData: { shopGeo: geo } }, signMesh: mesh };
const tiles = new Map([['0,0', tile]]);
let uploads = 0, hour = 10;
const relief = { tiles, hoursRevision: 0, updateRooms(group, g) {
  assert.equal(group.userData.shopGeo, g);
  uploads++;
} };
const game = { camera: { position: pos }, streamer: { relief }, interact: { shopSchedule, metroHour: () => hour } };
const tick = createShopClock();
function advance(h) {
  hour = h;
  for (let i = 0; i < 24; i++) tick(game, 10);
  assert.equal(relief.hoursRevision, uploads);
}
try {
  Date.now = () => friday;
  for (const h of [10, 13.5, 16, 17, 23]) {
    advance(h);
    for (const [k, [slot, sign]] of slots) {
      const state = data.hours.get(slot), bits = word(data.rooms)[0] >> (2 * slot) & 3;
      if (k === 'info') { assert.equal(state, undefined); assert.equal(bits, 0); continue; }
      const id = sign[3] + '@' + Math.round(sign[0]) + ',' + Math.round(sign[1]);
      assert.equal(state, isOpenAt(k, h, J, friday, id));
      assert.equal(mesh.userData.serviceHours.get(sign), state);
      assert.equal(bits, state ? 2 : 1);
      assert.equal(shopShut(panel(1), slot, 0, 1, data.open, data.hours), !state);
      assert.equal(shopShut(panel(-1), 4 - slot, 1, 0, data.open, data.hours), !state);
    }
    const old = uploads;
    advance(h + .01);
    assert.equal(uploads, old);
  }
  advance(10);
  assert.equal(data.hours.get(slots.get('bank')[0]), true);
  nextGameDay();
  advance(10);
  assert.equal(data.hours.get(slots.get('bank')[0]), false);
  // Live display while a replacement tile is still being prepared.
  tiles.set('0,0', { tx: 0, tz: 0, waiting: true, back: tile });
  advance(1);
  const [pub, sign] = slots.get('pub');
  assert.equal(data.hours.get(pub), isOpenAt('pub', 1, J, friday + 864e5,
    sign[3] + '@' + Math.round(sign[0]) + ',' + Math.round(sign[1])));
  pos.x = 980;
  advance(1);
  assert.deepEqual(data.rooms, original);
  assert.deepEqual([...data.open], night);
  assert.equal(mesh.userData.serviceHours.size, 0);
  pos.x = 12;
  advance(1);
  assert.equal(data.hours.has(pub), true);
} finally { Date.now = realNow; }

// All four vertices receive identical words and retain both room-kind words.
// A closed room followed by a different open room clears just the stale bit.
for (const start of [0, 1, 37, 446, 1015]) {
  const colors = new Float32Array(Array(4).fill([-1 - start, 0x54321, 0xabcde]).flat());
  const before = colors.slice();
  let prev = new Map();
  for (let i = 0; i < 10; i++) {
    const next = new Map([[i, true], [(i + 1) % 10, false]]);
    paintHours(colors, prev, next);
    assert.ok(Number.isFinite(colors[0]) && colors[0] >= 2);
    for (let j = 0; j < 12; j += 3) {
      assert.equal(word(colors)[j] >>> 20 & 1023, start);
      assert.equal(word(colors)[j] & 0xfffff, 2 << (2 * i) | 1 << (2 * ((i + 1) % 10)));
      assert.equal(colors[j + 1], before[j + 1]);
      assert.equal(colors[j + 2], before[j + 2]);
    }
    prev = next;
  }
  paintHours(colors, prev, new Map());
  assert.deepEqual(colors, before);
}

// The clock may yield mid-tile. A new minute does not starve the last layer,
// and an interrupted pass must never paint into an evicted one.
const queue = createShopClock();
function busy(id) {
  const rows = Array.from({ length: 24 }, (_, i) => [i, 10, 2.4, '보람은행', 4, 0, 1, 1]);
  const g = { id, userData: { rooms: new Float32Array(36).fill(-1),
    occupants: new Uint32Array(rows.flatMap((s, i) => [16 * (i >> 3) + (i & 7), i])) } };
  return { tx: 0, tz: 0, group: { userData: { shopGeo: g } }, signMesh: { id, userData: { signInfo: rows } } };
}
tiles.clear();
for (let k = 0; k < 6; k++) tiles.set(k, busy(k + 2));
const retired = tiles.get(0);
queue(game, 0);
tiles.set(0, busy(10));
for (let i = 1; i <= 70; i++) { hour = 9 + i / 60; queue(game, 0); }
assert.equal(retired.signMesh.userData.serviceHours, undefined);
for (const e of tiles.values()) assert.equal(e.signMesh.userData.serviceHours?.size, 24);

// Jegi 6 has moved out: shops, offices and bays without a shop of the map keep their shutters down all day, across the street nothing changes.
{
  const [x, z] = [5440, -2250], wall = (at, side) => [at - 5, 0, side, at + 5, 0, side, at + 5, 4, side, at - 5, 4, side];
  assert(emptied(x, z) && !emptied(x, z + 40) && emptiedTile(10, -5) && !emptiedTile(0, 0));
  const signs = [[x - 5, z, 2, '홍파슈퍼', 1], [x - 2, z, 2, '하나부동산', 1], [x, z + 40, 2, '홍파슈퍼', 1]].map(s => [...s, 0, 1, 1]);
  for (const s of signs.slice(0, 2)) assert.equal(shopSchedule(s)(12, friday), false);
  const rooms = new Float32Array(36); rooms.fill(-38, 0, 12); rooms.fill(-38, 24);
  const geo = { id: 90, userData: { rooms, occupants: new Uint32Array([0, 0, 1, 1, 32, 2]) }, attributes: {
    position: { array: new Float32Array([...wall(x, z + 1), ...wall(x + 20, z + 1), ...wall(x, z + 40)]) },
    normal: { array: new Float32Array(Array(12).fill([0, 0, 1]).flat()) },
    uv: { array: new Float32Array(Array(3).fill([37, 1024, 40, 1024, 40, 1025, 37, 1025]).flat()) },
  } };
  const relief = { tiles: new Map([['10,-5', { tx: 10, tz: -5, group: { userData: { shopGeo: geo } }, signMesh: { id: 91, userData: { signInfo: signs } } }]]), updateRooms() {} };
  const clock = createShopClock(), at = { camera: { position: { x, z } }, streamer: { relief }, interact: { shopSchedule, metroHour: () => 12 } };
  for (let i = 0; i < 24; i++) clock(at, 10);
  for (const slot of [0, 1, 2, 16, 18]) assert.equal(geo.userData.hours.get(slot), false, 'bay ' + slot);
  assert.equal(geo.userData.hours.get(32), true);
  for (const wall of [0, 12]) { assert.equal(word(rooms)[wall] >>> 20 & 1023, 37); assert.equal(word(rooms)[wall] & 63, 21); }
}

// A wall can change after the front builder has read the signs but before
// it has published the geometry. A hidden replacement must not own doors.
{
  const oldGame = globalThis.__game, oldCancel = globalThis.cancelAnimationFrame;
  const scene = new THREE.Scene();
  const fixture = id => {
    const attrs = {};
    for (const [key, name] of [['pos', 'position'], ['norm', 'normal'], ['uv', 'uv']])
      attrs[name] = new THREE.BufferAttribute(ctx.shop[key], key === 'uv' ? 2 : 3);
    return { tx: 0, tz: 0, signMesh: { id, userData: { rects: info.flatMap(([x, z]) => [x, z, 3.23, 4.1, 2, 0, 1]) } },
      group: { userData: { shopGeo: { id, attributes: attrs, userData: { hours: new Map([0, 1, 2, 3, 4].map(slot => [slot, true])) } } } } };
  };
  const past = fixture(3), arriving = fixture(4), street = new Map([['0,0', { ...arriving, waiting: true, back: past }]]);
  globalThis.__game = { camera: { position: pos }, scene, streamer: { relief: { tiles: street, hoursRevision: 0 } } };
  globalThis.cancelAnimationFrame = () => {};
  const frames = createShopFrames({ THREE }, scene);
  try {
    for (let i = 0; i < 10; i++) frames.tick(0);
    assert.equal(globalThis.__shopFrames.busy, true);
    street.clear();
    for (let i = 0; i < 20; i++) frames.tick(20);
    assert.equal(globalThis.__shopFrames.bays, 0);
    assert.equal(scene.userData.shopDoors.length, 0);
    street.set('0,0', { ...arriving, waiting: true, back: past });
    for (let i = 0; i < 20; i++) frames.tick(20);
    assert.equal(globalThis.__shopFrames.bays, 5);
    assert.equal(scene.userData.shopDoors.length, 20);
    // An unpublished sign layer changing alone cannot dirty the visible facade.
    street.get('0,0').signMesh = fixture(5).signMesh;
    for (let i = 0; i < 20; i++) {
      frames.tick(0);
      assert.equal(globalThis.__shopFrames.busy, false);
    }
    street.set('0,0', arriving);
    for (let i = 0; i < 20; i++) frames.tick(20);
    assert.equal(globalThis.__shopFrames.bays, 5);
  } finally {
    frames.dispose();
    if (oldGame === undefined) delete globalThis.__game; else globalThis.__game = oldGame;
    if (oldCancel === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = oldCancel;
    delete globalThis.__shopFrames;
  }
}
console.log('Shop doors, shutters and lights agree across breaks, swapped walls, day changes and reloads.');
