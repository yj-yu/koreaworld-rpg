// Boats at work on the sea farms: seasons, hours, places clear of the lines, coming and going out of sight, and the cost
import { test } from 'node:test';
import * as THREE from 'three';
import { createSeaFarms } from '../public/nature/sea-farms.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ABALONE, LAVER, OYSTER, NETS, WORK, boatAt, corners, lamps, progress, within } from '../public/nature/work-boats-plan.js';
import { LINES, layBlock } from '../public/nature/sea-farms-plan.js';
import { MOST, SEEN, choose } from '../public/nature/work-boats.js';
import { HEAD, LAMP, MAN, PLACE, ROPE, boats } from '../public/nature/work-boats-shapes.js';

// ---- the year and the day ----

assert(within([285, 180], 359) && within([285, 180], 20) && !within([285, 180], 220) && within([10, 20], 15) && !within([10, 20], 25));
assert(within(WORK.oyster.days, 359) && !within(WORK.oyster.days, 230), 'oysters from October to June');
assert(within(WORK.laver.days, 20) && !within(WORK.laver.days, 180), 'laver in winter');
assert(progress(WORK.oyster, 4) === null && progress(WORK.oyster, 12) === null && progress(WORK.oyster, 7) === .5, 'the oyster rafts are home before noon');
assert(lamps(0) === 0 && lamps(1) === 1);

function out(farm, hour, season = 359, day = 20000) {
  const list = [];
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
    const pieces = layBlock(i, j, farm, .4);
    const b = boatAt(i, j, farm, pieces, season, day, hour);
    if (b) list.push({ ...b, pieces, i, j });
  }
  return list;
}
for (const [farm, kind] of [['oyster', OYSTER], ['laver', LAVER], ['abalone', ABALONE]]) {
  const list = out(farm, 8.5);
  assert(Math.abs(list.length / 1600 - WORK[farm].share) < .05, `${farm}: ${list.length} of 1600`);
  assert(list.every(b => b.kind === kind));
  assert.equal(out(farm, 22).length, 0, 'nobody at night');
}
assert.equal(out('mussel', 8).length + out('kelp', 8).length + out('setnet', 8).length, 0);
assert.equal(out('oyster', 8, 230).length, 0);
const [one, other] = [out('oyster', 8), out('oyster', 8, 359, 20001)].map(l => new Set(l.map(b => b.i * 100 + b.j)));
assert([...one].filter(k => other.has(k)).length < one.size * .6, 'other farms on the next day');

// ---- beside the ropes, not on them ----

/** Place of a point in the frame of a piece: along, across */
const inside = (p, x, z) => {
  const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  return [(x - p.x) * c - (z - p.z) * s, (x - p.x) * s + (z - p.z) * c];
};
for (const b of out('oyster', 6.1)) {
  const [c, s] = [Math.cos(b.yaw), Math.sin(b.yaw)];
  for (const p of b.pieces.filter(q => q.kind === LINES)) {
    // the raft and its boat: 12 m along, from 2.5 m on the working side to 5.4 m on the other
    for (const a of [-6, 6]) for (const e of [-2.5, 5.4]) {
      const [l, w] = inside(p, b.x + a * c + e * s, b.z - a * s + e * c);
      const ropes = [-5, -3, -1, 1, 3, 5].map(k => k / 12 * p.w);
      if (Math.abs(l) < p.l / 2) assert(ropes.every(r => Math.abs(r - w) > .2), `on a rope: ${w}`);
      if (Math.abs(l) < p.l / 2) assert(Math.abs(w) > 22.5, 'outside the outermost rope');
    }
  }
}
for (const b of out('laver', 9.3)) {
  const p = b.pieces.map(q => [q, ...inside(q, b.x, b.z)]).find(([q, l, w]) => q.kind === WORK.laver.at && Math.abs(l) < q.l / 2 && Math.abs(w) < q.w / 2);
  assert(p, 'the laver boat is on a net');
  const u = (p[1] + p[0].l / 2) / NETS;
  assert(Math.abs(u - Math.floor(u) - .5) < 1e-6, 'right above one net');
  assert(Math.abs(Math.cos(b.yaw - p[0].yaw)) < 1e-9, 'and lies along it');
}
for (const [x, z] of corners({ x: 0, z: 0, yaw: 1 })) assert(Math.hypot(x, z) < 11);
// they get on slowly and never jump but for the change of the rope at half time
let last = null;
for (let h = 4.7; h < 9.3; h += .02) {
  const b = out('oyster', h)[0];
  if (last && last.turn === b.turn) assert(Math.hypot(b.x - last.x, b.z - last.z) < 1.2);
  last = b;
}

// ---- nobody comes or goes before the eyes of the player ----

const boat = (x, turn = 0) => ({ x, z: 0, yaw: 0, kind: 0, seed: 0, turn });
const at = choose(new Map([['a', boat(50)], ['b', boat(900)], ['c', boat(SEEN + 50)]]), new Map(), 0, 0);
assert.deepEqual([...at.keys()], ['a', 'b'], 'all in sight on arrival');
const later = choose(new Map([['b', boat(900)], ['n', boat(100)], ['f', boat(700)]]), at, 0, 0);
assert(later.has('a') && !later.has('n') && later.has('f'), 'a near one stays although its hours are over, a new one waits');
assert.equal(choose(new Map(), at, 0, 0).has('b'), false, 'a far one goes home');
assert.equal(choose(new Map([['a', boat(90, 1)]]), at, 0, 0).get('a').x, 50, 'it does not leap to the next rope');
assert.equal(choose(new Map(Array.from({ length: 30 }, (_, k) => ['k' + k, boat(500 + k)])), new Map(), 0, 0).size, MOST);

// ---- shapes and cost ----

const { P, C, K, counts } = boats();
assert(P.length === C.length && K.length / 4 === P.length / 3 && P.every(Number.isFinite));
const all = counts.reduce((a, b) => a + b);
assert(all * MOST <= 12000, `${all * MOST} triangles`);
const does = new Set();
for (let k = 0; k < K.length; k += 4) does.add(K[k] * 10 + K[k + 1]);
for (const kind of [OYSTER, LAVER, ABALONE]) assert(does.has(kind * 10 + MAN), 'somebody works on every boat');
assert(does.has(OYSTER * 10 + ROPE) && does.has(OYSTER * 10 + LAMP) && does.has(ABALONE * 10 + ROPE));
for (const [kind, length] of [[LAVER, 12], [ABALONE, 13.4]]) {
  const x = P.filter((_, k) => k % 3 === 0 && K[Math.floor(k / 3) * 4] === kind);
  assert(Math.abs(Math.max(...x) - Math.min(...x) - length) < 1, `length of boat ${kind}`);
}
for (const name of ['aWbCol', 'aWbLife']) assert(HEAD.includes(name) && PLACE.includes(name));
const index = readFileSync(new URL('../public/nature/index.js', import.meta.url), 'utf8');
assert(index.includes("import('./work-boats.js')") && !/^import .*work-boats/m.test(index), 'loaded only near a farm');
console.log(`[OK] ${counts.join(', ')} triangles, ${all * MOST} at most`);

test('Wando working farms retain settled buffers but retry missing sea and ground', async t => {
  const frames = new Map();
  let id = 0, terrain = false, shore = null, height = 1, cover = 3;
  const saved = new Map();
  for (const [key, value] of Object.entries({
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame(n) { frames.delete(n); },
    __game: { streamer: { hasTerrainAt: () => terrain } },
  })) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    globalThis[key] = value;
  }
  t.after(() => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
  const [x, z] = xz(34.18, 126.58);
  const env = {
    THREE, xz, H: () => height, road: () => false, cover: () => cover,
    json: async () => JSON.parse(readFileSync(new URL('../public/data/nature/sea-farms.json', import.meta.url))),
  };
  const scene = new THREE.Scene();
  const sea = { stats: { on: true, tide: { range: 2, share: .5 } }, at: () => shore };
  const farms = createSeaFarms(env, scene, sea);
  t.after(() => farms.dispose());
  function advance(n, dx = 0) {
    for (let i = 0; i < n; i++) {
      farms.tick(x + dx, z);
      let budget = 1000;
      while (frames.size) {
        assert(--budget > 0);
        const [key, fn] = frames.entries().next().value;
        frames.delete(key);
        fn();
      }
    }
  }
  advance(1);
  await Promise.resolve();
  advance(1);
  assert(!farms.here);
  shore = 650;
  advance(5);
  assert(farms.here, 'provisional rafts over the water map');
  terrain = true;
  cover = 1;
  advance(5);
  assert(!farms.here, 'loaded land removes provisional farms');
  assert.deepEqual([...farms.farms()], []);
  sea.stats.on = false;
  advance(1);
  sea.stats.on = true;
  cover = 3;
  advance(1);
  const mesh = scene.getObjectByName('sea-farms');
  assert(mesh?.count > 0);
  const rows = [...farms.farms()];
  assert.equal(rows.reduce((n, row) => n + row[3].length, 0), mesh.count);
  const versions = () => [mesh.instanceMatrix, mesh.geometry.attributes.aSf, mesh.geometry.attributes.aSfB].map(a => a.version);
  const initial = versions();
  height = 2;
  advance(42);
  assert.equal(farms.level, 2, 'water level follows a late height change');
  assert.deepEqual(versions(), initial);
  assert.equal([...farms.farms()][0], rows[0], 'the work boat snapshot is still current');
  advance(21, 12);
  assert.equal(mesh.position.x, Math.round(x + 12), 'small movements still refresh');
  assert(mesh.instanceMatrix.version > initial[0]);
  farms.tick(x + 150, z);
  assert(frames.size);
  sea.stats.on = false;
  advance(1);
  assert.equal(frames.size, 0);
  assert(!scene.children.length);
  assert(!farms.hasFarm(rows[0][0] + ',' + rows[0][1]));
});
