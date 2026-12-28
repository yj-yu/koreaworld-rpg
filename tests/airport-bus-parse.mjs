// 공항공사 버스 안내 글 읽기: 번호, 가는 쪽, 시각 목록, 횟수, 배차간격, 운휴 알림. scripts/airport-bus/parse.mjs
// Reading rows of the airport bus listing: numbers, direction, time lists, counts, headways and notices.
import assert from 'node:assert/strict';
import { abnormal, atAirport, dailyRuns, ends, headway, minutes, origin, routeNo, schedule, span, timesIn } from '../scripts/airport-bus/parse.mjs';
import { reduceRow, tidy } from '../scripts/airport-bus/source.mjs';

// ---- 번호와 이름 ----
for (const [no, want] of [['307번(해운대구청행)', '307'], ['원주행(2-1)', '2-1'], ['747 오송역', '747'], ['9000(급행)', '9000'], ['빛가람 1160', '빛가람1160'], ['31번(율촌)', '31'], ['급행1', '급행1'], ['강서-13번(하단/덕천로터리행)', '강서-13']]) assert.equal(routeNo(no), want, no);
for (const n of ['청주공항', '공항', '- 김해공항', '국제선', '공항청사 앞', '대구국제공항']) assert.ok(atAirport(n), n);
for (const n of ['공항시장건너', '공항역', '공항입구(공항상회 앞)', '공항주유소', '구포시장']) assert.ok(!atAirport(n), n);
assert.deepEqual(origin({ stops: ['공항', '공항입구'] }), { fromAirport: true, name: '공항' });
assert.deepEqual(origin({ stops: ['양덕차고지', '청소년수련관'] }), { fromAirport: false, name: '양덕차고지' });
assert.equal(origin({}), null);

// ---- 시각 ----
assert.equal(minutes('6:30'), 390); assert.equal(minutes('24:10'), 1450); assert.equal(minutes('115:40'), null); assert.equal(minutes('7:75'), null);
assert.deepEqual(span({ first: '06:55', last: '21:35' }), [415, 1295]);
assert.deepEqual(span({ first: '17:00', last: '01:00' }), [1020, 1500], 'a last bus before 03:00 is after midnight');
assert.equal(span({ first: '24:00', last: '24:00' }), null, 'the flight shuttle has no clock times');
assert.equal(span({ first: '15:10', last: '09:00' }), null); assert.equal(span({ last: '09:00' }), null);
assert.deepEqual(timesIn('6:10, 115:40, 16:25(평일운행)'), { all: [[370, ''], [985, '평일운행']], bad: 1 });

// ---- 배차간격과 횟수 ----
for (const [t, want] of [['약 40분', [40, 40]], ['40(분)', [40, 40]], ['70~95분', [70, 95]], ['90~130(분)', [90, 130]], ['평균12분', [12, 12]], ['약 10분~12분', [10, 12]], ['70-75분', [70, 75]],
  ['약 1시간(일 20회)', [60, 60]], ['매시간 1시간 간격', [60, 60]], ['배차간격 :13분', [13, 13]], ['약 30분 (일 30회)', [30, 30]]]) assert.deepEqual(headway(t), want, t);
for (const t of ['1일 3회 운행', '일5편', '하루 7회 운행', '4회/일 운행', '홀수시간대 : 15분', '매시 30분', '']) assert.equal(headway(t), null, t);
assert.equal(dailyRuns('약 30분 (일 30회)'), 30); assert.equal(dailyRuns('4회/일 운행'), 4); assert.equal(dailyRuns('6회/ 일'), 6); assert.equal(dailyRuns('하루 7회 운행'), 7);
assert.equal(dailyRuns('약 1시간(고현 일 12회, 옥포/장승포 일 12회 운행)'), null, 'two counts in one row are two lines');

// ---- 한 줄의 운행 ----
const row = (first, last, interval, more = {}) => ({ no: '1', category: '시내버스', first, last, interval, ...more });
assert.deepEqual(schedule(row('07:35', '17:50', '07:35 09:50 12:30 15:30 17:50')), { how: 'list', wd: { T: [455, 590, 750, 930, 1070] }, flags: {} });
assert.deepEqual(schedule(row('10:30', '20:20', '* 월요일~일요일 ☞ 10:30 / 13:00 / 15:25 / 18:20 / 20:20')).wd, { T: [630, 780, 925, 1100, 1220] });
// 평일에만, 휴일에만 다니는 시각
{ const s = schedule(row('06:08', '08:35', '6:08,8:05(평일운행),8:12(주말및공휴일운행),08:20(평일운행),\n8:35'));
  assert.deepEqual(s.wd, { T: [368, 485, 500, 515] }); assert.deepEqual(s.hol, { T: [368, 492, 515] }); }
// 오타는 버리고 표시한다. 고쳐 읽지 않는다
{ const s = schedule(row('06:10', '22:10', '6:10, 115:40, 22:10')); assert.deepEqual(s.wd, { T: [370, 1330] }); assert.equal(s.flags.bad, 1); }
// 목록이 첫차, 막차 칸과 다르면 표시한다
assert.equal(schedule(row('08:00', '20:30', '09:00, 11:00, 21:00')).flags.differs, true);
// 공항에서 떠나는 시각만 고른다
assert.deepEqual(schedule(row('09:20', '21:30', "*운행시간('20.9.1~)\n<공항 출발>09:50 /13:10/16:30/20:30/\n<공항 도착>08:20/12:10/15:40/18:40")).wd, { T: [590, 790, 990, 1230] });
// 가는 길의 시각이 섞인 글은 목록으로 읽지 않는다
assert.equal(schedule(row('09:40', '16:00', '* 전주터미널 출발\n- 매일\n09:40(전주) → 10:20(익산) → 11:00(공항)\n16:00(전주) → 16:40(익산) → 17:20(공항)\n* 공항출발\n- 11:30(매일)')).how, 'hours');
assert.deepEqual(schedule(row('11:30', '11:30', '* 1회(우등) : 광주종합버스터미널(11:30) ☞ 무안공항(12:30)')), { how: 'single', wd: { T: [690] }, flags: {} });
assert.deepEqual(schedule(row('07:00', '22:30', '약 30분 (일 30회)\n★인터넷으로도 예매하실 수 있습니다.★')), { how: 'count', wd: { a: 420, b: 1350, n: 30 }, flags: {} });
assert.deepEqual(schedule(row('05:15', '23:20', '약 20분')), { how: 'headway', wd: { a: 315, b: 1400, n: 55 }, flags: {} });
assert.deepEqual(schedule(row('06:10', '22:00', '70~95분')), { how: 'headway', wd: { a: 370, b: 1320, n: 13 }, flags: { range: true } });
{ const s = schedule(row('05:30', '22:20', '배차간격\n평일 12분\n휴일 15분')); assert.equal(s.wd.n, 85); assert.equal(s.hol.n, 68); }
assert.deepEqual(schedule(row('22:34', '23:58', '1일 2회(평일운행)')), { how: 'count', wd: { a: 1354, b: 1438, n: 2 }, hol: null, flags: {} });
// 배차 글의 다른 숫자를 간격으로 잘못 읽지 않는다: 첫차와 막차만 남는다
assert.deepEqual(schedule(row('06:30', '21:15', '홀수시간대 : 15분\n- 배차시간 : 2시간마다\n- 첫차 : 07:15')), { how: 'hours', wd: { a: 390, b: 1275, n: null }, flags: {} });
assert.equal(schedule(row('24:00', '24:00', '항공기 출발시간 1시간 10분 전 터미널 옆에서 승차')).how, 'none');
// 운휴와 감회 알림이 붙은 줄은 시각을 쓰지 않는다
assert.equal(abnormal(row('', '', '※ 코로나바이러스 관련 상황으로 인하여 운휴 중')), 'halted');
assert.equal(abnormal(row('', '', '60분(1일 7회)', { note: '관광협회 *코로나19로 인해 미 운행중입니다.' })), 'halted');
assert.equal(schedule(row('07:50', '20:50', '7:50, 8:45\n**코로나19 관련, 부분 결행(탄력운행) 및 감회운행중')).how, 'reduced');
assert.equal(abnormal(row('', '', '약 40분')), '');

// ---- 시외, 리무진의 양 끝 ----
const coach = (no, stops, interval = '') => ends({ no, stops, interval });
assert.deepEqual(coach('동대구행', ['- 김해공항', '동대구 : 김해공항-동대구 고속버스터미널']), { dir: 'from', names: ['동대구'], alias: [], stops: ['김해공항', '동대구'] });
assert.deepEqual(coach('창원/마산행', ['- 김해공항', '창원/마산 : 김해공항-남산동']).names, ['창원', '마산']);
assert.deepEqual(coach('대전(구미)행', ['- 김해공항', '구미', '대전복합']).names, ['대전']);
assert.equal(coach('진주', ['부산(서부)', '김해공항', '진주혁신도시', '진주터미널']).dir, 'via');
{ const e = coach('청주국제공항→대전 복합 터미널', ['청주국제공항', '대전 복합 터미널']); assert.equal(e.dir, 'from'); assert.deepEqual(e.names, ['대전 복합 터미널']); }
assert.equal(coach('충주터미널→청주국제공항', ['충주터미널', '청주국제공항']).dir, 'to');
// 정류장 칸이 비면 경유 글에서 읽는다
{ const e = coach('금호고속', undefined, '*1회(우등) : 무안공항(13:40) ☞ 송정역(14:20) ☞ 광주종합버스터미널(14:40)'); assert.equal(e.dir, 'from'); assert.deepEqual(e.names, ['광주종합버스터미널']); }

// ---- 저장소에 넣는 줄: 전화번호와 회사는 빼고, 금지 문장부호는 바꾼다 ----
{ const r = reduceRow({ id: 'x', airport: 'CJU', busNo: '111', category: '①급행버스(표선\u00b7성산)', stops: ['강남약국건너 \u2013농협'], cashFare: 3000, first: '07:20', last: '21:30', interval: 'a\n\n b ', phone: '000', company: '금남여객' });
  assert.deepEqual(r, { id: 'x', airport: 'CJU', no: '111', category: '①급행버스(표선,성산)', stops: ['강남약국건너 -농협'], cash: 3000, first: '07:20', last: '21:30', interval: 'a\nb' });
  assert.equal(reduceRow({ id: 'y', airport: 'TAE', busNo: 't', category: 'c', company: '협회 *코로나19로 인해 미 운행중' }).note, '협회 *코로나19로 인해 미 운행중'); assert.equal(tidy(' a  b \n'), 'a b'); }

console.log('[PASS] airport bus listing rows are read by narrow rules: numbers, directions, time lists, counts, headways, notices');
