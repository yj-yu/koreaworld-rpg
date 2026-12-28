// 공항공사 줄을 게임 노선에 맞추는 규칙: 청사 앞 정류장의 거리, 번호와 가는 쪽, 추정인 칸만 채우기, 시외버스의 양 끝과 요금.
// scripts/airport-bus/match.mjs, scripts/airport-bus/game.mjs
import assert from 'node:assert/strict';
import { cleared, fill, isCoach, matchCoach, matchLocal, samePlace, sameStop } from '../scripts/airport-bus/match.mjs';
import { coachRoutes, localRoutes, metres, reach, terminals } from '../scripts/airport-bus/game.mjs';

// ---- 청사 앞 정류장으로 보는 거리 ----
assert.equal(reach(74), 250, 'a small terminal still looks 250 m around'); assert.equal(reach(248), 274); assert.equal(reach(660), 480);
{ const T = terminals(), by = c => T.find(t => t.code === c), L = localRoutes(T), C = coachRoutes(T);
  assert.equal(T.length, 13); assert.ok(!T.some(t => t.code === 'ICN' || t.code === 'GMP'));
  assert.ok(Math.abs(metres(by('PUS'), { lat: by('PUS').lat + 0.001, lon: by('PUS').lon }) - 111) < 1);
  // 김해공항 국제선청사 정류장(136 m)은 안, 김해공항차고지(433 m)는 밖이다
  assert.deepEqual(L.get('PUS').map(r => r.no).sort(), ['1009-1', '1012', '307']);
  const r307 = L.get('PUS').find(r => r.no === '307'); assert.equal(r307.id, 'busan:307-공항'); assert.equal(r307.names[r307.calls[0]], '국제선청사');
  assert.ok(C.get('PUS').some(r => r.id === '김해국제공항~동대구' && r.at === 0) && C.get('TAE').some(r => r.id === '구미~대구공항' && r.at === 1));
  assert.equal(L.get('MWX').length, 0); assert.equal(C.get('CJU').length, 0); }

// ---- 이름 ----
assert.ok(sameStop('양덕차고지', '양덕차고지(종점)') && sameStop('청주대학교', '청주대학교.뉴시스') && !sameStop('포항역', '양덕차고지') && !sameStop('공항', '공항주유소'));
assert.ok(samePlace('대전 복합 터미널', { full: '대전복합터미널', short: '대전' }) && samePlace('동대구', { full: '동대구복합환승센터', short: '동대구' }));
assert.ok(samePlace('대전 유성터미널', { full: '유성시외버스터미널', short: '유성' }) && samePlace('광주종합버스터미널', { full: '광주종합버스터미널', short: '광주' }));
assert.ok(!samePlace('거제', { full: '고현버스터미널', short: '고현' }) && !samePlace('서대구', { full: '동대구복합환승센터', short: '동대구' }));

// ---- 추정인 칸만 채운다 ----
const G = ['07:20', '22:30', 27];
assert.deepEqual(fill({ a: 420, b: 1350, n: 30 }, G, ['runs']), [440, 1350, 30], 'official hours of the game stay');
assert.deepEqual(fill({ a: 420, b: 1345, n: 30 }, G, ['hours']), [420, 1345, 27]);
assert.deepEqual(fill({ a: 420, b: 1345, n: 30 }, G, ['runs', 'hours', 'stops']), [420, 1345, 30]);
assert.equal(fill({ a: 420, b: 1345, n: 30 }, G, ['stops']), null, 'nothing to fill when the game times are official');
assert.equal(fill({ a: 420, b: 1345, n: null }, G, ['runs']), null, 'first and last alone say nothing about runs');
assert.deepEqual(fill({ a: 420, b: 1345, n: null }, G, ['runs', 'hours']), [420, 1345, 27]);
assert.deepEqual(fill({ T: [590, 790, 990, 1230] }, G, ['runs', 'hours']), [590, 790, 990, 1230]);
assert.deepEqual(fill({ T: [590, 790, 990] }, G, ['runs', 'hours']), [590, 790, 990, -1], 'three departures carry the list mark of bus-net.js');
assert.deepEqual(fill({ T: [590, 790, 990, 1230] }, G, ['runs']), [440, 1350, 4]);
assert.equal(fill({ a: 440, b: 1350, n: 27 }, G, ['runs', 'hours']), null, 'the same values are no change');
assert.equal(cleared({ how: 'count', flags: {} }, ['runs', 'hours']), 6); assert.equal(cleared({ how: 'headway', flags: { range: true } }, ['runs', 'hours']), 4);
assert.equal(cleared({ how: 'list', flags: { differs: true } }, ['runs', 'hours']), 2); assert.equal(cleared({ how: 'hours', flags: {} }, ['runs', 'hours']), 4);
assert.equal(cleared({ how: 'list', flags: { bad: 1 } }, ['runs']), 0);

// ---- 시내버스 ----
const game = (o = {}) => ({ id: 'city:1', no: '307', same: 1, kind: 'city', est: ['runs', 'hours'], from: '종점', wd: ['05:10', '22:10', 53], names: ['종점', '가', '국제선청사', '나'], calls: [2], last: 3, ...o });
const listed = (o = {}) => ({ no: '307번(해운대구청행)', category: '시내버스', stops: ['공항', '공항입구'], first: '05:15', last: '23:20', interval: '약 20분', ...o });
{ const { entries, left } = matchLocal([listed()], [game()]);
  assert.deepEqual(entries.map(({ row, ...e }) => e), [{ id: 'city:1', anchor: 2, wd: [315, 1400, 55], hol: 0, clear: 6 }]); assert.equal(left.length, 0); }
const why = (row, routes) => { const m = matchLocal([row], routes); assert.equal(m.entries.length, 0); return m.left[0].why; };
assert.match(why(listed({ no: '1009번' }), [game()]), /no game route with this number/);
assert.match(why(listed(), [game({ est: ['stops'] })]), /already official/);
assert.match(why(listed(), [game(), game({ id: 'city:2' })]), /several game routes/, 'a row is the whole number, not one branch');
assert.match(why(listed(), [game({ calls: [3] })]), /ends at the airport/);
assert.match(why(listed({ stops: ['포항역', '공항'] }), [game()]), /not the origin/);
assert.match(why(listed({ stops: undefined }), [game()]), /direction unknown/);
assert.match(why(listed({ interval: '※ 운휴 중' }), [game()]), /halted/);
// 기점에서 떠나는 줄은 기점이 같을 때만, 그리고 그 번호의 갈래가 하나일 때만
assert.equal(matchLocal([listed({ stops: ['종점', '공항'] })], [game()]).entries[0].anchor, 0);
assert.match(why(listed({ stops: ['종점', '공항'] }), [game({ same: 2 })]), /several game routes/);
// 공항에서 떠나는 줄이 먼저 쓰이고, 같은 노선에 두 번 얹지 않는다
{ const m = matchLocal([listed({ stops: ['종점', '공항'], first: '04:00' }), listed()], [game()]); assert.equal(m.entries.length, 1); assert.equal(m.entries[0].wd[0], 315); assert.match(m.left[0].why, /already filled/); }

// ---- 시외, 리무진 ----
const S = (...n) => n.map(short => ({ full: short + '터미널', short }));
const line = (o = {}) => ({ kind: 'airport', id: 'a', est: ['runs'], wd: ['07:20', '22:30', 27], one: false, at: 0, stops: S('김해국제공항', '동대구'), ...o });
const bus = (o = {}) => ({ no: '동대구행', category: '시외버스', stops: ['- 김해공항', '동대구'], cash: 11600, first: '07:00', last: '22:30', interval: '약 30분 (일 30회)', ...o });
assert.ok(isCoach(bus()) && isCoach({ category: '리무진 버스' }) && !isCoach({ category: '시내버스(여수방향)' }));
assert.deepEqual(matchCoach([bus()], [line()]).entries.map(({ row, ...e }) => e), [{ from: '김해국제공항', to: '동대구', anchor: '김해국제공항', wd: [440, 1350, 30], clear: 2, fare: 11600 }]);
// 공항이 게임 노선의 끝에 적혀 있으면 돌아가는 쪽에 얹는다
assert.deepEqual(matchCoach([bus({ no: '구미 리무진버스', stops: ['대구국제공항', '구미시외버스 터미널'] })], [line({ stops: S('구미', '대구공항'), at: 1 })]).entries.map(e => [e.from, e.to, e.anchor]), [['대구공항', '구미', '대구공항']]);
assert.equal(matchCoach([bus()], [line({ stops: S('동대구', '김해국제공항'), at: 1, one: true })]).entries.length, 0, 'a one-way line to the airport does not leave it');
// 여러 곳을 묶은 줄: 마지막 곳의 노선에 시각은 얹고, 요금은 어느 곳 것인지 몰라 쓰지 않는다
{ const e = matchCoach([bus({ no: '창원/마산행', stops: ['- 김해공항', '창원/마산'] })], [line({ stops: S('김해국제공항', '창원', '마산') })]).entries[0]; assert.equal(e.to, '마산'); assert.equal(e.fare, 0); }
// 게임 시각이 공식이면 요금만
{ const e = matchCoach([bus()], [line({ est: [] })]).entries[0]; assert.equal(e.wd, 0); assert.equal(e.fare, 11600); }
// 공항으로 오는 줄: 기점이 같아야 하고 요금은 쓰지 않는다
{ const e = matchCoach([bus({ no: '동대구→김해국제공항', stops: ['동대구', '김해공항'] })], [line()]).entries[0]; assert.deepEqual([e.from, e.to, e.anchor, e.fare], ['동대구', '김해국제공항', '동대구', 0]); }
assert.match(matchCoach([bus({ no: '진주', stops: ['부산(서부)', '김해공항', '진주터미널'] })], [line()]).left[0].why, /not an end/);
assert.match(matchCoach([bus({ interval: '7:50\n**코로나19 관련, 부분 결행 및 감회운행중' })], [line()]).left[0].why, /reduced/);
assert.match(matchCoach([bus({ no: '통영행', stops: [] })], [line()]).left[0].why, /no game coach line/);

console.log('[PASS] airport bus rows are fitted only onto existing game routes: terminal stop distance, number, direction, estimated fields, coach ends and fares');
