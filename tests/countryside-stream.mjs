// Banks of streams, rivers and reservoirs: the bank is found where the ground is drawn, what stands there fits it, nothing stands in the wrong water,
// seasons, weekdays and hours, regions, sizes and budget
import assert from 'node:assert/strict';
import * as stream from '../public/countryside/stream/index.js';
import { RODS } from '../public/countryside/stream/angling.js';
import { bankAt, lineAt, shores } from '../public/countryside/stream/bank.js';
import * as time from '../public/countryside/stream/calendar.js';
import { HOLE } from '../public/countryside/stream/golf.js';
import { CELL, choose, circleOf, clearOf, fitting, reserved, traits } from '../public/countryside/stream/plan.js';
import { cabinShare, cycled, golfShare } from '../public/countryside/stream/regions.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const WATER = 3;
const day = (month, d) => Math.round((Date.UTC(2026, month - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
const [SUN, WED, FRI, SAT] = [0, 3, 5, 6];
const NOON = { day: day(8, 1), hour: 12, weekday: SAT };

/**
 * Ground as the game lays it: points 10 m apart, the bed 3 m under the bank of a river and 1.15 m under the surface of a lake. The water runs along a line
 * through (x, z) turned by yaw. behind: land cover of the banks
 */
function valley({ x, z, yaw = 0, width, level, lake = false, behind = 2, tilt = 0 }) {
  const across = (a, b) => (a - x) * Math.sin(yaw) + (b - z) * Math.cos(yaw);
  const along = (a, b) => (a - x) * Math.cos(yaw) - (b - z) * Math.sin(yaw);
  const wetNode = (a, b) => { const d = across(a, b); return d >= 0 && d <= width; };
  const node = (a, b) => level + tilt * along(a, b) + (wetNode(a, b) ? (lake ? -1.15 : -.25) : lake ? .5 : 2.75);
  const H = (a, b) => {
    const [i, j] = [Math.floor(a / 10), Math.floor(b / 10)];
    const [p, q] = [a / 10 - i, b / 10 - j];
    const at = (k, l) => node((i + k) * 10, (j + l) * 10);
    return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q;
  };
  const cover = (a, b) => (wetNode(Math.round(a / 10) * 10, Math.round(b / 10) * 10) ? WATER : behind);
  return { H, cover, free: (a, b) => cover(a, b) !== WATER, road: () => null };
}
const PLACE = { x: 60000, z: 150000 };

// ---- the bank ----

for (const width of [10, 20, 45, 180]) {
  for (const yaw of [0, .4, 1.2, 2.6, -1.9]) {
    const ground = valley({ ...PLACE, yaw, width, level: 60 });
    const bank = bankAt(ground, PLACE.x - 6 * Math.sin(yaw), PLACE.z - 6 * Math.cos(yaw));
    if (!bank && width < 20) continue; // a narrow stream askew to the points breaks up into pools, as in the game
    assert(bank, `no bank: ${width} m at ${yaw}`);
    assert(Math.abs(bank.level - 60) < .8, `level ${bank.level}`);
    assert(Math.abs(ground.H(bank.x, bank.z) - bank.level) < .3, 'its middle is where the ground dips into the water');
    assert(Math.cos(bank.yaw - yaw) > .8, 'it looks to the water');
    assert(bank.crest < 0 && ground.H(...bank.at(0, bank.crest)) - bank.level > 2, 'its top is dry and level');
    assert(!bank.lake);
    const line = lineAt(ground, bank, 3);
    assert(line !== null && Math.abs(ground.H(...bank.at(3, line)) - bank.level) < .35);
  }
}
const lake = bankAt(valley({ ...PLACE, width: 300, level: 45, lake: true }), PLACE.x, PLACE.z - 6);
assert(lake.lake && Math.abs(lake.level - 45) < .01 && lake.rise < .8);
const pond = bankAt(valley({ ...PLACE, width: 50, level: 45, lake: true }), PLACE.x, PLACE.z - 6);
assert(pond.lake && Math.abs(pond.level - 45) < .01, 'a pond is a small lake');
assert.equal(bankAt(valley({ ...PLACE, width: 300, level: .2 }), PLACE.x, PLACE.z - 6), null, 'the sea is left to the harbours');
assert.equal(bankAt({ ...valley({ ...PLACE, width: 0, level: 9 }), cover: () => 2 }, PLACE.x, PLACE.z), null, 'dry land');
const found = shores(valley({ ...PLACE, width: 20, level: 60 }), PLACE.x - 70, PLACE.z - 70, CELL);
assert(found.length === 2, 'both shores of a stream through a square');

// ---- what fits ----

const some = { width: 18, rise: 3, crest: -9, lake: false, level: 60, wood: 0, farm: 0, road: false, meadow: false, course: false, far: 0, county: '진주시' };
const kinds = t => new Set(fitting({ ...some, ...t }).map(([k]) => k));
assert(kinds({}).has('stones') && !kinds({ width: 60 }).has('stones') && !kinds({ far: 3 }).has('stones') && !kinds({ lake: true }).has('stones'));
assert(kinds({ farm: .6 }).has('weir') && !kinds({}).has('weir'), 'weirs serve fields');
assert(kinds({ lake: true, width: 300 }).has('cabin') && !kinds({ width: 300 }).has('cabin') && !kinds({ lake: true, width: 60 }).has('cabin'));
assert(kinds({ width: 80, course: true }).has('golf') && !kinds({ width: 80 }).has('golf'));
assert(kinds({ width: 200, road: true, county: '칠곡군' }).has('cycle') && !kinds({ width: 200, road: true, county: '진안군' }).has('cycle'));
assert(kinds({ wood: .8 }).has('bathing') && !kinds({ wood: .8, level: 10 }).has('bathing') && !kinds({ farm: .8 }).has('bathing'));
assert(golfShare('진주시') > golfShare('춘천시') && cabinShare('예산군') > cabinShare('천안시') && cabinShare('천안시') > cabinShare('진주시') && !cycled('제주시'));
let empty = 0;
for (let i = 0; i < 1000; i++) if (!choose(some, (i + .5) / 1000)) empty++;
assert(empty > 300 && empty < 500, 'two banks in five stay as they are');
assert.equal(choose({ ...some, width: 5, rise: .5, crest: -1, level: 300 }, .9), null, 'nothing fits');
assert(reserved(0, 5000) && !reserved(PLACE.x, PLACE.z) && reserved(200000, 224000), 'Seoul and the laid out riversides are left alone');
const pair = [{ x: 0, z: 0, r: 10, draw: .2 }, { x: 15, z: 0, r: 10, draw: .7 }, { x: 90, z: 0, r: 10, draw: .1 }];
assert.deepEqual(clearOf(pair).map(p => p.draw), [.7, .1]);

// ---- seasons, weekdays, hours ----

const at = (month, d, hour, weekday) => ({ day: day(month, d), hour, weekday, dark: time.isDark(day(month, d), hour) });
const share = f => Array.from({ length: 200 }, (_, i) => f((i + .5) / 200)).filter(Boolean).length / 200;
assert(time.isDark(day(6, 21), 21) && !time.isDark(day(6, 21), 19) && time.isDark(day(12, 21), 18.5) && !time.isDark(day(12, 21), 12));
assert.equal(time.guard(at(5, 31, 12, SUN)), '');
assert.equal(time.guard(at(6, 1, 12, WED)), 'duty');
assert.equal(time.guard(at(8, 31, 17.9, WED)), 'duty');
assert.equal(time.guard(at(8, 31, 18, WED)), 'off');
assert.equal(time.guard(at(9, 1, 12, WED)), '');
assert(share(q => time.anglers(at(5, 10, 12, SAT), q)) > 2 * share(q => time.anglers(at(5, 13, 12, WED), q)));
assert(share(q => time.anglers(at(1, 10, 12, SAT), q)) === 0);
assert(share(q => time.anglers(at(3, 5, 12, SAT), q, true)) > 0 && share(q => time.anglers(at(3, 5, 12, SAT), q)) === 0, 'the south opens first');
assert.equal(time.anglers(at(5, 10, 23, SAT), .1), 'night');
assert(share(q => time.anglers(at(5, 10, 23, SUN), q)) < share(q => time.anglers(at(5, 9, 23, SAT), q)), 'home on Sunday night');
assert(time.campers(at(5, 8, 20, FRI), .5) && !time.campers(at(5, 8, 12, FRI), .5) && !time.campers(at(5, 10, 16, SUN), .5) && !time.campers(at(1, 10, 20, SAT), 0));
assert(time.campers(at(8, 5, 12, WED), .2) && !time.campers(at(6, 10, 12, WED), .2));
assert(time.bathers(at(8, 1, 14, SAT)) > time.bathers(at(8, 5, 14, WED)) && !time.bathers(at(8, 1, 20, SAT)) && !time.bathers(at(10, 1, 14, SAT)));
// Hangul Day, Friday 9 October 2026, before a weekend: people come on Thursday evening and stay
const on = (d, hour) => time.timeOf({ day: day(10, d), hour }, Date.UTC(2026, 9, d, hour - 9));
assert(time.campers(on(8, 20), .5) && time.campers(on(9, 12), .5) && !time.campers(on(7, 20), .5) && !time.campers(on(12, 20), .5));
assert.equal(share(q => time.anglers(on(9, 12), q)), share(q => time.anglers(at(10, 10, 12, SAT), q)));
assert(time.turfRests(day(3, 1)) && time.turfRests(day(4, 30)) && !time.turfRests(day(5, 1)) && !time.turfRests(day(2, 28)));
for (let d = 0; d < 365; d++) {
  const [a, b] = [time.reedState(d), time.reedState((d + 1) % 365)];
  assert(a.plume >= 0 && a.plume <= 1 && a.tall > .3 && a.tall <= 1);
  assert(Math.abs(a.plume - b.plume) < .06, `plumes jump on day ${d}`);
  if (d !== day(3, 31)) assert(Math.abs(a.tall - b.tall) < .03 && a.leaf.every((v, i) => Math.abs(v - b.leaf[i]) < .05), `reeds jump on day ${d}`);
}
const [reedJuly, reedNovember] = [time.reedState(day(7, 10)), time.reedState(day(11, 10))];
assert(reedJuly.leaf[1] > reedJuly.leaf[0] && reedNovember.leaf[0] > reedNovember.leaf[1] && !reedJuly.plume && reedNovember.plume === 1);

// ---- sites ----

const BANKS = {
  stones: { width: 20, level: 60 }, weir: { width: 30, level: 60, behind: 11 }, steps: { width: 60, level: 20 }, gauge: { width: 60, level: 20 }, cycle: { width: 200, level: 30 },
  angling: { width: 160, level: 45, lake: true }, cabin: { width: 300, level: 45, lake: true }, golf: { width: 90, level: 30 }, bathing: { width: 20, level: 180 },
  camp: { width: 60, level: 70 }, pebbles: { width: 20, level: 180 }, reeds: { width: 60, level: 6 },
};
const TIMES = [NOON, { day: day(8, 1), hour: 23, weekday: SAT }, { day: day(1, 14), hour: 12, weekday: WED }, { day: day(4, 4), hour: 10, weekday: SAT }, { day: day(10, 24), hour: 21, weekday: SAT }];
const most = {};
/** What does not sway in the wind: blades of grass are lit from above on both sides */
const firm = g => {
  const kept = Array.from({ length: g.n / 3 }, (_, i) => i).filter(i => ![0, 1, 2].some(c => g.k[(i * 3 + c) * 4 + 3]));
  return { p: new Float32Array(kept.flatMap(i => [...g.p.subarray(i * 9, i * 9 + 9)])), v: new Int8Array(kept.flatMap(i => [...g.v.subarray(i * 12, i * 12 + 12)])) };
};
const states = {};

async function siteOf(kind, over, when, seed) {
  const ground = valley({ ...PLACE, ...BANKS[kind], ...over });
  const env = await testEnv({ ...ground, ...when });
  const yaw = over.yaw || 0;
  const bank = bankAt(env, PLACE.x - 6 * Math.sin(yaw), PLACE.z - 6 * Math.cos(yaw));
  if (!bank) return null;
  const { v, r } = circleOf(kind, bank);
  const [x, z] = bank.at(0, v);
  const t = time.timeOf(env);
  const state = { angling: time.anglers(t, .05), cabin: time.anglers(t, .05), bathing: time.guard(t) + Math.round(time.bathers(t) * 3), camp: time.campers(t, .1) ? (t.dark ? 'night' : 'day') : '', golf: time.turfRests(t.day) ? 'rests' : '' }[kind] ?? '';
  return { env, bank, site: { k: kind + state, kind, x, z, r, bank, seed, draw: .05, state } };
}

for (const kind of Object.keys(stream.BUILD)) {
  for (const [n, when] of TIMES.entries()) {
    for (const yaw of [0, .5, -2.2]) {
      const made = await siteOf(kind, { yaw }, when, 1000 + n * 37 + Math.round(yaw * 100));
      if (!made) continue;
      const { env, site } = made;
      const g = checkSite(stream, site, env, { deep: 3.6 });
      assert(g.tris[0] + g.tris[1] > 60, `${site.k}: an empty place`);
      for (const s of g.shapes) assert(outward(firm(s)) >= .97, `${site.k}: faces turned in`);
      most[kind] = (most[kind] || [0, 0]).map((v, i) => Math.max(v, g.tris[i]));
      (states[kind] ||= new Set()).add(site.state);
      for (const [x, z, , top] of g.solids) assert(top > env.H(x, z), `${site.k}: a solid under the ground`);
      for (const [text] of g.texts) assert(/^[가-힣0-9 ]+m?$/.test(text), text);
    }
  }
  assert(most[kind], `${kind} was never built`);
}
assert(states.camp.size === 3 && states.golf.size === 2 && states.angling.size === 3 && states.bathing.size >= 3);

// people leave, their things go with them
const size = async (kind, when) => { const { env, site } = await siteOf(kind, {}, when, 77); return buildSite(stream, site, env); };
for (const kind of ['camp', 'angling', 'bathing', 'cabin']) {
  const [busy, quiet] = [await size(kind, NOON), await size(kind, TIMES[2])];
  assert(busy.tris[1] > quiet.tris[1] && busy.solids.length >= quiet.solids.length, `${kind}: nothing goes home`);
}
const closed = await size('golf', TIMES[3]);
assert(closed.texts.some(([t]) => t === '휴장') && !(await size('golf', NOON)).texts.some(([t]) => t === '휴장'));
const holes = (await size('golf', NOON)).texts.map(([t]) => t).filter(t => t.startsWith('파3')).map(t => Number(t.match(/ (\d+)m/)[1]));
assert(holes.length === 2 && holes.every(m => m >= 40 && m <= 60) && HOLE[0] >= 40 && HOLE[1] <= 60);
assert.deepEqual(RODS.map(m => Math.round(m * 10) / 10), [3.6, 4.5, 5.4]);

// the way over the stones is dry and has no step a walker could not take
{
  const { env, bank, site } = await siteOf('stones', {}, NOON, 5);
  const [[x, z, y, yaw, way]] = buildSite(stream, site, env).ways;
  const heights = way.map(([t, h]) => ({ t, h: y + h, ground: env.H(x + Math.cos(yaw) * t, z - Math.sin(yaw) * t) }));
  assert(heights[0].t < 0 && heights.at(-1).t > bank.width, 'from bank to bank');
  heights.forEach((p, i) => {
    assert(p.h > bank.level && p.h > p.ground, 'over water and ground');
    if (i) assert(p.t - heights[i - 1].t < 1.5 && Math.abs(p.h - heights[i - 1].h) < .45, `a step of ${(p.h - heights[i - 1].h).toFixed(2)} m at ${p.t}`);
  });
}
// a cabin floats: its deck is the same height over the water wherever it lies, and it stays away from a shore that is too near
{
  const { env, bank, site } = await siteOf('cabin', {}, NOON, 5);
  const g = buildSite(stream, site, env);
  for (const [x, z] of g.solids) assert.equal(env.cover(x, z), WATER);
  const far = buildSite(stream, { ...site, bank: { ...bank, at: (u, v) => bank.at(u, v - 14) } }, env);
  assert(!far.solids.length, 'no cabin on land');
}
// roads are kept free
for (const kind of ['stones', 'weir', 'steps', 'angling', 'cabin', 'golf', 'cycle', 'camp', 'bathing', 'pebbles', 'gauge', 'reeds']) {
  const { env, site } = await siteOf(kind, {}, NOON, 9);
  const roads = Object.create(env, { road: { value: () => ({ way: { bridge: 0 }, d: -1 }) }, free: { value: () => false } });
  const g = buildSite(stream, site, roads);
  assert.deepEqual([g.tris[0] + g.tris[1], g.solids.length, g.ways.length], [0, 0, 0], `${kind} stands on a road`);
}

// ---- the real land ----

const REGIONS = { 'Nakdong at Changnyeong': [35.39, 128.45], 'Geum at Gongju': [36.46, 127.1], 'Seomjin at Gurye': [35.19, 127.46], 'Yedang reservoir': [36.64, 126.8, true], 'Imha lake': [36.53, 128.88, true], 'Namhan at Yeoju': [37.3, 127.63] };
const seen = {};
let places = 0;
for (const [name, [lat, lon, still]] of Object.entries(REGIONS)) {
  const base = z => 40 + (still ? 0 : (z - (37.5665 - lat) * 110950) * 4e-4); // a river falls 40 cm in a kilometre
  const cover = (x, z) => {
    const land = landAt(Math.round(x / 10) * 10, Math.round(z / 10) * 10);
    return land?.cover === 13 ? WATER : land?.cover ?? 2;
  };
  const node = (x, z) => base(z) + (cover(x, z) === WATER ? (still ? -1.15 : -.25) : still ? .5 : 2.75);
  const H = (x, z) => {
    const [i, j] = [Math.floor(x / 10), Math.floor(z / 10)];
    const [p, q] = [x / 10 - i, z / 10 - j];
    const v = (k, l) => node((i + k) * 10, (j + l) * 10);
    return (v(0, 0) * (1 - p) + v(1, 0) * p) * (1 - q) + (v(0, 1) * (1 - p) + v(1, 1) * p) * q;
  };
  const env = await testEnv({ H, cover, free: (x, z) => cover(x, z) !== WATER, ...NOON });
  const [x, z] = env.xz(lat, lon);
  const find = stream.createStream();
  let sites = [];
  for (let k = 0; k < 400; k++) {
    const next = find(null, x, z, 1500, env);
    if (k > 100 && next.length === sites.length && k % 50 === 0) break;
    sites = next;
  }
  if (process.env.SHOW) console.log(name, sites.length, sites.map(s => s.kind).sort().join(' '));
  assert(sites.length >= 6 && sites.length < 60, `${name}: ${sites.length} places within 1.5 km`);
  places += sites.length;
  const again = stream.createStream();
  let other = [];
  for (let k = 0; k < 120; k++) other = again(null, x, z, 1500, env);
  assert.deepEqual(other.map(s => s.k).sort(), sites.map(s => s.k).sort(), `${name}: not always the same`);
  for (const s of sites) {
    seen[s.kind] = (seen[s.kind] || 0) + 1;
    assert(['angling', 'cabin', 'camp', 'reeds'].includes(s.kind) || !s.bank.lake, `${s.kind} at a lake`);
    assert(!s.was, 'nothing to replace while time stands still');
    for (const o of sites) assert(o === s || Math.hypot(o.x - s.x, o.z - s.z) >= o.r + s.r, 'two places in one');
    checkSite(stream, s, env, { deep: 3.6 });
  }
  const cold = Object.create(env, { day: { value: day(1, 18) } });
  const winter = new Map(find(null, x, z, 1500, cold).map(s => [s.key, s]));
  for (const s of sites) {
    if (s.kind === 'cycle' || s.kind === 'pebbles') assert.equal(s.version, undefined);
    else assert.notEqual(winter.get(s.key).version, s.version, s.kind);
  }
  const t = traits(env, sites[0].bank);
  assert(t.county && t.wood + t.farm <= 1.0001);
}
assert(Object.keys(seen).length >= 5, `only ${Object.keys(seen)}`);

// a place that changes over the day names the version it replaces
{
  const ground = valley({ ...PLACE, width: 300, level: 45, lake: true });
  const find = stream.createStream();
  const look = async when => {
    const env = await testEnv({ ...ground, ...when });
    let list = [];
    for (let k = 0; k < 40; k++) list = find(null, PLACE.x, PLACE.z, 900, env);
    return new Map(list.map(s => [s.x + ',' + s.z, s]));
  };
  const noon = await look({ day: day(5, 9), hour: 12, weekday: SAT });
  const night = await look({ day: day(5, 9), hour: 23, weekday: SAT });
  const summer = await look({ day: day(7, 18), hour: 12, weekday: SAT });
  const green = await look({ day: day(8, 18), hour: 12, weekday: SAT });
  const winter = await look({ day: day(1, 18), hour: 12, weekday: SAT });
  const back = await look({ day: day(5, 9), hour: 12, weekday: SAT });
  for (const [k, s] of noon) {
    assert.equal(s.version, night.get(k).version);
    assert.equal(s.version, back.get(k).version);
    assert.equal(summer.get(k).version, green.get(k).version);
    assert.notEqual(summer.get(k).version, winter.get(k).version);
    assert.deepEqual(s.reeds, time.reedState(day(5, 9)), 'old job keeps its own reed stage');
    if (s.kind === 'reeds') assert.equal(s.k, winter.get(k).k);
  }
  let changed = 0;
  for (const [k, s] of noon) {
    const later = night.get(k);
    if (later.k === s.k) continue;
    changed++;
    assert.equal(later.was, s.k);
  }
  assert(changed > 0, 'nobody comes or goes');
}
console.log(`[OK] ${places} places on real shores: ${Object.entries(seen).map(p => p.join(' ')).join(', ')}; most triangles far and near: ${Object.entries(most).map(([k, v]) => k + ' ' + v.join('/')).join(', ')}`);
