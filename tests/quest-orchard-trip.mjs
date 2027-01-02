// Exercise the public photo mission API against the actual quest manager,
// including its beacon, HUD actions and serialized quest save between sessions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { switchTo, swap } from '../public/god/body.js';
import { gameDay, setGameDay } from '../public/lib/game-day.js';

const catalog = JSON.parse(readFileSync(new URL('../public/data/quests-catalog.json', import.meta.url)));
const saves = new Map(), scene = new THREE.Scene(), pos = { x: 0, z: 0 };
const q = Array.from({ length: 28 }, (_, i) => 'quest-' + i);
q[17] = 'photo';
q[21] = 'photos';
q[22] = 'jobs';
let hud, full = false;
function element() {
  const nodes = new Map();
  return {
    children: [{}, {}], style: {}, dataset: {},
    classList: { toggle() {}, remove() {}, contains: () => false },
    querySelector(key) {
      if (!nodes.has(key)) nodes.set(key, element());
      return nodes.get(key);
    },
    querySelectorAll: () => [], remove() {},
  };
}
const events = new EventTarget();
globalThis.addEventListener = events.addEventListener.bind(events);
globalThis.dispatchEvent = events.dispatchEvent.bind(events);
globalThis.removeEventListener = events.removeEventListener.bind(events);
globalThis.window = globalThis;
globalThis.document = {
  body: element(), head: { appendChild() {} }, documentElement: { lang: 'ko' },
  getElementById: () => null, createElement: element,
};
globalThis.fetch = async url => {
  assert.equal(url, 'data/quests-catalog.json');
  return { ok: true, json: async () => catalog };
};
globalThis.__koopLib = {
  THREE, mergeGeometries: () => new THREE.BufferGeometry(), colGeo: g => g,
  getSh: () => ({ ui: { q } }),
  Dist: { SEOUL_DISTRICTS: [], TIME_MACHINE_RECONSTRUCTIONS: [], detectSeoulDistrictStrict: () => null },
  fmt: (s, fields) => s.replace(/\{(\w+)\}/g, (_, k) => fields[k] ?? ''),
  mkEl(tag, props) {
    const el = Object.assign(element(), props);
    if (props.id === q[0]) hud = el;
    return el;
  },
  ldJ: key => JSON.parse(saves.get(key) ?? 'null'),
  svJ: (key, value) => full ? false : saves.set(key, JSON.stringify(value)),
};

const { loadQuestMeta, createQuestManager, setPhotoSpots } = await import('../public/quests/quests.js');
await loadQuestMeta();
setPhotoSpots([{ id: 'normal', name: 'Lighthouse', lat: 34, lon: 128 }]);
const year = Number(gameDay().slice(0, 4)) + 1;
setGameDay(year + '-04-15', true);
const open = () => createQuestManager({
  scene, st: { pos, mode: 'walk' }, heightAt: () => 2,
  manifest: { origin: { lat: 34, lon: 128, kx: 90000, kz: 111000 }, grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 1 } },
  teleport(x, z) { Object.assign(pos, { x, z }); },
});
const click = qact => hud.onclick({ target: { dataset: { qact } } });
let manager = open();
const start = () => manager.startPhoto('orchard-walk');
function aim() {
  const m = manager.activeMission;
  assert.equal(m.id, 'orchard-walk');
  assert.ok(Number.isFinite(m.x + m.z));
  const mark = scene.children[0].children[0];
  assert.ok(mark.visible);
  assert.deepEqual([mark.position.x, mark.position.z], [m.x, m.z]);
  return [m.x, m.z];
}
function take() {
  const target = aim();
  click('go');
  assert.deepEqual([pos.x, pos.z], target);
  assert.equal(manager.capturePhoto(), true);
  return target;
}

await start();
const [x, z] = aim();
Object.assign(pos, { x: x + 17, z });
assert.equal(manager.capturePhoto(), false);
assert.deepEqual(aim(), [x, z]);
const first = take();
assert.equal(manager.state.xp, 0);
const next = aim();
assert.notDeepEqual(next, first);
click('cancel');
assert.equal(manager.activeMission, null);
assert.equal(manager.capturePhoto(), false);
manager.dispose();
assert.equal(scene.children.length, 0);

manager = open();
await start();
assert.deepEqual(aim(), next, 'resume at the first unfinished viewpoint');
take();
assert.equal(manager.state.xp, 0);
assert.notDeepEqual(aim(), next);
take();
assert.equal(manager.activeMission, null);
assert.equal(manager.state.xp, 250);
assert.equal(manager.state.won, 0);
assert.equal(manager.capturePhoto(), false);
const journal = structuredClone(manager.state.orchard);
manager.dispose();
manager = open();
assert.deepEqual(manager.state.orchard, journal);
await start();
assert.deepEqual(aim(), first);
for (let i = 0; i < 3; i++) take();
assert.equal(manager.activeMission, null);
assert.equal(manager.state.xp, 250, 'a repeat trip does not pay twice');
assert.deepEqual(manager.state.orchard, journal);

setGameDay(year + '-11-15', true);
await start();
for (let i = 0; i < 3; i++) take();
assert.equal(manager.state.xp, 500, 'a new season can be recorded');
assert.notDeepEqual(manager.state.orchard, journal);
manager.startPhoto('normal');
assert.equal(manager.activeMission.id, 'normal');
Object.assign(pos, { x: 0, z: 0 });
assert.equal(manager.capturePhoto(), true);
assert.equal(manager.state.xp, 750);
assert.equal(manager.state.won, 2000);
assert.equal(manager.state.photos.normal.name, 'Lighthouse');

// Keep this trip while joining a citizen selected in a second tab. The
// original manager and its HUD still hold a reference to the same object.
const ls = globalThis.localStorage = {
  getItem: k => saves.get(k) ?? null,
  setItem: (k, v) => saves.set(k, String(v)),
  removeItem: k => saves.delete(k),
};
const key = catalog.keys[0], state = manager.state;
switchTo('me');
state.lastMeal = 'old';
const trip = { shop: 'food', file: 'meal', x: 1, z: 2, atX: 4, atZ: 9 };
swap(ls, 'b', () => ({ [key]: { won: 700000 } }));
const latest = { ...JSON.parse(ls.getItem(key)), xp: 890, visited: { town: 1 }, returnTrip: trip };
delete latest.lastMeal;
ls.setItem(key, JSON.stringify(latest));
switchTo('b');
assert.deepEqual(JSON.parse(ls.getItem(key)), latest, 'a stale tab must not overwrite the new trip');
assert.equal(manager.state, state);
assert.equal(state.lastMeal, undefined);
assert.equal(state.xp, 890);
assert.deepEqual(state.returnTrip, trip);
assert.equal(manager.addWon(-50000, { requireSave: true }), true);
const paid = JSON.parse(ls.getItem(key));
assert.equal(paid.won, 650000);
assert.deepEqual(paid.orchard, latest.orchard);
assert.deepEqual(paid.photos, latest.photos);
assert.deepEqual(paid.returnTrip, trip);
assert.deepEqual(paid.visited, { town: 1 });
assert.equal(paid.xp, 890);
swap(ls, 'me');
swap(ls, 'b');
ls.setItem(key, JSON.stringify({ ...paid, won: 750000, xp: 910 }));
switchTo('b');
assert.equal(manager.addWon(-50000), true);
assert.equal(state.won, 700000, 're-read a wallet from an intervening round trip to another citizen');
assert.equal(state.xp, 910);

// The other tab can select a different person with exactly this balance.
// Neither normal charges nor a saved receipt belong to that wallet.
swap(ls, 'c', () => ({ [key]: { won: 700000 } }));
const other = ls.getItem(key);
assert.equal(JSON.parse(other).won, state.won);
for (const options of [undefined, { requireSave: true }]) {
  assert.equal(manager.addWon(-30000, options), false, 'matching balances do not prove ownership');
  assert.equal(ls.getItem(key), other);
  assert.equal(state.won, 700000);
}
switchTo('c');
assert.equal(manager.addWon(-30000, { requireSave: true }), true);
assert.equal(JSON.parse(ls.getItem(key)).won, 670000, 'rejoin before paying');
// This tab pays at the zipline. Another tab spends money while the
// cable is loaded. A failed landing owes exactly one fare to the payer.
const fare = 35000, refund = { refundTo: 'c', requireSave: true };
assert.equal(manager.addWon(-fare, { requireSave: true }), true);
const away = { ...JSON.parse(ls.getItem(key)), won: 625000, xp: 911 };
ls.setItem(key, JSON.stringify(away));
assert.equal(manager.addWon(fare, refund), true);
assert.deepEqual([state.won, state.xp], [660000, 911]);
assert.deepEqual(JSON.parse(ls.getItem(key)), { ...away, won: 660000 });
full = true;
assert.equal(manager.addWon(-fare, { requireSave: true }), false);
assert.equal(manager.addWon(fare, refund), false);
full = false;
assert.equal(state.won, 660000);
swap(ls, 'b');
const someoneElse = ls.getItem(key);
assert.equal(manager.addWon(fare, refund), false);
switchTo('b');
assert.equal(manager.addWon(fare, refund), false, 'a late credit does not belong to the new holder');
assert.equal(ls.getItem(key), someoneElse);
manager.dispose();

// A second tab can earn XP while the cable loads. Writing that discovery
// or flushing the old tab on PC shutdown must not recreate a spent fare.
const rider = open(), bystander = open();
const { won: beforeFare, xp: beforeVisit } = rider.state;
assert.ok(beforeFare >= fare);
assert.equal(rider.addWon(-fare, { requireSave: true }), true);
bystander.addXp(150);
const even = JSON.parse(ls.getItem(key));
assert.equal(rider.addWon(fare, { refundTo: 'b', requireSave: true }), true);
const returned = JSON.parse(ls.getItem(key));
assert.equal(even.won, beforeFare - fare);
assert.deepEqual([returned.won, returned.xp], [beforeFare, beforeVisit + 150]);
// A shutdown can dispatch this event in either tab before storage events.
const checkpoint = new CustomEvent('koop:body-save', { cancelable: true });
assert.ok(dispatchEvent(checkpoint));
const settled = JSON.parse(ls.getItem(key));
assert.deepEqual([settled.won, settled.xp], [beforeFare, beforeVisit + 150]);
assert.equal(rider.addWon(-fare, { requireSave: true }), true);
bystander.state.photos.pier = { name: 'Pier', takenAt: 10 };
bystander.addXp(1, 500);
assert.ok(dispatchEvent(new CustomEvent('koop:body-save', { cancelable: true })));
const landed = JSON.parse(ls.getItem(key));
assert.deepEqual([landed.won, landed.xp], [beforeFare - fare + 500, beforeVisit + 151]);
assert.equal(landed.photos.pier.name, 'Pier');
rider.dispose();
bystander.dispose();
console.log('Orchard photo trip: range, teleport, beacon, reload, replay and seasonal XP passed');
