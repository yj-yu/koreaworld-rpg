// Fields and waterworks of the countryside: where they stand on the real land cover, roads and buildings, that no farm of public/nature/farmland.js is under
// them, that they follow the farming year from place to place, and what every shape costs
import assert from 'node:assert/strict';
import * as field from '../public/countryside/field/index.js';
import * as year from '../public/countryside/field/calendar.js';
import { bed, besideRoad, blockAt, frame, open, run } from '../public/countryside/field/ground.js';
import { MELONS, kindOf, villageKind } from '../public/countryside/field/kinds.js';
import { ROOM } from '../public/countryside/field/plan.js';
import { CELL, layBlock } from '../public/nature/farmland-plan.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { clear, roadsRound } from '../scripts/lib/country/ground.mjs';
import { buildSite, checkSite, outward, testEnv, villagesAt } from './lib/countryside.mjs';

const WATER = 3;

// ---- the farming year ----

const CHEORWON = 38.2;
const JINJU = 35.2;
const days = test => Array.from({ length: 366 }, (_, d) => d).filter(test);
{
  const first = (test, lat) => days(d => test(d, lat))[0];
  assert(first(year.planting, CHEORWON) < first(year.planting, JINJU) - 14, 'rice is set out in the north first');
  assert(first(year.harvest, CHEORWON) < first(year.harvest, JINJU) - 21, 'and cut there first');
  assert(first(year.honey, JINJU) < first(year.honey, CHEORWON), 'the acacia flowers from the south');
  for (const lat of [34, JINJU, 36.5, CHEORWON, 39]) {
    const last = test => days(d => test(d, lat)).at(-1);
    assert(first(year.guarded, lat) < first(year.harvest, lat) && last(year.guarded) < last(year.harvest), 'scarecrows stand before the harvest, not after it');
    assert(first(year.drying, lat) > first(year.harvest, lat), 'sheaves after the first cut');
    assert(last(year.planting) < first(year.guarded, lat));
    assert(days(d => year.honey(d, lat)).every(d => d > 113 && d < 141), 'acacia honey in late April and May');
    assert(days(d => year.planting(d, lat)).every(year.irrigated), 'paddies are flooded when rice is set out');
  }
  assert(days(year.melons).every(year.vines), 'no melon without its vine');
  assert(!days(year.wrapped).some(d => year.honey(d, 36)));
  assert.equal(Math.round(year.latitude((37.5665 - 35) * 110950) * 1000), 35000);
}

// ---- what stands where ----

const HILL = { z: 1e5, rice: false, wood: true, county: '영월군' };
const PADDY = { z: 1e5, rice: true, wood: false, county: '김제시' };
const shares = (place, day) => {
  const out = {};
  for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) { const k = kindOf({ ...place, i, j }, day); out[k] = (out[k] || 0) + 1 / 3600; }
  return out;
};
{
  const built = ['canal', 'well', 'hut', 'lookout'];
  for (let i = 0; i < 40; i++) {
    for (const place of [HILL, PADDY]) {
      const all = new Set(days(() => true).map(d => kindOf({ ...place, i, j: 7 }, d)));
      if (built.some(k => all.has(k))) assert.equal(all.size, 1, 'what is built stays the whole year');
    }
  }
  const may = shares(HILL, 122);
  const july = shares(HILL, 200);
  assert(may.hives > 2 * july.hives, 'beekeepers come for the acacia');
  assert(july.fence > .1 && !shares(HILL, 10).fence && !july.canal);
  assert(shares({ ...HILL, county: [...MELONS][0] }, 200).lookout > 2 * july.lookout);
  const autumn = shares(PADDY, 285);
  assert(autumn.scarecrows > .05 && autumn.harvest > .05 && !autumn.sheaves, 'the plains are cut by machine');
  assert(shares({ ...PADDY, wood: true }, 300).sheaves > .05);
  assert(!shares(PADDY, 200).harvest && !shares(PADDY, 200).scarecrows);
  for (let d = 0; d < 366; d += 15) for (const p of [HILL, PADDY]) assert(shares(p, d).null > .2, 'most of the land stays empty');
}
{
  const count = (county, rice, houses = 60) => {
    const out = {};
    for (let n = 0; n < 2000; n++) { const k = villageKind({ x: n * 311, z: n * 97, houses }, county, rice); out[k] = (out[k] || 0) + 1; }
    return out;
  };
  assert(count('영월군', false).barn > 250 && !count('김제시', true).barn, 'tobacco barns in the hills only');
  assert(count('김제시', true).mill > 100 && !count('김제시', false).mill && !count('김제시', true, 10).store, 'mills where rice grows and people live');
}

// ---- real land ----

/** Cover, roads and buildings of the game round real places; the height of the ground is made up */
const real = over => testEnv({
  cover: (x, z) => { const c = landAt(x, z)?.cover ?? 0; return c === 13 ? WATER : c; },
  free(x, z, r) { return this.cover(x, z) !== WATER && clear(x, z, r); },
  road(x, z, r) {
    let best = null;
    for (const q of roadsRound(x, z, r)) if (!best || q.d < best.d) best = q;
    return best && { d: best.d, way: { w: best.half * 2, pts: [[best.ax, best.az], [best.bx, best.bz]] } };
  },
  ...over,
});
const PLACES = {
  Cheorwon: [38.22, 127.24], Gimje: [35.80, 126.87], Yeongwol: [37.23, 128.42], Goesan: [36.80, 127.83], Cheongsong: [36.41, 129.03], Haenam: [34.55, 126.58], Changnyeong: [35.50, 128.49],
  Sangju: [36.42, 128.22],
};
const gentle = (x, z) => 60 + 3 * Math.sin(x / 210) + 2.4 * Math.cos(z / 170);
const hills = (x, z) => 200 + 22 * Math.sin(x / 260) + 18 * Math.cos(z / 230);

function survey(env, x, z, r = 1300, calls = 120) {
  let list = [];
  for (let k = 0; k < calls; k++) list = field.sites(null, x, z, r, env); // a few cells are looked at each time
  return list;
}

/** Whether a farm of farmland.js, rows in this direction, covers a place */
function farmedAt(env, x, z, angle) {
  for (const i of [0, -1, 1].map(d => Math.floor(x / CELL) + d)) {
    for (const j of [0, -1, 1].map(d => Math.floor(z / CELL) + d)) {
      const { farm, region } = blockAt(env, (i + .5) * CELL, (j + .5) * CELL);
      if (!farm || farm === 'plain') continue;
      const key = [i, j, farm, angle, env.day].join();
      if (!pieces.has(key)) pieces.set(key, layBlock(i, j, farm, region, angle, env.day).filter(p => !p.near)); // the rest is only drawn far away
      for (const p of pieces.get(key)) {
        const c = Math.cos(p.yaw);
        const s = Math.sin(p.yaw);
        const u = c * (x - p.x) - s * (z - p.z);
        const v = s * (x - p.x) + c * (z - p.z);
        if (Math.abs(u) < p.l / 2 && Math.abs(v) < p.w / 2) return `${farm} kind ${p.kind}`;
      }
    }
  }
  return null;
}
const pieces = new Map();

const seen = {};      // kind -> [sites, built]
const cost = {};      // kind -> [far, near]
const where = {};     // place -> kinds on any day
let most = 0;         // triangles of all sites in view of one
const note = (table, k, a, b, f) => { table[k] ||= [0, 0]; table[k] = [f(table[k][0], a), f(table[k][1], b)]; };
for (const [name, [lat, lon]] of Object.entries(PLACES)) {
  where[name] = new Set();
  const H = ['Yeongwol', 'Goesan', 'Cheongsong'].includes(name) ? hills : gentle;
  for (const day of [80, 122, 150, 200, 283]) {
    field.reset();
    const env = await real({ day, hour: 12, H });
    const [x, z] = env.xz(lat, lon);
    await villagesAt(env, lat, lon);
    const list = survey(env, x, z);
    const again = survey(env, x, z);
    assert.deepEqual(list, again, 'the same place looks the same');
    assert.equal(new Set(list.map(s => s.k)).size, list.length);
    assert(list.length > 1, `${name} on day ${day}: ${list.length} sites`);
    const parts = [];
    for (const s of list) {
      where[name].add(s.kind);
      assert(open(env, s.x, s.z), `${s.k} on open farmland`);
      const b = checkSite(field, s, env);
      parts.push([s, b.tris]);
      note(seen, s.kind, 1, b.tris[0] ? 1 : 0, (p, q) => p + q);
      note(cost, s.kind, ...b.tris, Math.max);
      for (const [sx, sz, r] of b.solids) assert(clear(sx, sz, Math.min(.12, r)), `${s.k}: solid on a road or in a house`);
      for (const g of b.shapes) {
        for (let q = 0; q < g.p.length; q += 27) {
          for (const angle of [.3, 1.1]) {
            const farm = farmedAt(env, g.p[q], g.p[q + 2], angle);
            assert(!farm, `${s.k} stands in ${farm}`);
          }
        }
      }
    }
    for (const [a] of parts) for (const [b] of parts) {
      if (a === b || a.kind === 'canal' || b.kind === 'canal' || a.kind === 'pump' || b.kind === 'pump') continue;
      const own = s => (s.kind === 'fence' ? 0 : s.r);
      assert(Math.hypot(a.x - b.x, a.z - b.z) > own(a) + own(b), `${a.k} and ${b.k} overlap`);
    }
    // seen from each site, everything this theme draws together
    for (const [a] of parts) {
      const d = s => Math.hypot(s.x - a.x, s.z - a.z) - s.r;
      const tris = parts.reduce((n, [s, [far, near]]) => n + (d(s) < field.R ? far : 0) + (d(s) < field.FINE ? near : 0), 0);
      assert(tris < 4000, `${name} on day ${day}: ${tris} triangles in view of ${a.k}`);
      most = Math.max(most, tris);
    }
  }
}
for (const kind of ['canal', 'well', 'hut', 'lookout', 'hives', 'planting', 'harvest', 'scarecrows', 'fence', 'manure', 'pump']) {
  const [sites, built] = seen[kind] || [0, 0];
  assert(sites > 2, `${kind}: ${sites} sites`);
  assert(built / sites > .35, `${kind}: only ${built} of ${sites} find room`);
}
for (const name of ['Gimje', 'Haenam', 'Cheorwon']) assert(!where[name].has('barn'), name);

/** Kinds of buildings at the villages within 4 km, each built and kept off its entrance and yards */
async function atVillages(name) {
  field.reset();
  const env = await real({ day: 200, hour: 12, H: gentle });
  const villages = await villagesAt(env, ...PLACES[name], 4000);
  const count = { villages: villages.length };
  for (const v of villages) {
    for (const s of survey(env, v.x, v.z, v.r + 130, 12)) {
      if (!s.k.endsWith('@' + v.key)) continue;
      if (checkSite(field, s, env).tris[0]) count[s.kind] = (count[s.kind] || 0) + 1;
      assert(Math.hypot(s.x - v.x, s.z - v.z) > v.r, 'outside the ring of houses');
      for (const y of [...v.yards, v.gate]) assert(Math.hypot(y.x - s.x, y.z - s.z) > s.r + 4);
    }
  }
  return count;
}
const plain = await atVillages('Gimje');
const upland = await atVillages('Yeongwol');
assert(plain.mill >= 1 && plain.store >= 1 && !plain.barn, JSON.stringify(plain));
assert(plain.mill + plain.store < plain.villages / 5, 'not every village has one');
assert(upland.barn >= 2 && upland.barn < upland.villages / 2, JSON.stringify(upland));
if (process.argv.includes('--list')) console.log(seen, cost, where, most);

// ---- nothing in the city, on the island or before the ground is known ----

{
  field.reset();
  const env = await real({ day: 200, hour: 12, H: gentle });
  assert.equal(survey(env, 2000, 3000).length, 0, 'Seoul');
  assert.equal(survey(env, ...env.xz(33.3, 126.3)).length, 0, 'Jeju');
  assert.equal(survey(env, ...env.xz(38.6, 126.5)).length, 0, 'the North');
  const [x, z] = env.xz(...PLACES.Gimje);
  field.reset();
  let known = false;
  const late = await real({ day: 200, hour: 12, H: (a, b) => (known ? gentle(a, b) : NaN) });
  assert.equal(survey(late, x, z, 300).length, 0);
  known = true;
  assert(survey(late, x, z, 1300).length > 5, 'asks again once the ground is there');
}

// ---- helpers ----

{
  const env = await testEnv();
  const f = frame(10, 20, .7);
  const [x, z] = f.at(3, 0);
  assert(Math.abs(x - (10 + 3 * Math.cos(.7))) < 1e-9 && Math.abs(z - (20 - 3 * Math.sin(.7))) < 1e-9);
  const step = Object.create(env, { H: { value: a => (a > 12 ? 5 : 0) } });
  assert.equal(bed(step, frame(12, 0, 0), 2, 2).fall, 5);
  const wall = Object.create(env, { H: { value: () => 0 }, free: { value: a => a < 24009 } });
  const [from, to] = run(wall, frame(24000, 60000, 0), { step: 2, most: 12, half: .4 });
  assert.equal(from, -12);
  assert.equal(to, 8, 'stops before what is in the way');
  const road = { way: { w: 4, pts: [[0, 0], [0, 50], [40, 50]] }, d: 1 };
  const beside = side => besideRoad({ road: () => road }, side * 4, 20, 9);
  assert.deepEqual([beside(1).x, beside(1).z, beside(1).half], [0, 20, 2]);
  for (const side of [-1, 1]) {
    const r = beside(side);
    const [px] = frame(r.x, r.z, r.yaw).at(0, r.side * 5);
    assert(px * side > 4.9, 'on the side one stands on');
  }
}

// ---- shapes ----

/** A shape without its blades of grass and straw, which are lit from above whichever way they stand */
function solid(g) {
  const keep = [];
  for (let i = 0; i < g.n; i += 3) if (![0, 1, 2].every(k => g.v[(i + k) * 4 + 1] === 127) || new Set([0, 1, 2].map(k => g.p[(i + k) * 3 + 1])).size === 1) keep.push(i, i + 1, i + 2);
  return { p: Float32Array.from(keep.flatMap(i => [...g.p.subarray(i * 3, i * 3 + 3)])), v: Int8Array.from(keep.flatMap(i => [...g.v.subarray(i * 4, i * 4 + 4)])) };
}

const closed = (b, name) => b.shapes.forEach((g, i) => {
  const share = outward(solid(g));
  assert(share > .97, `${name}: only ${share.toFixed(3)} of its ${i ? 'near' : 'far'} faces look out`);
});
const even = (day, over = {}) => testEnv({ day, hour: 12, H: () => 20, ...over });
const at = (kind, seed, more = {}) => ({ k: kind, kind, x: 24000, z: 60000, yaw: 0, seed, r: ROOM[kind][0] || 17, reach: 12, ...more });
const top = b => Math.max(...b.shapes.flatMap(g => Array.from(g.p.filter((_, q) => q % 3 === 1)))) - 20;
{
  const env = await even(200);
  const tall = { canal: [1.5, 2], pump: [3.2, 3.6], well: [2, 2.6], hut: [2.6, 3.1], lookout: [3.4, 4.5], barn: [6, 6.8], mill: [6.8, 8], store: [6, 6.6] };
  for (const [kind, [lo, hi]] of Object.entries(tall)) {
    for (let seed = 0; seed < 6; seed++) {
      const b = checkSite(field, at(kind, seed), env);
      closed(b, `${kind} ${seed}`);
      note(cost, kind, ...b.tris, Math.max);
      const h = top(b);
      assert(h > lo && h < hi, `${kind}: ${h.toFixed(2)} m high`);
    }
  }
  const inSeason = { planting: [150], harvest: [285], scarecrows: [270], sheaves: [300], hives: [10, 124], manure: [80], lookout: [10, 110], fence: [200] };
  for (const [kind, day] of Object.entries(inSeason).flatMap(([k, list]) => list.map(d => [k, d]))) {
    const that = await even(day);
    for (let seed = 0; seed < 24; seed++) {
      const b = checkSite(field, at(kind, seed), that);
      assert(b.tris[0] > 20, `${kind} ${seed} is empty`);
      closed(b, `${kind} ${seed}`);
      note(cost, kind, ...b.tris, Math.max);
    }
  }
}
{
  // nothing hangs in the air: some part of every site reaches the ground, and on a slope as well
  const env = await even(200, { H: (x, z) => 20 + .07 * (x - 24000) + .04 * (z - 60000) });
  for (const kind of ['canal', 'pump', 'well', 'hut', 'lookout', 'fence', 'barn', 'mill', 'store']) {
    const b = checkSite(field, at(kind, 5), env);
    assert(b.tris[0], `${kind} does not stand on a mild slope`);
    const p = b.shapes[0].p;
    const corner = { barn: [1.8, 2.7], mill: [3.4, 5], store: [3.5, 5], hut: [2.7, 1.2] }[kind];
    if (!corner) continue;
    const low = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => {
      let least = Infinity;
      for (let q = 0; q < p.length; q += 3) {
        const off = Math.hypot(p[q] - 24000 - a * corner[0], p[q + 2] - 60000 - c * corner[1]);
        if (off < .5) least = Math.min(least, p[q + 1] - env.H(p[q], p[q + 2]));
      }
      return least;
    });
    assert(Math.max(...low) < 0, `${kind}: a corner is ${Math.max(...low).toFixed(2)} m over the ground`);
  }
  const steep = await even(200, { H: x => 20 + .4 * (x - 24000) });
  for (const kind of ['hut', 'barn', 'mill', 'store', 'pump', 'well']) assert.equal(buildSite(field, at(kind, 1), steep).tris[0], 0, `${kind} on a steep slope`);
}
{
  const taken = await even(200, { free: () => false });
  for (const kind of Object.keys(field.BUILD)) {
    const b = buildSite(field, at(kind, 3), taken);
    assert.equal(b.tris[0] + b.tris[1] + b.solids.length + b.texts.length, 0, `${kind} is built on something else`);
  }
}
{
  // a canal keeps to the edge of its road, never on it
  const way = { w: 5, pts: [[23900, 59990], [24100, 60012]] };
  const d = (x, z) => Math.abs((x - 23900) * 22 - (z - 59990) * 200) / Math.hypot(22, 200) - 2.5;
  const env = await even(200, { road: (x, z, r) => (d(x, z) < r ? { way, d: d(x, z) } : null), free: (x, z, r) => d(x, z) > r });
  const b = checkSite(field, at('canal', 4, { x: 24000, z: 60006 }), env);
  const p = b.shapes[0].p;
  let near = Infinity;
  for (let q = 0; q < p.length; q += 3) near = Math.min(near, d(p[q], p[q + 2]));
  assert(near > 0 && near < 1, `${near.toFixed(2)} m from the road`);
}
{
  // seasons change what is there, not only its colour
  const tris = async (kind, day, hour = 12) => buildSite(field, at(kind, 7), await even(day, { hour })).tris;
  assert((await tris('lookout', 200))[1] > (await tris('lookout', 160))[1], 'melons ripen');
  assert((await tris('lookout', 200))[0] > (await tris('lookout', 10))[0], 'no beds in winter');
  assert((await tris('hives', 124))[0] > (await tris('hives', 200))[0], 'the travelling rows are longer');
  assert((await tris('pump', 200, 10))[1] >= (await tris('pump', 10, 10))[1], 'no water is pumped in winter');
  const texts = async kind => buildSite(field, at(kind, 7), await even(200)).texts.map(t => t[0]);
  assert.deepEqual([await texts('pump'), await texts('mill'), await texts('store')], [['양수장'], ['정미소'], ['양곡창고']]);
  // the front of a letter looks away from the wall it is on
  for (const [, x, z, nx, nz] of buildSite(field, at('mill', 2, { yaw: 1.1 }), await even(200)).texts) assert((x - 24000) * nx + (z - 60000) * nz > 5);
}
console.log(`[OK] fields and waterworks: ${Object.values(seen).reduce((n, [a]) => n + a, 0)} sites looked at, most far/near ${Object.entries(cost).map(([k, c]) => `${k} ${c.join('/')}`).join(', ')}`);
