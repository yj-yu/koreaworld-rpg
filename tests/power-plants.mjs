// Real power plants, the data side: the kept source lines, the baked table and where each plant was placed.
// scripts/fetch-power-plants.mjs, scripts/bake-power-plants.mjs, scripts/lib/power-plants-csv.mjs,
// scripts/lib/power-plants-province.mjs, scripts/lib/power-plants-schema.mjs, data/energy/power-plants-wri.csv,
// public/data/energy/power-plants.json
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { SOURCE, sourceUrl, parseCsv, extractCountry, readPlants } from '../scripts/lib/power-plants-csv.mjs';
import { SIDO, createAssigner, nearestUnit, sidoOfUnit } from '../scripts/lib/power-plants-province.mjs';
import { KEPT_FUELS, LEFT_OUT, inKorea, sourceProblems, bakedProblems } from '../scripts/lib/power-plants-schema.mjs';
import { sggOf } from '../public/lib/age-fare.js';

const csv = fs.readFileSync('data/energy/power-plants-wri.csv', 'utf8'), bakedText = fs.readFileSync('public/data/energy/power-plants.json', 'utf8');
const doc = JSON.parse(bakedText), units = JSON.parse(fs.readFileSync('public/data/gov/korea-gov.json', 'utf8')).units;
const col = Object.fromEntries(doc.cols.map((c, i) => [c, i])), row = name => doc.plants.find(r => r[col.name] === name);
const where = r => `${doc.sido[r[col.sido]]} ${doc.sgg[r[col.sgg]]}`;

// 1. The CSV reader: quotes, doubled quotes, line breaks inside a field, empty cells
assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\n1,\n'), [['a', 'b'], ['x, y', 'say "hi"'], ['1', '']]);
assert.deepEqual(parseCsv('a\n"two\nlines"'), [['a'], ['two\nlines']]);
assert.throws(() => parseCsv('a\n"open'), /quoted/);
assert.equal(extractCountry('country,name\nKOR,"A\nB"\nJPN,C\nKORX,D\nKOR,E\n', 'KOR'), 'country,name\nKOR,"A\nB"\nKOR,E\n');
assert.throws(() => readPlants('country,name\nKOR,x\n'), /column/);

// 2. The source is pinned: a full commit, a checksum and the licence upstream names
assert.match(SOURCE.commit, /^[0-9a-f]{40}$/);
assert.match(SOURCE.sha256, /^[0-9a-f]{64}$/);
assert.ok(sourceUrl().startsWith('https://raw.githubusercontent.com/wri/global-power-plant-database/' + SOURCE.commit + '/'));
assert.equal(SOURCE.license, 'CC BY 4.0');
assert.equal(SOURCE.release, '1.3.0');

// 3. The kept lines: the header, 132 plants of South Korea and nothing else, every one sound
const lines = csv.trimEnd().split('\n');
assert.ok(lines[0].startsWith('country,country_long,name,gppd_idnr,capacity_mw,latitude,longitude,primary_fuel,'));
assert.ok(lines.slice(1).every(l => l.startsWith('KOR,South Korea,')), 'only KOR lines are kept');
const source = readPlants(csv);
assert.equal(source.length, 132);
assert.equal(new Set(source.map(p => p.id)).size, 132);
for (const p of source) assert.deepEqual(sourceProblems(p), [], p.name);
assert.deepEqual(sourceProblems({ id: 'x', name: '', fuel: 'Peat', mw: 0, lat: 35.7, lon: 139.7, year: 2030, gwh2017: -1 }).length, 7);
assert.ok(inKorea(33.5, 126.5) && inKorea(37.24, 131.87) && !inKorea(34.2, 129.3) && !inKorea(39.0, 125.7));

// 4. Totals by fuel against the source, counted here from the raw lines without the reader (no kept line has a quoted field)
assert.ok(!csv.includes('"'));
const raw = lines.slice(1).map(l => l.split(',')), count = {}, mw = {};
for (const f of raw) { count[f[7]] = (count[f[7]] || 0) + 1; mw[f[7]] = (mw[f[7]] || 0) + Number(f[4]); }
assert.deepEqual([count.Coal, count.Gas, count.Hydro, count.Nuclear, count.Oil, count.Solar, count.Wind], [18, 33, 36, 6, 3, 17, 12]);
const baked = {}, bakedCount = {};
for (const r of doc.plants) { const f = doc.fuels[r[col.fuel]]; baked[f] = (baked[f] || 0) + r[col.mw]; bakedCount[f] = (bakedCount[f] || 0) + 1; }
for (const f of KEPT_FUELS) { assert.equal(bakedCount[f], count[f], f + ' plants'); assert.ok(Math.abs(baked[f] - mw[f]) < 1e-6, f + ' MW'); }
for (const f of LEFT_OUT) { assert.equal(baked[f], undefined); assert.equal(doc.leftOut[f], count[f]); }
assert.equal(doc.plants.length, 103);
assert.ok(Math.abs(baked.Nuclear - 23076) < 1e-6 && Math.abs(baked.Coal - 33133) < 1e-6 && Math.abs(baked.Gas - 31552.9) < 1e-6);
// each baked row is its source row: same size, same place, same name
const byId = new Map(source.map(p => [p.id, p]));
for (const r of doc.plants) {
  const p = byId.get(r[col.id]);
  assert.deepEqual([r[col.name], r[col.mw], r[col.lat], r[col.lon], r[col.year]], [p.name, p.mw, p.lat, p.lon, p.year ?? 0]);
  assert.equal(r[col.gwh2017], p.gwh2017 == null ? null : Math.round(p.gwh2017));
}

// 5. Schema of the baked file, with source, licence, vintage and the estimate flag; a broken copy is caught
assert.deepEqual(bakedProblems(doc), []);
assert.equal(doc.vintage, 2021);
assert.equal(doc.est, true);
assert.ok(doc.url.includes(SOURCE.commit));
const broken = structuredClone(doc); broken.plants[0][col.sido] = 17; broken.plants[1][col.mw] = 0; delete broken.est; broken.license = 'unknown';
assert.equal(bakedProblems(broken).length, 4);
assert.deepEqual(bakedProblems({ schema: 'other' }), ['schema']);

// 6. Provinces. The rule itself, on made-up points:
assert.deepEqual(doc.sido, [...SIDO]);
assert.equal(sidoOfUnit({ short: '전남광주', type: '구', name: '광산구' }), SIDO.indexOf('광주'));
assert.equal(sidoOfUnit({ short: '전남광주', type: '군', name: '영광군' }), SIDO.indexOf('전남'));
assert.throws(() => sidoOfUnit({ short: '만주', name: 'x' }), /unknown province/);
const assign = createAssigner(JSON.parse(fs.readFileSync('public/data/kr-dong-points.json', 'utf8')), units);
assert.deepEqual(assign({ lat: 35.1796, lon: 129.0756 }), { sido: 1, sgg: '연제구', by: 'dong' }); // Busan City Hall
const sea = assign({ lat: 36.0, lon: 130.0 }); // open sea east of Pohang: no dong point within reach, the county centre decides
assert.equal(sea.by, 'nearest');
assert.equal(sea.sgg, nearestUnit(units, 36.0, 130.0).name);
// the fallback is the game's own sigungu rule
for (const [la, lo] of [[38.0163, 128.5467], [36.5678, 128.8761], [34.3, 126.5]]) assert.equal(nearestUnit(units, la, lo).name, sggOf(units, la, lo));
assert.throws(() => createAssigner({ sido: ['부산'], names: [], p: '' }, units), /another order/);
// and the plants a visitor would look for, against where they are known to stand
for (const [name, place] of [['Hanbit', '전남 영광군'], ['Hanul', '경북 울진군'], ['Kori', '부산 기장군'], ['Wolsong', '경북 경주시'], ['Yeongheung', '인천 옹진군'],
  ['Taean', '충남 태안군'], ['Dangjin', '충남 당진시'], ['Boryeong (poryang)', '충남 보령시'], ['Hadong', '경남 하동군'], ['Samcheok Green power station', '강원 삼척시'], ['Chungju', '충북 충주시'], ['Jeju', '제주 제주시']])
  assert.equal(where(row(name)), place, name);
assert.equal(doc.sido[row('Samcheonpo')[col.sido]], '경남');
assert.ok(doc.plants.filter(r => r[col.by] === 1).length <= 5, 'few plants need the county-centre fallback');
assert.ok(!doc.plants.some(r => r[col.sido] === 0), 'the source has no plant in Seoul');

// 7. Reproducible bakes and a small download
assert.match(execFileSync('node', ['scripts/bake-power-plants.mjs', '--check'], { encoding: 'utf8' }), /^\[OK\] 103 plants/);
assert.match(execFileSync('node', ['scripts/fetch-power-plants.mjs', '--check'], { encoding: 'utf8' }), /\[OK\] 132 KOR lines|skipped/);
assert.ok(Buffer.byteLength(bakedText) < 12 * 1024, `power-plants.json is ${Buffer.byteLength(bakedText)} bytes`);
assert.ok(!/[\u2014\u2013\u00b7]/.test(csv + bakedText));

console.log(`[PASS] power-plants: ${source.length} source lines, ${doc.plants.length} baked plants, ${Math.round(Object.values(baked).reduce((a, b) => a + b, 0))} MW, ${Buffer.byteLength(bakedText)} bytes`);
