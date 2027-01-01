// 서울 지하철 시각표(public/data/seoul-rail-times.bin): 꼴, 열차 시각의 차례, 역 이름과 이웃, 메모리와 전송량 상한, 묶기와 읽기의 왕복
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import v8 from 'node:v8';
import vm from 'node:vm';
import { openRail, loadRail, split } from '../public/journey/rail-timetable.js';
import { encTimes, stnKey, nextDeparture } from '../public/journey/seoul-transit-core.js';
import { packRail } from '../scripts/pack-seoul-rail.mjs';
import { buildSeoulNetwork } from '../scripts/build-seoul-subway-network.mjs';
import { localPlan } from '../scripts/lib/capital-transit.mjs';
import * as rows from '../scripts/lib/rail-times.mjs';
const src = p => readFileSync(new URL('../' + p, import.meta.url)), open = b => { const u = inflateRawSync(b); return u.buffer.slice(u.byteOffset, u.byteOffset + u.length); };

// 묶기 -> 읽기: 2역을 지나는 열차 셋, 자정을 넘는 열차, 승하차가 없는 역
{
  const on = Array(24).fill(0), off = Array(24).fill(0); on[8] = 900; off[8] = 100;
  const st = { '1|가': { id: 'a', on, off }, '1|나': { id: 'b' }, '1|다': { id: 'c' }, '2|나': { id: 'b' } }, t = m => m * 12;
  const j = { src: 's', ym: '202512', q: [1, 2, 3], st, runs: [['1', 1, ['a', 'b', 'c'], [[t(300), t(302), t(305)], [t(310), t(312), t(315)], [t(1439), t(1441), t(1444)]].map(encTimes)], ['1', 1, ['c', 'b'], [encTimes([t(301), t(304)])]], ['1', 3, ['a', 'b'], [encTimes([t(400), t(402)])]]] };
  const R = openRail(split(open(packRail(j))));
  assert.deepEqual(R.get('1', '나역').tt, [{ dest: '다', day: 1, dir: 0, times: [302, 312, 1441] }], '종점에 닿은 열차는 출발이 아니다');
  assert.deepEqual(R.get('1', '가').tt.map(x => [x.day, x.times]), [[1, [300, 310, 1439]], [3, [400]]]);
  assert.equal(R.hourAt(['1', '2'], '가', 8), 1000); assert.equal(R.hourAt(['1'], '나', 8), -1); assert.equal(R.get('3', '가'), null);
  assert.throws(() => packRail({ ...j, runs: [['1', 1, ['a', 'x'], [encTimes([1, 2])]]] }), /없는 역/);
  assert.throws(() => packRail({ ...j, runs: [['1', 1, ['a', 'b'], [encTimes([1, 400])]]] }), /담을 수 없는 값/, '한 바이트를 넘는 구간 시간');
}

// 실린 파일
const file = src('public/data/seoul-rail-times.bin'), raw = split(open(file)), { head, runs, path, start, vec, vecAt, vecs } = raw, R = openRail(raw);
assert.ok(file.length < 64 * 1024, `전송량 ${file.length}`);
const city = JSON.parse(src('public/data/subway-stations.json')), plan = localPlan(city), n = runs.length / 4 - 1, day = [0, 0, 0, 0];
const links = new Set(Object.entries(plan.links).flatMap(([l, E]) => E.flatMap(([a, b]) => [[l, a, b], [l, b, a]].map(String))));
assert.deepEqual(JSON.parse(JSON.stringify(buildSeoulNetwork(city))), { times: rows.localTimes, oneWay: rows.oneWay, branch: rows.branch }, '구간표는 CSV에서 만든 그대로');
for (let r = 0; r < n; r++) {
  const [line, d, p0, t0] = runs.subarray(r * 4), p1 = runs[r * 4 + 6], t1 = runs[r * 4 + 7];
  assert.ok(line >= 1 && line <= 9 && d >= 1 && d <= 3 && p1 - p0 >= 2 && t1 > t0); day[d] += t1 - t0;
  for (let k = p0; k < p1; k++) {
    assert.equal(head.st[path[k]][0], String(line));
    if (k > p0) assert.ok(links.has([line, head.st[path[k - 1]][2], head.st[path[k]][2]].join()), `${line}호선 ${head.st[path[k - 1]][1]}, ${head.st[path[k]][1]}: 이웃한 역이 아님`);
  }
  for (let t = t0; t < t1; t++) {
    const V = vecs.subarray(vecAt[vec[t]], vecAt[vec[t] + 1]); let end = start[t]; for (const v of V) { assert.ok(v > 0); end += v; }
    assert.equal(V.length, p1 - p0 - 1); assert.ok(start[t] >= 3 * 720 && end <= 27 * 720, '운행일 03시부터 다음 날 03시');
  }
}
assert.ok(day[1] > day[2] && day[2] >= day[3] && day[3] > 2000, '평일이 가장 많다 ' + day);
const rail = R.get('2', '강남').tt.filter(t => t.day === 1), peak = rail.map(t => t.times.filter(m => m >= 480 && m < 540).length);
assert.deepEqual(rail.map(t => t.dest).sort(), ['교대', '역삼']); assert.ok(peak.every(v => v >= 18 && v <= 30), '2호선 강남 오전 8시대 한 방향 ' + peak);
assert.ok(nextDeparture(rail[0].times, 480).wait < 5); assert.equal(nextDeparture(rail[0].times, 170), null, '새벽 2시 50분에는 끝');
// 게임의 1~9호선 역 가운데 시각표가 있는 역
const want = city.stations.flatMap(s => s.lines.filter(l => /^[1-9]$/.test(l)).map(l => [l, s.name])), have = want.filter(([l, s]) => R.get(l, s)?.tt.length);
assert.ok(have.length > want.length * .95, `${have.length} / ${want.length}`); assert.ok(R.hourAt(['2'], '강남', 18) > 5000 && R.hourAt(['2'], '강남', 3) === 0);

// 휴대폰 메모리: 다 열고 여러 역을 물어본 뒤에도 0.4 MB 아래. JSON을 객체로 펼치던 때는 3.5 MB
v8.setFlagsFromString('--expose_gc'); const gc = vm.runInNewContext('gc'), used = () => { gc(); gc(); const m = process.memoryUsage(); return m.heapUsed + m.arrayBuffers; };
const before = used(), one = openRail(split(open(file))); for (const [l, s] of have) one.get(l, s).tt.length; const mb = (used() - before) / 1e6;
assert.ok(mb < .4, mb.toFixed(2) + ' MB'); assert.ok(one.size > 300);

// 브라우저가 받는 길: 압축을 풀고, 없으면 null
globalThis.fetch = async () => new Response(file); const web = await loadRail('x'); assert.equal(web.size, R.size); assert.equal(await loadRail('y'), web, '한 번만 받는다');
assert.match(String(src('public/phone/phone.js')), /journey\/rail-timetable\.js'\)\)\)\.loadRail\(assetUrl\('data\/seoul-rail-times\.bin'\)/);
assert.ok(head.st.every(([, s]) => s === stnKey(s)));
console.log(`[PASS] seoul-rail-timetable: ${start.length} trains, ${R.size} stations by line, ${(file.length / 1024).toFixed(0)} KB, ${mb.toFixed(2)} MB in memory`);
