import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import { setGameDay } from '../public/lib/game-day.js';
import { createSeaFarms, MOST } from '../public/nature/sea-farms.js';
import { placed, inSeason, CELL } from '../public/nature/sea-farms-plan.js';
import { createWorkBoats, MOST as BOATS } from '../public/nature/work-boats.js';
import { readLand } from '../public/nature/sea.js';

const data = JSON.parse(readFileSync('public/data/nature/sea-farms.json'));
const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const seasonal = placed(data.regions, xz).filter(r => !inSeason(r.kind, 200));

// Sample the same 40 m coastal raster as nature-sea-farms, with a shorter
// radial distance estimate. A missing file is never evidence of water here.
function coast() {
  const files = new Map();
  function sea(x, z) {
    const i = Math.floor(x / 16000), j = Math.floor(z / 16000);
    const k = i * 1000 + j;
    if (!files.has(k)) {
      const path = 'public/korea/lc_' + i + '_' + j + '.bin';
      files.set(k, existsSync(path) ? readLand(inflateRawSync(readFileSync(path)), i, j) : null);
    }
    return files.get(k)?.[(Math.floor(z / 40) - 400 * j) * 400 + Math.floor(x / 40) - 400 * i] === 1;
  }
  const rays = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]);
  function at(x, z) {
    if (!sea(x, z)) return 0;
    for (let r = 80; r < 4600; r += 80) {
      for (const [a, b] of rays) if (!sea(x + a * r, z + b * r)) return r;
    }
    return 4600;
  }
  return { at, cover: (x, z) => sea(x, z) ? 3 : 8 };
}

async function setup(t, water = { at: () => 700, cover: () => 3 }) {
  const frames = new Map();
  let id = 0, loads = 0;
  const game = { clockH: 8, streamer: { hasTerrainAt: () => true } };
  const scene = new THREE.Scene();
  const env = { THREE, xz, road: () => null, H: () => 0, cover: water.cover, json: async () => { loads++; return data; } };
  const sea = { stats: { on: true, tide: { range: 2, share: .4 } }, at: water.at };
  const old = new Map();
  for (const [k, value] of Object.entries({
    __game: game,
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: n => frames.delete(n),
  })) {
    old.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    globalThis[k] = value;
  }
  t.mock.method(Date, 'now', () => Date.parse('2027-07-10T03:00Z'));
  const farms = createSeaFarms(env, scene, sea);
  const boats = createWorkBoats(env, scene, farms);
  t.after(() => {
    boats.dispose();
    farms.dispose();
    setGameDay(null, true);
    for (const [k, desc] of old) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    }
    assert.equal(frames.size, 0);
    assert.equal(loads, 1);
  });
  const drain = () => {
    while (frames.size) {
      const [key, fn] = frames.entries().next().value;
      frames.delete(key);
      fn();
    }
  };
  farms.tick(0, 0);
  await Promise.resolve();
  return { scene, sea, game, farms, boats, drain, frames };
}

test('in-place summer and winter changes over the coastal regions, including online return', async t => {
  const { scene, farms, drain, game } = await setup(t, coast());
  const blocks = new Set(), regions = new Set();
  const winter = () => [...farms.farms()].filter(([, , kind]) => !inSeason(kind, 200));
  setGameDay('2027-12-20', true);
  for (const { name, x, z } of seasonal) {
    game.online = { hour: 8 };
    farms.tick(x, z);
    drain();
    assert.equal(winter().length, 0);
    game.online = null;
    farms.tick(x, z);
    drain();
    const active = winter();
    for (const [i, j, , pieces] of active) {
      assert(Number.isInteger(i) && Number.isInteger(j));
      for (const p of pieces) {
        assert.equal(Math.floor(p.x / CELL), i);
        assert.equal(Math.floor(p.z / CELL), j);
      }
      blocks.add(i + ',' + j);
    }
    if (active.length) regions.add(name);
    assert(farms.stats.pieces <= MOST);
    assert(scene.children.length <= 1);
    game.online = { hour: 8 };
    farms.tick(x, z);
    drain();
    assert.equal(winter().length, 0);
  }
  console.log({ centres: seasonal.length, recovered: regions.size, blocks: blocks.size });
  assert(regions.size >= 10 && blocks.size > 100);
});

test('same growing season retains meshes, harvest cutoff retires even a nearby boat', async t => {
  const { farms, boats, scene, drain, frames } = await setup(t);
  const { x, z } = seasonal[0];
  setGameDay('2028-01-01', true);
  farms.tick(x, z);
  drain();
  assert.equal(farms.season, 0);
  assert.equal(farms.dayNumber, Date.parse('2028-01-01') / 864e5);
  boats.tick(x, z);
  assert(boats.stats.boats > 0 && boats.stats.boats <= BOATS);
  const vessel = scene.getObjectByName('work-boats');
  const mesh = scene.getObjectByName('sea-farms');
  const version = mesh.instanceMatrix.version;
  const px = vessel.position.x + vessel.instanceMatrix.array[12];
  const pz = vessel.position.z + vessel.instanceMatrix.array[14];
  // The harvest ends before the nets are removed.
  setGameDay('2028-04-18', true);
  farms.tick(x, z);
  boats.tick(px, pz);
  assert.equal(boats.stats.boats, 0);
  assert.equal(vessel.parent, null);
  assert.equal(frames.size, 0);
  assert.equal(mesh.instanceMatrix.version, version);
  assert.equal(mesh.parent, scene);
});

test('no obsolete frame may remount a farm after a season jump, departure or disposal', async t => {
  const { farms, sea, frames, drain, scene } = await setup(t);
  const { x, z } = seasonal[0];
  farms.tick(x, z);
  const first = [...frames.keys()][0];
  setGameDay('2027-12-20', true);
  farms.tick(x, z);
  assert(!frames.has(first));
  assert.equal(frames.size, 1);
  drain();
  assert(farms.here);
  farms.tick(x + 200, z);
  assert.equal(frames.size, 1);
  sea.stats.on = false;
  farms.tick(x, z);
  assert.equal(frames.size, 0);
  assert.equal(farms.stats.blocks, 0);
  assert.equal(scene.children.length, 0);
  sea.stats.on = true;
  farms.tick(x, z);
  drain();
  assert(farms.here);
  farms.dispose();
  assert.equal(scene.children.length, 0);
});

test('working boats only see pieces submitted to the mesh at the instance limit', async t => {
  const { farms, scene, drain } = await setup(t);
  setGameDay('2028-01-01', true);
  let capped = 0;
  for (const {x, z} of placed(data.regions, xz)) {
    farms.tick(x, z);
    drain();
    const mesh = scene.getObjectByName('sea-farms');
    let n = 0;
    for (const [i, j, kind, pieces] of farms.farms()) {
      assert.ok(kind && pieces.length && farms.hasFarm(i + ',' + j));
      for (const p of pieces) {
        assert.ok(n < mesh.count);
        assert.equal(mesh.instanceMatrix.array[n * 16 + 12], Math.fround(p.x - mesh.position.x));
        assert.equal(mesh.instanceMatrix.array[n * 16 + 14], Math.fround(p.z - mesh.position.z));
        n++;
      }
    }
    assert.equal(n, farms.stats.pieces);
    if (n === MOST) capped++;
  }
  assert.ok(capped > 0, 'exercise the full mesh on open water');
});

test('a storm retires a nearby crew and a jump cancels pending work on the previous coast', async t => {
  const { farms, boats, game, scene, frames, drain } = await setup(t);
  const {x,z} = seasonal[0];
  setGameDay('2028-01-01', true);
  farms.tick(x,z);
  drain();
  boats.tick(x,z);
  const vessel = scene.getObjectByName('work-boats');
  const px = vessel.position.x + vessel.instanceMatrix.array[12];
  const pz = vessel.position.z + vessel.instanceMatrix.array[14];
  game.weather = {mode:'storm'};
  boats.tick(px,pz);
  assert.equal(boats.stats.boats, 0);
  assert.equal(vessel.parent, null);
  game.weather = null;
  boats.tick(px,pz);
  assert.ok(boats.stats.boats);
  farms.tick(x+250,z);
  const pending = [...frames.keys()][0];
  assert.ok(pending);
  farms.tick(0,0);
  assert.ok(!frames.has(pending));
  assert.equal(farms.here, false);
  assert.deepEqual([...farms.farms()], []);
  drain();
  assert.equal(farms.here, false);
  boats.tick(px,pz);
  assert.equal(boats.stats.boats, 0);
});
