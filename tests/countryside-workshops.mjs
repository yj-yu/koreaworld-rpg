// Yards of workshops outside the cities: the list and the ground it was made from, working days and seasons, that nothing stands in anything else, sizes, budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sculpt } from '../public/nature/kit.js';
import { JARS } from '../public/countryside/yard/regions.js';
import * as cal from '../public/countryside/workshops/calendar.js';
import * as works from '../public/countryside/workshops/index.js';
import { KINDS, createWorks, decodeWorks, encodeWorks } from '../public/countryside/workshops/places.js';
import { jarsOf, layout, seedOf, stateOf, stoneOf } from '../public/countryside/workshops/plan.js';
import { cone, cutEnd } from '../public/countryside/workshops/round.js';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';
import { isFree, isWet } from '../scripts/lib/country/town-ground.mjs';
import { parkName, tradesOf } from '../scripts/lib/country/works-evidence.mjs';
import { areaOf, yardBeside } from '../scripts/lib/country/works-ground.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const file = new URL('../public/data/country/workshops.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const yards = createWorks(data.works);
const { all } = yards;
assert.deepEqual(all, decodeWorks(data.works), 'packed yards preserve every coordinate, heading, district and gate name');

// Gates in one group can straddle a negative cell boundary. Their signs
// follow the source order even if the player approaches in reverse.
{
  const rows = encodeWorks([{ area: '전남|화순군', places: [
    { x: -1040, z: 90000, yaw: 1, kind: 'gate', sign: 'west' },
    { x: -1000, z: 90000, yaw: 0, kind: 'goods' },
    { x: -960, z: 90000, yaw: 2, kind: 'gate', sign: 'east' },
  ] }]);
  const live = createWorks(rows, 1);
  const read = x => live.near(x, 90000, 1)[0];
  const east = read(-960);
  assert.equal(east.sign, 'east');
  assert.equal(read(-1000).kind, 'goods');
  assert.equal(read(-1040).sign, 'west');
  assert.equal(live.retained(), 1);
  live.clear();
  assert.equal(live.retained(), 0);
  assert.notEqual(read(-960), east);
  assert.equal(read(-960).sign, 'east');
}
const day = (month, d) => Math.round((Date.UTC(2026, month - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
const at = (d, hour = 10, weekday = 3, holiday = false) => ({ day: d, hour, weekday, holiday });
const now = at(0);
const clock = Object.fromEntries(Object.keys(now).map(k => [k, { get: () => now[k], enumerable: true }]));
const envWith = async over => Object.defineProperties(await testEnv(over), clock);
const env = await envWith({});
const of = kind => all.filter(p => p.kind === kind);

// A nationwide trip must not retain all of its hourly layouts.
{
  const live = await works.load({ json: async () => data });
  assert.equal(live.retained(), 0);
  const first = all.find(p => p.kind === 'goods');
  const read = () => works.sites(live, first.x, first.z, 1, env)[0];
  const site = read();
  assert.equal(read(), site);
  buildSite(works, site, await envWith({ free: (x, z) => x + z > first.x + first.z }));
  const identity = p => [p.x, p.z, p.kind, p.yaw, p.sign, p.county, p.sido];
  for (const p of all) {
    const near = live.near(p.x, p.z, works.R + 40);
    assert.deepEqual(near.map(identity), yards.near(p.x, p.z, works.R + 40).map(identity));
    assert(near.length < 128 && live.retained() <= 128);
  }
  works.away(live);
  assert.equal(live.retained(), 0);
  const back = read();
  assert.notEqual(site.place, back.place);
  assert.deepEqual(site.pieces, back.pieces);
  assert.deepEqual(back.place.grid, site.place.grid, 'restore the exact original survey before drawing again');
  buildSite(works, back, await envWith({ free: () => assert.fail('unexpected second terrain survey') }));
}

// ---- the list ----

const sample = [{ area: '충남|보령시', places: [{ x: 5000, z: 90010, yaw: 6.28, kind: 'scale' }, { x: 5100, z: 89900, yaw: 1.5, kind: 'gate', sign: '주포농공단지' }] }];
const back = decodeWorks(encodeWorks(sample));
{
  const encode = patch => encodeWorks([{ area: '전남|해남군', places: [{ kind: 'rice', x: -31, z: 2, yaw: 0, ...patch }] }]);
  for (const patch of [{ x: 1.25 }, { z: -2147483649 }, { x: 2147483648 }, { kind: 'unknown' }, { yaw: NaN }]) {
    assert.throws(() => encode(patch), RangeError);
  }
  const [edge] = decodeWorks(encode({ x: -2147483648, z: 2147483647, yaw: -Math.PI / 2 }));
  assert.deepEqual([edge.x, edge.z, edge.yaw], [-2147483648, 2147483647, 3 * Math.PI / 2]);
}
assert.deepEqual(back.map(p => [p.x, p.z, p.kind, p.county, p.sign]), [[5000, 90010, 'scale', '보령시', undefined], [5100, 89900, 'gate', '보령시', '주포농공단지']]);
assert(Math.cos(back[0].yaw - 6.28) > .999 && Math.abs(back[1].yaw - 1.5) < .02, 'a full turn does not spill into the kind');

assert(fs.statSync(file).size < 200e3, 'the file stays small');
assert(all.length > 3000);
for (const { id } of KINDS) assert(of(id).length, `no yard for ${id}`);
for (const p of all) {
  assert(Math.hypot(p.x, p.z) > 13000 && p.sido !== '서울' && p.county, `${p.kind} at ${p.x}, ${p.z}`);
  assert(yards.near(p.x, p.z, 0).includes(p));
  for (const q of yards.near(p.x, p.z, 8)) if (q !== p) assert(Math.hypot(p.x - q.x, p.z - q.z) > p.r + q.r, `${p.kind} in ${q.kind} at ${p.x}, ${p.z}`);
}
// real places: the potters of Oegosan, stone at Hwangdeung and Ungcheon, seafood at Ganggyeong, ginseng at Geumsan, apples in the north of Gyeongbuk
const round = (kind, lat, lon, r) => { const [x, z] = env.xz(lat, lon); return yards.near(x, z, r).filter(p => p.kind === kind).length; };
assert(round('onggi', 35.4337, 129.2767, 1500) >= 1, 'Oegosan');
assert(round('brine', 36.158, 127.012, 2500) >= 3, 'Ganggyeong');
assert(of('stone').some(p => p.county === '익산시') && of('stone').some(p => p.county === '보령시'));
assert(of('ginseng').filter(p => p.county === '금산군').length >= 4);
for (const c of ['영주시', '청송군', '안동시']) assert(of('fruit').some(p => p.county === c), c);
for (const p of of('gate')) assert(/^[가-힣0-9]*(산업|농공)단지$/.test(p.sign), p.sign);
assert(of('gate').filter(p => p.sign.endsWith('농공단지')).length > 40);

const wall = p => { // metres behind the yard to a building
  for (let d = p.r; d < p.r + 4; d += .4) {
    const [x, z] = [p.x - Math.sin(p.yaw) * d, p.z - Math.cos(p.yaw) * d];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const P of cellOf(Math.floor(x / 500) + i, Math.floor(z / 500) + j).b) if (inPoly(x, z, P)) return d - p.r;
  }
  return Infinity;
};
for (const p of all.filter((_, i) => i % 90 === 0)) {
  assert(isFree(p.x, p.z, p.r - .1) && !isWet(p.x, p.z), `taken ground at ${p.x}, ${p.z}`);
  if (p.kind !== 'gate') assert(wall(p) < 3, `no wall behind ${p.kind} at ${p.x}, ${p.z}`);
}

// ---- what a stop and a town say ----

assert.equal(parkName('주포농공단지'), '주포농공단지');
assert.equal(parkName('인주.득산농공단지 입구'), '득산농공단지');
assert.equal(parkName('무정 농공단지(하행)'), '무정농공단지');
assert.equal(parkName('옥산산업단지제2승강장'), '옥산산업단지');
for (const no of ['문의문화유산단지 종점', '산업단지사거리', '한국산업단지공단동부산사무소', '주공아파트', '레미콘']) assert.equal(parkName(no), null, no);
assert.deepEqual(tradesOf('울산|울주군|온양읍').map(t => t.kind), ['onggi']);
assert.deepEqual(tradesOf('경기|여주시|가남읍'), []);
assert(areaOf([0, 0, 10, 0, 10, 10, 0, 10]) * areaOf([0, 0, 0, 10, 10, 10, 10, 0]) < 0, 'the turn of an outline shows in the sign');
assert.equal(yardBeside({ P: [0, 90000, 60, 90000, 60, 90030, 0, 90030] }, 8, () => true), null, 'no yard on busy ground');

// ---- working days, seasons ----

const share = f => Array.from({ length: 300 }, (_, s) => (f(s) ? 1 : 0)).reduce((a, b) => a + b) / 300;
assert.equal(share(s => cal.working(at(0, 10), s)), 1);
for (const shut of [at(0, 22), at(0, 7), at(0, 10, 0), at(0, 10, 3, true), at(0, 14, 6)]) assert.equal(share(s => cal.working(shut, s)), 0);
const saturday = share(s => cal.working(at(0, 10, 6), s));
assert(saturday > .25 && saturday < .55);
assert(cal.working(at(0, 12), 1) && !cal.moving(at(0, 12), 1), 'lunch');
assert.deepEqual([day(7, 10), day(9, 5), day(11, 5), day(1, 20)].map(cal.apples), [0, 2, 3, 1]);
assert(cal.riceIntake(day(10, 10)) && !cal.riceIntake(day(5, 10)));
assert(cal.brineSeason(day(11, 10)) && !cal.brineSeason(day(6, 10)));
assert(cal.ginsengDrying(day(10, 1), 12) && !cal.ginsengDrying(day(10, 1), 22) && !cal.ginsengDrying(day(7, 1), 12));
assert(cal.clayOutside(day(6, 1), 12) && !cal.clayOutside(day(1, 10), 12) && cal.frost(day(1, 10)) && !cal.frost(day(4, 10)));
assert(cal.logLayers(day(2, 1)) > cal.logLayers(day(8, 1)));
assert(new Set(['강원', '경기', '전남', '경북', '제주'].map(jarsOf)).size === 5 && JARS[jarsOf('울산')] === JARS.south);
assert.deepEqual(['보령시', '익산시', '거창군'].map(stoneOf), ['black', 'pale', 'grey']);

const shapesOf = (p, when) => layout(p, stateOf(p, when)).map(q => q.shape);
for (const kind of ['goods', 'metal', 'saw', 'stone', 'block', 'fruit']) {
  const p = of(kind)[0];
  assert(shapesOf(p, at(day(10, 7), 10)).includes('forklift'), kind);
  for (const quiet of [at(day(10, 7), 23), at(day(10, 7), 12), at(day(10, 4), 10, 0)]) assert(!shapesOf(p, quiet).includes('forklift'), `${kind}: the fork lift truck is inside`);
}
const bagged = d => of('rice').filter(p => shapesOf(p, at(d)).includes('bags')).length;
assert(bagged(day(10, 20)) === of('rice').length && bagged(day(6, 20)) === 0);
const mixers = d => of('mix').reduce((n, p) => n + stateOf(p, at(d)).mixers, 0);
assert(mixers(day(1, 13)) < mixers(day(5, 13)), 'little concrete in the cold');

// ---- layouts: inside the circle, nothing in anything else, room for the lorry at the front ----

const DAYS = [day(1, 13), day(3, 10), day(6, 17), day(9, 9), day(11, 4)];
const seen = new Set();
for (const p of all.filter((_, i) => i % 11 === 0).concat(...KINDS.map(k => of(k.id).slice(0, 12)))) {
  for (const d of DAYS) for (const hour of [9, 10, 22]) {
    const pieces = layout(p, stateOf(p, at(d, hour)));
    assert(pieces.length, p.kind);
    pieces.forEach((a, i) => {
      seen.add(a.shape);
      assert(works.SHAPES[a.shape], `no shape ${a.shape}`);
      assert(Math.hypot(a.u, a.v) < p.r + .6, `${a.shape} outside of ${p.kind}`);
      for (const b of pieces.slice(0, i)) {
        if (a.shape === 'truck' && b.shape === 'weighbridge') continue; // it stands on it
        assert(Math.hypot(a.u - b.u, a.v - b.v) > .8 * Math.min(a.r, b.r) + .4, `${p.kind}: ${a.shape} and ${b.shape}`);
      }
    });
  }
}
assert.deepEqual(Object.keys(works.SHAPES).filter(k => !seen.has(k) && !['deck', 'DECK', 'STONES'].includes(k)), [], 'every shape is used somewhere');

// ---- parts of a yard keep their site while they stay as they are ----

{
  const p = of('goods')[0];
  const get = () => works.sites(yards, p.x, p.z, 1, env).filter(s => s.place === p);
  Object.assign(now, at(day(10, 7), 10));
  const ten = get();
  assert(get().every((s, i) => s === ten[i]) && ten.every(s => s.k.startsWith(works.follows)));
  assert.equal(new Set(ten.map(s => s.k)).size, ten.length);
  now.hour = 11;
  const eleven = get();
  const moved = eleven.find(s => s.pieces.some(q => q.shape === 'forklift'));
  assert(moved && !ten.includes(moved) && ten.some(s => s.k === moved.was), 'the new site names the one it replaces');
  assert.equal(eleven.find(s => !s.pieces[0].part), ten.find(s => !s.pieces[0].part), 'the stacks at the wall are not built again');
}
{
  const taken = await envWith({ free: () => false });
  const p = { ...of('rice')[0], grid: undefined, sites: undefined, stamp: undefined };
  const site = { k: 'x', x: p.x, z: p.z, r: p.r, place: p, pieces: layout(p, stateOf(p, now)) };
  assert.deepEqual(buildSite(works, site, taken).tris, [0, 0], 'taken ground stays empty');
}

// ---- small forms ----

{
  const S = sculpt();
  cutEnd(S, 0, 1, 2, 'z', 1, .3, 6, [1, 1, 1]);
  cutEnd(S, 0, 1, -2, 'z', -1, .3, 6, [1, 1, 1]);
  cutEnd(S, 2, 1, 0, 'x', 1, .3, 6, [1, 1, 1]);
  cutEnd(S, -2, 1, 0, 'x', -1, .3, 6, [1, 1, 1]);
  const g = S.done();
  for (let i = 0; i < g.n; i++) assert(g.p[i * 3] * g.v[i * 4] + g.p[i * 3 + 2] * g.v[i * 4 + 2] > 100, 'an end looks away from the log');
  const heap = sculpt();
  cone(heap, 0, 0, 0, 1, 1, [.5, .5, .5], { seed: 3 });
  const c = heap.done();
  for (let i = 0; i < c.n; i++) assert(c.v[i * 4 + 1] > 0, 'the sides of a heap look up');
}

// ---- sites: budget, height, circle ----

const flat = await envWith({ H: (x, z) => 20 + .4 * Math.sin(x / 60) + .3 * Math.cos(z / 70) });
const HIGH = { rice: 11.2, mix: 9.8, goods: 7.3, fruit: 7.3, scale: 7.3 };
const most = {};
const whole = {};
const words = new Set();
for (const { id } of KINDS) {
  for (const p of of(id).filter((_, i, l) => i % Math.ceil(l.length / 7) === 0)) {
    for (const d of DAYS) for (const hour of [9, 10, 23]) {
      Object.assign(now, at(d, hour));
      const sum = [0, 0];
      for (const s of works.sites(yards, p.x, p.z, 1, flat).filter(q => q.place === p)) {
        const a = checkSite(works, s, flat, { high: HIGH[id] || 5.6, deep: .9 });
        a.tris.forEach((v, i) => { sum[i] += v; });
        most[id] = (most[id] || [0, 0]).map((v, i) => Math.max(v, a.tris[i]));
        for (const g of a.shapes) assert(outward(g) >= .97, `${s.k}: ${outward(g)}`);
        for (const [str, x, z, nx, nz, , y] of a.texts) {
          words.add(str);
          assert(Math.abs(Math.hypot(nx, nz) - 1) < 1e-9 && y > flat.H(x, z) - .1 && Math.hypot(x - s.x, z - s.z) < s.r + 1.5);
        }
      }
      whole[id] = (whole[id] || [0, 0]).map((v, i) => Math.max(v, sum[i]));
    }
  }
}
for (const w of ['모래', '계근대', '입주업체 안내', '통근버스', '0 kg']) assert(words.has(w), w);
assert(!words.has('') && ![...words].some(w => /\d{3}/.test(w)), 'no empty words, no telephone numbers');
for (const [kind, [far, near]] of Object.entries(whole)) assert(far < 1100 && near < 2600, `${kind}: ${far} and ${near} triangles for a whole yard`);
assert(seedOf(all[0]) !== seedOf(all[1]));
const top = i => Math.max(...Object.values(most).map(v => v[i]));
console.log(`[OK] countryside works: ${all.length} yards, ${of('gate').length} park entrances, at most ${top(0)} triangles far and ${top(1)} near`);
if (process.argv.includes('--list')) for (const k in most) console.log(k, 'site', most[k].join('/'), 'yard', whole[k].join('/'));
