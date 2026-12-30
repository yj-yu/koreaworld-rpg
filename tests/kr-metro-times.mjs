// Provincial urban rail times (public/data/metro-times/<city>.json): the parser, the shipped tables against rows
// copied from the pinned upstream file, their shape and size, the reading side and the lazy per-city loader.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { minutesOf, chainOrder, lineTable } from '../scripts/kr-metro-times/parse.mjs';
import { validate } from '../scripts/kr-metro-times/schema.mjs';
import { UPSTREAM, LINES, rawUrl } from '../scripts/kr-metro-times/upstream.mjs';
import { bakeAll } from '../scripts/bake-kr-metro-times.mjs';
import { rawFile } from '../scripts/fetch-kr-metro-times.mjs';
import { openMetroTimes, gateShut, flowHours, normName } from '../public/journey/metro-times-core.js';
import * as live from '../public/journey/metro-times.js';
import { setGameDay } from '../public/lib/game-day.js';
import { METRO_DATA } from '../public/journey/metro-data.js';
import { metroOpen, metroPulse, METRO_HOURS, createMetroFlow } from '../public/npc/regional-crowd.js';

const root = new URL('../', import.meta.url), text = p => fs.readFileSync(new URL(p, root), 'utf8');
const file = city => `public/data/metro-times/${city}.json`, load = city => JSON.parse(text(file(city)));

// 1. Parser on a made-up line: A - B - C - D with a depot X beyond D and one stray link A>C
{
  assert.equal(minutesOf('05:10'), 310); assert.equal(minutesOf('24:13'), 1453);
  assert.throws(() => minutesOf('5h'), /bad time/); assert.throws(() => minutesOf('12:60'), /bad time/);
  const edges = { 'A>B': 2, 'B>A': 2.2, 'B>C': 1.5, 'C>B': 1.5, 'C>D': 3, 'D>X': 4, 'X>D': 4, 'A>C': 12 };
  assert.throws(() => chainOrder(edges), /not a simple chain/);
  assert.deepEqual(chainOrder(edges, { skip: ['X'], cut: ['A>C'] }), ['A', 'B', 'C', 'D']);
  const row = (to, a, b, n) => [to, a, b, n, 6], stations = {
    A: { wd: [row('D', '05:00', '23:00', 100), row('A', '05:30', '23:40', 100)], hol: [row('D', '05:10', '23:00', 80)] },
    B: { wd: [row('D', '05:02', '23:02', 60), row('C', '06:00', '24:10', 40), row('A', '05:20', '23:30', 100)], hol: [row('D', '05:12', '23:02', 80), row('A', '05:20', '23:30', 80)] },
    C: { wd: [row('D', '05:04', '23:04', 60), row('X', '23:50', '23:50', 1), row('A', '05:18', '23:28', 100)], hol: [row('D', '05:14', '23:04', 80), row('A', '05:18', '23:28', 80)] },
    D: { wd: [row('A', '05:15', '23:25', 100)], hol: [row('A', '05:15', '23:25', 80)] },
  };
  const { table: t, left } = lineTable({ edges, stations }, { key: 'k', name: 'n', skip: ['X'], cut: ['A>C'] });
  assert.deepEqual(t.run, [[20, 15, 30], [22, 15, -1]], 'tenths of a minute, -1 where upstream has no link');
  assert.deepEqual(t.wd.slice(6, 12), [302, 1450, 100, 320, 1410, 100], 'trains bound for C and D leave B the same way');
  assert.deepEqual(t.wd.slice(0, 6), [300, 1380, 100, -1, -1, -1], 'an arrival row at the terminus is not a departure');
  assert.deepEqual(t.wd.slice(12, 15), [304, 1384, 60], 'a train bound for the depot is left out');
  assert.deepEqual(left, { depot: 1, self: 1, cut: 1 }); assert.equal(t.sat, undefined);
  assert.throws(() => lineTable({ edges, stations: { ...stations, B: { wd: [row('Q', '05:00', '06:00', 2)] } } }, { skip: ['X'], cut: ['A>C'] }), /unknown terminus/);
}

// 2. Shipped tables: shape, provenance, size
const cities = Object.keys(LINES), tables = Object.fromEntries(cities.map(c => [c, load(c)]));
assert.deepEqual(cities, live.CITIES);
let total = 0;
for (const c of cities) {
  const t = tables[c], bytes = fs.statSync(new URL(file(c), root)).size; total += bytes;
  assert.deepEqual(validate(t), [], c);
  assert.equal(t.city, c); assert.equal(t.license, 'KOGL Type 1'); assert.equal(t.upstream.commit, UPSTREAM.commit); assert.equal(t.release, '2026-06-30');
  assert.deepEqual(Object.keys(t.lines), Object.keys(LINES[c]));
  assert.ok(bytes < 20 * 1024, `${c} ${bytes} bytes`);
}
assert.ok(total < 32 * 1024, `all cities ${total} bytes`);
assert.ok(rawUrl('x').includes(UPSTREAM.commit), 'the download address is pinned to a commit');
assert.ok(validate({ ...tables.daejeon, lines: { x: { ...tables.daejeon.lines['daejeon-1'], wd: [1, 2] } } }).length, 'a short day table fails');

// 3. Against upstream rows, copied from countries/kr/subway/schedules.json at the pinned commit
//    [terminus, first, last, trains a day, median headway]; edges in minutes
const T = Object.fromEntries(cities.map(c => [c, openMetroTimes(tables[c])]));
const up = {
  'busan-1 괴정 wd': [['노포', '05:10', '23:33', 177, 6], ['다대포해수욕장', '06:14', '24:13', 175, 6]],
  'daejeon-1 갈마 wd': [['반석', '05:31', '24:03', 121, 10], ['판암', '05:37', '23:48', 119, 10]],
  'daegu-1 각산 wd': [['설화명곡', '05:31', '23:11', 146, 8], ['하양', '06:05', '23:47', 78, 16], ['안심', '07:41', '23:58', 69, 16]],
  'gwangju-1 남광주 wd': [['평동', '05:29', '23:31', 120, 10], ['녹동', '05:59', '23:57', 120, 10]],
};
for (const [k, rows] of Object.entries(up)) {
  const [id, name, day] = k.split(' '), city = id.split('-')[0], l = tables[city].lines[id], i = l.st.indexOf(name);
  assert.deepEqual(T[city].hours(name, day), { first: Math.min(...rows.map(r => minutesOf(r[1]))), last: Math.max(...rows.map(r => minutesOf(r[2]))) }, k);
  assert.equal(l[day][i * 6 + 2] + l[day][i * 6 + 5], rows.reduce((n, r) => n + r[3], 0), k + ' trains');
}
{
  const g = tables.daegu.lines['daegu-1'], i = g.st.indexOf('각산'), east = g.st.indexOf('하양') > i ? 0 : 3;
  assert.deepEqual(g.wd.slice(i * 6 + east, i * 6 + east + 3), [365, 1438, 147], 'Hayang and Ansim trains share the eastbound face');
  // Busan line 1 edges upstream: 괴정>대티 1.2, 대티>서대신 2, 서대신>대티 2, 대티>괴정 1.8
  assert.equal(T.busan.minutes('괴정', '서대신'), 3.2); assert.equal(T.busan.minutes('서대신', '괴정'), 3.8);
  // mean headway next to the upstream median of the same row: 1,103 minutes over 176 gaps against 6
  assert.ok(Math.abs(T.busan.headway('노포', 'wd') - 6) < .6);
  assert.ok(Math.abs(T.daejeon.headway('갈마', 'wd') - 10) < 1);
}
// with the raw download at hand (node scripts/fetch-kr-metro-times.mjs): the bake reproduces every file
if (fs.existsSync(rawFile('schedules'))) for (const [name, body] of bakeAll()) assert.equal(text('public/data/metro-times/' + name), body, name + ' is stale');
else console.log('[note] raw download absent: full rebuild comparison skipped');

// 4. Reading side
assert.equal(normName('부산역'), '부산'); assert.equal(normName('학동,증심사입구'), '학동증심사입구');
assert.deepEqual(T.gwangju.hours('학동,증심사입구', 'wd'), T.gwangju.hours('학동증심사', 'wd'), 'the name this game uses');
assert.deepEqual(T.busan.hours('서면', 'rest'), T.busan.hours('서면', 'hol'));
assert.deepEqual(T.daejeon.hours('시청', 'sat'), T.daejeon.hours('시청', 'hol'), 'two day types upstream: Saturday runs the holiday table');
assert.notDeepEqual(T.busan.hours('서면', 'sat'), null); assert.equal(T.busan.hours('강남', 'wd'), null); assert.equal(T.busan.minutes('서면', '강남'), null);
assert.equal(T.busan.minutes('서면', '해운대', ['부산1']), null, 'not on that line'); assert.equal(T.busan.minutes('서면', '해운대', ['부산2']), T.busan.minutes('서면', '해운대'));
// ends of each line, both ways, within a tenth where one way borrows the other's last link
for (const c of cities) for (const [id, l] of Object.entries(tables[c].lines)) {
  const a = T[c].minutes(l.st[0], l.st.at(-1), [l.key]), b = T[c].minutes(l.st.at(-1), l.st[0], [l.key]);
  assert.ok(a > 20 && a < 90 && Math.abs(a - b) < 4, `${id} end to end ${a} / ${b}`);
}
assert.ok(Math.abs(T.busan.minutes('노포', '다대포해수욕장') - 77.4) < 1e-9, 'Busan line 1 end to end');
assert.equal(T.daejeon.minutes('반석', '판암'), 40);
assert.equal(gateShut(5, 318, 1453), true); assert.equal(gateShut(5.3, 318, 1453), false); assert.equal(gateShut(23.9, 318, 1453), false);
assert.equal(gateShut(.2, 318, 1453), false, '00:12 is before the 24:13 train'); assert.equal(gateShut(.3, 318, 1453), true); assert.equal(gateShut(23.9, 318, 1411), true);
assert.deepEqual(flowHours({ first: 330, last: 1440 }), { down: [5.25, 24], up: [5.6, 24.75] }, 'the margins of METRO_HOURS');
assert.deepEqual(flowHours({ first: 330, last: 1440 }), METRO_HOURS);

// 5. Every station of the walkable provincial metro is in its city's table, on its own lines, and every hop of a
//    service has a timetabled time (this is what the gate and the ride clock ask)
for (const [li, [id, , name]] of METRO_DATA.lines.entries()) {
  const city = id.split('-')[0], key = tables[city].lines[id].key;
  assert.equal(key, name.replace(' ', '').replace('호선', ''), 'the line name of metro-path.js regionalStations');
  const stops = METRO_DATA.services[li].map(i => METRO_DATA.stations[i][0]);
  for (const [k, name] of stops.entries()) {
    assert.ok(T[city].hours(name, 'wd'), `${id} ${name}`);
    if (k) { const m = T[city].minutes(stops[k - 1], name, [key]); assert.ok(m >= 1 && m <= 12, `${id} ${stops[k - 1]} > ${name}: ${m}`); }
  }
}

// 6. Loader: nothing is read before a provincial station asks, one city is held at a time
{
  const reads = []; live.readMetroTimesWith(async c => { reads.push(c); return load(c); });
  const seomyeon = { regional: true, city: 'busan', name: '서면', lines: ['부산1', '부산2'] }, busanStn = { regional: true, city: 'busan', name: '부산역', lines: ['부산1'] };
  assert.equal(live.gateAt({ name: '강남', lines: ['2'] }, 12), null); assert.equal(live.metroTimes('seoul'), null); assert.deepEqual(reads, []);
  assert.equal(live.gateAt(seomyeon, 12, 0, 'wd'), null, 'null while the table loads'); await null; await null;
  assert.deepEqual(live.gateAt(seomyeon, 12, 0, 'wd'), { first: 327, last: 1442, shut: false });
  assert.equal(live.gateAt(seomyeon, 3, 0, 'wd').shut, true); assert.deepEqual(live.gateAt(seomyeon, 1.5, 26, 'wd'), { first: 327, last: 1560, shut: false }, 'held to 02:00 on a special night');
  assert.equal(live.rideMinutes(seomyeon, busanStn), 10.8); assert.equal(live.rideMinutes(seomyeon, { ...busanStn, city: 'daegu' }), null);
  const flow = live.entranceFlow({ city: 'busan', name: '서면' }, 12, 'wd');
  assert.deepEqual(flow.hours, flowHours({ first: 327, last: 1442 })); assert.ok(flow.headway > 5 && flow.headway < 8);
  assert.equal(live.entranceFlow({ name: '지하상가' }, 12), null, 'an underground mall exit has no station');
  const entrance = { city: 'busan', name: '서면' };
  const expected = day => ({ hours: flowHours(T.busan.hours(entrance.name, day)), headway: T.busan.headway(entrance.name, day) });
  globalThis.__game = { weekday: 6 };
  assert.equal(live.serviceDay(12), 'sat');
  assert.deepEqual(live.entranceFlow(entrance, 3.99), expected('wd'), 'Saturday before 04:00 serves Friday trains');
  const saturday = live.entranceFlow(entrance, 4);
  assert.deepEqual(saturday, expected('sat'), 'Saturday 04:00 changes both hours and headway immediately');
  assert.notEqual(expected('wd').headway, expected('sat').headway, 'actual weekday and Saturday headways differ');
  assert.equal(live.entranceFlow(entrance, 12), saturday, 'same day and entrance reuse the result');
  assert.deepEqual(live.entranceFlow(entrance, 12, 'wd'), expected('wd'), 'explicit day is respected');
  assert.deepEqual(live.entranceFlow(entrance, 12), expected('sat'), 'explicit weekday must not poison implicit Saturday');
  globalThis.__game.weekday = 0;
  assert.deepEqual(live.entranceFlow(entrance, 12), expected('rest'), 'weekday override change invalidates the cached result');
  delete globalThis.__game;
  // The saved game date and online mode can change without moving to a different entrance.
  const realNow = Date.now;
  try {
    Date.now = () => Date.UTC(2026, 11, 25, 2); // Friday, 11:00 KST
    setGameDay(null, true);
    assert.deepEqual(live.entranceFlow(entrance, 12), expected('rest'), 'Christmas holiday');
    setGameDay('2026-12-26', true);
    assert.deepEqual(live.entranceFlow(entrance, 12), expected('sat'), 'game date changes without elapsed real time');
    globalThis.__game = { online: { hour: 11 } };
    assert.deepEqual(live.entranceFlow(entrance, 11), expected('rest'), 'online mode restores the real holiday');
  } finally {
    delete globalThis.__game;
    setGameDay(null, true);
    Date.now = realNow;
  }
  assert.equal(live.metroTimes('daejeon'), null); await null; await null;
  assert.ok(live.metroTimes('daejeon').hours('시청', 'wd')); assert.deepEqual(reads, ['busan', 'daejeon']);
  assert.equal(live.metroTimes('busan'), null, 'Busan was dropped when Daejeon came in'); live.releaseMetroTimes();
}

// A brief outage must not leave both directions on the same estimated
// schedule while the player stays at Jeungsan past the last train to Hopo.
{
  const realNow = Date.now;
  const here = { regional: true, city: 'busan', name: '증산', lines: ['부산2'] };
  const face = name => live.platformAt(here, { city: 'busan', name }, 23.5, 0, 'wd');
  let now = 1000, attempts = 0, finish;
  try {
    Date.now = () => now;
    live.readMetroTimesWith(async () => {
      attempts++;
      if (attempts === 1) throw Error('offline');
      if (attempts === 2) return null; // non-OK response
      return new Promise(resolve => { finish = resolve; });
    });
    assert.equal(face('호포'), null);
    await null;
    for (let i = 0; i < 100; i++) {
      assert.equal(live.entranceFlow(here, 23.5, 'wd'), null);
      now += 50;
    }
    assert.equal(attempts, 1);
    assert.equal(face('호포'), null);
    await null;
    assert.equal(attempts, 2);
    now += 9999;
    assert.equal(live.gateAt(here, 23.5, 0, 'wd'), null);
    assert.equal(attempts, 2, 'second failure increases the cooldown');
    now++;
    assert.equal(face('호포'), null);
    now += 60000;
    assert.equal(face('부산대양산캠퍼스'), null);
    assert.equal(attempts, 3, 'both platforms share one pending retry');
    finish(tables.busan);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(face('호포').shut, true);
    assert.equal(face('부산대양산캠퍼스').shut, false);
    assert.equal(attempts, 3);

    live.releaseMetroTimes();
    face('호포');
    const oldVisit = finish;
    live.releaseMetroTimes();
    face('호포');
    oldVisit(tables.busan);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(face('호포'), null, 'late response cannot populate a new visit to the same city');
    finish(tables.busan);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(face('호포').shut, true);
    assert.equal(attempts, 5);
  } finally {
    live.releaseMetroTimes();
    Date.now = realNow;
  }
}

// 7. The crowd at an entrance takes a station's own hours and headway
{
  const h = flowHours({ first: 318, last: 1411 });
  assert.equal(metroOpen(23.8, 'down'), 1); assert.equal(metroOpen(23.8, 'down', 0, h), 0); assert.equal(metroOpen(5.1, 'down', 0, h), 1); assert.equal(metroOpen(.2, 'up', 0, h), 1);
  const m = { mx: 900, mz: 1300 }, mean = hw => { let s = 0; for (let t = 0; t < 1200; t++) s += metroPulse(m, t, 12, false, hw); return s / 1200; };
  assert.ok(Math.abs(mean(10) - 1) < .02, 'waves at a ten minute headway carry the same people');
  let peaks = 0; for (let t = 1; t < 1200; t++) if (metroPulse(m, t, 12, false, 10) > metroPulse(m, t - 1, 12, false, 10) + 1) peaks++;
  assert.equal(peaks, 4, 'two trains (one each way) every ten minutes');
}
// and the flow asks for them: nobody uses the stairs of a station whose first train is hours away
{
  const mx = [{ x: 0, z: 0, yaw: -Math.PI / 2, mx: 2.6, mz: 0, y: 0, name: '노포', city: 'busan' }], asked = [];
  const run = times => {
    const crowd = Array.from({ length: 30 }, (_, i) => ({ x: -80 - i * 3, z: 40, y: 0, yaw: 0, pts: [-80 - i * 3, 40, -70 - i * 3, 40], vi: 0, d: 1, wt: 0, ab: 0, st: 0, activity: i % 2 ? 'commute_transit' : 'walk' }));
    const F = createMetroFlow(); F.times = times;
    for (let t = 0; t < 240; t += .1) F.frame(.1, t, mx, crowd, { unseen: () => true, px: 0, pz: 0, h: 8, wkEnd: false });
    return F.stats.up + F.stats.down;
  };
  assert.ok(run(null) > 0, 'estimated hours: open at 08:00');
  assert.ok(run(() => ({ hours: flowHours(T.busan.hours('노포', 'wd')), headway: 6 })) > 0, 'Nopo, first train 05:18');
  assert.equal(run((m, h) => { asked.push([m.name, h]); return { hours: flowHours({ first: 600, last: 1400 }), headway: 6 }; }), 0);
  assert.deepEqual(asked[0], ['노포', 8]);
}
// the hooks stay where the game asks
assert.match(text('public/interact/city-interact.js'), /krGate\(station, h, nye \? J\.subwayNye\.h1 : 0\)/);
assert.match(text('public/metro/metro-walk.js'), /interact\(\)\?\.metroRun\?\.\(t\.station,dest\)/);
assert.match(text('src/lazy-entry.js'), /timetabled \?\? km \* 1\.2 \/ 32 \* 60/);
assert.match(text('public/npc/npc.js'), /regMet\.times = t\.entranceFlow/);
assert.match(text('public/props-ext/metro-entrances.js'), /city: D\.s\[si\]\?\.\[4\]/);
console.log(`[PASS] kr-metro-times: ${cities.length} cities, ${cities.reduce((n, c) => n + Object.keys(tables[c].lines).length, 0)} lines, ${total} bytes`);
