// Glasshouses, strawberry, mushroom and flower farms and the surroundings of cattle barns: the list and the ground it was made from, layouts, seasons and hours,
// regions, shapes, budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as cal from '../public/countryside/houses/calendar.js';
import { BAY, EAVES, RIDGE, look } from '../public/countryside/houses/glass.js';
import * as houses from '../public/countryside/houses/index.js';
import { KINDS, decodeHouses, encodeHouses } from '../public/countryside/houses/places.js';
import { SHAPE_NAMES, layout } from '../public/countryside/houses/plan.js';
import { date } from '../public/countryside/roadside/calendar.js';
import { cattleOf, knownFor } from '../scripts/lib/country/houses-evidence.mjs';
import { pointsOf, sizeOf, usable, yardBeside } from '../scripts/lib/country/houses-ground.mjs';
import { isFree } from '../scripts/lib/country/town-ground.mjs';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';
import { inTown } from '../scripts/lib/country/open-country.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const file = new URL('../public/data/country/houses.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const now = { day: 0, hour: 12 };
const clock = Object.fromEntries(Object.keys(now).map(k => [k, { get: () => now[k], enumerable: true }]));
const envWith = async over => Object.defineProperties(await testEnv(over), clock);
const env = await envWith({ cover: () => 0 });
/** The module with a place for the solid rectangles, which the stand-in of the tests does not have */
const theme = { ...houses, * build(site, e, out) { out.coll = []; yield* houses.build(site, e, out); theme.coll = out.coll; } };

// ---- the list ----

const yards = decodeHouses(data.houses);
const of = kind => yards.filter(p => p.kind === kind);
assert(yards.length > 800 && fs.statSync(file).size < 60e3, `${yards.length} yards`);
for (const { id } of KINDS) assert(of(id).length >= 5, `${of(id).length} yards of ${id}`);
{
  const again = decodeHouses(encodeHouses(yards.map(p => ({ ...p, area: `${p.sido}|${p.county}` }))));
  assert.deepEqual(again.map(p => [p.x, p.z, p.kind, p.yaw, p.seed]), yards.map(p => [p.x, p.z, p.kind, p.yaw, p.seed]));
}
yards.forEach((p, i) => {
  assert(Math.hypot(p.x, p.z) > 13000 && p.sido !== '서울' && p.county);
  for (const q of yards.slice(i + 1)) assert(Math.abs(p.x - q.x) > 60 || Math.abs(p.z - q.z) > 60 || Math.hypot(p.x - q.x, p.z - q.z) > p.r + q.r, `two yards at ${p.x}, ${p.z}`);
});
// regions: what a county is known for stands there and nowhere else
const counties = (...kinds) => new Set(yards.filter(p => kinds.includes(p.kind)).map(p => p.county));
for (const c of ['김제시', '화순군', '철원군', '진주시', '함안군']) assert(counties('glass', 'bay2').has(c), `peppers in ${c}`);
assert.deepEqual([...counties('berry')].sort(), ['논산시', '담양군', '밀양시', '산청군', '진주시'].sort());
assert.deepEqual([...counties('logs')].sort(), ['부여군', '장흥군']);
for (const c of ['고양시', '김해시', '태안군']) assert(counties('flower').has(c), `flowers in ${c}`);
const herds = c => yards.filter(p => ['cattle', 'calf'].includes(p.kind) && p.county === c).length;
assert(herds('홍성군') > 2 * herds('태안군') && cattleOf(.2) > cattleOf(.05));
assert.deepEqual(knownFor('서울|강남구'), []);

/** Whether a building stands within a few metres behind the back of a yard */
function wallBehind(p) {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  for (const u of [0, -1.5, 1.5]) for (let d = p.d / 2; d < p.d / 2 + 4; d += .4) { // the middle of the yard may lie at the end of the wall
    const [x, z] = [p.x + c * u - s * d, p.z - s * u - c * d];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (cellOf(Math.floor(x / 500) + i, Math.floor(z / 500) + j).b.some(P => inPoly(x, z, P))) return true;
  }
  return false;
}
for (const p of yards.filter((_, i) => i % 17 === 0)) {
  for (const [x, z] of pointsOf({ ...p, w: p.w - 4, d: p.d - 4 }, 2.5)) assert(isFree(x, z, 1), `taken ground in ${p.kind} at ${x}, ${z}`);
  assert(usable(p.x, p.z), `a field at ${p.x}, ${p.z}`);
  assert(wallBehind(p), `no building behind ${p.kind} at ${p.x}, ${p.z}`);
}
assert.deepEqual(sizeOf([0, 0, 40, 0, 40, 12, 0, 12]).map(Math.round), [40, 12]);
assert.equal(yardBeside({ P: [0, 90000, 60, 90000, 60, 90030, 0, 90030] }, KINDS[0], () => true), null, 'no yard on busy ground');

// ---- layouts: inside the yard, nothing in anything else ----

for (const p of KINDS.flatMap(k => of(k.id).slice(0, 20))) {
  const parts = layout(p);
  parts.forEach((a, i) => {
    assert(houses.SHAPES[a.shape], a.shape);
    assert(Math.abs(a.u) + a.w / 2 <= p.w / 2 + .01 && Math.abs(a.v) + a.d / 2 <= p.d / 2 + .01, `${a.shape} outside of ${p.kind}`);
    for (const b of parts.slice(0, i)) assert(Math.abs(a.u - b.u) >= (a.w + b.w) / 2 - .01 || Math.abs(a.v - b.v) >= (a.d + b.d) / 2 - .01, `${p.kind}: ${a.shape} in ${b.shape}`);
  });
}
assert.deepEqual(Object.keys(houses.SHAPES).sort(), [...SHAPE_NAMES].sort(), 'every shape is used');

// ---- seasons and hours ----

const [SOUTH, NORTH] = [2.6e5, -6.5e4]; // Jinju, Cheorwon
const at = (month, d, hour) => ({ day: date(month, d), hour });
assert.equal(cal.vents(at(1, 15, 13), NORTH), 0);
assert.equal(cal.vents(at(7, 25, 14), SOUTH), 2);
assert(cal.vents(at(4, 10, 14), SOUTH) > cal.vents(at(4, 10, 5), SOUTH), 'shut in the cold of the morning');
assert(cal.warmth(at(1, 15, 6), NORTH) < cal.warmth(at(1, 15, 6), SOUTH) - 2);
assert(cal.covered(at(1, 15, 20), SOUTH) && !cal.covered(at(1, 15, 11), SOUTH) && !cal.covered(at(7, 15, 22), SOUTH), 'rolled up in the morning, down at night');
assert(cal.peppers(date(1, 10), '경남') === 3 && cal.peppers(date(1, 10), '강원') === 0, 'winter crop in the south');
assert(cal.peppers(date(8, 1), '경남') === 0 && cal.peppers(date(8, 1), '강원') === 3, 'summer crop in the hills');
assert.deepEqual([date(12, 10), date(5, 20), date(7, 15), date(10, 10)].map(cal.berries), [2, 2, 0, 1]);
assert(cal.picking(at(12, 24, 11)) && cal.picking(at(5, 5, 16)) && !cal.picking(at(6, 10, 11)) && !cal.picking(at(1, 10, 20)));
for (let day = 0; day < 365; day++) if (cal.picking({ day, hour: 12 })) assert.equal(cal.berries(day), 2, 'nobody picks without fruit');
assert.equal(cal.pile(date(12, 20), SOUTH), 'felled');
assert(cal.pile(date(3, 10), SOUTH) === 'spawned' && cal.pile(date(3, 10), 0) === 'felled', 'the spawn goes in earlier in the south');
assert.equal(cal.pile(date(8, 1), SOUTH), '');
assert(cal.bales(date(11, 5)) > cal.bales(date(4, 20)) && cal.bales(date(5, 20)) > cal.bales(date(5, 1)), 'fed in winter, new grass in May');
assert(cal.compost(date(3, 20)) > cal.compost(date(4, 1)), 'spread before ploughing');
assert(cal.limed(date(1, 5)) && !cal.limed(date(7, 5)));
assert(cal.flower(date(4, 20), '태안군') === 'tulip' && cal.flower(date(4, 20), '김해시') === 'carnation' && cal.flower(date(1, 20), '김해시') === '');
const lamps = when => Array.from({ length: 400 }, (_, s) => cal.lit(when, s)).filter(Boolean).length / 400;
assert(lamps(at(1, 10, 20)) > .2 && lamps(at(1, 10, 20)) < .5 && lamps(at(1, 10, 13)) === 0 && lamps(at(7, 10, 20)) === 0);
assert(look([0, 0, 1, 3, 0], 1).glow > 0 && look([0, 1, 0, 3, 0], 1).glow === 0);

// ---- sites ----

const list = await houses.load({ json: async () => data });
const first = of('glass')[0];
const near = () => houses.sites(list, first.x, first.z, 1, env).concat(houses.sites(list, first.x, first.z, 60, env)).filter(s => s.place.x === first.x);
Object.assign(now, at(1, 10, 12));
const noon = near().find(s => s.piece.shape === 'glasshouse');
const old = noon.version;
const tank = near().find(s => s.piece.shape === 'heatTank').version;
Object.assign(now, at(1, 10, 22));
assert.equal(near().find(s => s.piece.shape === 'glasshouse'), noon, 'the site stays, only its version changes');
assert.notEqual(noon.version, old, 'the curtain is drawn in the evening');
assert.equal(near().find(s => s.piece.shape === 'heatTank').version, tank, 'a tank is not built again');
assert(new Set(near().map(s => s.k)).size === layout(first).length);
houses.away(list);
assert(list.all.every(p => !p.sites));

const get = (p, shape) => houses.sites(list, p.x, p.z, 60, env).find(s => s.place.x === p.x && s.place.z === p.z && s.piece.shape === shape);
const tris = (p, shape, when) => { Object.assign(now, when); const a = buildSite(theme, get(p, shape), env); return a.tris[0] + a.tris[1]; };
const texts = (p, shape, when) => { Object.assign(now, when); return buildSite(theme, get(p, shape), env).texts.map(t => t[0]); };

// ---- shapes ----

const most = {};
const HIGH = { glasshouse: 8, heatTank: 6.6, feedBin: 6.6, boiler: 6.6 }; // with the slope of the test ground
const DAYS = [at(1, 10, 20), at(1, 10, 12), at(3, 28, 7), at(4, 20, 14), at(5, 25, 10), at(7, 20, 14), at(8, 15, 5), at(10, 10, 17), at(11, 5, 9), at(12, 20, 5)];
for (const { id } of KINDS) {
  // the stand-in keeps world coordinates in 32 bits, 3 cm apart in the far south and too coarse for thin hoops, so the five nearest are looked at
  for (const p of of(id).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).slice(0, 5)) {
    for (const when of DAYS) {
      Object.assign(now, when);
      let total = 0;
      for (const s of houses.sites(list, p.x, p.z, 60, env).filter(q => q.place.x === p.x && q.place.z === p.z)) {
        const { shape } = s.piece;
        const a = checkSite(theme, s, env, { high: HIGH[shape] || 5.4, deep: 2.2 });
        const label = `${shape} on day ${when.day} at ${when.hour}`;
        // petals are single blades seen from both sides, lit from above
        a.shapes.forEach((g, i) => assert(outward(g) >= (i && shape === 'potBeds' ? .5 : .97), `${label}: ${outward(g).toFixed(3)} of ${i ? 'near' : 'far'} look outward`));
        const m = most[shape] ||= [0, 0];
        a.tris.forEach((n, i) => { m[i] = Math.max(m[i], n); total += n; });
        for (const c of theme.coll) assert(c.x1 > c.x0 && c.z1 > c.z0 && Number.isFinite(c.top) && c.pts.every((v, i) => Math.abs(v - (i & 1 ? s.z : s.x)) < s.r + .2), `${label}: solid outside`);
        // everything keeps to its rectangle, but for eaves and handles
        const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)];
        for (const g of a.shapes) for (let q = 0; q < g.p.length; q += 3) {
          const [dx, dz] = [g.p[q] - s.x, g.p[q + 2] - s.z];
          const [u, v] = [cs * dx - sn * dz, sn * dx + cs * dz];
          assert(Math.abs(u) < s.piece.w / 2 + .4 && Math.abs(v) < s.piece.d / 2 + .4, `${label}: ${u.toFixed(2)}, ${v.toFixed(2)} is outside its place`);
        }
      }
      assert(total < 5000, `${total} triangles in one yard of ${id}`);
    }
  }
}
assert.deepEqual(Object.keys(most).sort(), [...SHAPE_NAMES].sort());
{
  // a glasshouse has the height and width it is said to have
  Object.assign(now, at(1, 10, 12));
  const s = get(first, 'glasshouse');
  const { p } = buildSite(theme, s, await envWith({ cover: () => 0, H: () => 0 })).shapes[0];
  const Y = p.filter((_, i) => i % 3 === 1);
  assert(Math.abs(Math.max(...Y) - RIDGE) < .15 && EAVES < RIDGE && s.piece.w === s.piece.bays * BAY);
}
const berry = of('berry')[0];
assert(tris(berry, 'berryHouse', at(4, 20, 14)) > tris(berry, 'berryHouse', at(1, 10, 12)) + 100, 'the beds are seen when the sides are up');
assert.deepEqual(texts(berry, 'berryStand', at(3, 10, 12)), ['딸기 체험', '농장']);
assert.deepEqual(texts(berry, 'berryStand', at(7, 10, 12)), []);
assert(texts(of('cattle')[0], 'entrance', at(7, 10, 12)).includes('출입금지'));
assert(tris(of('logs')[0], 'logPile', at(1, 10, 12)) > 100 && tris(of('logs')[0], 'logPile', at(8, 1, 12)) === 0);

// ---- what the running game has there comes first ----

Object.assign(now, at(4, 20, 14));
const site = get(first, 'glasshouse');
for (const [why, over] of Object.entries({
  'taken ground': { free: () => false }, 'a steep slope': { H: x => x / 5 }, 'open water': { cover: () => 3 }, 'a wood': { cover: () => 2 }, 'unknown ground': { H: () => NaN },
})) assert.deepEqual(buildSite(theme, site, await envWith({ cover: () => 0, ...over })).tris, [0, 0], `nothing on ${why}`);

// a farm stands among fields, not before a row of shops
assert.deepEqual(yards.filter(p => inTown(p.x, p.z)).map(p => p.county), []);

console.log(`[PASS] houses of the country: ${yards.length} yards`, JSON.stringify(most));
