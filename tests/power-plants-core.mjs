// Real power plants, the game side: capacity and mix by province, the merit-order dispatch, the search rows and their English,
// the lazy loader and the hook into the national grid model.
// public/energy/plants-core.js, public/energy/plants.js, research/seoulsim/plant-fleet.mjs, public/data/energy/power-plants.json
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { SCHEMA, FUELS, MERIT_ORDER, plantsOf, mixOf, capacityBySido, nationalByFuel, dispatch, placeRows } from '../public/energy/plants-core.js';
import { loadPlants, releasePlants, plantSearchRows } from '../public/energy/plants.js';
import { loadPlantFleet, summarizePlantFleet } from '../research/seoulsim/plant-fleet.mjs';
import { loadClimateEnergyData, initClimateEnergyState, stepClimateEnergyWeek, summarizeClimateEnergy, serializeClimateEnergyState } from '../research/seoulsim/climate-energy-live.mjs';

const text = fs.readFileSync('public/data/energy/power-plants.json', 'utf8'), doc = JSON.parse(text);
const near = (a, b, tol = 0.11) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

// A small made-up fleet for the logic: two provinces, three fuels
const toy = {
  schema: SCHEMA, vintage: 2021, asOf: { ko: '2021년 자료', en: '2021 data' }, sido: ['가', '나'], fuels: ['Nuclear', 'Coal', 'Gas'], sgg: ['갑시', '을군'],
  cols: ['id', 'name', 'fuel', 'mw', 'lat', 'lon', 'sido', 'sgg', 'by', 'year', 'gwh2017'],
  plants: [['A', 'Alpha', 0, 1000, 36, 127, 0, 0, 0, 1990, 7000], ['B', 'Beta', 1, 600, 36, 128, 0, 0, 0, 0, null], ['C', 'Gamma', 1, 400, 35, 128, 1, 1, 1, 2005, 2000], ['D', 'Delta power station', 2, 500, 35, 129, 1, 1, 0, 2015, 5.4]],
};

// 1. Reading rows
const P = plantsOf(toy);
assert.deepEqual(P[1], { id: 'B', name: 'Beta', fuel: 'Coal', mw: 600, lat: 36, lon: 128, sido: 0, sgg: '갑시', by: 'dong', year: null, gwh2017: null });
assert.equal(P[2].by, 'nearest');
assert.throws(() => plantsOf({ schema: 'koop.power-plants.v0', plants: [] }), /not a/);
assert.throws(() => plantsOf(null), /not a/);

// 2. Mix and capacity by province
assert.deepEqual(mixOf({ Coal: 600, Nuclear: 1000, Gas: 0 }), [{ fuel: 'Nuclear', mw: 1000, pct: 62.5 }, { fuel: 'Coal', mw: 600, pct: 37.5 }]);
assert.deepEqual(mixOf({}), []);
const toyBy = capacityBySido(toy);
assert.deepEqual(toyBy.map(s => [s.sido, s.plants, s.mw, s.top, s.gwh2017]), [['가', 2, 1600, 'Nuclear', 7000], ['나', 2, 900, 'Gas', 2005]]);
assert.deepEqual(nationalByFuel(toy), { Nuclear: 1000, Coal: 1000, Gas: 500 });

// 3. Dispatch: merit order, pro rata inside the marginal fuel, shortage, availability, odd loads
let d = dispatch(toy, 1500);
assert.deepEqual([d.byFuel, d.marginal, d.servedMw, d.unservedMw], [{ Nuclear: 1000, Coal: 500 }, 'Coal', 1500, 0]);
assert.deepEqual(d.bySido, [1300, 200]); // coal runs at half: 300 of Beta in 가, 200 of Gamma in 나
assert.equal(d.estimated, true);
d = dispatch(toy, 3000);
assert.deepEqual([d.servedMw, d.unservedMw, d.marginal, d.bySido], [2500, 500, 'Gas', [1600, 900]]);
d = dispatch(toy, 1500, { availability: { Nuclear: 0.5, Coal: 2, Gas: -1 } });
assert.deepEqual([d.byFuel, d.unservedMw], [{ Nuclear: 500, Coal: 1000 }, 0]);
d = dispatch(toy, 800, { order: ['Gas', 'Coal'] }); // a fuel missing from the order runs after the listed ones
assert.deepEqual([d.byFuel, d.marginal], [{ Gas: 500, Coal: 300 }, 'Coal']);
for (const load of [0, -5, NaN, undefined, Infinity]) { d = dispatch(toy, load); assert.deepEqual([d.servedMw, d.unservedMw, d.marginal, d.bySido], [0, 0, null, [0, 0]]); }
assert.ok(MERIT_ORDER.indexOf('Nuclear') < MERIT_ORDER.indexOf('Coal') && MERIT_ORDER.indexOf('Coal') < MERIT_ORDER.indexOf('Gas'));
assert.deepEqual([...MERIT_ORDER].sort(), Object.keys(FUELS).sort());

// 4. The real table: provinces a visitor to the regions would expect, and sums that close
const by = capacityBySido(doc), of = name => by.find(s => s.sido === name), nat = nationalByFuel(doc);
assert.equal(by.length, 17);
near(by.reduce((s, p) => s + p.mw, 0), Object.values(nat).reduce((a, b) => a + b, 0), 1);
assert.equal(by.reduce((s, p) => s + p.plants, 0), doc.plants.length);
assert.equal(of('서울').plants, 0);
assert.equal(of('충남').top, 'Coal'); near(of('충남').byFuel.Coal, 14400); // Taean, Dangjin, Boryeong, Shin Boryeong, Seocheon
assert.equal(of('경북').top, 'Nuclear'); near(of('경북').byFuel.Nuclear, 10699); // Hanul, Wolsong, Shin-Wolsong
assert.equal(of('전남').byFuel.Nuclear, 5900); // Hanbit
assert.equal(of('부산').byFuel.Nuclear, 6477); // Kori, Shin-Kori
assert.equal(of('인천').byFuel.Coal, 5080); // Yeongheung
assert.equal(of('경남').top, 'Coal');
assert.equal(of('강원').top, 'Coal');
assert.equal(of('경기').top, 'Gas');
const full = dispatch(doc, 60000);
near(full.bySido.reduce((a, b) => a + b, 0), 60000, 1);
near(Object.values(full.byFuel).reduce((a, b) => a + b, 0), 60000, 1);
assert.equal(full.marginal, 'Gas');
assert.equal(full.bySido[0], 0);
near(dispatch(doc, 1e9).servedMw, Object.values(nat).reduce((a, b) => a + b, 0), 1);

// 5. Search rows: the upstream name, a detail without loose commas, and English that leaves no Korean outside brackets
const rows = placeRows(doc);
assert.equal(rows.length, doc.plants.length);
assert.deepEqual(rows[0], { name: 'Hanbit Power Plant', detail: '원자력 발전소, 5900 MW, 2021년 자료, 전남 영광군', kind: 'l', lat: 35.4105, lon: 126.4175 });
assert.equal(placeRows(toy)[3].name, 'Delta power station');
for (const r of rows) { assert.ok(!/[가-힣]/.test(r.name), r.name); assert.equal(r.detail.split(', ').length, 4, r.detail); }
const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')), win = { __i18nStrict: false };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: async () => ({ ok: true, json: async () => dict }) });
vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
await win.__i18n.enable();
const english = s => s.split(/\s*,\s*/).map(p => win.__i18n.name(p, 'place')).join(', '); // as enN of public/app-ext/search.js
for (const r of rows) { const e = english(r.detail); assert.ok(!/[가-힣]/.test(e.replace(/\([^()]*\)/g, '')), e); }
assert.equal(english(rows[0].detail), 'Nuclear power plant, 5900 MW, 2021 data, Yeonggwang, Jeonnam');
for (const ko of Object.values(FUELS)) assert.ok(dict[ko], ko + ' is in en.json');
assert.equal(dict[doc.asOf.ko], doc.asOf.en);

// 6. The loader: one fetch however often it is asked, again after a failure or a release, rows in the search's shape
const realFetch = globalThis.fetch; let calls = 0, fail = true;
globalThis.fetch = async url => { calls++; assert.ok(String(url).endsWith('/public/data/energy/power-plants.json')); return fail ? { ok: false, status: 503 } : { ok: true, json: async () => JSON.parse(text) }; };
await assert.rejects(loadPlants(), /503/);
fail = false;
const [a, b] = await Promise.all([loadPlants(), loadPlants()]);
assert.equal(a, b); assert.equal(calls, 2);
const found = await plantSearchRows((lat, lon) => [lon * 10, -lat * 10]);
assert.equal(calls, 2);
assert.deepEqual([...found[0]], ['Hanbit Power Plant', rows[0].detail, 'l', 1264.175, -354.105]);
assert.equal(found[0].en, 'hanbitpowerplant');
releasePlants(); await loadPlants(); assert.equal(calls, 3);
globalThis.fetch = realFetch;

// 7. The grid model: reads the fleet, reports it as an estimate, and its own numbers do not move
const fleet = loadPlantFleet('.');
near(fleet.capacityMw, 98911.08, 0.01);
assert.equal(loadPlantFleet('/nonexistent'), null);
assert.equal(summarizePlantFleet(null, { peakLoadGw: 80 }), null);
assert.equal(summarizePlantFleet(fleet, { peakLoadGw: NaN }), null);
const data = loadClimateEnergyData(), state = initClimateEnergyState(data), sum = summarizeClimateEnergy(state), pf = sum.plantFleet;
assert.equal(pf.estimated, true); assert.equal(pf.measured, false); assert.equal(pf.vintage, 2021); assert.equal(pf.license, 'CC BY 4.0');
assert.equal(pf.sido.length, 17);
assert.deepEqual(pf.sido.map(s => s.name), sum.sido.map(s => s.name));
near(pf.residualLoadGw, sum.grid.peakLoadGw * (1 - sum.grid.renewableSharePct / 100), 0.002);
near(Object.values(pf.dispatchByFuelGw).reduce((x, y) => x + y, 0) + pf.unservedGw, pf.residualLoadGw, 0.01);
near(pf.sido.reduce((s, p) => s + p.dispatchMw, 0) / 1000 + pf.unservedGw, pf.residualLoadGw, 0.01);
assert.equal(pf.sido.find(s => s.name === '충남').topFuel, 'Coal');
const bare = { ...data, plantFleet: null }, without = summarizeClimateEnergy(initClimateEnergyState(bare));
assert.equal(without.plantFleet, null);
assert.deepEqual(without.grid, sum.grid); assert.deepEqual(without.sido, sum.sido); assert.deepEqual(without.seoul, sum.seoul);
stepClimateEnergyWeek(state, {});
assert.ok(!JSON.stringify(serializeClimateEnergyState(state)).includes('Hanbit'), 'the checkpoint does not carry the plant table');
assert.ok(summarizeClimateEnergy(state).plantFleet.residualLoadGw > 0);

console.log(`[PASS] power-plants-core: ${rows.length} places, ${by.filter(s => s.plants).length} provinces with plants, marginal fuel at the model's first peak ${pf.marginalFuel}`);
