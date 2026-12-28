// Quarries, landfills and brownfields: rows, nothing on buildings, roads and rails, things apart from each other, rock that joins without a seam and never lies
// under the ground, every kind built on level and on rough ground
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TILE, decodeTile, tileName } from '../public/grounds/format.js';
import { CELL, HEAP, KINDS, NAMES, ROUND, boxOf, pack, unpack } from '../public/grounds/pits/format.js';
import { BENCH, atRim, benched } from '../public/grounds/pits/rock.js';
import * as theme from '../public/grounds/pits/theme.js';
import { createStore } from '../public/grounds/store.js';
import { gridOver, isFree, onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { meet } from '../scripts/lib/grounds/pits/plot.mjs';
import { fromSegment, inside, placer } from '../scripts/lib/grounds/shapes.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const DATA = new URL('../public/data/grounds/', import.meta.url);
const own = { ...theme, build: (s, env, out) => theme.build(s, env, Object.assign(out, { coll: [] })) }; // the works hand their solids over as outlines

// ---- rules ----

for (let h = -30; h < 60; h += .37) {
  const y = benched(h);
  assert(y >= h - 1e-9 && y - h <= BENCH * .7 + 1e-9, 'rock lies on the ground, never under it');
  assert(benched(h + .01) >= y - 1e-9, 'and goes on rising');
}
assert(atRim(0, 3, 1 << ROUND.findIndex(p => p[0] === -1 && p[1] === 0)) && !atRim(0, 3, 0) && !atRim(3, 3, 255) && atRim(6, 6, 1 << ROUND.findIndex(p => p[0] === 1 && p[1] === 1)));

// ---- all rows ----

const tiles = JSON.parse(readFileSync(new URL('index.json', DATA))).groups.pits;
const all = [];
const count = {};
for (let i = 0; i < tiles.length; i += 2) {
  const file = readFileSync(new URL(tileName('pits', tiles[i], tiles[i + 1]), DATA));
  const keys = new Set();
  for (const row of decodeTile(new Uint8Array(file))) {
    const s = unpack(row, tiles[i] * TILE + row[0] / 10, tiles[i + 1] * TILE + row[1] / 10);
    assert.deepEqual(pack(s), row.slice(2), 'a row comes back');
    assert(!keys.has(s.k), `no two sites have one key: ${s.k}`);
    keys.add(s.k);
    count[s.kind] = (count[s.kind] || 0) + 1;
    all.push(s);
  }
}
assert(all.length > 20000);
for (const name of NAMES) assert(count[name] > 5, `${name} stands ${count[name]} times`);

const squares = new Map();
const TOGETHER = new Set(['belt', 'crusher', 'screen', 'heap']); // the parts of a plant touch
for (const s of all) {
  const what = `${s.kind} at ${s.x}, ${s.z}`;
  assert(Math.hypot(s.x, s.z) > 12000, what);
  const [w, d] = boxOf(s);
  const at = placer(s);
  for (const [u, v] of gridOver({ long: w, wide: d }, 4)) {
    const p = at(u, v);
    assert(!onBuilding(...p) && !onRoad(...p) && !onRail(...p), `${what} on a building, road or rail`);
  }
  assert(isFree(s.x, s.z, .5, 9), `${what} on a path`);
  const k = [Math.floor(s.x / 100), Math.floor(s.z / 100)];
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) {
      for (const o of squares.get((k[0] + i) + ',' + (k[1] + j)) || []) {
        if (TOGETHER.has(o.kind) && TOGETHER.has(s.kind) || o.kind === s.kind && /face|hoarding/.test(s.kind)) continue; // rock joins, a hoarding turns a corner
        assert(!meet({ ...s, w, d }, o, 0), `${what} in ${o.kind}`);
      }
    }
  }
  const key = k.join();
  if (!squares.has(key)) squares.set(key, []);
  squares.get(key).push({ ...s, w, d });
}

// the bits of a square of rock say which of its neighbours are there
const faces = new Map(all.filter(s => s.kind === 'face').map(s => [`${s.x},${s.z}`, s]));
for (const s of faces.values()) ROUND.forEach(([a, b], k) => assert.equal(!(s.open >> k & 1), faces.has(`${s.x + a * CELL},${s.z + b * CELL}`)));

// ---- every kind, on level and on rough ground, in summer and in winter ----

const level = await testEnv({ H: () => 12, day: 200 });
const rough = await testEnv({ H: (x, z) => 20 + .05 * x + .35 * Math.sin(x / 9) * Math.cos(z / 12), day: 20 });
const most = {};
const samples = Object.keys(KINDS).flatMap(kind => {
  const list = all.filter(s => s.kind === kind);
  return [0, .3, .6, .99].map(t => list[Math.floor(t * list.length)]);
});
for (const found of samples) {
  for (const [env, season] of [[level, 2], [rough, 0]]) {
    const site = { ...found, x: 40, z: -30, season };
    const a = checkSite(own, site, env, { high: 16, deep: 2.6 });
    assert(a.tris[0] > 0, `${site.kind} is seen`);
    if (!/weeds|slab/.test(site.kind)) a.shapes.forEach((g, i) => assert(outward(g) > .985, `${site.kind}: ${outward(g).toFixed(3)} of side ${i} looks outward`));
    a.tris.forEach((t, i) => { (most[site.kind] ||= [0, 0])[i] = Math.max(most[site.kind][i], t); });
  }
}

// two squares of rock side by side share every point of their edge
const slope = await testEnv({ H: (x, z) => 100 + .7 * x + .1 * z });
const side = (a, b) => 1 << ROUND.findIndex(p => p[0] === a && p[1] === b);
const pair = [[10, 0], [30, 0]].map(([x, z], i) => buildSite(own, unpack([0, 0, ...pack({ kind: 'face', look: 1, open: 255 - side(i ? -1 : 1, 0) - side(i ? -1 : 1, 1) - side(i ? -1 : 1, -1) })], x, z), slope));
const edge = pair.map(b => {
  const g = b.shapes[0];
  const points = new Set();
  for (let q = 0; q < g.p.length; q += 3) if (Math.abs(g.p[q] - 20) < 1e-3) points.add([...g.p.subarray(q, q + 3)].map(v => v.toFixed(2)).join());
  return [...points].sort();
});
assert(edge[0].length === 7);
assert.deepEqual(edge[0], edge[1]);

// nothing is drawn where the running game has something that the bake did not know
const busy = await testEnv({ H: () => 12, free: () => false });
for (const kind of ['heap', 'crusher', 'dumper', 'pond', 'vent', 'slab']) assert.deepEqual(buildSite(own, { ...all.find(s => s.kind === kind), season: 0 }, busy).tris, [0, 0], kind);

// what stands already does not keep the next part of a plant from being built, whichever comes first
for (const crusher of all.filter(s => s.kind === 'crusher').slice(0, 12)) {
  const parts = all.filter(s => Math.hypot(s.x - crusher.x, s.z - crusher.z) < 50 && s.kind !== 'weeds');
  for (const list of [parts, [...parts].reverse()]) {
    const solids = [];
    const free = (x, z, r) => !solids.some(P => inside(x, z, P) || P.some((p, i) => fromSegment(x, z, P.at(i - 1), p) < r + .1));
    const env = await testEnv({ H: () => 12, free });
    for (const s of list) {
      const coll = [];
      const { tris, solids: round } = buildSite({ build: (q, e, out) => theme.build(q, e, Object.assign(out, { coll })) }, s, env);
      assert(tris[0] > 0, `${s.kind} at ${s.x}, ${s.z} finds no room beside its neighbours`);
      solids.push(...coll.map(({ pts }) => [0, 2, 4, 6].map(i => [pts[i], pts[i + 1]])), ...round.map(([x, z, r]) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]));
    }
  }
}

// ---- the store ----

const store = createStore('pits', unpack, { get: async name => (name.endsWith('.json') ? JSON.parse(readFileSync(new URL(name, DATA))) : new Uint8Array(readFileSync(new URL(name, DATA)))) });
const at = all.find(s => s.kind === 'crusher');
theme.sites(store, at.x, at.z, theme.R, level);
await new Promise(r => setTimeout(r, 50));
theme.sites(store, at.x, at.z, theme.R, level);
await new Promise(r => setTimeout(r, 50));
const listed = theme.sites(store, at.x, at.z, theme.R, level);
assert(listed.some(s => s.kind === 'crusher') && listed.some(s => s.kind === 'belt'));
assert(theme.sites(store, at.x, at.z, theme.R, level).every((s, i) => s === listed[i]), 'the same objects each time');
const weed = all.find(s => s.kind === 'weeds');
theme.sites(store, weed.x, weed.z, theme.R, level);
await new Promise(r => setTimeout(r, 50));
const green = theme.sites(store, weed.x, weed.z, theme.R, level).find(s => s.kind === 'weeds');
assert.equal(green.version, 2);
theme.sites(store, weed.x, weed.z, theme.R, rough);
assert.equal(green.version, 0, 'weeds wither');
assert.deepEqual(theme.away(store), []);
assert(HEAP < 1);

console.log(`[PASS] ${all.length} things, most triangles far and near:`, Object.entries(most).map(([k, t]) => `${k} ${t.join('+')}`).join(', '));
