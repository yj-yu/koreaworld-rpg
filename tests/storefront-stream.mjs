// Hold the real district reader at deterministic yield points. These are
// synthetic shop quads placed on catalogue anchors, without a renderer.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { AREAS, UPPER_AREAS, createStorefronts } from '../public/props-ext/storefronts.js';
import { small } from '../scripts/snu-station/fronts.mjs';
import { STREETS } from '../public/props-ext/street-areas-list.js';
import { stairOf } from '../public/props-ext/shop-frames.js';

const scene = new THREE.Scene(), position = new THREE.Vector3(), tiles = new Map();
const relief = { tiles }, streamer = { relief, collider: {} };
const read = url => JSON.parse(readFileSync(url, 'utf8'));
const fetchBefore = globalThis.fetch;
globalThis.fetch = async url => ({ ok: true, json: async () => read(url) });
globalThis.__game = { camera: { position }, streamer, env: { quality: 'high' } };
globalThis.cancelAnimationFrame = () => {};
const layer = createStorefronts({ THREE }, scene), stats = globalThis.__storefronts;
const settle = () => { for (let i = 0; i < 24; i++) layer.tick(Infinity); };
// The city origin is itself a shopping street (Mugyo).
const leave = () => { position.set(50000, 2, 0); layer.tick(); tiles.clear(); };
const cases = new Map();
for (const area of AREAS) if (area.load && [1216, -7449, 6891].includes(area.box[0])) {
  const { walls } = await area.load();
  cases.set(area.box[0], walls[0]);
}
const { upper } = await UPPER_AREAS.find(a => a.box[0] === 1216).load();
const lane = { ...cases.get(1216), ...upper.walls[0] };
const alley = read(new URL('../public/data/storefronts/jongno-euljiro.json', import.meta.url)).walls[0];

let openSeed = 1;
while (stairOf(4, openSeed, 0)) openSeed++;
async function enter(site, seed = openSeed) {
  const { at: [x, z], face, base: y = 0, bays } = site, n = bays.length;
  const a = face * Math.PI / 180, nx = Math.sin(a), nz = -Math.cos(a);
  const length = site.length ?? site.span ?? n * 4, dx = nz * length / 2, dz = -nx * length / 2;
  const v = (2 * seed + 1) * 512, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([
    x - dx, y, z - dz, x + dx, y, z + dz, x + dx, y + 4.2, z + dz, x - dx, y + 4.2, z - dz,
  ], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(Array(4).fill([nx, 0, nz]).flat(), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, v, n, v, n, v + 1, 0, v + 1], 2));
  const tx = Math.floor(x / 500), tz = Math.floor(z / 500), key = tx + ',' + tz;
  const tile = { tx, tz, group: { userData: { shopGeo: geo } } };
  tiles.set(key, tile);
  position.set(x + nx * 3, y + 1.6, z + nz * 3);
  layer.tick(); await new Promise(done => setImmediate(done));
  assert.ok(stats.ready, 'district loaded at ' + site.at);
  return { tile, key, geo, nx, nz, x, z, y, length };
}

function pause(steps = 12) {
  for (let i = 0; i < steps; i++) layer.tick(0);
  // A failed equality dump would recursively print the entire Three scene.
  assert.ok(layer.mesh === null, 'a zero budget must still leave this build suspended');
}

try {
  for (const site of [lane, cases.get(-7449), cases.get(6891), alley]) {
    const { tile, key, geo } = await enter(site);
    const before = stats.rev;
    pause();
    tiles.delete(key);
    layer.tick(Infinity);
    assert.deepEqual([stats.bays, stats.upper, stats.rev, scene.children.length], [0, 0, before, 0],
      'a retired wall is never published at ' + site.at);

    tiles.set(key, tile); settle();
    const previous = layer.mesh, rev = stats.rev;
    assert.ok(previous && stats.bays, 'front loaded at ' + site.at);
    const pending = { ...tile, waiting: true, back: tile, group: { userData: {} } };
    tiles.set(key, pending); settle();
    assert.equal(layer.mesh, previous, 'pending uploads leave the old drawing alone');
    assert.equal(stats.rev, rev);
    pending.waiting = false; pending.back = null;
    layer.tick(Infinity);
    assert.equal(layer.mesh, null, 'no wall after reveal');
    assert.ok(stats.rev > rev && !stats.bays && !stats.upper);
    leave(); geo.dispose();
  }

  // The sign arrives after the first upper window was prepared, before the
  // per-geometry cache is written. Its obstruction lasts without camera motion.
  const a = await enter(lane);
  pause(13);
  a.tile.signMesh = { id: 7, userData: { rects: [a.x, a.z, a.y + 4.2, a.y + 16, a.length, a.nx, a.nz] } };
  layer.tick(Infinity);
  assert.equal(stats.upper, 0, 'the new board covers the upper windows');
  settle();
  assert.ok(stats.bays && !stats.upper, 'old windows cannot be cached under the new sign ID');
  delete a.tile.signMesh; settle();
  assert.ok(stats.upper, 'windows return with the obstruction gone');
  leave(); a.geo.dispose();

  // The reverse case. A sign in a stair bay now admits the real shop.
  let seed = 1;
  while (!stairOf(4, seed, 0)) seed++;
  const b = await enter(alley, seed);
  pause();
  b.tile.signMesh = { id: 8, userData: { rects: [b.x, b.z, 3.4, 4.1, 1, b.nx, b.nz] } };
  settle();
  assert.ok(stats.owns(b.x, b.z), 'a late sign restores its ground floor');
  streamer.relief = null; layer.tick();
  assert.ok(!layer.mesh && !stats.ready && !stats.owns(b.x, b.z));
  streamer.relief = relief;
  leave(); b.geo.dispose();

  for (const [code, name] of [[-7449, 'folded-sheds'], [6891, 'seongsu-mill']]) {
    const site = cases.get(code), { tile, key, geo, x, z, nx, nz, length } = await enter(site);
    // A rectangular parcel, 45 m from the front to the back of the mill.
    const pts = [[-.5, 0], [.5, 0], [.5, 45], [-.5, 45]].flatMap(([u, d]) =>
      [x + nz * u * length - nx * d, z - nx * u * length - nz * d]);
    const top = (site.eave ?? 20) - .4;
    const host = { pts, k: 3, top, tops: Array(4).fill(top - .6), x0: x - 60, x1: x + 60, z0: z - 60, z1: z + 60 };
    const byChunk = new Map([[key, [host]]]), roofs = new Set();
    streamer.collider = { byChunk, addExtra(a) { roofs.add(a); }, removeExtra(a) { roofs.delete(a); } };
    tile.waiting = true; settle();
    assert.ok(!roofs.size && !scene.getObjectByName(name), 'no unsupported roof on initial upload');
    tile.waiting = false; settle();
    const roof = scene.getObjectByName(name);
    assert.ok(roof && roofs.size === 1, 'roof and landing arrive together');
    byChunk.set(key, [host]);
    const next = { ...tile, waiting: true, back: tile };
    tiles.set(key, next); settle();
    assert.equal(scene.getObjectByName(name), roof, 'pending upload keeps the old landing');
    next.waiting = false; next.back = null; settle();
    assert.ok(roof.parent === null && scene.getObjectByName(name) && roofs.size === 1);
    leave(); geo.dispose();
    assert.equal(roofs.size, 0); streamer.collider = {};
  }

  const c = await enter(lane);
  pause(); position.x += 170; layer.tick(Infinity);
  assert.equal(layer.mesh, null, 'a jump inside one district retires the old view');
  leave(); c.geo.dispose();

  // Across the station, one late district file or a temporary HTTP error
  // must not hide a street whose map is already in hand.
  const north = read(new URL('../public/data/storefronts/north.json', import.meta.url)).walls
    .find(w => w.bays.length === 1 && w.bays[0]);
  const retryWall = { at: [north.at[0] + 7, north.at[1]], face: 90, bays: [{ k: 'old', c: '#636363' }] };
  const first = { ...north, bays: [{ k: 'clean', c: '#636364' }] }, requests = new Map();
  const fetchOk = globalThis.fetch, now = Object.getOwnPropertyDescriptor(performance, 'now');
  let ms = 0, late, signal;
  const next = () => new Promise(resolve => setImmediate(resolve));
  Object.defineProperty(performance, 'now', { configurable: true, value: () => ms });
  globalThis.fetch = async (url, options) => {
    const name = url.pathname.split('/').pop().replace('.json', '');
    const n = (requests.get(name) || 0) + 1;
    requests.set(name, n);
    if (name === 'sharosu') {
      signal = options?.signal;
      return new Promise(resolve => { late = () => resolve(Response.json({ walls: [first] })); });
    }
    if (name === 'station-back') return n === 1 ? new Response('', { status: 503 }) : Response.json({ walls: [retryWall] });
    if (name === 'gwanak-west' && n === 1) throw Error('connection lost');
    return Response.json({ walls: name === 'north' ? [north] : [] });
  };
  try {
    const v = await enter(north);
    const front = () => stats.wallAt(v.x, v.z, v.nx, v.nz);
    const back = () => stats.wallAt(...retryWall.at, 1, 0);
    settle();
    assert.deepEqual(front(), north.bays);
    assert.ok(layer.mesh && stats.bays === 1 && !back());
    // This side of the station also reaches Bongcheon. Check every name and
    // count, including other streets whose bounds come within 120 m of the player.
    const station = AREAS.find(a => a.files?.includes('north')).files;
    const nearby = Object.keys(STREETS).filter(k => {
      const [x0, x1, z0, z1] = STREETS[k];
      return Math.max(x0 - position.x, position.x - x1, z0 - position.z, position.z - z1) < 120;
    });
    const expected = new Map([...station, ...nearby].map(name => [name, 1]));
    assert.deepEqual(requests, expected);
    ms = 4500; settle(); await next();
    assert.ok([...requests.values()].every(n => n === 1));
    ms = 5500; settle(); await next(); settle();
    assert.deepEqual(back(), retryWall.bays);
    assert.deepEqual(requests, expected.set('gwanak-west', 2).set('station-back', 2));
    late(); await next(); settle();
    assert.deepEqual(front(), first.bays, 'catalogue order breaks a tie, not response time');
    assert.equal(stats.bays, 1);
    leave(); v.geo.dispose();
    const again = await enter(north);
    leave(); again.geo.dispose();
    assert.ok(signal?.aborted);
    late(); await next();
    assert.ok(!stats.ready && !layer.mesh);
  } finally {
    globalThis.fetch = fetchOk;
    if (now) Object.defineProperty(performance, 'now', now);
    else delete performance.now;
  }


  // A wider JSON district and a short fitted lane share one street. The
  // first bay has a made-to-measure frame. The second only has survey data.
  const mixed = (await import('../public/props-ext/itaewon.js')).walls.find(w => w.bays[0] && w.bays[1] === null);
  const mapped = { ...mixed, bays: [{ k: 'brick', c: '#925436' }, { k: 'clean', c: '#d9d6cc' }] };
  const neighbour = { at: [1248, 3490], face: 90, bays: [{ k: 'clean', c: '#758796' }] };
  const district = { box: [880, 1510, 3380, 3590], tiles: [1, 3, 6, 7], files: ['test-lane'] };
  let release, calls = 0;
  const savedFetch = globalThis.fetch;
  AREAS.push(district);
  globalThis.fetch = async url => {
    if (!url.pathname.endsWith('/test-lane.json')) return savedFetch(url);
    calls++;
    return new Promise(done => { release = () => done({ ok: true, json: () => ({ walls: [mapped, neighbour] }) }); });
  };
  try {
    let seed = openSeed;
    while (stairOf(4, seed, 0, 4.2) || stairOf(4, seed, 1, 4.2)) seed++;
    const v = await enter(mixed, seed);
    settle();
    const matched = () => stats.wallAt(v.x, v.z, v.nx, v.nz);
    assert.equal(stats.bays, 1, 'a slow survey request does not block a fitted entrance');
    assert.equal(matched()[1], null);
    release(); await new Promise(done => setImmediate(done));
    settle();
    assert.equal(stats.bays, 2, 'each shop appears exactly once on the same wall');
    assert.equal(matched()[0].style, mixed.bays[0].style);
    assert.equal(matched()[0].c, mapped.bays[0].c);
    assert.deepEqual(matched()[1], mapped.bays[1]);
    // Keep a surveyed front when the same bay also has an illustrative frame.
    const packed = note => JSON.parse(small({ walls: [{ ...mapped, note }] })).walls[0];
    assert.ok(!packed('estimate').surveyed);
    const seen = packed('road view of Kakao Map, August 2026');
    assert.ok(seen.surveyed);
    mapped.surveyed = seen.surveyed;
    assert.deepEqual(matched(), mapped.bays);
    const observed = mapped.bays[0];
    mapped.bays[0] = null;
    assert.equal(matched()[0].style, mixed.bays[0].style, 'an unrecorded bay can still use the fitted frame');
    mapped.bays[0] = observed;
    assert.equal(stats.wallAt(...neighbour.at, 1, 0)[0].k, 'clean');
    assert.equal(mixed.bays[0].c, undefined, 'the module is reusable in another scene');
    position.x = 970; settle();
    assert.deepEqual(matched(), mapped.bays, 'leaving the lane keeps the larger district');
    position.x = v.x; layer.tick(); await new Promise(done => setImmediate(done));
    settle();
    assert.equal(stats.bays, 2);
    assert.equal(calls, 1, 'crossing a side street must not re-fetch the entire district');
    leave(); v.geo.dispose();
    const retiring = await enter(mixed, seed);
    leave(); retiring.geo.dispose();
    release(); await new Promise(done => setImmediate(done));
    assert.ok(!stats.ready && !layer.mesh, 'a late district cannot repopulate a district we left');
  } finally {
    AREAS.pop();
    globalThis.fetch = savedFetch;
  }

  // Walk out of the first street before the next file arrives. Crossing
  // the overlap again must not cancel a shared request or fetch it twice.
  const adjacent = { first: [50000, 50400, 50000, 50400], second: [50405, 50800, 50000, 50400] };
  const before = globalThis.fetch, callsByFile = [], replies = new Map();
  const crossing = async x => {
    position.set(x, 2, 50200);
    layer.tick(Infinity);
    await new Promise(done => setImmediate(done));
  };
  Object.assign(STREETS, adjacent);
  globalThis.fetch = (url, { signal }) => new Promise(resolve => {
    const name = url.pathname.split('/').pop().split('.')[0];
    callsByFile.push(name);
    replies.set(name, { signal, send: walls => resolve(Response.json({ walls })) });
  });
  try {
    await crossing(50200); await crossing(50390);
    const a = replies.get('first'), b = replies.get('second');
    await crossing(50600);
    assert.ok(a.signal.aborted && !b.signal.aborted, 'cancel only the street left behind');
    const wall = { at: [50405, 50200], face: 90, bays: [{ k: 'clean', c: '#e4e4e4' }] };
    a.send([wall]); await crossing(50600);
    assert.ok(!stats.ready && !stats.wallAt(...wall.at, 1, 0), 'ignore a late reply for the old street');
    await crossing(50390);
    b.send([wall]); await crossing(50390);
    assert.deepEqual(stats.wallAt(...wall.at, 1, 0), wall.bays);
    assert.deepEqual(callsByFile, ['first', 'second', 'first']);
    leave();
    assert.ok(replies.get('first').signal.aborted && !stats.ready);
  } finally {
    for (const k of Object.keys(adjacent)) delete STREETS[k];
    globalThis.fetch = before;
  }
} finally {
  layer.dispose();
  globalThis.fetch = fetchBefore;
  delete globalThis.cancelAnimationFrame;
  delete globalThis.__game;
}
assert.equal(scene.children.length, 0);
// Hold back other street scenery. Shops must publish without the larger
// wall module, and a delayed import must not resurrect a discarded scene.
const entry = new URL('../public/props-ext/sign-extras.js', import.meta.url).href;
const { createTowerNames } = await import(entry);
let walls = false;
const hook = registerHooks({ resolve(file, ctx, next) {
  if (ctx.parentURL !== entry || file === './storefronts.js') return next(file, ctx);
  if (file === './wall-parts.js') walls = true;
  return { url: 'data:text/javascript,await%20new%20Promise(()=>{})', shortCircuit: true };
} });
const open = () => createTowerNames({ THREE }, scene, () => 0);
const turn = () => new Promise(r => setImmediate(r));
try {
  globalThis.fetch = async url => ({ ok: true, json: async () => String(url).includes('building-colors') ? { buildings: [] } : [] });
  globalThis.cancelAnimationFrame = () => {};
  globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
  for (const cancel of [false, true, false]) {
    const live = open();
    if (cancel) live.dispose();
    await turn();
    for (let i = 0; !cancel && i < 100 && !globalThis.__storefronts; i++) await turn();
    assert.ok(walls);
    assert.equal(!!globalThis.__storefronts, !cancel, 'shop lifetime while walls are pending');
    if (!cancel) live.dispose();
    assert.equal(globalThis.__storefronts, undefined);
    assert.equal(scene.children.length, 0);
  }
} finally {
  hook.deregister();
  globalThis.fetch = fetchBefore;
  delete globalThis.document;
  delete globalThis.cancelAnimationFrame;
}
console.log('storefront stream ok, four districts, delayed signs, replacement and retirement');
