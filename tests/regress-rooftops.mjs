import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createWalking } from '../src/walking.js';
import { setSeoulDistricts } from '../src/districts.js';
import { BFLAG_GLASS, encodeChunk, packRoofFlags } from '../src/chunk-format.js';
import { ChunkCollider, setStreamerShaders } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js'; // [JS-DIET-5] 워커 상수 표는 init 메시지로

let message;
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출
let signalReady;
const ready = new Promise(resolve => { signalReady = resolve; });
const worker = {
  location: { href: 'https://example.test/src/chunk-worker.js' },
  postMessage(value) {
    message = value;
    if (value.type === 'ready') signalReady();
  },
};
const rect = (x, z, w, d) => [x, z, x + w, z, x + w, z + d, x, z + d];
const pilotiX = 111; // This center selects piloti with the worker's current B47 hash.
const buildings = [
  { h: 24, k: 1, flags: 0, pts: rect(20, 20, 18, 10) },
  { h: 24, k: 1, flags: 0, pts: rect(70, 20, 26, 16) },
  { h: 12, k: 2, flags: packRoofFlags(0, 3), pts: rect(pilotiX, 20, 10, 10) },
];
function build(lod) {
  worker.onmessage({ data: { type: 'build', lod, buffer: encodeChunk(0, 0, buildings, []) } });
  assert.equal(message.type, 'built', message.message);
  return message.coll;
}
let entries;
const originalFetch = globalThis.fetch;
globalThis.self = worker;
globalThis.postMessage = (...a) => globalThis.self.postMessage(...a); // 6c7b890f: 워커가 전역 postMessage를 씀(브라우저 워커 전역과 같음) — 목은 self로 보냄
globalThis.fetch = async url => {
  assert.equal(url.href, 'https://example.test/data/landmark-tree-clear.json');
  return { json: async () => ({ circles: [] }) };
};
try {
  await import('../src/chunk-worker.js');
  worker.onmessage({ data: { type: 'init', grid: { x0: 0, z0: 0, nx: 2, nz: 2, cell: 500 }, tables: WORKER_TABLES } });
  await ready;
  entries = build('near');
  assert.equal(build('mid'), null);
  const tall = [
    { h: 32, k: 4, flags: 0, pts: rect(20, 20, 18, 10) },
    { h: 35, k: 3, flags: BFLAG_GLASS, pts: rect(70, 20, 26, 16) },
  ];
  worker.onmessage({ data: {
    type: 'build', lod: 'near', buffer: encodeChunk(0, 0, tall, []), arch: Uint8Array.of(3),
  } });
  assert.equal(message.type, 'built', message.message);
  assert.deepEqual(Array.from(message.archVeto), [1], 'Keep the dedicated glass path');
  assert.ok(message.coll.some(e => e.x0 === 20 && e.z0 === 20), 'Keep tall instance ground collisions');
} finally {
  delete globalThis.self;
  globalThis.fetch = originalFetch;
}

const ledges = entries.filter(e => e.ledge);
const lower = entries.find(e => e.win && e.x0 === 20 && e.z0 === 20);
const winner = entries.find(e => e.win && e.x0 === 70 && e.z0 === 20);
assert.ok(winner.win > lower.win && lower.win > 0);
const piloti = entries.find(e => e.x0 === pilotiX && e.z0 === 20 && e.win);
assert.equal(piloti?.pil, true);
assert.equal(lower.pil, false);
const ledge = ledges.find(e => e.x0 === 20 && e.z0 < 20 && e.z1 === 20);
assert.ok(ledge?.ledge > 0 && Number.isFinite(ledge.lb) && ledge.top > ledge.lb);
assert.equal(ledge.win, undefined);
assert.equal(ledge.pil, undefined);

const coll = new ChunkCollider();
coll.setChunk('0,0', entries);
const x = (ledge.x0 + ledge.x1) / 2, z = (ledge.z0 + ledge.z1) / 2;
assert.equal(coll.roofAt(x, z, Infinity), -Infinity);
assert.equal(coll.roofAt(x, z, ledge.lb - 0.7), -Infinity);
assert.equal(coll.roofAt(x, z, ledge.lb), ledge.lb);
assert.equal(coll.lastRoof, ledge);
assert.equal(coll.roofAt(x, z, ledge.lb + ledge.ledge), ledge.lb + ledge.ledge);

// Execute the real landing functions with a minimal player and no DOM or renderer.
const toasts = [];
const st = { pos: { x, y: 0, z }, vy: -4, onGround: false, yaw: 0, walkPhase: 0 };
const fleet = {
  paraOpen: false,
  updateParachuteMotion() { st.pos.y -= 1; return true; },
  stowParachute() { this.paraOpen = false; },
};
const limb = () => ({ rotation: {} });
const env = { tod: 'night' };
const shaders = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
setStreamerShaders(shaders);
const UI = shaders.ui;
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem() { throw new Error('storage denied'); },
  setItem() { throw new Error('storage denied'); },
} });
const world = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url), 'utf8'));
setSeoulDistricts(world.districts);
const district = world.districts.find(row => row.name === '중구');
const originalRoofFetch = globalThis.fetch;
globalThis.fetch = async path => {
  assert.equal(path, 'data/roof-records.json');
  return Response.json({});
};
try {
  const person = {
    position: { copy() {} }, rotation: { set() {} },
    userData: { la: limb(), ra: limb(), ll: limb(), rl: limb() },
  };
  const ground = () => 0, noop = () => {};
  const { updateWalk, getRoofProgress } = createWalking(
    [coll, st, fleet, env, new Set(), { set: noop }],
    [ground, ground, noop, () => person, () => [district.lat, district.lon], msg => toasts.push(msg), noop],
    UI,
  );

  function land(px, pz, top, parachute) {
    fleet.paraOpen = parachute;
    Object.assign(st.pos, { x: px, y: top + 0.1, z: pz });
    Object.assign(st, { onGround: false, vy: -4 });
    updateWalk(0.1);
    assert.equal(st.pos.y, top);
    assert.equal(st.onGround, true);
    assert.equal(fleet.paraOpen, false);
  }
  for (const parachute of [false, true]) {
    land(x, z, ledge.lb, parachute);
    assert.equal(Object.keys(getRoofProgress().roofs).length, 0);
    assert.equal(getRoofProgress().hopBest, 0);
    assert.deepEqual(toasts, []);
  }
  const nightStamps = () => toasts.filter(msg => msg.includes('야경 명당'));
  land(22, 22, lower.top, false);
  assert.equal(getRoofProgress().roofs['중구'], lower.top);
  assert.equal(nightStamps().length, 0, 'a brighter roof is still nearby');
  env.tod = 'noon';
  land(72, 22, winner.top, false);
  assert.equal(getRoofProgress().hopBest, 2, 'only the two real roofs count toward the combo');
  assert.equal(nightStamps().length, 0, 'daytime does not award a night stamp');
  env.tod = 'night';
  land(72, 22, winner.top, true);
  land(72, 22, winner.top, false);
  assert.equal(nightStamps().length, 1, 'even without persistence, the stamp is awarded only once');
  await new Promise(resolve => setImmediate(resolve));
} finally {
  globalThis.fetch = originalRoofFetch;
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
  else delete globalThis.localStorage;
}
console.log('[PASS] FUN-06/10/11 worker collision metadata and roof landings');
