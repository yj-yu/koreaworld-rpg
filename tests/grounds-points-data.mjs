// Single things of streets and parks outside Seoul as they are written: none in a building, on a road or path, none in another, no lamp where the game has its row, what is
// in view stays small, and the bake answers the same again.
import assert from 'node:assert/strict';
import { KINDS, NOTE, decodeThing } from '../public/grounds/points/format.js';
import * as lamps from '../public/grounds/points/lamps.js';
import * as theme from '../public/grounds/points/theme.js';
import { bake } from '../scripts/bake-grounds-points.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { onBuilding, onRail, onRoad } from '../scripts/lib/grounds/clear.mjs';
import { abroad } from '../scripts/lib/grounds/points/place.mjs';
import { readStations } from '../scripts/lib/grounds/points/service.mjs';
import { wordsOf } from '../scripts/lib/grounds/points/words.mjs';
import { placer } from '../scripts/lib/grounds/standing/across.mjs';
import { cellOf } from '../scripts/lib/korea-cells.mjs';
import { buildSite, testEnv } from './lib/countryside.mjs';
import { fileStore, withSolids, written } from './lib/grounds-shapes.mjs';
import { checkRegionalRacks } from './lib/grounds-regional-racks.mjs';

const { differ, things, lost, mapped } = bake({ check: true });
assert.deepEqual(differ, [], 'run node scripts/bake-grounds-points.mjs');
assert.equal(new Set(things.map(t => t.id)).size + Object.values(lost).flatMap(o => Object.values(o)).reduce((a, b) => a + b, 0), mapped, 'each one is counted');
const all = written('points', decodeThing);
assert.equal(all.length, things.length);
assert(all.length > 16000, `${all.length} things`);
assert.equal(new Set(all.map(s => s.k)).size, all.length, 'every key is there once');
for (const kind of KINDS) assert(all.some(s => s.kind === kind), `${kind} is somewhere`);

// ---- on free ground ----

const stations = readStations();
const ROUND = new Set(['round', 'guide', 'lamp', 'steel', 'figure', 'bust', 'pillar', 'stone', 'frames', 'marker']); // free within a circle, not to the corners of a square
let [arms, named] = [0, 0];
for (const s of all) {
  const label = `${s.kind} at ${s.x}, ${s.z}`;
  assert(Math.hypot(s.x, s.z) > 13000 && s.r < 40 && !abroad(s.x, s.z), label);
  assert(!cellOf(Math.floor(s.x / 500), Math.floor(s.z / 500)).seoul, `${label}: on a tile of Seoul`);
  const place = placer(s.x, s.z, s.yaw);
  const k = ROUND.has(s.kind) ? .65 : .96;
  const n = Math.max(2, Math.ceil(s.wide / 1.5));
  const spots = s.points ? s.points.map(([u, v]) => [s.x + u, s.z + v])
    : Array.from({ length: n + 1 }, (_, i) => [-1, 0, 1].map(e => place((i / n - .5) * s.wide * k, e * s.deep / 2 * k))).flat();
  for (const p of spots) assert(!onBuilding(...p) && !onRoad(...p, 0, s.points ? 6 : 9) && !onRail(...p, 2), `${label}: on something`);
  if (s.name) {
    named++;
    assert.equal(wordsOf(s.name), s.name, label);
  }
  if (s.kind === 'guide') {
    assert(s.arms.length > 0 && s.arms.length < 5, label);
    s.arms.forEach((a, i) => s.arms.slice(i + 1).forEach(b => assert(Math.abs((a - b + 540) % 360 - 180) >= 24, `${label}: two arms one way`)));
    arms += s.arms.length;
  }
  if (s.kind === 'charger') assert(!stations(s.x, s.z, 60), `${label}: beside a station of the game`);
  if (s.kind === 'lamp') {
    let lane = false;
    for (const q of roadsRound(s.x, s.z, 9)) {
      assert(q.bridge || q.c > 3 || (q.c === 3 && q.half * 2 < 7) || q.d > 5.5, `${label}: in the row of lamps of a main road`);
      lane ||= !q.bridge && q.c <= 6 && q.d < 7;
    }
    assert(!lane || s.notes & NOTE.lane, `${label}: a lane beside it`);
  }
}
assert(arms > 5000 && named > 1000, `${arms} arms, ${named} names`);

// no two in one another
const squares = new Map();
const near = (s, side, visit) => {
  const [i, j] = [Math.floor(s.x / side), Math.floor(s.z / side)];
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const o of squares.get((i + a) + ',' + (j + b)) || []) visit(o);
};
for (const s of all) {
  const k = Math.floor(s.x / 20) + ',' + Math.floor(s.z / 20);
  if (!squares.has(k)) squares.set(k, []);
  squares.get(k).push(s);
}
for (const s of all) {
  near(s, 20, o => {
    if (o === s) return;
    const d = Math.hypot(o.x - s.x, o.z - s.z);
    assert(d >= (Math.min(o.wide, o.deep) + Math.min(s.wide, s.deep)) / 2, `${s.kind} in ${o.kind} at ${s.x}, ${s.z}`);
    assert(o.kind !== 'bin' || s.kind !== 'bin' || d > 3, `two bins at ${s.x}, ${s.z}`);
    assert(o.kind !== 'lamp' || s.kind !== 'lamp' || d > 1, `two lamps at ${s.x}, ${s.z}`);
  });
}

// ---- the store and what is in view ----

const { store, asked } = fileStore('points', decodeThing);
const env = await testEnv({ day: 150 });
checkRegionalRacks(all, env);
const [first] = all;
for (let i = 0; i < 2; i++) {
  theme.sites(store, first.x + 60, first.z, theme.R, env);
  await new Promise(done => setTimeout(done, 40));
}
const looks = [0, 1].map(() => [theme, lamps].flatMap(m => m.sites(store, first.x + 60, first.z, m.R, env)));
assert(looks[0].some(s => s.k === first.k) && looks[0].every((s, i) => s === looks[1][i]), 'the same objects at each look');
assert(asked.length <= 5);
assert.deepEqual(theme.away(store), []);

// Where most stand: the nearest are drawn first and the mesh takes 10,000 triangles for everything. The lamps alone never fill it
const views = [[theme, s => s.kind !== 'lamp'], [lamps, s => s.kind === 'lamp']].map(([m, is]) => {
  const own = withSolids(m);
  const list = all.filter(is);
  const blocks = new Map();
  for (const s of list) {
    const k = Math.floor(s.x / m.R) + ',' + Math.floor(s.z / m.R);
    blocks.set(k, [...(blocks.get(k) || []), s]);
  }
  return Math.max(...[...blocks.values()].sort((a, b) => b.length - a.length).slice(0, 6).map(([middle]) => {
    let n = 0;
    for (const s of list) {
      const d = Math.hypot(s.x - middle.x, s.z - middle.z) - s.r;
      if (d >= m.R) continue;
      const { tris } = buildSite(own, s, env);
      n += tris[0] + (d < m.FINE ? tris[1] : 0);
    }
    return n;
  }));
});
assert(views[0] < 7500 && views[1] < 4500, `${views} triangles where most stand`);
console.log(`[OK] ${all.length} single things, ${arms} arms on guideposts, ${named} names, densest views ${views.join(' and ')} triangles`);
