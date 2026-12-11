// 도시 뉴스,이벤트 (public/news/news.js): 달력, 시뮬레이션 정체, 결정성, 데이터 모양
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { dayEvents, kstDay, pulseAt } from '../public/news/news.js';

const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8'));
const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8'));
const MK = JSON.parse(fs.readFileSync('public/data/seoul-markets.json', 'utf8'));
const at = s => Date.parse(s + '+09:00');
const ev = s => dayEvents(at(s), J, PU, MK);

assert.equal(PU.gus.length, 25, '25 districts');
assert.ok(PU.est && PU.dep.length === 24 && PU.od.length >= 24, 'pulse shape');
for (const g of PU.gus) for (const k of ['wd', 'we', 'ow', 'oe']) assert.equal(g[k].length, 24, g.n + k);
assert.equal(kstDay(at('2026-12-31T23:30')).md, '1231');
assert.equal(kstDay(at('2027-01-01T00:10')).md, '0101');

// 결정성: 같은 날이면 같은 목록
assert.deepEqual(ev('2026-12-14T09:00'), ev('2026-12-14T21:00'));

// 평일: 출퇴근 정체는 시뮬레이션 출발 분포에서, 사고도 몇 건
const mon = ev('2026-12-14T09:00');
const jams = mon.filter(e => e.k === 'jam');
assert.ok(jams.length >= 6, 'weekday rush jams ' + jams.length);
assert.ok(jams.every(e => e.sim && e.od && e.jam > 0 && e.jam <= 1 && Number.isFinite(e.x)), 'jam fields');
assert.ok(jams.some(e => new Date(e.s + 9 * 36e5).getUTCHours() === 8), 'morning jam at 8');
assert.ok(jams.some(e => new Date(e.s + 9 * 36e5).getUTCHours() === 18), 'evening jam at 18');
let acc = 0; for (let d = 1; d <= 28; d++) acc += ev(`2027-03-${String(d).padStart(2, '0')}T12:00`).filter(e => e.k === 'acc' || e.k === 'sub').length;
assert.ok(acc > 60 && acc < 260, 'accidents per month ' + acc);

// 명절: 2027 설날(2월 7일) 전날 귀성 정체, 당일 시내 한산
const eve = ev('2027-02-06T10:00'), sd = ev('2027-02-07T10:00');
assert.ok(eve.some(e => e.k === 'hol' && e.jam >= .8 && /귀성/.test(e.n)), 'seollal exodus');
assert.ok(sd.some(e => e.k === 'hol' && e.city === .55), 'seollal day quiet');
assert.ok(!sd.some(e => e.k === 'jam' && /출근/.test(e.n)), 'no commute jams on holiday');
assert.ok(ev('2027-02-04T12:00').some(e => e.k === 'mkt'), 'markets busy before holiday');
// 추석 2027-09-15, 다음날 귀경
assert.ok(ev('2027-09-16T15:00').some(e => /귀경/.test(e.n)), 'chuseok return');

// 축제: 2026-10-03(토, 첫째 토요일) 불꽃 축제와 개천절, 4월 벚꽃, 12월 31일 제야의 종
const oct3 = ev('2026-10-03T19:00');
assert.ok(oct3.some(e => e.id.startsWith('fest:fireworks')), 'fireworks first Saturday of October');
assert.ok(oct3.some(e => /개천절/.test(e.n)), 'national foundation day');
assert.ok(!ev('2026-10-10T19:00').some(e => e.id.startsWith('fest:fireworks')), 'fireworks only once');
assert.ok(ev('2027-04-08T12:00').filter(e => /벚꽃|봄꽃/.test(e.n)).length === 2, 'cherry blossom festivals');
assert.ok(ev('2026-12-31T22:00').some(e => /제야/.test(e.n)), 'new year bell');
assert.ok(ev('2027-03-21T08:00').some(e => /마라톤/.test(e.n)), 'marathon on 3rd Sunday of March');

// 체류 인구: 평일 낮 강남구가 새벽보다 많다
const gn = pulseAt(PU, at('2026-12-14T14:00'), false).find(g => g.n === '강남구');
assert.ok(gn.sim > gn.night * 1.3 && gn.obs > 0, 'gangnam daytime inflow');

// 문구: 금지 문장부호 없음, 실존 정치인 이름 없음 (간단 점검)
const txt = fs.readFileSync('public/data/news/events.json', 'utf8') + fs.readFileSync('public/news/news.js', 'utf8');
for (const c of [0x2014, 0x2013, 0xb7]) assert.ok(!txt.includes(String.fromCharCode(c)), 'forbidden punctuation ' + c.toString(16));
assert.ok(!/대통령|시장 [가-힣]{2,3}|국회의원/.test(fs.readFileSync('public/data/news/events.json', 'utf8')), 'no politicians');
console.log('news ok:', mon.length, 'events on a weekday,', jams.length, 'sim jams,', acc, 'incidents in 28 days');

// 전국 (public/data/news/korea.json)
const KR = JSON.parse(fs.readFileSync('public/data/news/korea.json', 'utf8'));
const kv = s => dayEvents(at(s), J, PU, MK, undefined, KR);
const atlas = JSON.parse(fs.readFileSync('public/data/korea-atlas.json', 'utf8'));
assert.equal(KR.reg.length, atlas.regions.length, 'korea.json reg mirrors korea-atlas regions (rerun the copy if atlas changed)');
assert.equal(Object.keys(KR.sido).length, 17, '17 sido');
for (const f of KR.fest) assert.ok(KR.sido[f.sd], 'fest sido ' + f.id);
for (const o of KR.o5) assert.ok(KR.sido[o[1]] && o[4].length === 2 && (o[4][1] - o[4][0] + 10) % 10 === 5, 'five-day market ' + o[0]);
const jinhae = kv('2027-03-28T12:00');
assert.ok(jinhae.some(e => e.id.startsWith('fest:jinhae') && e.sd === '경남'), 'jinhae festival');
assert.ok(kv('2027-01-15T10:00').some(e => e.id.startsWith('fest:hwacheon')), 'hwacheon ice festival');
assert.ok(kv('2026-11-14T19:00').some(e => e.id.startsWith('fest:busan-fireworks')), 'busan fireworks 2nd Saturday of November');
const d4 = kv('2026-12-14T10:00'), d9 = kv('2026-12-19T10:00');
assert.ok(d4.some(e => /모란/.test(e.n)) && d9.some(e => /모란/.test(e.n)) && !kv('2026-12-15T10:00').some(e => /모란/.test(e.n)), 'moran market on 4 and 9');
assert.ok(kv('2027-02-06T10:00').filter(e => e.hw && /하행/.test(e.n)).length === KR.hw.out.length, 'seollal eve expressway outbound');
assert.ok(kv('2027-02-08T15:00').some(e => e.hw && /상행/.test(e.n)), 'seollal return expressway');
assert.ok(kv('2027-07-17T09:00').some(e => /나들이/.test(e.n)), 'summer Saturday leisure jam');
assert.ok(d4.some(e => /부산 서면/.test(e.n)) && !kv('2026-12-13T10:00').some(e => /부산 서면/.test(e.n)), 'big city weekday jams only');
let wxN = 0, ty = 0; for (let d = 1; d <= 31; d++) { const L = kv(`2027-07-${String(d).padStart(2, '0')}T12:00`); wxN += L.filter(e => e.reg).length; }
for (let d = 1; d <= 30; d++) ty += kv(`2027-09-${String(d).padStart(2, '0')}T12:00`).some(e => e.wk === 'typhoon') ? 1 : 0;
assert.ok(wxN > 20 && wxN < 200, 'july regional alerts ' + wxN);
assert.ok(ty <= 6, 'typhoon days in September ' + ty);
assert.ok(!kv('2027-07-10T12:00').some(e => e.reg && e.sd === '서울'), 'Seoul alerts come from live weather only');
assert.ok(kv('2026-12-14T09:00').filter(e => !e.sd).every(e => e.k === 'hol'), 'only national holidays lack a sido');
const tk = fs.readFileSync('public/data/news/korea.json', 'utf8');
for (const c of [0x2014, 0x2013, 0xb7]) assert.ok(!tk.includes(String.fromCharCode(c)), 'korea.json punctuation');
console.log('korea news ok:', jinhae.length, 'events on 2027-03-28,', wxN, 'regional alerts in July,', ty, 'typhoon days in Sept 2027');

// 서울 밖 시민 시뮬레이션 맥박(pulses) 연결: 같은 모양 파일에 sd가 있으면 그 시도 정체가 나온다
const fake = { ...PU, sd: '부산', gus: PU.gus.map(g => ({ ...g, n: '부산 ' + g.n, la: g.la - 2.4, lo: g.lo + 2.1 })) };
const withB = dayEvents(at('2026-12-14T09:00'), J, PU, MK, undefined, { ...KR, _pulses: [fake] });
assert.ok(withB.some(e => e.sim && e.sd === '부산' && /부산/.test(e.n)), 'regional pulse jams');
assert.equal(withB.filter(e => e.sim && !e.pu).length, jams.length, 'Seoul jams unchanged with a regional pulse');
console.log('regional pulse hook ok');
