// The stationary parts of the riverside parks share the existing street clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARKS, scenery, followParks, nearBank } from '../public/lib/park-range.js';
import { SIGHTS } from '../public/sights/index.js';

{
  // Leaving a park clears both samples even on an immediate return.
  const { siteReadiness } = await import('../public/nature/index.js');
  const pending = siteReadiness();
  for (let i = 0; i < 2; i++) {
    pending.begin();
    assert.equal(pending.observed('han-park:6'), false);
    assert.equal(pending.observed('ichon:4'), false);
  }
  pending.forget('han-park:');
  assert.equal(pending.size, 2);
  pending.begin();
  assert.equal(pending.observed('ichon:4'), true);
  assert.equal(pending.observed('han-park:6'), false);
  pending.begin();
  assert.equal(pending.observed('han-park:6'), false);
  pending.begin();
  assert.equal(pending.observed('han-park:6'), true);
}

const env = {
  xz: (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950],
  json: async f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url))),
  H: () => 10,
};
{
  const han = await import('../public/nature/han-park.js');
  const grid = await han.load(env);
  const limits = new Map();
  let count = 0;
  for (const sites of grid.values()) for (const { x, z, r } of sites) {
    const d = r + han.R + 150;
    for (let col = Math.floor((x - d) / 500); col <= Math.floor((x + d) / 500); col++) {
      const [lo, hi] = limits.get(col) || [Infinity, -Infinity];
      limits.set(col, [Math.min(lo, Math.floor((z - d) / 100)), Math.max(hi, Math.ceil((z + d) / 100))]);
    }
    for (const dx of [-d,0,d]) for (const dz of [-d,0,d]) {
      assert.ok(nearBank({x:x+dx,z:z+dz}), 'load the banks before reaching any site');
    }
    count++;
  }
  // A rectangle around a whole district would also fetch river furniture
  // blocks inland. Check both edges of each column and the empty gaps.
  for (let col = -32; col <= 29; col++) {
    const x = (col + .5) * 500, [lo, hi] = limits.get(col) || [0, 0];
    if (lo === hi) { assert.ok(!nearBank({ x, z: 0 })); continue; }
    for (const [edge, sign] of [[lo, -1], [hi, 1]]) {
      const z = edge * 100;
      assert.ok(nearBank({ x, z }));
      assert.ok(!nearBank({ x, z: z + sign }));
      assert.ok(nearBank({ x, z: z + sign * 120 }, 120));
      assert.ok(!nearBank({ x, z: z + sign * 121 }, 120));
    }
  }
  assert.ok(count > 1000 && !nearBank({x:0,z:0}) && !nearBank({x:-2200,z:9400}));
}
const distant = { 'banpo-far': 'banpo', 'seoulsup-far': 'seoulsup', 'seoulsup-halls': 'seoulsup' };
assert.deepEqual(Object.keys(PARKS), Object.keys(scenery).filter(id => !distant[id]));
for (const [view, park] of Object.entries(distant)) {
  assert.equal(scenery[view][2], park);
  assert.ok(!SIGHTS[view], 'the long view has no separate activity');
}
for (const [id, [R, fetchModule, anchor = id]] of Object.entries(scenery)) {
  assert.equal(anchor, distant[id] || id);
  assert.deepEqual(SIGHTS[anchor], PARKS[anchor]);
  const m = await fetchModule(), [x, z] = env.xz(...PARKS[anchor]);
  assert.equal(m.id, id);
  const data = await m.load?.(env);
  const sites = m.sites(data, x, z, 1e4, env);
  assert.ok(sites.length);
  for (const s of sites) {
    const edge = Math.hypot(s.x - x, s.z - z) + (s.r || 0) + m.R;
    assert.ok(edge + 40 < R, id + '/' + s.k + ' must start before the first visible site');
    assert.ok(edge + 160 < R + 120, id + '/' + s.k + ' must keep its old exit range');
  }
}

// The far floor used to disappear at a fixed distance, even when the
// detailed court was still loading or out of the phone mesh budget.
{
  const { beginSite, showSites, siteReady, siteReadiness, needsBuild } = await import('../public/nature/index.js');
  const { selectParts, CAP, LOW } = await import('../public/nature/kit.js');
  const detailed = new Map(), far = await scenery['seoulsup-far'][1]();
  const [x, z] = env.xz(...PARKS.seoulsup);
  function model(s, m, overWater = false) {
    const job = { s, m };
    beginSite(job, { ...env, bare: () => true, cover: () => overWater ? 3 : false, road: () => false, free: () => true });
    for (const _ of job.gen);
    const { far, near } = job.out;
    if (overWater && m.OWN) {
      for (const k of ['coll', 'ways', 'crowns', 'words']) assert.equal(job.out[k].length, 0);
      assert.equal(near.tris, 0);
      assert.ok(far.tris <= 100, 'distant deck and two piers');
    }
    return { ...s, R: m.R, F: m.FINE, own: m.OWN, far: { n: 3 * far.tris }, near: { n: 3 * near.tris } };
  }
  for (const id of ['seoulsup', 'seoulsup-halls', 'insecthouse']) {
    const m = await scenery[id][1]();
    for (const s of m.sites(null, x, z, 1000)) detailed.set(id + ':' + s.k, [s, m]);
  }
  const sites = far.sites(null, x, z, 1000).filter(s => !s.trees);
  assert.equal(sites.length, 24);
  const tennis = sites.filter(s => /^tennis/.test(s.k));
  assert.deepEqual(tennis.map(s => s.coveredBy), ['seoulsup:tennisA', 'seoulsup:tennisB']);
  assert.equal(tennis[0].L[0][1], tennis[1].L[0][0]);
  for (const s of sites) {
    assert(detailed.has(s.coveredBy), s.k);
    switchView(s, far, ...detailed.get(s.coveredBy));
  }
  const river = await scenery['banpo-far'][1](), near = await scenery.banpo[1]();
  const spans = river.sites(null, 1325, 6385, river.R), bridges = near.sites(await near.load(env), 1000, 6600, 1000);
  assert.deepEqual(spans.map(s => s.coveredBy), ['banpo:bridge1', 'banpo:bridge2', 'banpo:bridge3']);
  // Approaching from bridge 1, the next street tile can still be
  // absent. Both banks must be present before building the silhouettes.
  {
    const tiles = new Set(), calls = [];
    let streets = null, warm = false;
    const st = {
      groundReady: (x, z) => tiles.has(Math.floor(x / 1000) + ',' + Math.floor(z / 1000)),
      roadsOfChunk(x, z, cached) { assert(cached); calls.push([x, z]); return streets; },
      collider: { warmAt: () => warm },
    };
    const ready = s => siteReady(st, s);
    assert.deepEqual(spans.map(ready), [false, false, false]);
    tiles.add('1,6');
    assert.deepEqual(spans.map(ready), [true, false, false]);
    tiles.add('0,6');
    assert.deepEqual(spans.map(ready), [true, true, true]);
    const wait = siteReadiness(), built = new Map(), jobs = [];
    for (let i = 1; i <= 3; i++) {
      wait.begin();
      for (const s of spans) assert.equal(needsBuild(river.id + ':' + s.k, s, built, jobs, ready, wait), i === 3);
    }
    assert.deepEqual(calls, []);
    const deck = bridges.find(s => s.k === 'bridge2');
    assert.equal(ready(deck), false);
    assert.deepEqual(calls, [[1, 13]]);
    streets = [];
    assert.equal(ready(deck), false);
    warm = true;
    assert.equal(ready(deck), true);
  }
  for (const s of spans) {
    const full = bridges.find(b => near.id + ':' + b.k === s.coveredBy);
    assert.equal(s.b, full.b, 'one surveyed alignment');
    switchView(s, river, full, near, true);
  }
  function switchView(s, far, detail, district, water = false) {
    const plain = model(s, far, water), full = model(detail, district, water);
    assert(plain.far.n > 0 && full.far.n > 0, s.k);
    const id = far.id + ':' + s.k, built = new Map([[id, plain]]);
    function check(distance, low, expected, room = true) {
      const big = [], pool = {
        show(parts, cap) {
          assert.equal(cap, low ? LOW : CAP);
          const use = [], n = selectParts(parts, room ? cap : 0, use);
          this.drawn = new Map(use.map(p => [p.id, p.g]));
          return n;
        }
      };
      showSites(built, { x: full.x + distance, z: full.z }, low, pool, big);
      assert.equal(pool.drawn.has(s.coveredBy), expected === 'full', s.k);
      assert.deepEqual(big.map(p => p.id), expected === 'plain' ? [id] : [], s.k);
    }
    check(30, true, 'plain');
    built.set(s.coveredBy, full);
    for (const low of [false, true]) {
      const limit = full.r + full.R * (low ? .55 : 1);
      check(limit - .01, low, 'full');
      check(limit + .01, low, 'plain');
      check(30, low, 'plain', false);
      check(30, low, 'full');
      check(2000, low, 'none');
    }
    built.delete(s.coveredBy);
    check(30, false, 'plain');
  }
}

const scene = { userData: {} }, state = { pos: { x: 14000, z: 0 } }, previous = globalThis.__game;
const tick = x => { state.pos.x = x; scene.userData.nearby.step(.5, state.pos); };
const settle = () => new Promise(resolve => setImmediate(resolve));
let starts = 0, entered = 0, left = 0, redraws = 0;
const pending = [], downloads = [], errors = [];
const demo = { id: 'banpo', load: e => e.json('nature/demo.json') };
const sample = { banpo: [300, () => { starts++; return new Promise(resolve => pending.push(() => resolve(demo))); }] };
const delayed = { xz: () => [0, 0], json: (file, signal) => new Promise(resolve => downloads.push({ resolve, signal })) };
const active = [];
globalThis.__game = { st: state, manifest: { origin: {} } };
function attach(m, n, current) {
  entered++;
  active.push([m.id, n, current]);
  return () => { left++; active.pop(); return true; };
}
const stop = followParks(scene, delayed, attach, (...a) => errors.push(a), () => redraws++, sample);
try {
  tick(14000); tick(6000); tick(301);
  assert.equal(starts, 0, 'no park files across town');
  tick(299); tick(20); tick(390);
  assert.equal(starts, 1);
  tick(800); tick(0);
  pending.shift()(); await settle();
  assert.equal(downloads.length, 0, 'a late import never asks for data');
  pending.shift()(); await settle();
  assert.equal(downloads.length, 1);
  state.metro = true; tick(0);
  assert.ok(downloads[0].signal.aborted);
  state.metro = false; tick(0);
  pending.shift()(); await settle();
  downloads.shift().resolve(1);
  downloads.shift().resolve(2); await settle();
  assert.equal(entered, 1);
  assert.equal(active[0][1], 2);
  tick(419); assert.ok(active[0][2]());
  const { beginSite, nextSite, siteJob } = await import('../public/nature/index.js');
  const suspended = { *build() { yield; assert.fail('resumed a park after leaving'); } };
  const first = siteJob(suspended, {}, 'banpo:steps', active[0][2]);
  const second = siteJob(suspended, {}, 'banpo:square', active[0][2]);
  const hill = siteJob({}, { version: 4 }, 'hill:trail');
  const jobs = [first, second, hill];
  beginSite(nextSite(jobs), {});
  assert.equal(first.gen.next().done, false);
  state.pos.x = 1000;
  assert.equal(active[0][2](), false, 'a queued slice is invalid even before the next scan');
  assert.equal(nextSite(jobs), hill);
  assert.equal(hill.version, 4);
  assert.equal(second.out, null, 'the queued square never allocates its mesh builders');
  assert.equal(jobs.length, 1);
  tick(1000); tick(2000);
  assert.deepEqual([left, active.length, redraws], [1, 0, 1]);
  for (let n = 0; n < 5; n++) {
    tick(0); pending.shift()(); await settle();
    downloads.shift().resolve(n); await settle();
    assert.equal(active.length, 1);
    state.metro = true; tick(0);
    assert.equal(active.length, 0);
    state.metro = false;
  }
  tick(0); pending.shift()(); await settle();
} finally {
  stop();
  if (previous === undefined) delete globalThis.__game;
  else globalThis.__game = previous;
}
assert.ok(downloads[0].signal.aborted);
downloads[0].resolve(99); await settle();
assert.equal(entered, left);
assert.equal(entered, 6);
assert.equal(scene.userData.nearby, undefined);
assert.deepEqual(errors, []);

// The long view outlives the detailed visit. Both stop underground.
for (const [far, near] of Object.entries(distant)) {
  const [x, z] = env.xz(...PARKS[near]);
  const outer = scenery[far][0], inner = scenery[near][0];
  state.metro = false;
  const routes = { [far]: scenery[far], [near]: scenery[near] }, live = new Set();
  const enter = m => {
    assert.ok(!live.has(m.id));
    live.add(m.id);
    return () => live.delete(m.id);
  };
  const close = followParks(scene, env, enter, (...a) => errors.push(a), () => {}, routes);
  state.pos.z = z;
  globalThis.__game = { st: state, manifest: { origin: {} } };
  async function at(d, ...wanted) {
    tick(x + d);
    await settle();
    assert.deepEqual([...live], wanted);
  }
  try {
    await at(outer + 400);
    await at(outer - 100, far);
    await at(inner - 50, far, near);
    await at(inner + 120, far, near);
    await at(inner + 121, far);
    await at(inner + 160, far);
    await at(outer + 120, far);
    await at(outer + 121);
    await at(outer + 200);
    await at(500, far, near);
    state.metro = true;
    await at(500);
    assert.deepEqual(errors, []);
  } finally {
    close();
    if (previous === undefined) delete globalThis.__game;
    else globalThis.__game = previous;
  }
}

// One layout per scene across the two different radii. The smaller activity
// can leave and return while the scenery still owns the layout.
{
  const { load } = await import('../public/nature/ttukseom.js');
  const requests = [], scene = { userData: { nature: {} } };
  const json = (key, signal) => new Promise((resolve, reject) => requests.push({ key, signal, resolve, reject }));
  const join = (reader = json) => {
    const a = new AbortController();
    return { ready: load({ scene, signal: a.signal, json: reader }), stop: () => a.abort() };
  };
  const yard = join(), ride = join(null);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].key, 'nature/ttukseom.json');
  ride.stop();
  await assert.rejects(ride.ready, { name: 'AbortError' });
  assert.ok(!requests[0].signal.aborted);
  requests[0].resolve({});
  const again = join();
  assert.equal(await yard.ready, await again.ready);
  yard.stop();
  assert.ok(!requests[0].signal.aborted);
  again.stop();
  assert.ok(requests[0].signal.aborted);
  const failed = join();
  requests[1].reject(Error('offline'));
  await assert.rejects(failed.ready, /offline/);
  const retry = join();
  failed.stop();
  assert.ok(!requests[2].signal.aborted);
  retry.stop();
  assert.ok(requests[2].signal.aborted);
  requests[2].reject(Error('left'));
  await assert.rejects(retry.ready, { name: 'AbortError' });
}
// Retiring a park is one collision edit, including on a world switch.
// Leave other owners, roof surfaces and the neighbouring site intact.
{
  const { releaseSites, needsBuild } = await import('../public/nature/index.js');
  const { ChunkCollider } = await import('../src/streamer.js');
  const make = () => {
    const c = new ChunkCollider(), remove = c.removeExtra.bind(c);
    c.scans = 0;
    c.removeExtra = list => { c.scans++; remove(list); };
    return c;
  };
  const east = make(), west = make(), built = new Map(), tracks = new Set(), trees = new Set();
  const markers = new Map(), townBenches = new Map(), env = { markers, townBenches };
  const wall = x => ({ x0: x, z0: 1, x1: x + 2, z1: 3, pts: [x, 1, x + 2, 1, x + 2, 3, x, 3], top: 4 });
  const old = Array.from({ length: 70 }, (_, i) => wall(500 + i * 10));
  east.addExtra(old);
  west.addExtra(old);
  const reg = { remove(path) { assert.ok(tracks.delete(path)); } };
  function put(key, owner, x) {
    const coll = [wall(x)];
    owner.addExtra(coll);
    tracks.add(key);
    trees.add(key);
    if (owner === east) markers.set(key, { x, z: 2 });
    else townBenches.set(key, { x, z: 2 });
    built.set(key, { owner, coll, ways: [key], reg, trees: [() => assert.ok(trees.delete(key))] });
  }
  const lost = [];
  for (let i = 0; i < 27; i++) {
    const k = 'site-' + i;
    put(k, i < 26 ? east : west, 5 + i * 8);
    lost.push(k);
  }
  put('kept', east, 404);
  assert.ok(east.hits({ x: 6, z: 2 }, .4));
  assert.ok(west.hits({ x: 214, z: 2 }, .4));
  assert.equal(townBenches.size, 1);
  assert.equal(releaseSites(built, lost, env), lost.length);
  assert.equal(townBenches.size, 0);
  assert.deepEqual([...markers], [['kept', { x: 404, z: 2 }]]);
  assert.equal(releaseSites(built, lost, env), 0);
  assert.deepEqual([east.scans, west.scans], [1, 1]);
  assert.deepEqual([...tracks], ['kept']);
  assert.deepEqual([...trees], ['kept']);
  assert.ok(!east.hits({ x: 6, z: 2 }, .4));
  assert.ok(!west.hits({ x: 214, z: 2 }, .4));
  assert.ok(east.hits({ x: 405, z: 2 }, .4));
  assert.ok(west.hits({ x: 501, z: 2 }, .4));
  // A yielding rebuild must keep its displayed shape. Even a return
  // to the original season now needs a fresh set of interactions.
  const shape = built.get('kept');
  shape.version = 'summer';
  shape.pending = true;
  const jobs = [{ k: 'kept', version: 'winter' }];
  assert.equal(releaseSites(built, ['kept'], env, true), 1);
  assert.equal(built.get('kept'), shape);
  assert.equal(markers.size + trees.size + tracks.size, 0);
  assert.ok(!east.hits({ x: 405, z: 2 }, .4));
  assert.ok(needsBuild('kept', { version: 'summer' }, built, jobs, () => true));
  assert.equal(jobs.length, 0);
  assert.equal(releaseSites(built, built.keys(), env), 1);
  assert.deepEqual([east.scans, west.scans], [2, 1]);
  assert.equal(markers.size, 0);
  assert.deepEqual(east.extra, old);
  assert.deepEqual(west.extra, old);
  assert.equal(trees.size + tracks.size + built.size, 0);
}
console.log('[PASS] riverside scenery ranges, lazy imports, aborted fetch, rapid return, travel, subway and disposal');
