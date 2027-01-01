// Orchards and meadows outside Seoul: the year of every fruit, rows of the tiles, how rows are laid, every kind built through the year on level and rough ground,
// near, middle and far, and the triangles that a large orchard takes
import assert from 'node:assert/strict';
import { FRUITS, fruitOf, lengthOf, rowsOf } from '../public/grounds/orchards/fruits.js';
import { orchardOn, pickingOf } from '../public/grounds/orchards/calendar.js';
import { GEAR, KINDS, NOTE, pack, treesOf, unpack } from '../public/grounds/orchards/format.js';
import { meadowOn, stackOn } from '../public/grounds/orchards/haymaking.js';
import { FAR, MIDDLE, NEAR } from '../public/grounds/orchards/rows.js';
import * as theme from '../public/grounds/orchards/theme.js';
import { ripe } from '../public/nature/farmland-plan.js';
import { sharesAt } from '../scripts/lib/grounds/orchards/kinds.mjs';
import { layRows } from '../scripts/lib/grounds/orchards/rows.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { inside, placer } from '../scripts/lib/grounds/shapes.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';
import { LANDS, fileStore, withSolids } from './lib/grounds-shapes.mjs';

const on = (month, day) => (Date.UTC(2026, month - 1, day) - Date.UTC(2026, 0, 1)) / 864e5;
const [X, Z] = [90500, 118500]; // 36.5 degrees north
const own = withSolids(theme);

// ---- the year ----

const year = (name, month, day, look = 9) => orchardOn(fruitOf(name), look, on(month, day), Z);
assert(year('apple', 4, 20).bloom > .9 && year('apple', 4, 20).leaf < .6);
assert(year('peach', 4, 12).bloom > .85 && year('plum', 3, 18).bloom > .85 && year('plum', 3, 18).leaf === 0, 'plums flower on bare wood');
assert(year('pear', 7, 20).bags && !year('pear', 12, 1).bags && !year('persimmon', 7, 20).bags);
assert(year('apple', 10, 12).film && !year('apple', 7, 12).film && !year('pear', 10, 12).film);
for (const [i, { name, evergreen }] of FRUITS.entries()) {
  assert.equal(year(name, 1, 15).leaf, evergreen ? 1 : 0, name + ' in winter');
  assert(year(name, 7, 10).leaf > .95, name + ' in summer');
  for (let look = 0; look < 16; look++) {
    const start = pickingOf(i, look);
    for (let day = 0; day < 365; day++) {
      const now = orchardOn(i, look, day, Z);
      assert([now.leaf, now.bloom, now.fruit, now.ripe, ...now.colour, ...now.fruitColour].every(v => v >= 0 && v <= 1), `${name} on ${day}`);
      if (now.picking && i < 4) assert(ripe(day, i) || day === start, `${name} is picked on ${day}, when the pickers of the game stay at home`);
    }
    assert(orchardOn(i, look, start % 365, Z).picking && orchardOn(i, look, start % 365, Z).fruit > .9, name);
  }
}
assert(year('citrus', 12, 25, 12).fruit > 0 || year('citrus', 12, 25, 6).fruit > 0);
assert(meadowOn(on(5, 8), Z).high > meadowOn(on(5, 12), Z).high + .3 && meadowOn(on(5, 20), Z).bales && !meadowOn(on(1, 5), Z).bales);
assert(stackOn(on(1, 5), Z) > .4 && stackOn(on(4, 30), Z) === 0 && stackOn(on(10, 1), Z) === 1);

// ---- which fruit ----

const main = (lat, lon) => Object.entries(sharesAt(...xz(lon, lat))).sort((a, b) => b[1] - a[1])[0][0];
for (const [lat, lon, name] of [[36.43, 129.06, 'apple'], [36.81, 128.62, 'apple'], [35.02, 126.72, 'pear'], [33.28, 126.6, 'citrus'], [36.45, 127.12, 'chestnut'], [34.88, 128.62, 'yuja'], [36.49, 127.73, 'jujube'], [35.65, 128.74, 'persimmon']]) assert.equal(main(lat, lon), name, `${lat}, ${lon}`);

// ---- rows ----

const patch = (fruit, more = {}) => unpack([0, 0, ...pack({ kind: 'rows', yaw: .4, fruit, notes: 1, look: 9, rows: Array.from({ length: rowsOf(FRUITS[fruit]) }, () => [0, lengthOf(FRUITS[fruit])]), ...more })], X, Z);
const uneven = { kind: 'rows', yaw: Math.PI / 2, fruit: 1, notes: 3, look: 4, rows: [[2, 12.5], [0, 0], [1.5, 20]] };
const read = unpack([0, 0, ...pack(uneven)], X, Z);
assert.deepEqual(read.rows.map(r => [r.v, r.to - r.from]), [[-6, 12.5], [6, 20]], 'a row of no length is left out, the others keep their place');
assert.deepEqual([read.fruit, read.notes & NOTE.net, read.look], [1, 2, 4]);

const ring = [[X - 50, Z - 20], [X + 30, Z - 20], [X + 50, Z + 20], [X - 50, Z + 20]];
for (const i of FRUITS.keys()) {
  const kind = FRUITS[i];
  const boxes = [{ x: X, z: Z, yaw: 0, w: 4, d: 4 }];
  const laid = layRows({ ring, boxes, open: (x, z) => inside(x, z, ring) }, i, { look: 3, notes: 1 });
  let trees = 0;
  for (const t of laid) {
    const s = unpack([0, 0, ...pack(t)], t.x, t.z);
    const world = placer(s);
    for (const row of s.rows) for (const u of treesOf(s, row, kind.step)) {
      const [x, z] = world(u, row.v);
      assert(inside(x, z, ring), kind.name + ' outside');
      assert(Math.abs(x - X) > 1.5 || Math.abs(z - Z) > 1.5, kind.name + ' in the hut');
      trees++;
    }
  }
  assert(trees * kind.pitch * kind.step > 3600 * .6, `${kind.name}: ${trees} trees`);
}

// ---- shapes ----

/** A shape without its blades of grass, leaves and twigs: they are seen from both sides and lit from above whichever way they lean.
 * Thin things are left out too: so far from the origin a number of 32 bits moves in steps of a centimetre */
function solidPart(g) {
  const thin = i => {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = g.p.subarray(i * 9, i * 9 + 9);
    const [u, v] = [[bx - ax, by - ay, bz - az], [cx - ax, cy - ay, cz - az]];
    const twice = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    return twice / Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...u.map((q, k) => q - v[k]))) < .05;
  };
  const keep = Array.from({ length: g.n / 3 }, (_, i) => i).filter(i => !thin(i) && ![0, 1, 2].every(k => g.v[(i * 3 + k) * 4 + 1] === 127));
  return { p: Float32Array.from(keep.flatMap(i => [...g.p.subarray(i * 9, i * 9 + 9)])), v: Int8Array.from(keep.flatMap(i => [...g.v.subarray(i * 12, i * 12 + 12)])) };
}

let [built, most] = [0, [0, 0]];
const check = (site, env, far = 450) => {
  const a = checkSite(own, site, env, { far, near: 900 });
  a.shapes.map(solidPart).forEach((g, i) => assert(outward(g) > .97, `${site.k} ${site.fruit} ${env.day} ${site.detail}: ${outward(g).toFixed(3)} of part ${i} look outwards`));
  most = most.map((v, i) => Math.max(v, a.tris[i]));
  built++;
  return a;
};
const DAYS = [10, 76, 103, 111, 130, 164, 200, 262, 296, 306, 330];
for (const [land, H] of Object.entries(LANDS)) {
  for (const day of DAYS) {
    const env = await testEnv({ day, H });
    for (const i of FRUITS.keys()) {
      for (const detail of [FAR, MIDDLE, NEAR]) {
        const a = check(Object.assign(patch(i, { notes: i ? 1 : 3 }), { detail }), env);
        assert(a.tris[0] > 0, `${FRUITS[i].name} ${land} ${day}: nothing to see`);
        if (detail === FAR && land === 'level') assert(a.tris[0] <= 140, `${FRUITS[i].name} on ${day}: ${a.tris[0]} triangles from afar`);
        if (detail < NEAR) assert.equal(own.colls.length + a.solids.length, 0);
        else assert(own.colls.length + a.solids.length > 0, 'a trunk stops a walker');
      }
    }
    for (const kind of KINDS.slice(1)) check(unpack([0, 0, ...pack({ kind, yaw: 1, look: 5, fruit: 0, count: 8, long: 20 })], X, Z), env);
  }
}
const crates = async day => buildSite(own, unpack([0, 0, ...pack({ kind: 'boxes', yaw: 1, look: 9, fruit: 0 })], X, Z), await testEnv({ day, H: LANDS.level })).tris[0];
assert(await crates(pickingOf(0, 9) + 3) > 0 && await crates(200) === 0, 'crates only at the harvest');
assert.equal(Object.keys(GEAR).length, KINDS.length - 1);

// ---- near and far ----

assert.deepEqual([5, 30, 100].map(d => theme.detailAt(d)), [NEAR, MIDDLE, FAR]);
assert.equal(theme.detailAt(14, NEAR), NEAR, 'it does not change to and fro');
assert.equal(theme.detailAt(14, MIDDLE), MIDDLE);

const { store, asked } = fileStore('orchards', unpack);
const [cx, cz] = xz(128.51, 36.805); // the largest one, in Yeongju
for (let k = 0; k < 100 && !(store.ready(cx, cz) && store.tiles.size); k++) await new Promise(r => setTimeout(r, 30));
const reaches = [];
for (const [day, least] of [[200, 140], [10, 70]]) {
  const env = await testEnv({ day, H: LANDS.slope });
  const list = theme.sites(store, cx, cz, theme.R + 40, env);
  assert(asked.length > 1 && list.length > 100, `${list.length} sites`);
  assert(theme.sites(store, cx, cz, theme.R + 40, env).every((s, i) => s === list[i]), 'the same objects');
  // what the shared mesh would hold: the nearest first, 10,000 triangles
  const parts = list.flatMap(s => {
    const d = Math.hypot(s.x - cx, s.z - cz) - s.r;
    const { tris } = buildSite(own, s, env);
    return [[d, tris[0]], ...(d < theme.FINE ? [[d + 5, tris[1]]] : [])];
  }).sort((a, b) => a[0] - b[0]);
  let sum = 0;
  reaches.push(parts.find(([, n]) => (sum += n) > 10000)?.[0] ?? theme.R);
  assert(reaches.at(-1) > least, `on day ${day} the mesh is full at ${reaches.at(-1).toFixed(0)} m`);
}
assert.equal(theme.away(store).length + store.tiles.size, 0);
console.log(`[PASS] orchards: ${built} built, at most ${most} triangles, in the largest orchard the shared mesh reaches ${reaches[0].toFixed(0)} m in summer, ${reaches[1].toFixed(0)} m in winter`);
