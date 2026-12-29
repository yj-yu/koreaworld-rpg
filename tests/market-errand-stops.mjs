import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { buildErrands } from '../scripts/journey/fair-errands.mjs';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { createMarkets, wake } from '../public/fivedays/markets.js';
import { createErrands, fairPage, fairStop, D_MIN, D_MAX, OFFER_R, ERRAND_XP, ERRAND_WON } from '../public/journey/errand-core.js';
import { encode, decode } from '../public/journey/save-code.js';

const read = file => readFileSync(new URL('../public/' + file + '.json', import.meta.url));
const { origin: o } = JSON.parse(read('chunks/manifest'));
const project = (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
const { cities } = createCityCore(CITY_DATA, project, {});
const fairs = createMarkets(JSON.parse(read('data/country/fivedays')),
  async () => JSON.parse(read('data/country/fivedays-pitches')));
const packs = new Map(), targets = {};
for (const suffix of ['', '-east', '-south']) {
  const page = 'fair-errands' + suffix;
  const bytes = read('data/country/' + page);
  assert(gzipSync(bytes).length < 3000);
  packs.set(page,bytes);
  for (const [key,row] of Object.entries(JSON.parse(bytes))) {
    assert(!Object.hasOwn(targets,key));
    assert.equal(fairPage(key),page);
    targets[key] = row;
  }
}
assert.deepEqual(buildErrands(), targets);
// Verify both district positions in linked outings. A facility may also
// appear in a later single-district pack without changing this destination.
for (const [province, route, index, market] of [
  ['jn', 'jn-boseong-jangheung-link', 0, 'fair/전남 보성군/보성읍/보성향토시장'],
  ['gg', 'gg-gapyeong-namyangju-link', 2, 'fair/경기 남양주시/화도읍/마석 5일장'],
]) {
  const rows = JSON.parse(read('journey/regional-pass/outings/' + province));
  const [, , towns, stops] = rows.find(([id]) => id === route);
  const [ko, en, lat, lon] = stops[index];
  assert(market.split('/')[1].endsWith(towns[index / 2][0]));
  assert.deepEqual(targets[market], [...project(lat, lon).map(Math.round), ko, en]);
}
const prior = new Set(), served = new Set(), checked = new Set();
const districts = rows => new Set([...rows].map(m => m.sido + ' ' + m.county.split(' ')[0]));
const saved = {};
let reads = 0, days = 0;
const jobs = createErrands(saved, {}, () => 0, async key => {
  reads++;
  return targets[key]?.slice(0, 3);
});
assert.equal(jobs.offer(null, 0, 0, 'idle'), null);
assert.equal(reads, 0);

for (const market of fairs.list) {
  const { x, z, name, sido, county, town } = market;
  const city = sido + ' ' + county.split(' ')[0];
  const key = ['fair', city, town, name].join('/');
  const target = targets[key];
  fairs.near(x, z, 120);
  await Promise.resolve();
  if (target) {
    assert.match(target[2], /[가-힣]/);
    assert.doesNotMatch(target[3], /[가-힣]/);
    for (const p of market.pitches) {
      const d = Math.hypot(p.x - target[0], p.z - target[1]);
      assert(d >= D_MIN + OFFER_R && d <= D_MAX - OFFER_R);
    }
  }
  // Include day 31 and every scheduled digit.
  for (let date = 1; date <= 31; date++) {
    const now = Date.UTC(2027, 4, date, 2);
    const day = new Date(now).toISOString().slice(0, 10);
    wake(market, now, 'clear');
    const pitch = market.traders.find((_, i) => market.states[i]?.phase === 'open');
    if (!market.days.includes(date % 10)) {
      assert.equal(pitch, undefined);
      continue;
    }
    if (target) assert(pitch, key + ' had no open trader on ' + day);
    if (!pitch) continue;
    const p = market.pitches[pitch.no];
    const active = fairs.tradingAt(p.x, p.z, OFFER_R);
    assert.equal(active, market);
    const offer = e => e.offer(null, p.x, p.z, day, active, cities);
    const original = offer(createErrands({}, {}, () => 0));
    const before = reads;
    if (original) {
      prior.add(market);
      assert.deepEqual(offer(jobs), original);
      assert.equal(before, reads);
    } else if (target) {
      days++;
      assert.equal(offer(jobs), null);
      assert.equal(offer(jobs), null);
      await Promise.resolve();
      const job = offer(jobs);
      assert.equal(reads, before + 1);
      assert.equal(job.key, key);
      assert.equal(job.city, city);
      assert.deepEqual([job.x, job.z, job.to], target.slice(0, 3));
      assert.equal(job.xp, ERRAND_XP(job.d));
      assert.equal(job.won, ERRAND_WON(job.d));
      jobs.step({ x: p.x, z: p.z, now });
      assert(jobs.accept(job, now, day));
      const steps = Math.ceil(job.d / 100);
      let event;
      for (let i = 1; i <= steps; i++) {
        const x = p.x + (job.x - p.x) * i / steps;
        const z = p.z + (job.z - p.z) * i / steps;
        event = jobs.step({ x, z, now: now + i * 1000 });
      }
      assert.equal(event?.type, 'done');
      assert.equal(saved.errands.day[key], day);
      assert.equal(offer(jobs), null);
      checked.add(key);
    }
    if (original || target) served.add(market);
    jobs.offer(null, 0, 0, day);
  }
  fairs.away();
}
assert.deepEqual(checked, new Set(Object.keys(targets)));
assert(checked.size >= 150);
assert(served.size >= 244);
assert(districts(served).size > 108);
assert(districts(served).size - districts(prior).size >= 20);
assert.equal(saved.errands.done, days);
assert.deepEqual((await decode(await encode(saved))).data.errands, saved.errands);
console.log('Scheduled days', days, 'new jobs, markets', prior.size, 'to', served.size,
  'districts', districts(prior).size, 'to', districts(served).size);
const county = group => [...group].filter(m => m.county.endsWith('군')).length;
console.log('County markets', county(prior), 'to', county(served));

// Delayed reads from a previous visit or replaced save cannot issue a parcel.
const pending = [];
const delayed = createErrands({}, {}, () => 0, (key, signal) =>
  new Promise(resolve => pending.push({ key, signal, resolve })));
const fixture = fairs.list.find(m => Object.hasOwn(targets,
  ['fair', m.sido + ' ' + m.county.split(' ')[0], m.town, m.name].join('/')));
const query = () => delayed.offer(null, fixture.x, fixture.z, 'today', fixture, cities);
assert.equal(query(), null);
delayed.cancel();
assert(pending[0].signal.aborted);
assert.equal(query(), null);
pending[0].resolve(targets[pending[0].key]);
await Promise.resolve();
assert.equal(query(), null);
delayed.offer(null, 0, 0, 'today');
assert(pending[1].signal.aborted);
assert.equal(query(), null);
pending[2].resolve([fixture.x + 90000, fixture.z, 'out of range']);
await Promise.resolve();
assert.equal(query(), null);
assert.equal(pending.length, 3);

const originalFetch = globalThis.fetch;
try {
  const signal = new AbortController().signal;
  const key = pending[0].key;
  const bytes = packs.get(fairPage(key));
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    assert.equal(options.signal,signal);
    calls++;
    return new Response(packs.get(url.pathname.split('/').at(-1).replace(/\.json$/,'')));
  };
  for (const [key,[x,z,ko,en]] of Object.entries(targets)) {
    assert.deepEqual(await fairStop(key,signal,()=>false),[x,z,ko]);
    assert.deepEqual(await fairStop(key,signal,()=>true),[x,z,en]);
  }
  assert.equal(calls,2 * Object.keys(targets).length);
  assert.equal(await fairStop(key,AbortSignal.abort(),()=>false),null);
  assert.equal(calls,2 * Object.keys(targets).length);
  const [x, z, name, en] = targets[key];
  assert.deepEqual(await fairStop(key, signal, () => false), [x, z, name]);
  assert.deepEqual(await fairStop(key, signal, () => true), [x, z, en]);
  globalThis.fetch = async () => new Response(bytes, { status: 206 });
  assert.equal(await fairStop(key, signal, () => false), null);
  globalThis.fetch = async () => Response.json({ [key]: [x, z, '<b>', 'foo'] });
  assert.equal(await fairStop(key, signal, () => false), null);
  const controller = new AbortController(), loading = Promise.withResolvers();
  globalThis.fetch = async () => ({ status:200,json:() => loading.promise });
  const delayedBody = fairStop(key,controller.signal,()=>false);
  await Promise.resolve();
  controller.abort();
  loading.resolve(targets);
  assert.equal(await delayedBody,null);
} finally {
  globalThis.fetch = originalFetch;
}
