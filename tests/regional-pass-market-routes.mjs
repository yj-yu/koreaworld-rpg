import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { extraRoutes } from '../public/journey/regional-pass/market-extra.js';
import { indexMarkets, regions } from '../public/journey/regional-pass/market-records.js';
import { distanceKm } from '../public/journey/regional-pass/market-rank.js';

const file = new URL('../public/data/regional-pass/market-circuits.json', import.meta.url);
const bytes = readFileSync(file);
const data = JSON.parse(bytes);
const now = Date.parse('2026-12-27T10:00:00+09:00');
const jobs = await extraRoutes('delivery', { now });
assert.equal(data.reference, '2026-11-09');
assert.equal(data.publisher, 'SEMAS');
assert.equal(data.url, 'https://www.data.go.kr/data/15012894/standard.do');
assert.equal(data.routes.length, jobs.length);
assert.equal(new Set(jobs.map(j => j.id)).size, jobs.length);
assert.equal(new Set(jobs.map(j => j.name)).size, jobs.length);
assert.equal(new Set(jobs.map(j => j.en)).size, jobs.length);
assert(jobs.length >= 120);
assert.equal(new Set(jobs.map(j => j.region)).size, regions.size);
assert(gzipSync(bytes).length < 16000, 'Keep the on-demand file small');
const catalogue = indexMarkets(data);
// Cross-district deliveries belong to the pickup county. Both markets must
// agree with the directory on their location and five-day cycle.
const directory = JSON.parse(readFileSync(new URL('../market-directory.json', file)));
for (const [id, from, to] of [
  ['cargo-extra-wasu', '강원 철원군', '경기 포천시'],
  ['cargo-extra-nammyeon', '경남 남해군', '경남 하동군'],
  ['cargo-extra-dangye', '경남 산청군', '경남 합천군'],
  ['cargo-extra-jindong', '경남 창원시', '경남 고성군'],
  ['cargo-extra-yeonil', '경북 포항시', '경북 경주시'],
  ['cargo-extra-nampyeong', '전남 나주시', '전남 화순군'],
  ['cargo-extra-hoein', '충북 보은군', '충북 청주시'],
  ['cargo-extra-majeon', '충남 금산군', '충남 논산시'],
]) {
  const route = jobs.find(job => job.id === id);
  assert.equal(route.area, from);
  for (const [i, [name, , lat, lon, first]] of route.stops.entries()) {
    const area = i === 0 ? from : to;
    const matches = directory.rows.filter(row => row[0] === name && row[1] === area);
    assert.equal(matches.length, 1, name);
    assert.deepEqual(matches[0].slice(3, 6), [lat, lon, first]);
  }
}
const seen = [];
for (const job of jobs) {
  assert.match(job.id, /^cargo-extra-[a-z-]+$/);
  assert.match(job.name, /[가-힣]/);
  assert(!/[가-힣]/.test(job.en));
  assert.equal(job.source, 'SEMAS 15012894');
  assert.equal(job.stops.length, 2);
  const [pickup, delivery] = job.stops;
  assert.deepEqual(catalogue.byId.get(job.id).pickup, pickup);
  assert.deepEqual(catalogue.byId.get(job.id).delivery, delivery);
  const km = distanceKm(pickup[2], pickup[3], delivery);
  assert(km >= 1.2 && km <= 35);
  for (const stop of job.stops) {
    const [name, en, lat, lon, digit] = stop;
    assert.match(name, /[가-힣]/);
    assert.match(en, /^[A-Za-z][A-Za-z0-9 '-]* Market$/);
    assert(Number.isInteger(digit) && digit >= 1 && digit <= 5);
    assert.equal(job.region === 'jeju', lat < 33.65);
    for (const prior of seen) assert(distanceKm(lat, lon, prior) >= .24, name);
    seen.push(stop);
  }
}
for (const region of regions.keys()) {
  const group = await extraRoutes('delivery', { region, now });
  assert(group.length);
  assert.deepEqual(group, jobs.filter(j => j.region === region));
}
for (const day of [1, 2, 3, 4, 5, 10, 26, 31]) {
  const date = Date.UTC(2027, 0, day);
  const active = await extraRoutes('delivery', { now: date, todayOnly: true });
  const selected = jobs.filter(j => j.stops[0][4] === (day % 5 || 5));
  assert(active.length > 0);
  assert.deepEqual(new Set(active.map(j => j.id)), new Set(selected.map(j => j.id)));
  assert.deepEqual(await extraRoutes('delivery', { now: date, limit: 4 }), active.slice(0, 4));
}
const sample = jobs.at(-1);
const [,,lat,lon,day] = sample.stops[0];
const when = Date.UTC(2026, 10, day);
const nearby = await extraRoutes('delivery', { lat, lon, now: when, limit: 1 });
assert.deepEqual(nearby, [sample]);
for (const done of [[sample.id], new Set([sample.id])]) {
  const context = { lat, lon, now: when, limit: 1, done };
  const next = await extraRoutes('delivery', context);
  assert.notEqual(next[0].id, sample.id);
  const restored = await extraRoutes('delivery', {
    ...context, id: sample.id, region: 'none', todayOnly: true, limit: 0,
  });
  assert.deepEqual(restored, [sample]);
}
assert.deepEqual(await extraRoutes('delivery', { region: 'seoul' }), []);
assert.deepEqual(await extraRoutes('delivery', { id: 'cargo-extra-retired' }), []);
assert.deepEqual(await extraRoutes('delivery', { limit: -1 }), []);
assert.deepEqual(await extraRoutes('delivery', { limit: 1.25 }), []);
assert.deepEqual(await extraRoutes('delivery', { now: NaN }), []);
console.log(jobs.length, 'extra deliveries,', seen.length, 'different stops, gzip bytes', gzipSync(bytes).length);
