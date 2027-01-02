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
let hud;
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
  svJ: (key, value) => saves.set(key, JSON.stringify(value)),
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
manager.dispose();
console.log('Orchard photo trip: range, teleport, beacon, reload, replay and seasonal XP passed');
