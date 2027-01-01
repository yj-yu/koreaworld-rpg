// Exercise the browser modules in Chromium, independent of the PC adapter.
// Only these local resources exist in this test. No server or live game needed.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { runtimeFiles } from './runtime-index.mjs';
import { captureLife, stageLife, ACTIVE, RESUME, QUEST } from './life-state.mjs';
import { swap } from '../../public/god/body.js';
import { recentSpend, monthSpend } from '../../public/lib/spend-log.js';
import { paidIv } from '../../public/npc/life-pay.js';
import { throwStone } from './stone.mjs';
import { snapshot, importJourney, exportJourney, simulateDay } from './bridge.mjs';

const sample = JSON.parse(readFileSync(new URL('beon.json', import.meta.url)));
// After hundreds of weeks, log, exp and cos in different JS engines can
// differ in the last digits. Keep week, wage and whole won exact. Only
// these long projections allow floating point drift in estimated indicators.
function checkProjection(web, pc) {
  assert.deepEqual(Object.keys(web).sort(), Object.keys(pc).sort());
  for (const key of Object.keys(pc)) {
    const a = web[key], b = pc[key];
    assert.ok(Number.isFinite(a) && Number.isFinite(b), key);
    if (key === 'week' || key === 'minWage') assert.equal(a, b, key);
    else assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), key + ' diverged at week ' + pc.week);
  }
  assert.equal(Math.round(web.meanWageMonth), Math.round(pc.meanWageMonth));
}

// Data the checks may read. Scripts are not listed: a module that gains an import used to break this check (recovery.js, 2026-12-24).
const files = new Set(['/data/city-interact.json', '/data/citizens/capacity.bin', '/data/economy/base.json',
  '/data/economy/national.json', '/data/economy/chunks.bin']);
const script = name => /^\/[\w/-]+\.js$/.test(name) && existsSync(new URL('../../public' + name, import.meta.url));
const origin = 'https://ko-op.test';
const rules = new Set(runtimeFiles().filter(f=>/\.m?js$/.test(f)).map(f=>'/'+f));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage({ timezoneId: 'America/Los_Angeles' });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (rules.has(url.pathname))
      return route.fulfill({ path: fileURLToPath(new URL('../..' + url.pathname, import.meta.url)), contentType: 'text/javascript' });
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<title>KO-OP</title>' });
    if (!files.has(url.pathname) && !script(url.pathname)) {
      console.warn('Not served:', url.pathname);
      return route.abort();
    }
    return route.fulfill({ path: fileURLToPath(new URL('../../public' + url.pathname, import.meta.url)) });
  });
  await page.goto(origin);
  const { origin: geo } = JSON.parse(readFileSync(new URL('../../public/chunks/manifest.json', import.meta.url)));
  const area = { anchor: [5000, 0, -8000], origin: geo };
  const mixed = [
    { week: 0, patch: { vat: .115, autoRate: true, rentCapPct: 2, commRentCapPct: 1 } },
    { week: 1, patch: { minWage: 12000, rentCapPct: null, commRentCapPct: null } },
    { week: 2, patch: { autoRate: false, baseRate: 4.25 } },
  ];
  const hoursTo1230 = date => (Date.parse(date + 'T12:30:00+09:00') - sample.utcMs) / 3600000;
  for (const [hours, timeline, checkEconomy = assert.deepEqual] of [
    [-6, []], [-4, []], [0, []], [6, []], [240, []],
    [0, [{ week: 1, patch: { minWage: 12000 } }]], [240, mixed],
    [hoursTo1230('2033-09-08'), [], checkProjection], [hoursTo1230('2046-02-06'), structuredClone(mixed), checkProjection],
  ]) {
    const input = { ...sample, utcMs: sample.utcMs + hours * 3600000, timeline };
    const pc = snapshot(input);
    await page.clock.setFixedTime(new Date(input.utcMs));
    const web = await page.evaluate(async ({ utcMs, tile, timeline }) => {
      const pop = await import('/npc/citizen-sim.js'), { createEconomy } = await import('/economy/economy.js');
      const cal = await import('/lib/kr-holidays.js');
      const cap = pop.decodeCapacity(await (await fetch('/data/citizens/capacity.bin')).arrayBuffer());
      const { y, m, d, key } = cal.kstDate(utcMs);
      const day = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5;
      const hour = (utcMs / 3600000 + 9) % 24;
      pop.setTerm((day, uni) => cal.isSchoolBreak(cal.dayOfYearMs(day, y), uni));
      const people = pop.createPopulation(cap, { count: 60000, seed: 2026 });
      const chunks = [];
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const q = people.idx.get((tile[0] + dx) + ',' + (tile[1] + dz));
        if (q !== undefined) chunks.push(q);
      }
      const local = pop.queryLocal(people, chunks, day, cal.isRestDay(utcMs), hour, { sampleMax: 4096 });
      const citizens = local.sample.map(c => ({
        id: 'sample:2026:' + c.i, tile: [cap.tx[c.chunk], cap.tz[c.chunk]], progress: c.frac,
        activity: Object.keys(pop.ACT).find(k => pop.ACT[k] === c.act), role: c.role,
      })).sort((a, b) => a.id.localeCompare(b.id));
      // Exercise the same persisted policy and calendar as the in-game phone.
      localStorage.setItem('seoulworld-rpg.econ.v1', JSON.stringify({ tl: timeline, toast: 0 }));
      const app = await createEconomy({ G: {} });
      try {
        const { hist, ...economy } = (await app.korea()).now();
        return { kst: { date: key, hour }, economy, citizens };
      } finally {
        app.dispose();
      }
    }, input);
    const { economy, ...local } = web;
    assert.deepEqual(local, { kst: pc.kst, citizens: pc.citizens });
    checkEconomy(economy, pc.economy);
    if (timeline === mixed) {
      const baseline = structuredClone(input);
      baseline.timeline[1].patch.minWage = 11000;
      const day = simulateDay(baseline, area, 0, 12000);
      assert.equal(day.samples[25].economy.minWage, 11000);
      assert.deepEqual(day.alternativeEconomy, web.economy);
      assert.deepEqual(day.samples[25].citizens, web.citizens);
    }
    console.log('[PASS]', web.kst.date, web.kst.hour, 'KST, citizens', web.citizens.length, 'minimum wage', web.economy.minWage);
  }
  for (const offset of [0, 182]) {
    const { samples, sun } = simulateDay(sample, area, offset);
    const web = await page.evaluate(async ({ times, lat, lon }) => {
      const sky = await import('/src/sun-pos.js');
      return times.map(t => ({
        sun: sky.sunPosition(t, lat, lon), moon: sky.moonPosition(t, lat, lon), phase: sky.moonFraction(t),
      }));
    }, { times: samples.map(s => s.utcMs), lat: sun.lat, lon: sun.lon });
    for (const [i, sample] of web.entries()) {
      for (const item of ['sun', 'moon']) for (const angle of ['az', 'alt'])
        assert.ok(Math.abs(sun.track[i][item][angle] - sample[item][angle]) < 1e-7, 'sky direction');
      assert.ok(Math.abs(sun.track[i].phase - sample.phase) < 1e-8, 'lunar illumination');
    }
  }
  console.log('[PASS] Sun, moon and phase across 96 KST instants in two seasons');
  const shore = { place: 'seoul', origin: [318, 30, 410], direction: [0, 0, -1], spacing: 1, surface: Array(55).fill(30) };
  const inputs = [[0, 0, 0, 0, 0], [600, 999999, 5, 6, 0], [600, 999999, 12, 6, 1],
    [1199, 409812, 11, 6, 0], [2390, 250000, 2, 3, 0], [6000, 77915, 4, 31, 1]];
  const observed = await page.evaluate(async inputs => {
    const { createSkips } = await import('/journey/skip-core.js');
    return inputs.map(([elapsed, roll, best, throws, rough]) => {
      const saved = { skips: { best: { seoul: best }, throws } };
      const rule = createSkips(saved, () => roll / 1000000);
      rule.press('seoul', 0);
      return { ...rule.press('seoul', elapsed, rough), throws: rule.throws };
    });
  }, inputs);
  for (const [i, input] of inputs.entries()) {
    const { points, gravity, ...result } = throwStone(shore, ...input);
    assert.deepEqual(result, observed[i]);
    assert.equal(points.length, result.n + 2);
    assert.equal(gravity, 9.81);
  }
  console.log('[PASS] Chromium and PC,', inputs.length, 'stone throws including rough water and records');
  const journey = {
    cities: { seoul: sample.utcMs },
    tour: {
      active: { id: '대구', order: ['칠성시장', '서문시장', '두류공원'], got: [2, 0] },
      done: {},
    },
    trips: { n: 2, km: 85.3, at: [120, -300, '대구'] },
    skips: { best: { 대구: 7 }, throws: 11 },
    railKm: { km: 321.4, n: 2 },
    fish: { casts: 4, log: { 붕어: { n: 2, best: 28, first: sample.utcMs, city: '대구' } } },
  };
  const code = await page.evaluate(async data => {
    const { encode } = await import('/journey/save-code.js');
    return encode(data);
  }, journey);
  const record = await importJourney(code);
  assert.deepEqual(record.journey, journey);
  record.journey.spots = { ui: sample.utcMs };
  const back = await page.evaluate(async code => (await import('/journey/save-code.js')).decode(code), await exportJourney(record));
  assert.deepEqual(back.data, record.journey);
  assert.deepEqual(back.dropped, []);
  console.log('[PASS] Chromium to PC to Chromium journey stamps');
  // A standalone origin with synthetic people, no game cookies or account.
  const fixture = { uuid: 'preview-a', displayName: 'A', age: 36, occupation: '사무직', district: '강북구' };
  const first = await page.evaluate(async ({ fixture, now }) => {
    const { ACTIVE, RESUME, PHONE, QUEST, sampleStorage, captureLife } = await import('/tools/pc/life-state.mjs');
    const body = await import('/public/god/body.js');
    const { noteAdvance } = await import('/public/npc/life-pay.js');
    const { logSpend } = await import('/public/lib/spend-log.js');
    localStorage.setItem(PHONE, JSON.stringify({ wall: 11, shots: ['browser-only'], ct: [] }));
    localStorage.setItem(QUEST, JSON.stringify({ won: 61000, xp: 700 }));
    localStorage.setItem(ACTIVE, fixture.uuid);
    body.switchTo(fixture.uuid, fixture);
    localStorage.setItem(RESUME, JSON.stringify({ u: fixture.uuid, t: now, h: 12.5, lat: 37.63410, lon: 127.03827 }));
    noteAdvance(10320, localStorage, 'work-1', [[8, 9]]);
    logSpend('☕', '시험 상점', 2500, now);
    const rows = sampleStorage(localStorage);
    return { file: await captureLife(rows), rows, value: JSON.parse(rows[QUEST]).won };
  }, { fixture, now: sample.utcMs });
  assert.deepEqual(first.file, await captureLife(first.rows));
  const records = await stageLife(first.file);
  const pc = {
    getItem(k) { return records[k] ?? null; },
    setItem(k, v) { records[k] = String(v); },
    removeItem(k) { delete records[k]; },
  };
  assert.equal(JSON.parse(pc.getItem(QUEST)).won, first.value);
  assert.deepEqual(paidIv('work-1', pc), [[8, 9]]);
  assert.deepEqual(recentSpend(3, pc), [[sample.utcMs, '☕', '시험 상점', 2500]]);
  assert.deepEqual(monthSpend(sample.utcMs,pc).by,{ '☕':2500 });
  assert.equal(JSON.stringify(records).includes('browser-only'), false);
  swap(pc, 'me', null, sample.utcMs + 30000);
  pc.removeItem(ACTIVE);
  pc.removeItem(RESUME);
  assert.equal(monthSpend(sample.utcMs,pc).n,0);
  const second = await captureLife(records);
  assert.equal(second.version,2);
  const returned = await page.evaluate(async ({ incoming, expected }) => {
    const { sampleStorage, stageLife } = await import('/tools/pc/life-state.mjs');
    const next = await stageLife(incoming, sampleStorage(localStorage), expected);
    // Replace only the test origin's scoped fixture for the reload check.
    for (const k of Object.keys(sampleStorage(localStorage))) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(next)) localStorage.setItem(k, v);
    return next;
  }, { incoming: second, expected: first.file.revision });
  assert.equal((await captureLife(returned)).revision, second.revision);
  await page.reload();
  const resumed = await page.evaluate(async () => {
    const { cur } = await import('/public/god/body.js');
    const { PHONE, QUEST, sampleStorage, captureLife } = await import('/tools/pc/life-state.mjs');
    const rows = sampleStorage(localStorage);
    return { who: cur(localStorage), wallet: JSON.parse(rows[QUEST]), shots: JSON.parse(rows[PHONE]).shots,
      file: await captureLife(rows) };
  });
  assert.deepEqual(resumed, { who: 'me', wallet: { won: 61000, xp: 700 }, shots: ['browser-only'], file: second });
  console.log('[PASS] Chromium, Node and Chromium reload agree on actor, wallet, wage, receipt and phone scope');
} finally {
  await browser.close();
}
