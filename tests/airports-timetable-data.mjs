// The baked domestic flight table: shape, rebuild, size, and what it says about each airport.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { bake } from '../scripts/bake-airport-schedules.mjs';
import { SOURCE, RAW } from '../scripts/airport-schedules/source.mjs';
import { parseDomestic, weeklyByRoute } from '../scripts/airport-schedules/parse.mjs';
import { pack, problems } from '../scripts/airport-schedules/pack.mjs';
import { decode, weekly, destinations, gateFlight, clockText } from '../public/airports/timetable-core.js';
import { sites } from '../public/airports/sites.js';
import { period } from '../public/airports/service.js';

const text = readFileSync('public/data/airports/domestic-flights.json', 'utf8'), table = JSON.parse(text);
const rows = JSON.parse(readFileSync('data/transit/domestic-flights.json', 'utf8')), codes = sites.map(s => s[0]);

// Rebuild and provenance.
assert.equal(bake(), text, 'node scripts/bake-airport-schedules.mjs --check');
assert.deepEqual(problems(table, codes), []);
assert.ok(rows.source.includes(SOURCE.commit) && table.src.includes(SOURCE.commit.slice(0, 7)) && /^[0-9a-f]{40}$/.test(SOURCE.commit));
assert.equal(table.license, 'KOGL Type 1');
assert.deepEqual(table.sampled, ['2026-12-23', '2026-12-26']);
assert.ok(table.est, 'the weekday and weekend split is marked as estimated');

// The checker refuses what the game could not fly.
const broken = change => { const copy = JSON.parse(text); change(copy); return problems(copy, codes).length > 0; };
assert.ok(broken(j => { j.dep.HIN[0] = 1440; }) && broken(j => { j.dep.HIN[1] = j.airports.indexOf('HIN'); }) && broken(j => { j.dep.HIN[3] = 4; }));
assert.ok(broken(j => { j.dep.HIN[4] = 0; }), 'out of order');
assert.ok(broken(j => { j.airports.push('NRT'); }), 'not a game airport');
assert.ok(broken(j => { j.dep.HIN.pop(); }) && broken(j => { delete j.license; }));

// Small enough to fetch at the airport: one file for the whole country.
assert.ok(text.length < 12000 && gzipSync(text).length < 4500, `${text.length} bytes, ${gzipSync(text).length} gzip`);
assert.ok(!/[가-힣]/.test(text) && !/"[A-Z0-9]{2}\d{2,4}"/.test(text), 'no airline names or designators reach the game');

// The parser on a made-up upstream file.
const upstream = { builtAt: '2026-01-02', sources: { domestic: { id: 'tago-domestic-air', sampleDates: { wd: '20260107', we: '20260110' } } },
  flightFields: ['no', 'airline', 'from', 'to', 'dep', 'arr', 'days', 'validFrom', 'validTo', 'terminal', 'scope'],
  flights: [['AB12', 'x', 'GMP', 'CJU', '09:05', '10:15', 'DAILY', '', '', '', 'domestic'], ['AB3F', 'x', 'CJU', 'GMP', '23:59', '01:00', 'WE', '', '', '', 'domestic'],
    ['AB9', 'x', 'GMP', 'CJU', '06:00', '07:10', 'WD', '', '', '', 'domestic'], ['ZZ1', 'x', 'ICN', 'NRT', '', '', '135', '', '', '', 'international']] };
const parsed = parseDomestic(upstream, 'tago-domestic-air');
assert.deepEqual(parsed, { release: '2026-01-02', sampled: ['2026-01-07', '2026-01-10'], flights: [['AB3F', 'CJU', 'GMP', 1439, 60, 2], ['AB9', 'GMP', 'CJU', 360, 430, 1], ['AB12', 'GMP', 'CJU', 545, 615, 3]] });
assert.deepEqual([...weeklyByRoute(parsed.flights)], [['CJU-GMP', 2], ['GMP-CJU', 12]]);
assert.deepEqual(pack({ ...parsed, license: 'KOGL Type 1' }, SOURCE.commit).dep, { CJU: [1439, 1, 3, 2], GMP: [360, 0, 9, 1, 545, 0, 12, 3] });
assert.throws(() => parseDomestic({ ...upstream, flights: [['AB12', 'x', 'GMP', 'CJU', '24:00', '10:15', 'DAILY', '', '', '', 'domestic']] }, 'tago-domestic-air'), /time/);
assert.throws(() => parseDomestic({ ...upstream, flights: [['AB12', 'x', 'GMP', 'CJU', '09:00', '10:15', '135', '', '', '', 'domestic']] }, 'tago-domestic-air'), /days/);
assert.throws(() => parseDomestic(upstream, 'another-source'), /no longer/);

// What the table says, read from upstream at the pinned commit (routes[].weeklyCount for the weekly figures).
const tt = decode(table), served = [...tt.by.keys()].sort();
assert.equal(rows.flights.length, 574);
assert.deepEqual(served, ['CJJ', 'CJU', 'GMP', 'HIN', 'ICN', 'KPO', 'KUV', 'KWJ', 'PUS', 'RSU', 'TAE', 'USN', 'YNY'], 'airports with departures');
assert.ok(!tt.by.has('MWX') && !tt.by.has('WJU'), 'Muan and Wonju have no departure in the sample');
const routes = { HIN: { GMP: 42 }, KUV: { CJU: 14 }, KPO: { CJU: 14 }, YNY: { CJU: 14 }, USN: { CJU: 21, GMP: 21 }, RSU: { CJU: 35, GMP: 35 },
  KWJ: { CJU: 145, GMP: 21 }, TAE: { CJU: 119, ICN: 7 }, CJJ: { CJU: 234 }, PUS: { CJU: 199, GMP: 123, ICN: 21 } };
for (const [from, to] of Object.entries(routes)) assert.deepEqual(Object.fromEntries(destinations(tt, from).map(d => [d, weekly(tt, from, d)])), to, from);
assert.equal(weekly(tt, 'CJU', 'GMP'), 826); assert.equal(weekly(tt, 'GMP', 'CJU'), 802); assert.equal(weekly(tt, 'CJU', 'WJU'), 7);
assert.equal(destinations(tt, 'CJU').length, 12, 'Jeju reaches every other served airport but Incheon');
assert.deepEqual(tt.by.get('HIN')[0].map(f => clockText(f.min)), ['09:30', '11:05', '12:55', '16:20', '17:55', '19:45'], 'Sacheon to Gimpo');
const times = Object.values(table.dep).flatMap(a => a.filter((_, i) => i % 4 === 0));
assert.deepEqual([Math.min(...times), Math.max(...times)].map(clockText), ['06:00', '22:00'], 'no departures at night');
assert.deepEqual([...weeklyByRoute(rows.flights)].filter(([k]) => k.startsWith('GMP-')).sort(), [['GMP-CJU', 802], ['GMP-HIN', 42], ['GMP-KWJ', 28], ['GMP-PUS', 128], ['GMP-RSU', 35], ['GMP-USN', 14]]);

// With the git-ignored upstream copy at hand (scripts/fetch-airport-schedules.mjs), compare every route.
if (existsSync(RAW)) {
  const up = JSON.parse(readFileSync(RAW, 'utf8')), domestic = up.routes.filter(r => r.scope === 'domestic');
  assert.deepEqual(parseDomestic(up, SOURCE.dataset).flights, rows.flights);
  assert.equal(domestic.length, 36);
  for (const r of domestic) assert.equal(weekly(tt, r.from, r.to), r.weeklyCount, r.from + '-' + r.to);
}

// Every real flight gets a gate cycle on its own day, at every terminal count the game has.
for (const [code, lists] of tt.by) for (const terminals of [1, 2]) for (const [day, list] of [['2026-12-23', lists[0]], ['2026-12-26', lists[1]]]) {
  const seen = new Set(), midnight = Date.parse(day + 'T00:00:00+09:00') / 1000;
  for (let s = midnight; s < midnight + 86400; s += period) for (let t = 0; t < terminals; t++) { const f = gateFlight(tt, code, s + t * 60, period, t, terminals); seen.add(f.min + '/' + f.no + f.to); }
  assert.deepEqual(list.filter(f => !seen.has(f.min + '/' + f.no + f.to)), [], `${code} ${day} with ${terminals} terminals`);
}
console.log(`[PASS] airport flight table: ${rows.flights.length} flights from ${served.length} airports, ${text.length} bytes (${gzipSync(text).length} gzip)`);
