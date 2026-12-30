// Masts, tanks, bins, water towers and lookout towers outside Seoul: the rules of the bake, paint and lights against aircraft, every kind built, and all rows on free ground
import assert from 'node:assert/strict';
import { bandsOf, lightsOf, paintAt } from '../public/grounds/masts/aviation.js';
import { ZINC } from '../public/grounds/masts/colours.js';
import { GUYS, KINDS, NOTE, decodeMast, packMast } from '../public/grounds/masts/format.js';
import { panelsOf } from '../public/grounds/masts/lattice.js';
import { lathe } from '../public/grounds/masts/round.js';
import * as theme from '../public/grounds/masts/theme.js';
import { sculpt } from '../public/nature/kit.js';
import { bake } from '../scripts/bake-grounds-masts.mjs';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { decide, heightOf, shapeOf } from '../scripts/lib/grounds/masts/decide.mjs';
import { foot } from '../scripts/lib/grounds/masts/places.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';
import { LANDS, fileStore, withSolids, written } from './lib/grounds-shapes.mjs';

// ---- rules ----

assert.deepEqual([59, 60, 209, 215].map(h => lightsOf(h).length), [0, 2, 4, 5], 'from 60 m, at most 52.5 m apart');
for (const h of [60, 77.5, 150, 230]) {
  assert.equal(bandsOf(h) % 2, 1);
  assert(h / bandsOf(h) <= 30);
  assert.deepEqual(paintAt(0, h, ZINC), paintAt(h, h, ZINC), 'the same colour at both ends');
  assert.equal(panelsOf({ kind: 'lattice', high: h }) % 7, 0, 'a band ends where a panel ends');
  assert(lightsOf(h)[0] === h);
}
assert.equal(paintAt(10, 45, ZINC), ZINC);
assert.deepEqual(['105m', '13.5', '3', undefined, '0'].map(height => heightOf({ height }, 5)), [105, 13.5, null, null, null]);

const circle = r => Array.from({ length: 16 }, (_, i) => [5000 + r * Math.cos(i / 8 * Math.PI), 9000 + r * Math.sin(i / 8 * Math.PI)]);
const box = (a, b) => [[5000 - a, 9000 - b], [5000 + a, 9000 - b], [5000 + a, 9000 + b], [5000 - a, 9000 + b]];
const what = (kind, points, tags = {}, more = {}) => decide({ kind, tags, shape: shapeOf(points), cover: 0, houses: 0, ...more });
assert(shapeOf(circle(3)).round && !shapeOf(box(3, 3)).round);
assert.equal(what('storage_tank', circle(2)).kind, 'cone');
assert.equal(what('storage_tank', box(4, 3), { content: 'water' }).kind, 'panel');
assert.equal(what('storage_tank', box(4, 1.2)).kind, 'drum');
assert.equal(what('storage_tank', [[5000, 9000]], { content: 'fuel' }).kind, 'drum');
assert(what('storage_tank', box(40, 20)).why && what('storage_tank', circle(30)).why);
assert.equal(what('silo', circle(1.4)).kind, 'bin');
assert.equal(what('communication_tower', [[5000, 9000]], { 'tower:construction': 'guyed_lattice' }).kind, 'guyed');
assert.equal(what('communication_tower', [[5000, 9000]], { height: '38' }, { houses: 40 }).high, 38);
assert.equal(what('communication_tower', [[5000, 9000]], {}, { houses: 40 }).kind, 'pole');
assert.equal(what('communication_tower', [[5000, 9000]], {}, { cover: 1 }).kind, 'lattice');
assert.equal(what('communication_tower', [[5000, 9000]], { height: '38' }).notes & NOTE.height, 0);

{
  const S = sculpt();
  lathe(S, [[2, 0], [2, 3], [1, 4], [0, 4]], 12, [.5, .5, .5]);
  assert.equal(S.tris, 12 * 5, 'no empty triangle at the tip');
  assert.equal(outward(S.done()), 1);
}

// ---- shapes ----

const [X, Z] = [100500, 200500];
const SIZES = {
  lattice: [[20, 1.3], [45, 2.8], [70, 4]], pole: [[16, .32], [38, .32]], guyed: [[47.5, .4], [77.5, .4]], dish: [[6, 1.5], [6, 3], [6, 12]],
  cone: [[2.7, .8], [5, 2], [14, 10]], panel: [[2.3, 2, 1.5], [5.3, 15.8, 6]], drum: [[2.4, 2.2, .95], [4.3, 6, 1.9]], bin: [[5.5, .9], [7.5, 3]],
  legs: [[12, 1.7], [25, 5]], shaft: [[12, 1.5], [25, 5]], lookout: [[8, 1.9, 1.9], [16.5, 4, 3], [35, 4, 4]],
};
const own = withSolids(theme);
const most = {};
for (const [where, H] of Object.entries(LANDS)) {
  const env = await testEnv({ H });
  for (const kind of KINDS) {
    for (const [high, r, deep = 0] of SIZES[kind]) {
      for (const look of [0, 1, 2, 3, 4, 7, 12, 15]) {
        const mast = decodeMast([0, 0, ...packMast({ kind, high, r, deep, yaw: .4 * look, look, notes: look % 2 ? NOTE.mobile : 0 })], X, Z);
        assert.deepEqual([mast.kind, mast.high, mast.half], [kind, high, r]);
        const all = theme.sitesOf(mast);
        assert.equal(new Set(all.map(s => s.k)).size, all.length);
        let solid = 0;
        for (const site of all) {
          const label = `${site.build} of ${kind} ${high} m, look ${look}, ${where}`;
          const a = checkSite(own, site, env, { high: Math.max(high, 2.5 * r) + 8, deep: 6 });
          most[site.build] = a.tris.map((n, i) => Math.max(n, most[site.build]?.[i] || 0));
          assert(a.tris[0] + a.tris[1] > 0, `${label}: nothing there`);
          a.shapes.forEach(g => assert(outward(g) > .995, `${label}: ${outward(g)} look out`));
          solid += own.colls.length + a.solids.length;
        }
        assert(solid > 0, `${kind}: one can walk through it`);
      }
    }
  }
}

// ---- everything as it is written ----

const { differ, masts, lost, mapped } = bake({ check: true });
assert.deepEqual(differ, [], 'run node scripts/bake-grounds-masts.mjs');
assert.equal(masts.length + Object.values(lost).flatMap(o => Object.values(o)).reduce((a, b) => a + b, 0), mapped, 'each one is counted');
const rows = written('masts', decodeMast);
assert.equal(rows.length, masts.length);
assert.equal(new Set(rows.map(m => m.k)).size, rows.length);
for (const m of rows) {
  const label = `${m.kind} at ${m.x}, ${m.z}`;
  assert(Math.hypot(m.x, m.z) > 11000 && m.high >= 2 && m.high < 130, label);
  const [a] = foot({ ...m, r: m.half });
  assert(!onBuilding(m.x, m.z) && !onRoad(m.x, m.z, Math.min(a, m.deep) * .7) && !onRail(m.x, m.z, 2), `${label}: on something`);
  if (m.kind !== 'guyed') continue;
  for (const k of [0, 1, 2]) {
    const t = m.yaw + k * 2 * Math.PI / 3;
    const [x, z] = [m.x + Math.sin(t) * m.high * GUYS, m.z + Math.cos(t) * m.high * GUYS];
    assert(!onBuilding(x, z) && !onRoad(x, z), `${label}: an anchor on something`);
  }
}
for (const kind of KINDS) assert(rows.some(m => m.kind === kind), `${kind} is somewhere`);

// ---- the store and what is in view ----

const { store, asked } = fileStore('masts', decodeMast);
const some = rows.find(m => m.kind === 'lattice');
for (let i = 0; i < 2; i++) {
  theme.sites(store, some.x, some.z, theme.R);
  await new Promise(done => setTimeout(done, 30));
}
const seen = theme.sites(store, some.x, some.z, theme.R);
assert(seen.some(s => s.k.startsWith(some.k)) && theme.sites(store, some.x, some.z, theme.R).every((s, i) => s === seen[i]), 'the same objects');
assert(asked.length <= 5);
assert.deepEqual(theme.away(store), []);

const env = await testEnv();
let densest = 0;
const squares = new Map();
for (const m of rows) {
  const k = Math.floor(m.x / 700) + ',' + Math.floor(m.z / 700);
  squares.set(k, [...(squares.get(k) || []), m]);
}
for (const [first] of [...squares.values()].sort((a, b) => b.length - a.length).slice(0, 5)) {
  let n = 0;
  for (const m of rows) {
    if (Math.hypot(m.x - first.x, m.z - first.z) > theme.R) continue;
    for (const s of theme.sitesOf(m)) {
      const { tris } = buildSite(own, s, env);
      n += tris[0] + (Math.hypot(s.x - first.x, s.z - first.z) - s.r < theme.FINE ? tris[1] : 0);
    }
  }
  densest = Math.max(densest, n);
}
assert(densest < 16000, `${densest} triangles where most stand`);
console.log(`[OK] ${rows.length} masts and tanks, most triangles far and near:`, JSON.stringify(most), `densest view ${densest}`);
