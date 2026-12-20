// 서울 실제 대중교통 자료 코어(public/journey/seoul-transit-core.js)와 빌더(scripts/build-seoul-transit-real.mjs) 계약.
// 빌더는 임시 폴더의 작은 원자료(서울 열린데이터광장, BIS 응답 꼴)로 돌린다: 저장소 파일은 쓰지 않는다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lineId, stnKey, encTimes, decTimes, toMin, hhmm, nextDeparture, seoulMin, seoulDayTag, encProfile, decProfile, crowdLevel, quantiles, readBus, readSubway, routeColor } from '../public/journey/seoul-transit-core.js';

// 노선 이름
for (const [raw, id] of [['1호선', '1'], ['01호선', '1'], ['9호선2~3단계', '9'], ['2', '2'], ['경의선', '경의중앙'], ['경의중앙선', '경의중앙'], ['분당선', '수인분당'], ['수인분당선', '수인분당'], ['신분당선', '신분당'], ['공항철도 1호선', '공항'], ['우이신설선', '우이신설'], ['신림선', '신림'], ['GTX-A', 'GTX-A'], ['경춘선', '경춘'], ['경강선', '']])
  assert.equal(lineId(raw), id, raw);
assert.equal(stnKey('서울역'), '서울'); assert.equal(stnKey('총신대입구(이수)'), '총신대입구'); assert.equal(stnKey('동대문역사문화공원'), '동대문역사문화공원');

// 시간표 압축은 되돌릴 수 있어야 한다(자정 넘는 열차, 긴 간격 포함)
const T = [331, 338, 345, 352, 400, 460, 1439, 1441, 1470];
assert.deepEqual(decTimes(encTimes(T)), T);
assert.deepEqual(decTimes(encTimes([5, 5, 1])), [1, 5]);
assert.equal(toMin('05:31:00'), 331); assert.equal(toMin('00:12:00'), 1452); assert.equal(toMin('20231106043000', false), 270); assert.equal(hhmm(1452), '00:12');
assert.equal(toMin('5:31:00'), 331);
assert.equal(toMin('24:12:00'), 1452);
assert.equal(toMin('20261225243000'), 1470);
assert.equal(toMin('2026-12-25 00:30:00'), 1470);
for (const invalid of ['12:60:00', '00:12:60', '99:20', '12:3', 'x04h30']) assert.ok(Number.isNaN(toMin(invalid)));
// Service continues after midnight. A holiday starts at 03:00 for the
// timetable, while station traffic still uses the wall clock.
for (const [date, previous, today] of [
  ['2026-12-25', 1, 3], ['2026-12-26', 3, 2], ['2026-12-27', 2, 3], ['2026-12-28', 3, 1],
]) {
  const end = new Date(date + 'T02:59:59.999+09:00'), start = new Date(+end + 1);
  assert.equal(seoulDayTag(end), previous);
  assert.equal(seoulDayTag(start), today);
  // Game time and wall time can be on opposite sides of the cutoff.
  for (const wall of [end, start]) {
    for (const game of [0, 179.999]) assert.equal(seoulDayTag(wall, game), previous);
    for (const game of [180, 1439]) assert.equal(seoulDayTag(wall, game), today);
  }
  assert.equal(seoulMin(end), 179);
  assert.equal(nextDeparture([1619], 179).wait, 0);
  assert.equal(nextDeparture([330], seoulMin(start)).wait, 150);
}
assert.deepEqual(nextDeparture(T, 340), { wait: 5, at: 345 });
assert.deepEqual(nextDeparture(T, 10), { wait: 20, at: 1470 }); // 새벽 0시 10분은 전날 운행일 1450분
assert.equal(nextDeparture(T, 1471 - 1440 + 1), null);
assert.equal(seoulMin(new Date(Date.UTC(2026, 0, 1, 15, 30))), 30); // UTC 15:30 = 서울 00:30
assert.equal(seoulDayTag(new Date(Date.UTC(2026, 11, 12, 3))), 2); // 2026-12-12 토요일
assert.equal(seoulDayTag(new Date(Date.UTC(2026, 11, 25, 3))), 3); // 2026-12-25 성탄절(금): 휴일 시간표
assert.equal(seoulDayTag(new Date(Date.UTC(2026, 7, 15, 3))), 3); // 2026-08-15 광복절(토): 휴일 시간표
assert.equal(seoulDayTag(new Date(Date.UTC(2026, 11, 16, 3))), 1); // 2026-12-16 수요일
// 시간대 모양
const v = [0, 0, 0, 0, 10, 50, 300, 900, 700, 400, 300, 300, 320, 300, 300, 320, 400, 600, 800, 500, 300, 200, 100, 30];
const back = decProfile(encProfile(v), 900);
for (let h = 0; h < 24; h++) assert.ok(Math.abs(back[h] - v[h]) <= 900 / 35 / 2 + 1e-9, 'profile h' + h);
assert.deepEqual(quantiles([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), [6, 9, 10]);
assert.equal(crowdLevel(5, [6, 9, 10]), 0); assert.equal(crowdLevel(9, [6, 9, 10]), 2); assert.equal(crowdLevel(10, [6, 9, 10]), 3); assert.equal(crowdLevel(-1, [6, 9, 10]), -1);
assert.equal(routeColor(3), 'blue'); assert.equal(routeColor(4), 'green'); assert.equal(routeColor(6), 'red'); assert.equal(routeColor(5), 'yellow');
assert.equal(readBus(null), null); assert.equal(readSubway({}), null);

// 빌더: 작은 원자료 -> 게임 파일 -> 코어로 읽기
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seoul-transit-')), IN = path.join(tmp, 'in'), OUT = path.join(tmp, 'out');
fs.mkdirSync(IN + '/bus-route', { recursive: true }); fs.mkdirSync(IN + '/subway-tt', { recursive: true }); fs.mkdirSync(OUT);
const w = (f, o) => fs.writeFileSync(path.join(IN, f), JSON.stringify(o));
fs.writeFileSync(path.join(tmp, 'stations.json'), JSON.stringify({ stations: [{ name: '서울역', lines: ['1', '4'] }, { name: '시청', lines: ['1', '2'] }] }));
const hr = (on, off) => Object.fromEntries([...Array(24).keys()].flatMap(h => [[`HR_${h}_GET_ON_NOPE`, on[h] || 0], [`HR_${h}_GET_OFF_NOPE`, off[h] || 0]]));
const old = (h, on) => ({ [['MIDNIGHT', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'][h] + '_RIDE_NUM']: on });
w('subway-hourly.json', { ym: '202511', rows: [
  { USE_MM: '202511', SBWY_ROUT_LN_NM: '1호선', STTN: '서울역', ...hr({ 8: 30000 }, { 8: 60000 }) },
  { USE_MON: '202511', LINE_NUM: '2호선', SUB_STA_NM: '시청', ...old(8, 15000) },
  { USE_MM: '202511', SBWY_ROUT_LN_NM: '3호선', STTN: '안국', ...hr({ 8: 999 }, {}) }, // 게임 역 아님
] });
w('subway-stations.json', { rows: [
  { STATION_CD: '0150', STATION_NM: '서울역', LINE_NUM: '01호선' },
  { STATION_CD: '0201', STATION_NM: '시청', LINE_NUM: '02호선' },
] });
// Saturday and Sunday share one direction, but the other one runs later.
for (const day of [2, 3]) {
  w('subway-tt/0201_' + day + '_1.json', [{ LEFTTIME: '05:40:00', SUBWAYENAME: '신촌' }]);
  w('subway-tt/0201_' + day + '_2.json', [{ LEFTTIME: day === 2 ? '06:00:00' : '06:30:00', SUBWAYENAME: '을지로입구' }]);
}
w('subway-tt/0150_1_1.json', [{ LEFTTIME: '05:30:00', SUBWAYENAME: '소요산' }, { LEFTTIME: '05:45:00', SUBWAYENAME: '소요산' }, { LEFTTIME: '00:00:00', ARRIVETIME: '00:40:00', SUBWAYENAME: '광운대' }]);
w('subway-tt/0150_2_1.json', [{ LEFTTIME: '06:00:00', SUBWAYENAME: '소요산' }]);
w('subway-tt/0150_3_1.json', [{ LEFTTIME: '06:00:00', SUBWAYENAME: '소요산' }]); // 토요일과 같으면 빠짐
w('bus-routes.json', { routes: [
  { busRouteId: '100100001', busRouteNm: '150', routeType: '3', term: '7', firstBusTm: '20251101040000', lastBusTm: '20251101223000', stStationNm: '도봉산', edStationNm: '석수역' },
  { busRouteId: '100100002', busRouteNm: '5511', routeType: '4', term: '6', firstBusTm: '20251101050000', lastBusTm: '20251101010000', stStationNm: '서울대', edStationNm: '중앙대' },
] });
w('bus-route/100100001.json', [{ seq: '2', arsId: '02001', station: '1', stationNm: '서울역버스환승센터', gpsX: '126.9726', gpsY: '37.5537' }, { seq: '1', arsId: '01001', station: '2', stationNm: '시청앞', gpsX: '126.9769', gpsY: '37.5660' }, { seq: '3', arsId: '99999', station: '3', stationNm: '먼곳', gpsX: '129.0', gpsY: '35.1' }]);
w('bus-route/100100002.json', [{ seq: '1', arsId: 1001, station: '2', stationNm: '시청앞', gpsX: '126.9769', gpsY: '37.5660' }]);
w('bus-hourly.json', { ym: '202511', rows: [{ USE_YM: '202511', RTE_NO: '150', STOPS_ARS_NO: '01-001', ...hr({ 8: 3000 }, { 8: 1500, 18: 600 }) }] });
const build = (input = IN) => execFileSync(process.execPath, ['scripts/build-seoul-transit-real.mjs', `--in=${input}`, `--out=${OUT}`, `--stations=${path.join(tmp, 'stations.json')}`], { encoding: 'utf8', stdio: 'pipe' });

const outS = build();
const S = readSubway(JSON.parse(fs.readFileSync(path.join(OUT, 'seoul-subway-real.json'), 'utf8')));
assert.equal(S.ym, '202511'); assert.equal(S.size, 2, outS);
assert.equal(S.get('1', '서울역').on[8], 1000); assert.equal(S.get('1', '서울').off[8], 2000);
assert.equal(S.get('2', '시청').on[8], 500);
assert.equal(S.get('3', '안국'), null);
assert.equal(S.hourAt(['1', '4'], '서울역', 8), 3000); assert.equal(S.hourAt(['4'], '서울역', 8), -1);
const tt = S.get('1', '서울역').tt;
assert.deepEqual(tt.map(t => [t.dest, t.day, t.dir]), [['소요산', 1, 1], ['소요산', 2, 1]], '휴일이 토요일과 같으면 한 줄');
assert.deepEqual(tt[0].times, [330, 345, 1480]);
const weekend = S.get('2', '시청').tt;
assert.deepEqual(weekend.filter(t => t.day === 3).map(t => [t.dir, t.times]), [[1, [340]], [2, [390]]]);

const B = readBus(JSON.parse(fs.readFileSync(path.join(OUT, 'seoul-bus-real.json'), 'utf8')));
assert.equal(B.routes.length, 2); assert.equal(B.stops.length, 2, '서울 밖 정류소는 뺀다');
const r150 = B.byNo.get('150');
assert.deepEqual([r150.kind, r150.color, r150.term, r150.first, r150.last, r150.st, r150.ed], ['간선', 'blue', 7, 240, 1350, '도봉산', '석수역']);
assert.deepEqual(r150.seq.map(i => B.stops[i].name), ['시청앞', '서울역버스환승센터'], '정류소 차례는 seq 순');
assert.equal(B.byNo.get('5511').last, 1500, '자정 넘는 막차');
const [d0, cityHall] = B.near((126.9769 - 126.978) * 88237.38, -(37.566 - 37.5665) * 110950, 300)[0];
assert.ok(d0 < 1 && cityHall.name === '시청앞' && cityHall.ars === '01001');
assert.deepEqual(cityHall.routes.map(r => r.no).sort(), ['150', '5511']);
assert.equal(cityHall.on, 100); assert.equal(cityHall.off, 70);
assert.ok(Math.abs(B.stopHour(cityHall, 8) - 150) <= 3, 'stopHour 8 ' + B.stopHour(cityHall, 8));
assert.ok(Math.abs(B.stopHour(cityHall, 18) - 20) <= 2);
// The times can also match for trains with different terminals.
w('subway-tt/0150_3_1.json', [{ LEFTTIME: '06:00:00', SUBWAYENAME: '광운대' }]);
build();
const output = mode => fs.readFileSync(path.join(OUT, 'seoul-' + mode + '-real.json'));
const beforeSubway = output('subway'), beforeBus = output('bus');
const stations = readSubway(JSON.parse(beforeSubway));
assert.equal(stations.get('1', '서울역').tt.find(t => t.day === 3).dest, '광운대');
// An empty or partial download cannot replace either last usable file.
fs.mkdirSync(path.join(IN, 'partial'));
w('partial/bus-routes.json', { routes: [{ busRouteId: 'missing' }] });
build(path.join(IN, 'partial'));
assert.deepEqual(output('subway'), beforeSubway);
assert.deepEqual(output('bus'), beforeBus);
w('partial/subway-hourly.json', { ym: '202611', rows: [] });
build(path.join(IN, 'partial'));
assert.deepEqual(output('subway'), beforeSubway);
w('subway-tt/0150_3_1.json', [{ LEFTTIME: '06:15:00', SUBWAYENAME: '광운대' }]);
fs.writeFileSync(path.join(IN, 'bus-routes.json'), '{"routes":[');
assert.throws(() => build(), /SyntaxError/);
assert.deepEqual(output('subway'), beforeSubway);
assert.deepEqual(output('bus'), beforeBus);
assert.deepEqual(fs.readdirSync(OUT).sort(), ['seoul-bus-real.json', 'seoul-subway-real.json']);
// Monthly data covers the entire route. Match ridership by station ID,
// including separate suburban platforms that share the same ARS number.
fs.mkdirSync(path.join(IN, 'monthly', 'bus-route'), { recursive: true });
w('monthly/bus-routes.json', { fullSequence: true, routes: [
  { busRouteId: 'M', busRouteNm: 'N', firstBusTm: '2300', lastBusTm: '0340', term: 20, duration: 45 },
] });
w('monthly/bus-route/M.json', [
  { seq: 2, station: 'b', arsId: '01001', gpsX: 126.95, gpsY: 37.5 },
  { seq: 1, station: 'a', arsId: 1001, gpsX: 126.9, gpsY: 37.4 },
]);
w('monthly/bus-hourly.json', { ym: '202611', rows: [
  { station: 'b', on: Array(24).fill(60), off: Array(24).fill(30) },
  { station: 'a', on: Array(24).fill(30), off: Array(24).fill(0) },
] });
build(path.join(IN, 'monthly'));
assert.deepEqual(output('subway'), beforeSubway);
const monthly = readBus(JSON.parse(output('bus')));
assert.deepEqual(monthly.stops.map(s => [s.ars, s.on, s.off]), [['01001', 24, 0], ['01001', 48, 24]]);
const night = monthly.byNo.get('N');
assert.deepEqual([night.first, night.last, night.duration, night.seq], [1380, 1660, 45, [0, 1]]);
fs.rmSync(tmp, { recursive: true, force: true });

// 런타임 연결: 폰과 길거리 버스는 실제 자료가 있으면 그것을, 없으면 예전 경로(OSM 노선 번호, 배차 예상)를 쓴다
const phone = fs.readFileSync('public/phone/phone.js', 'utf8'), stt = fs.readFileSync('public/carjack/street-traffic.js', 'utf8');
assert.ok(phone.includes("data/seoul-bus-real.json'") && phone.includes("data/seoul-subway-real.json'") && phone.includes("journey/seoul-transit-core.js'"));
assert.ok(!phone.includes('ws.busLines'), '폰 정류장 카드는 노선을 해시로 지어내지 않는다');
assert.ok(stt.includes("data/seoul-bus-real.json'"));
console.log('[PASS] seoul-transit-real: core, builder, runtime wiring');
