// 지방 공항 버스 덧자료: 저장소에 넣은 공항공사 줄, 받을 때 보는 조건, 구운 파일과 그 크기, 원본 줄과의 대조, 읽는 쪽과 받았다 놓는 차례.
// 굽기: scripts/bake-airport-bus.mjs. Listed airport bus times and fares: the reduced source, the baked files, the reader and the lazy loader.
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { AIRPORTS, PIN, SOURCE, TERMS, parseUpstream } from '../scripts/airport-bus/source.mjs';
import { verify } from '../scripts/fetch-airport-bus.mjs';
import { KAC } from '../scripts/import-airport-bus.mjs';
import { OUT, build } from '../scripts/bake-airport-bus.mjs';
import { minutes, schedule } from '../scripts/airport-bus/parse.mjs';
import { EST, TILE, coachQuote, departures, joinCoach, joinTiles } from '../public/traffic-ext/bus-net.js';
import { amend, anchorAt, decode, entryOf, fareTo, minutesToNext, shift } from '../public/traffic-ext/airport-bus-core.js';
import { createAirportBus } from '../public/traffic-ext/airport-bus.js';
import { sites } from '../public/airports/sites.js';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), text = f => fs.readFileSync(f, 'utf8');

// ---- 받을 때 보는 조건: 원본이 조건을 바꾸면 멈춘다 ----
{ const bytes = Buffer.from('{}'), real = '44136fa355b3678a'; // sha256('{}')의 앞 16자리
  const man = (o = {}) => ({ files: [{ file: 'bus/airport.json', hash: real, source: SOURCE, count: 1, ...o }], sources: [{ id: SOURCE, license: o.license ?? TERMS }] });
  const src = { sources: { [SOURCE]: { license: TERMS } } };
  assert.equal(verify(bytes, man(), src).hash, real);
  assert.throws(() => verify(bytes, man({ hash: 'b' + '0'.repeat(15) }), src), /hash/);
  assert.throws(() => verify(bytes, man({ source: 'other' }), src), /source changed/);
  assert.throws(() => verify(bytes, man({ license: 'unknown' }), src), /licence/);
  assert.throws(() => verify(bytes, man(), { sources: { [SOURCE]: { license: 'CC BY-NC' } } }), /licence/);
  assert.throws(() => parseUpstream({ v: 2, routes: [] })); assert.throws(() => parseUpstream({ v: 1, count: 1, airports: { PUS: [] }, routes: [{ id: 'a', airport: 'PUS' }] }), /row id/); }

// ---- 저장소에 넣은 줄임 파일 ----
const kac = read(KAC), rows = kac.rows, id = k => rows.find(r => r.id === k);
assert.equal(kac.meta.commit, PIN.sha); assert.ok(kac.meta.source.includes(PIN.sha) && kac.meta.license === TERMS && /^[0-9a-f]{16}$/.test(kac.meta.hash));
assert.equal(rows.length, 171); assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
for (const r of rows) {
  assert.ok(AIRPORTS.includes(r.airport) && r.id.startsWith('kr-abus-' + r.airport.toLowerCase() + '-') && r.no && r.category, r.id);
  assert.ok(!('phone' in r) && !('company' in r) && !/\d{2,3}-\d{3,4}-\d{4}/.test(JSON.stringify(r)), 'no phone numbers: ' + r.id);
  for (const k of ['cash', 'card']) assert.ok(r[k] === undefined || Number.isInteger(r[k]) && r[k] >= 0 && r[k] < 60000, r.id);
}
// 공항마다 실린 줄 수. 울산공항은 원본에 줄이 없다
assert.deepEqual(Object.fromEntries(AIRPORTS.map(a => [a, rows.filter(r => r.airport === a).length])), { CJU: 71, PUS: 16, CJJ: 26, TAE: 12, MWX: 8, YNY: 2, KWJ: 3, USN: 0, RSU: 10, KPO: 2, HIN: 12, KUV: 5, WJU: 4 });
// 읽은 꼴의 수: 규칙이 바뀌어 줄을 다르게 읽으면 여기서 보인다
{ const how = {}; for (const r of rows) { const h = schedule(r).how; how[h] = (how[h] || 0) + 1; }
  assert.deepEqual(how, { list: 20, reduced: 20, headway: 79, count: 20, single: 7, hours: 17, halted: 6, none: 2 }); }

// ---- 굽기: 다시 구워도 같은 파일, 공항마다 작은 파일 ----
const B = build(), files = fs.readdirSync(OUT).sort();
assert.deepEqual(files, [...B.files.keys()].sort());
for (const [f, s] of B.files) assert.equal(text(path.join(OUT, f)), s, f + ' is out of date: node scripts/bake-airport-bus.mjs');
const index = read(path.join(OUT, 'index.json')), bytes = f => fs.statSync(path.join(OUT, f)).size;
assert.ok(bytes('index.json') < 2000, 'index ' + bytes('index.json'));
for (const f of files) if (f !== 'index.json') assert.ok(bytes(f) < 2000, `${f} ${bytes(f)} B`);
assert.ok(files.reduce((n, f) => n + bytes(f), 0) < 6000, 'all airport bus files together');
assert.ok(/KOGL Type 1/.test(index.license) && index.commit === PIN.sha && index.estimated === true && /250/.test(index.method) && /Korea Airports Corporation/.test(index.source));
assert.deepEqual(index.a.map(a => a[0]), AIRPORTS);
assert.deepEqual(files.filter(f => f !== 'index.json').map(f => f.slice(0, -5)).sort(), index.a.filter(a => a[2] + a[3] > 0).map(a => a[0]).sort(), 'a file exactly where something was fitted');
assert.deepEqual(Object.fromEntries(index.a.filter(a => a[2] + a[3]).map(([c, , b, k, f]) => [c, [b, k, f]])), { PUS: [1, 7, 5], CJJ: [2, 0, 0], TAE: [0, 1, 1], MWX: [0, 1, 1] });

// ---- 구운 값의 꼴 ----
const day = d => d === 0 || Array.isArray(d) && d.length > 0 && d.every(Number.isFinite) && departures(d).every((t, i, D) => t >= 0 && t < 1560 && (!i || t >= D[i - 1]));
const sets = Object.fromEntries(files.filter(f => f !== 'index.json').map(f => [f.slice(0, -5), read(path.join(OUT, f))]));
for (const [code, j] of Object.entries(sets)) {
  for (const [rid, anchor, clear, wd, hol] of j.b) assert.ok(/^[a-z-]+:.+/.test(rid) && Number.isInteger(anchor) && anchor >= 0 && (clear & ~6) === 0 && wd !== 0 && day(wd) && day(hol), code + ' ' + rid);
  for (const [from, to, anchor, clear, wd, fare] of j.c) assert.ok(from && to && [from, to].includes(anchor) && (clear & ~6) === 0 && day(wd) && Number.isInteger(fare) && fare >= 0 && fare < 60000 && (wd !== 0 || fare > 0), code + ' ' + from + '>' + to);
}
// 운휴나 감회라고 적힌 줄은 어디에도 쓰이지 않았다
for (const a of B.airports) for (const e of [...a.L.entries, ...a.C.entries]) assert.ok(!['halted', 'reduced'].includes(schedule(e.row).how), e.row.id);

// ---- 원본 줄과 대조 ----
// 김해공항 307: 공항에서 05:15 ~ 23:20, 약 20분 → 55회. 게임의 추정(05:10 ~ 22:10, 53회)을 바꾼다
{ const r = id('kr-abus-pus-006'); assert.deepEqual([r.no, r.first, r.last, r.interval, r.stops[0]], ['307번(해운대구청행)', '05:15', '23:20', '약 20분', '공항']);
  assert.deepEqual(sets.PUS.b, [['busan:307-공항', 51, EST.runs | EST.hours, [minutes('05:15'), minutes('23:20'), 55], 0]]); }
// 김해공항 → 동대구: 요금 11,600원, 하루 30회. 첫차와 막차는 게임 자료(공식)가 그대로다
{ const r = rows.find(r => r.airport === 'PUS' && r.no === '동대구행'); assert.equal(r.cash, 11600); assert.match(r.interval, /일 30회/);
  assert.deepEqual(sets.PUS.c.find(c => c[1] === '동대구'), ['김해국제공항', '동대구', '김해국제공항', EST.runs, [440, 1350, 30], 11600]); }
assert.deepEqual(Object.fromEntries(sets.PUS.c.filter(c => c[5]).map(c => [c[1], c[5]])), { 대전: 18300, 동대구: 11600, 울산: 8800, 장유: 4200, 진해: 8700 });
for (const [to, no] of [['대전', '대전(구미)행'], ['울산', '울산행'], ['장유', '장유행'], ['진해', '진해행']]) assert.equal(rows.find(r => r.airport === 'PUS' && r.no === no).cash, sets.PUS.c.find(c => c[1] === to)[5], to);
// 청주공항 747: 공항에서 떠나는 29번의 시각 그대로(06:30 ... 23:20)
{ const r = id('kr-abus-cjj-001'), T = r.interval.split(',').map(t => minutes(t.trim())), b = sets.CJJ.b.find(b => b[0] === 'cheongju:CJB270011200');
  assert.equal(T.length, 29); assert.deepEqual(b[3], T); assert.deepEqual([b[1], b[2], b[4]], [0, 6, 0]); assert.deepEqual([T[0], T.at(-1)], [390, 1400]); }
// 청주공항 407: 평일 59번, 휴일 55번. 8:05는 평일에만, 8:12는 휴일에만 있다
{ const b = sets.CJJ.b.find(b => b[0] === 'cheongju:CJB270005800'); assert.equal(b[3].length, 59); assert.equal(b[4].length, 55);
  assert.ok(b[3].includes(485) && !b[4].includes(485) && b[4].includes(492) && !b[3].includes(492)); }
// 대구공항 → 구미 리무진: 공항 출발 09:50, 13:10, 16:30, 20:30, 8,000원. 목록이 첫차 칸(09:20)과 달라 첫차, 막차는 추정으로 남는다
assert.deepEqual(sets.TAE.c, [['대구공항', '구미', '대구공항', EST.runs, [590, 790, 990, 1230], 8000]]);
assert.deepEqual(sets.MWX.c, [['무안국제공항', '광주', '무안국제공항', 0, 0, 6500]]);

// ---- 읽는 쪽: 시각 옮기기와 다음 출발 ----
assert.deepEqual(shift([315, 1400, 55], 15), [300, 1385, 55]); assert.deepEqual(shift([590, 790, 990, -1], 10), [580, 780, 980, -1]); assert.deepEqual(shift([590, 790], 10), [580, 780]); assert.equal(shift(0, 10), 0);
assert.equal(minutesToNext([590, 790, 990, 1230], 600), 190); assert.equal(minutesToNext([590, 790, 990, 1230], 1230), 0);
assert.equal(minutesToNext([590, 790, 990, 1230], 1231), 590 + 1440 - 1231, 'after the last bus: the first of tomorrow');
assert.equal(minutesToNext([420, 1320, 4], 421), 299, 'a count spreads evenly between first and last'); assert.equal(minutesToNext([420, 420, 0], 100), null); assert.equal(minutesToNext(0, 100), null);
assert.equal(minutesToNext([590, 790, 990, 1230], 600 + 1440), 190);

// Yesterday's 25:00 departure is still available at 00:15.
assert.equal(minutesToNext([1380, 1500, 3], 15), 45);
assert.equal(minutesToNext([1380, 1440, 1500, -1], 60), 0);
for (const day of [[1380, 1500, 3], [1380, 1440, 1500, -1], [450, 450, 1], ...Object.values(sets).flatMap(s => s.c.map(r => r[4]).filter(Boolean))]) {
  const times = departures(day);
  for (let m = -1; m <= 1440; m++) {
    const wait = Math.min(...times.map(t => ((t - m) % 1440 + 1440) % 1440));
    assert.ok(Math.abs(minutesToNext(day, m) - wait) < 1e-9);
  }
}

// ---- 읽는 쪽: 실제 타일의 노선에 얹기 ----
const at = code => { const s = sites.find(s => s[0] === code), [x, z] = xz(s[5], s[4]); return [Math.floor(x / TILE), Math.floor(z / TILE)]; };
{ const [gx, gz] = at('PUS'), set = decode(sets.PUS), R = joinTiles([read(`public/bus/gyeongnam/t_${gx}_${gz}.json`)]), r = R.get('busan:307-공항');
  assert.ok(r && r.est === 6 && r.wd[2] === 53, 'the game still has the estimate this overlay replaces');
  const stop = r.stops.find(s => s.i === 51); assert.equal(stop.name, '국제선청사', 'the anchor is the terminal stop in the baked tile');
  const d = anchorAt(r, entryOf(set, r)), v = 11, m = Math.round(d / v / 60); assert.ok(d > 5000 && m > 5);
  assert.equal(amend(set, r, v), true); assert.equal(r.est, 0); assert.equal(r.sat, 0); assert.equal(r.sun, 0);
  const D = departures(r.wd); assert.equal(D.length, 55);
  assert.equal(D[0] + m, 315, 'the first bus passes the terminal stop at the listed 05:15'); assert.equal(D.at(-1) + m, 1400);
  // 손대지 않는 것: 자료에 없는 노선, 기준 정류장의 타일이 없는 노선
  const other = R.get('busan:1012'), was = other.wd; assert.equal(amend(set, other, 5.5), false); assert.equal(other.wd, was);
  assert.equal(amend(set, { id: 'busan:307-공항', stops: [], wd: was, est: 6 }, v), false);
  assert.equal(amend(set, { ...R.get('busan:307-공항'), wd: was }, 0), false); }
{ const ix = read('public/bus/coach/index.json'), [gx, gz] = at('PUS'), set = decode(sets.PUS);
  const R = [...joinCoach(ix, [read(`public/bus/coach/t_${gx}_${gz}.json`)]).values()], r = R.find(r => r.from === '김해국제공항' && r.to === '동대구'), back = R.find(r => r.from === '동대구' && r.to === '김해국제공항');
  assert.ok(r && (r.est & EST.runs) && r.kind === 'airport');
  assert.equal(amend(set, r, 11), true); assert.deepEqual(r.wd, [440, 1350, 30]); assert.equal(r.est & EST.runs, 0);
  if (back) assert.equal(amend(set, back, 11), false, 'the listing has no row for the way to the airport');
  // 요금: 공항이 기점인 노선의 종점까지만. 어림셈(공항버스 9,000원 + km당 90원)을 실린 값이 대신한다
  assert.equal(fareTo(set, '김해국제공항', '동대구'), 11600); assert.equal(fareTo(set, '동대구', '김해국제공항'), 0); assert.equal(fareTo(set, '김해국제공항', '구미'), 0); assert.equal(fareTo(set, '김해국제공항', '마산'), 0);
  assert.equal(coachQuote('airport', r.km, { base: fareTo(set, r.from, r.to) }).n, 11600); assert.ok(coachQuote('airport', r.km).n > 11600);
  assert.equal(coachQuote('airport', r.km, { base: 11600, age: 10 }).n, 5800); assert.equal(coachQuote('airport', r.km, { base: 0 }).n, coachQuote('airport', r.km).n); }

// ---- 받았다 놓기: 그 공항에 있을 때만, 떠나면 놓고, 늦게 온 답은 쓰지 않는다 ----
{ const asked = [], waits = [], svc = { air: null }, tick = () => new Promise(r => setTimeout(r));
  const get = (f, signal) => { asked.push(f); return new Promise(ok => waits.push(() => ok(signal.aborted ? null : read(path.join(OUT, f))))); };
  const flush = async () => { while (waits.length) { waits.shift()(); await tick(); } };
  const A = createAirportBus(() => svc, get);
  A.follow(''); assert.deepEqual(asked, [], 'nothing is fetched away from an airport');
  A.follow('PUS'); await flush(); assert.deepEqual(asked, ['index.json', 'PUS.json']); assert.equal(A.code, 'PUS'); assert.ok(svc.air);
  assert.equal(svc.air.fare('김해국제공항', '울산'), 8800); assert.equal(svc.air.next('김해국제공항', '동대구', 430), 10); assert.equal(svc.air.next('김해국제공항', '울산', 430), null, 'no listed times were fitted there');
  const air = svc.air; A.follow('PUS'); await flush(); assert.equal(asked.length, 2, 'the same airport is not fetched again');
  A.follow(''); assert.equal(svc.air, null); assert.equal(A.code, ''); assert.equal(air.fare('김해국제공항', '울산'), 0, 'a kept handle answers nothing after leaving'); assert.equal(air.amend({ id: 'busan:307-공항', stops: [] }, 11), false);
  A.follow('CJU'); await flush(); assert.deepEqual(asked.slice(2), [], 'an airport with nothing fitted costs no request once the index is known'); assert.equal(svc.air, null);
  // 받는 동안 떠나거나 다른 공항으로 가면 늦게 온 답은 버린다
  A.follow('TAE'); A.follow('MWX'); await flush(); assert.equal(A.code, 'MWX'); assert.equal(svc.air.fare('무안국제공항', '광주'), 6500); assert.equal(svc.air.fare('대구공항', '구미'), 0);
  A.follow('PUS'); A.follow(''); await flush(); assert.equal(svc.air, null); assert.equal(A.code, '');
  // An aborted visit may finish after the new airport has cached a valid index.
  for (const stale of [null, { a: [] }]) {
    let requests = 0, finish;
    const first = new Promise(resolve => { finish = resolve; });
    const trip = createAirportBus(() => svc, async file =>
      file === 'index.json' && ++requests === 1 ? first : read(path.join(OUT, file)));
    trip.follow('PUS'); trip.follow('TAE'); await tick();
    assert.equal(svc.air.fare('대구공항', '구미'), 8000);
    finish(stale); await tick();
    trip.follow('PUS'); await tick();
    assert.equal(trip.code, 'PUS');
    assert.equal(svc.air.fare('김해국제공항', '동대구'), 11600);
    assert.equal(requests, 2, 'reuse the current index');
    trip.follow('');
  }
  // A successful HTTP response can still contain a broken index. Retry on
  // the next visit without polling or trusting a partially valid list.
  for (const bad of [{}, { a: [] }, { a: [null] }, { a: [['pus', 16, 1, 7, 5]] }, { a: [['PUS', 16, '1', 7, 5]] }, { a: [...index.a, null] }]) {
    const calls = [];
    const trip = createAirportBus(() => svc, async file => {
      calls.push(file);
      return calls.length === 1 ? bad : read(path.join(OUT, file));
    });
    trip.follow('PUS'); await tick();
    trip.follow('PUS'); await tick();
    assert.deepEqual(calls, ['index.json']);
    assert.equal(svc.air, null);
    trip.follow(''); trip.follow('PUS'); await tick();
    assert.deepEqual(calls, ['index.json', 'index.json', 'PUS.json']);
    assert.equal(svc.air.fare('김해국제공항', '동대구'), 11600);
    assert.equal(svc.air.next('김해국제공항', '동대구', 430), 10);
    trip.follow('');
  }
  // A fractional count breaks the three-day trips array. A negative
  // fare would reach the ticket calculation as a credit. Neither should
  // replace the ordinary route, even if other rows in the file are valid.
  for (const damage of [
    f => { f.c[1][4][2] = 30.5; },
    f => { f.c[1][4][2] = 1e9; },
    f => { f.c[1][5] = -11600; },
    f => { f.c[1][4] = [440, 400, 600, -1]; },
    f => { f.b[0][4] = 'weekend'; },
    f => { f.b[0][2] = 7; },
    f => { f.c[1][3] = 2 ** 32; },
    f => { f.c[1][2] = '대전'; },
    f => { f.c[0][5] = 0; },
    f => { f.c.push(f.c[0]); },
  ]) {
    const bad = structuredClone(sets.PUS);
    damage(bad);
    let visits = 0;
    const trip = createAirportBus(() => svc, async file =>
      file === 'index.json' ? index : ++visits === 1 ? bad : sets.PUS);
    trip.follow('PUS'); await tick(); await tick();
    assert.equal(svc.air, null);
    trip.follow(''); trip.follow('PUS'); await tick(); await tick();
    assert.equal(visits, 2);
    assert.equal(svc.air.fare('김해국제공항', '동대구'), 11600);
    trip.follow('');
  }
  // 버스 운행이 나중에 생기거나 새로 만들어지면 attach가 다시 붙인다. 남이 붙인 것은 떼지 않는다
  let now = null; const late = createAirportBus(() => now, get); late.follow('TAE'); await flush(); assert.equal(late.code, 'TAE');
  now = { air: null }; late.attach(); assert.ok(now.air); const old = now; now = { air: null }; late.attach(); assert.ok(now.air); assert.equal(old.air, null);
  now.air = 'other'; late.follow(''); assert.equal(now.air, 'other');
  // 받지 못해도 던지지 않고, 다시 들어서면 다시 받는다
  let fail = true; const flaky = createAirportBus(() => svc, f => (fail ? Promise.reject(Error('offline')) : Promise.resolve(read(path.join(OUT, f)))));
  flaky.follow('PUS'); await tick(); await tick(); assert.equal(flaky.code, ''); fail = false; flaky.follow(''); flaky.follow('PUS'); await tick(); await tick(); await tick(); assert.equal(flaky.code, 'PUS'); flaky.follow(''); }

// 같은 공항에 머문 채로 통신이 돌아온 경우. 실제 목록과 시각표를 쓰고 대기 시간만 앞당긴다.
mock.timers.enable({ apis: ['setTimeout'] });
try {
  const step = async ms => { mock.timers.tick(ms); await new Promise(resolve => setImmediate(resolve)); };
  const svc = { air: null };
  for (const status of [404, 429, 502, 503, 504, 408]) {
    const original = globalThis.fetch, calls = [];
    let cancelled = 0;
    const trip = createAirportBus(() => svc);
    try {
      globalThis.fetch = async url => {
        const file = url.pathname.split('/').at(-1);
        calls.push(file);
        return calls.length === 1 ? new Response(new ReadableStream({ cancel() { cancelled++; } }), { status }) : Response.json(read(path.join(OUT, file)));
      };
      trip.follow('PUS'); await step(0);
      assert.equal(cancelled, 1);
      trip.follow('PUS'); await step(1999);
      assert.deepEqual(calls, ['index.json']);
      await step(1); await step(60000);
      if (status === 404 || status === 429) {
        assert.deepEqual(calls, ['index.json']);
        assert.equal(svc.air, null);
      } else {
        assert.deepEqual(calls, ['index.json', 'index.json', 'PUS.json']);
        assert.equal(svc.air.fare('김해국제공항', '동대구'), 11600);
        assert.equal(svc.air.next('김해국제공항', '동대구', 430), 10);
      }
    } finally {
      globalThis.fetch = original;
      trip.follow('');
    }
  }

  const calls = [];
  let finish, stalled;
  const slow = createAirportBus(() => svc, async (file, signal) => {
    calls.push(file);
    if (calls.length === 2) {
      stalled = signal;
      return new Promise(resolve => { finish = resolve; });
    }
    return read(path.join(OUT, file));
  });
  slow.follow('PUS'); await step(0); await step(8000);
  assert.ok(stalled.aborted);
  await step(2000);
  assert.deepEqual(calls, ['index.json', 'PUS.json', 'PUS.json'], 'retry only the missing file');
  assert.equal(svc.air.fare('김해국제공항', '동대구'), 11600);
  finish({ b: [], c: [] }); await step(0);
  assert.equal(svc.air.fare('김해국제공항', '동대구'), 11600, 'ignore a late answer even at the same airport');
  slow.follow('');

  for (const leave of [false, true]) {
    const requests = [];
    const trip = createAirportBus(() => svc, async file => {
      requests.push(file);
      if (file === 'index.json') return index;
      throw new TypeError('offline');
    });
    trip.follow('PUS'); await step(0);
    if (leave) trip.follow('');
    await step(2000); await step(60000);
    assert.deepEqual(requests, leave ? ['index.json', 'PUS.json'] : ['index.json', 'PUS.json', 'PUS.json']);
    assert.equal(svc.air, null);
    trip.follow('');
  }

  let count = 0;
  const empty = createAirportBus(() => svc, async () => { count++; return { a: [] }; });
  empty.follow('CJU'); await step(0); await step(60000);
  assert.equal(count, 1, 'a damaged index waits until the next visit');
  empty.follow('');
} finally {
  mock.timers.reset();
}

// ---- 붙는 자리: 공항 둘레에서만 부르고, 시작 묶음에 들어가지 않는다 ----
{ const rt = text('public/airports/runtime.js'), svc = text('public/traffic-ext/bus-service.js'), board = text('public/traffic-ext/bus-boarding.js');
  assert.match(rt, /import\('\.\.\/traffic-ext\/airport-bus\.js'\)/); assert.ok(!/^import .*airport-bus/m.test(rt + svc + board), 'only a dynamic import reaches the overlay');
  assert.match(svc, /if \(air\) for \(const r of R\.values\(\)\) air\.amend\(r, SPEED\[r\.kind\]/); assert.match(svc, /set air\(v\) \{ if \(air !== v\) \{ air = v; cityReset\(\); ver\+\+; \} \}/);
  assert.match(board, /const S = c\.service\?\.\(\);\s*const o = \{[^\n]*base: S\?\.air\?\.fare\(origin, to\)/);
  for (const f of ['src/main.js', 'src/lazy-entry.js', 'index.html']) if (fs.existsSync(f)) assert.ok(!text(f).includes('airport-bus'), f); }

console.log(`[PASS] airport bus overlay: ${rows.length} listed rows kept, ${index.a.reduce((n, a) => n + a[2], 0)} local routes and ${index.a.reduce((n, a) => n + a[3], 0)} coach lines filled at ${files.length - 1} airports, ${files.reduce((n, f) => n + bytes(f), 0)} B in ${files.length} files`);
