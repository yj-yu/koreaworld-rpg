// Fish farms and wet fields: which stops count, where the farms lie, that nothing on a farm stands in something else, the year of each kind, shapes and budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as ponds from '../public/countryside/ponds/index.js';
import { airing, filmPlot, loading, lotusPlot, parsleyPlot, shrimpStage, snailStage, vented } from '../public/countryside/ponds/calendar.js';
import { FARMS, KINDS, toWorld } from '../public/countryside/ponds/places.js';
import { date } from '../public/countryside/roadside/calendar.js';
import { textOf } from '../scripts/bake-country-ponds.mjs';
import { CLUSTERS, farmStops, kindOfStop } from '../scripts/lib/country/ponds-evidence.mjs';
import { fits, nearSea, pointsOf, unfarmed } from '../scripts/lib/country/ponds-ground.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { inTown } from '../scripts/lib/country/open-country.mjs';
import { createTowns } from '../scripts/lib/country/towns.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

// ---- names of stops ----

assert.deepEqual(['와석송어장', '어라연송어장앞', '1교다리양어장', '양만장', '망미1리.우렁농장', '덕정미나리농원(황수탕방면)'].map(kindOfStop), ['trout', 'trout', 'catfish', 'eel', 'snail', 'tunnels']);
for (const name of ['청수송어장낚시터', '풍천장어', '불암장어마을', '못골.미나리광.지동시장', '대하초교', '양만전', '새우개', '연꽃공원', '우렁골', '뜨메기골']) assert.equal(kindOfStop(name), null, name);

// ---- the list ----

const env = await testEnv({ day: 200, hour: 9 });
const areas = await ponds.load(env);
const farms = areas.all;
const of = kind => farms.filter(f => f.kind === kind);
const { areas: rows } = JSON.parse(fs.readFileSync(new URL('../public/data/country/ponds.json', import.meta.url)));
assert.deepEqual(JSON.parse(textOf(Object.entries(rows).flatMap(([area, list]) => list.map(([k, x, z, turn, named]) => ({ kind: KINDS[k], x, z, turn, named, area }))))).areas, rows, 'written as the bake writes it');
for (const kind of KINDS) assert(of(kind).length, `${kind} is somewhere`);

assert.deepEqual(farms.filter(f => inTown(f.x, f.z)).map(f => f.kind), [], 'among fields, not in a town');

const towns = createTowns();
const stops = farmStops();
for (const f of farms) {
  const label = `${f.kind} at ${f.x}, ${f.z}`;
  assert(Math.hypot(f.x, f.z) > 13000, label);
  const town = towns.at(f.x, f.z);
  assert(town.startsWith(`${f.sido}|${f.county}`), `${label}: ${town}`);
  if (f.named) assert(stops.some(s => s.kind === f.kind && Math.hypot(s.x - f.x, s.z - f.z) < 1300), `${label}: no stop of that name`);
  else assert(CLUSTERS.some(([where, kind]) => kind === f.kind && where.test(town)), `${label}: ${town} is not known for it`);
  assert(fits(f), `${label}: the ground is taken`);
  for (const [x, z] of pointsOf(f)) assert(unfarmed(x, z), `${label}: on a farm of farmland.js`);
  const front = toWorld(f, 0, FARMS[f.kind].size[1] / 2);
  assert([...roadsRound(...front, 42)].length, `${label}: no road in front`);
  if (f.kind === 'shrimp') assert(nearSea(f.x, f.z), `${label}: no sea to fill it from`);
  for (const q of farms) if (q !== f) assert(Math.hypot(q.x - f.x, q.z - f.z) > q.r + f.r, `${label}: runs into another farm`);
}

// ---- what stands on a farm ----

/** Extent of a piece in the frame of its farm; pieces are turned by quarters */
function extent({ u, v, w, d, turn = 0 }) {
  const [a, b] = Math.round(turn / (Math.PI / 2)) % 2 ? [d, w] : [w, d];
  return [u - a / 2, u + a / 2, v - b / 2, v + b / 2];
}
for (const [kind, { size: [w, d], pieces }] of Object.entries(FARMS)) {
  pieces.forEach((p, i) => {
    assert(ponds.SHAPES[p.shape], p.shape);
    const a = extent(p);
    assert(a[0] >= -w / 2 && a[1] <= w / 2 && a[2] >= -d / 2 && a[3] <= d / 2, `${kind}: ${p.shape} over the edge`);
    for (const q of pieces.slice(i + 1)) {
      const b = extent(q);
      assert(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], `${kind}: ${p.shape} in ${q.shape}`);
    }
  });
}

// ---- the year ----

assert.deepEqual([date(1, 15), date(4, 25), date(7, 1), date(9, 20), date(10, 20), date(11, 20)].map(shrimpStage), ['empty', 'filled', 'growing', 'harvest', 'harvest', 'empty']);
assert(airing(3, false) && !airing(10, true) && airing(14, true) && !airing(14, false));
for (const seed of [1, 77, 4242]) {
  assert.equal(lotusPlot(date(8, 1), 0, seed).look, 'flowers');
  assert.equal(lotusPlot(date(5, 5), 3, seed).look, 'water', 'set in April and May');
  assert.equal(lotusPlot(date(5, 25), 0, seed).look, 'floating');
  const winter = [0, 1, 2, 3].map(o => lotusPlot(date(1, 10), o, seed));
  assert(winter[0].dug === 1 && winter[3].dug === 0 && winter[3].look === 'stalks', 'dug plot by plot');
  for (let order = 0; order < 4; order++) {
    // from September on a plot is only ever dug further, over the turn of the year too
    let before = 0;
    for (let t = 0; t < 200; t++) {
      const { dug } = lotusPlot((date(9, 25) + t) % 365, order, seed);
      assert(dug >= before, `plot ${order} grows back on day ${t}`);
      before = dug;
    }
  }
}
assert.equal(parsleyPlot(date(7, 10), 0).tall, 0);
assert(parsleyPlot(date(2, 10), 3).tall === 3 && parsleyPlot(date(2, 10), 3).cut === 0 && parsleyPlot(date(2, 10), 0).cut === 1, 'green in late winter');
assert(filmPlot(date(2, 1), 0).cut === 0 && filmPlot(date(3, 1), 0).cut > 0 && filmPlot(date(5, 15), 2).cut === 1);
assert(vented({ day: date(4, 10), hour: 13 }) && !vented({ day: date(4, 10), hour: 3 }) && !vented({ day: date(1, 10), hour: 13 }));
assert.deepEqual([date(1, 5), date(5, 20), date(7, 20)].map(snailStage), ['empty', 'filled', 'eggs']);

const share = (kind, day, hour) => {
  let n = 0;
  for (let seed = 0; seed < 400; seed++) if (loading({ kind, seed }, { day, hour })) n++;
  return n / 400;
};
assert(share('shrimp', date(10, 5), 8) > .8 && share('shrimp', date(7, 5), 8) === 0 && share('shrimp', date(10, 5), 15) === 0, 'shrimp are sold in autumn, in the morning');
assert(share('trout', date(1, 5), 8) > .3 && share('trout', date(7, 5), 8) > .3, 'trout all year');

// ---- sites: kept while nothing changes, replaced by name when it does ----

const at = (farm, day, hour, more = {}) => testEnv({ day, hour, ...more }).then(e => ponds.sites(areas, farm.x, farm.z, 60, e).filter(s => s.base.startsWith(`${ponds.follows}${farm.x},${farm.z},`)));
{
  const farm = of('shrimp')[0];
  const noon = await at(farm, 200, 11);
  const next = await at(farm, 200, 12);
  noon.forEach((s, i) => assert.equal(next[i], s, 'the same site in the next hour'));
  const night = await at(farm, 200, 22);
  const pond = night.find(s => s.piece.shape === 'shrimp');
  assert(pond.k !== noon[0].k && pond.was === noon[0].k, 'the wheels start at night');
  assert.equal(new Set(night.map(s => s.k)).size, night.length);
}
assert.deepEqual(ponds.sites(areas, 0, 0, ponds.R, env), []);

// ---- shapes ----

/** The game has a list of solids beside the round ones of the shared stand-in */
let coll = [];
const theme = { ...ponds, * build(site, e, out) { out.coll = coll = []; yield* ponds.build(site, e, out); } };
const LEAFY = new Set(['lotus', 'parsley', 'shrimp', 'catfish', 'snail', 'crates']); // blades and nets are seen from both sides
const LOOKS = [[10, 9], [50, 2], [80, 13], [118, 9], [140, 8], [165, 9], [200, 3], [215, 14], [262, 9], [285, 9], [300, 22], [340, 9]];
const most = {};
let fullest = [0, ''];
for (const kind of KINDS) {
  for (const farm of of(kind).slice(0, 2)) {
    for (const [day, hour] of LOOKS) {
      const e = await testEnv({ day, hour });
      let whole = 0;
      for (const s of await at(farm, day, hour)) {
        const built = checkSite(theme, s, e, { high: 7, deep: 2 });
        const shape = s.piece.shape;
        const label = `${s.k} day ${day}`;
        assert(built.tris[0] > 0, `${label}: nothing there`);
        most[shape] = built.tris.map((n, i) => Math.max(n, most[shape]?.[i] || 0));
        whole += built.tris[0] + built.tris[1];
        for (const b of coll) assert(b.pts.length === 8 && Number.isFinite(b.top) && Math.hypot((b.x0 + b.x1) / 2 - s.x, (b.z0 + b.z1) / 2 - s.z) <= s.r, `${label}: solid outside`);
        // near the origin, where 32 bits still tell the sides of a thin bar apart; the game counts from a point near the site
        if (!LEAFY.has(shape)) for (const g of buildSite(theme, { ...s, x: s.x % 500, z: s.z % 500 }, e).shapes) assert(outward(g) >= .97, `${label}: ${outward(g)}`);
        for (const [text] of built.texts) assert(/^[가-힣 ]{2,8}$/.test(text), text);
        const extentOk = built.shapes.every(g => {
          for (let q = 0; q < g.p.length; q += 3) {
            const [dx, dz] = [g.p[q] - s.x, g.p[q + 2] - s.z];
            const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)];
            if (Math.abs(cs * dx - sn * dz) > s.piece.w / 2 + .5 || Math.abs(sn * dx + cs * dz) > s.piece.d / 2 + .5) return false;
          }
          return true;
        });
        assert(extentOk, `${label}: reaches over its own ground`);
      }
      if (whole > fullest[0]) fullest = [whole, `${kind} day ${day}`];
    }
  }
}
assert(fullest[0] < 5000, `${fullest}`);
for (const shape of Object.keys(ponds.SHAPES)) assert(most[shape], `${shape} is never seen`);

// the pond is a wall to walkers as wide as its banks; seasons change what is drawn
{
  const [pond] = await at(of('shrimp')[0], 200, 9);
  buildSite(theme, pond, env);
  assert(Math.max(...coll.map(b => b.x1 - b.x0)) > 40);
  const water = async day => buildSite(theme, (await at(of('shrimp')[0], day, 9))[0], await testEnv({ day, hour: 9 })).tris[0];
  assert(await water(200) > 2 * await water(20), 'wheels and lines are gone in winter');
}
// taken or broken ground is left alone, a gentle slope is stepped down
for (const kind of KINDS) {
  const [s] = await at(of(kind)[0], 200, 9);
  for (const over of [{ free: () => false }, { H: x => x * .5 }]) assert.deepEqual(buildSite(theme, s, await testEnv({ day: 200, hour: 9, ...over })).tris, [0, 0], `${kind} ${Object.keys(over)}`);
}
{
  const farm = of('trout')[0];
  const slope = await testEnv({ day: 200, hour: 9, H: (x, z) => 300 - .06 * (Math.sin(farm.yaw) * (x - farm.x) + Math.cos(farm.yaw) * (z - farm.z)) }); // down to the road
  const list = (await at(farm, 200, 9)).filter(s => s.piece.shape === 'raceway');
  const feet = list.map(s => { const g = buildSite(theme, s, slope).shapes[0]; let top = -Infinity; for (let i = 1; i < g.p.length; i += 3) top = Math.max(top, g.p[i]); return top; });
  assert(list.length === 2 && feet[0] - feet[1] > .6, 'the water runs down from bank to bank');
}
console.log(`[OK] ${farms.length} farms, ${farms.filter(f => f.named).length} by a stop; a whole farm at most ${fullest[0]} triangles (${fullest[1]}); far and near by thing:`, JSON.stringify(most));
