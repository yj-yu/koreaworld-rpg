// 도시 뉴스,이벤트 (public/news/news.js): 달력, 시뮬레이션 정체, 결정성, 데이터 모양
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { dayEvents, kstDay, pulseAt, wxCityFactor } from '../public/news/news.js';

const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8'));
const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8'));
const MK = JSON.parse(fs.readFileSync('public/data/seoul-markets.json', 'utf8'));
const at = s => Date.parse(s + '+09:00');
const ev = s => dayEvents(at(s), J, PU, MK);

assert.ok(!ev('2027-02-04T12:00').some(e => e.id.startsWith('mkt:myeongdong-central:')));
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
assert.ok(ev('2033-09-08T12:00').some(e => e.k === 'hol' && e.city === .55), 'Chuseok in a leap eleventh month year');
assert.ok(ev('2046-02-05T10:00').some(e => e.k === 'hol' && /귀성/.test(e.n)), 'Seollal at the end of the replay window');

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
assert.ok(kv('2027-01-09T10:00').some(e => e.id.startsWith('fest:hwacheon') && e.crowd === 3), 'hwacheon ice festival 2027 start (TourAPI)');
assert.ok(!kv('2027-02-01T10:00').some(e => e.id.startsWith('fest:hwacheon')), 'hwacheon ice festival ends Jan 31 in 2027');
assert.ok(kv('2026-11-07T19:00').some(e => e.id.startsWith('fest:busan-fireworks')), 'busan fireworks 2026 TourAPI verified date (Nov 7)');
assert.ok(!kv('2026-11-14T19:00').some(e => e.id.startsWith('fest:busan-fireworks')), 'no false positive on Nov 14 in 2026');
assert.ok(kv('2028-11-11T19:00').some(e => e.id.startsWith('fest:busan-fireworks')), 'busan fireworks falls back to 2nd Saturday of November in other years');
assert.ok(kv('2026-11-21T19:00').some(e => e.id.startsWith('fest:pohang-light')), 'pohang light 2026 rescheduled date (Nov 21)');
assert.ok(kv('2026-09-24T15:00').some(e => e.id.startsWith('fest:andong-mask')), 'andong mask 2026 verified opening (Sep 24)');
assert.ok(kv('2026-02-01T14:00').some(e => e.id.startsWith('fest:taebaek-snow')), 'taebaek snow 2026 verified closing (Feb 1)');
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
assert.ok(kv('2026-12-14T09:00').filter(e => !e.sd).every(e => e.k === 'hol' || e.k === 'flu' || e.k === 'tax' || e.k === 'dui' || e.k === 'dplan' || e.k === 'nye' || e.k === 'memorial' || e.k === 'rules' || e.k === 'bok' || e.k === 'boreum' || e.k === 'parcel' || e.k === 'suneung' || e.k === 'stockday' || e.k === 'cult' || e.k === 'summer'), 'only national notices (holidays, flu advisory, tax calendar, culture day) lack a sido');
const tk = fs.readFileSync('public/data/news/korea.json', 'utf8');
for (const c of [0x2014, 0x2013, 0xb7]) assert.ok(!tk.includes(String.fromCharCode(c)), 'korea.json punctuation');
console.log('korea news ok:', jinhae.length, 'events on 2027-03-28,', wxN, 'regional alerts in July,', ty, 'typhoon days in Sept 2027');

// 서울 밖 시민 시뮬레이션 맥박(pulses) 연결: 같은 모양 파일에 sd가 있으면 그 시도 정체가 나온다
const fake = { ...PU, sd: '부산', gus: PU.gus.map(g => ({ ...g, n: '부산 ' + g.n, la: g.la - 2.4, lo: g.lo + 2.1 })) };
const withB = dayEvents(at('2026-12-14T09:00'), J, PU, MK, undefined, { ...KR, _pulses: [fake] });
assert.ok(withB.some(e => e.sim && e.sd === '부산' && /부산/.test(e.n)), 'regional pulse jams');
assert.equal(withB.filter(e => e.sim && !e.pu).length, jams.length, 'Seoul jams unchanged with a regional pulse');
console.log('regional pulse hook ok');

{ for (const [d, n] of [['2026-02-16', 0], ['2026-02-17', 1], ['2026-02-18', 1], ['2026-02-19', 0], ['2026-09-25', 1]]) assert.equal(kv(d + 'T09:00').filter(e => e.k === 'lunarMetro').length, n, 'lunar late subway ' + d); }
{ const nn = kv('2026-12-31T09:00').filter(e => e.k === 'nye'); assert.equal(nn.length, 1, 'nye metro notice on 12/31'); assert.ok(!nn[0].sd); assert.equal(kv('2026-12-14T09:00').filter(e => e.k === 'nye').length, 0); console.log('news nye ok'); }

{ const rr = kv('2027-01-03T09:00').filter(e => e.k === 'rules'); assert.equal(rr.length, 1, 'new rules notice'); assert.ok(/10,700/.test(rr[0].b) && /10 %/.test(rr[0].b) && /만 10세 미만/.test(rr[0].b) && /21,210원/.test(rr[0].b)); assert.equal(kv('2027-01-08T09:00').filter(e => e.k === 'rules').length, 0);
  const { LAW } = await import('../public/economy/econ-core.js'), { ratesAt } = await import('../public/lib/kr-paycheck.js');
  for (const R of J.newRules.rows) { assert.equal(LAW.find(l => l.date === R.from)?.patch.minWage, R.wage, 'wage = LAW'); assert.equal(Math.round(ratesAt(Date.parse(R.from + 'T03:00:00Z')).np * 2 * 1000) / 10, R.np, 'np = RATES'); const { CHILD_ALLOW } = await import('../public/lib/kr-paycheck.js'); assert.equal(CHILD_ALLOW.under.find(u => u[0] === R.from.slice(0, 7))?.[1], R.ca, 'ca = CHILD_ALLOW'); const { clinicFee } = await import('../public/lib/clinic-copay.js'); assert.equal(clinicFee('진료 받기 (본인부담금)', Date.parse(R.from + 'T03:00:00Z')).fee, R.dr, 'dr = CLINIC'); }
  console.log('news rules ok'); }

{ const b = kv('2026-07-15T09:00').filter(e => e.k === 'bok'); assert.equal(b.length, 1); assert.equal(b[0].n, '오늘은 초복'); assert.equal(kv('2026-08-14T09:00').find(e => e.k === 'bok')?.n, '오늘은 말복'); assert.equal(kv('2026-07-16T09:00').filter(e => e.k === 'bok').length, 0);
  const { boknal } = await import('../public/lib/kr-holidays.js'); assert.deepEqual(boknal(2026), { cho: '0715', jung: '0725', mal: '0814' }); assert.deepEqual(boknal(2027), { cho: '0720', jung: '0730', mal: '0809' }); assert.deepEqual(boknal(2028), { cho: '0714', jung: '0724', mal: '0813' });
  console.log('news bok ok'); }

{ const { daeboreum } = await import('../public/lib/kr-holidays.js'); assert.equal(daeboreum(2026), '0303'); assert.equal(daeboreum(2027), '0221'); assert.equal(daeboreum(2028), '0210');
  assert.equal(kv('2027-02-21T09:00').filter(e => e.k === 'boreum').length, 1); assert.equal(kv('2027-02-20T09:00').filter(e => e.k === 'boreum').length, 0); console.log('news boreum ok'); }
assert.ok(fs.readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8').includes("e.k === 'hol' || e.k === 'fest' || e.k === 'bok' || e.k === 'boreum' || e.k === 'suneung' || e.k === 'rules' || (e.k === 'monsoon' && e.sd === mySido() && e.id.startsWith('monsoon:start'))"), 'upcoming tab lists dog days and daeboreum');
{ assert.equal(kv('2027-08-13T09:00').filter(e => e.k === 'parcel').length, 1); assert.equal(kv('2027-08-15T09:00').filter(e => e.k === 'parcel').length, 0); const { PARCEL_OFF } = await import('../public/traffic-ext/freight.js'); assert.deepEqual(PARCEL_OFF, ['0814']); console.log('news parcel ok'); }
{ assert.equal(kv('2026-11-19T09:00').filter(e => e.k === 'suneung').length, 1); assert.equal(kv('2026-11-20T09:00').filter(e => e.k === 'suneung').length, 0); console.log('news suneung ok'); }
{ const st = d => kv(d + 'T09:00').filter(e => e.k === 'stockday');
  for (const d of ['2026-12-30', '2026-12-31']) { assert.equal(st(d).length, 1, d); assert.match(st(d)[0].n, /증시 휴장, 은행은 평소대로/); }
  for (const d of ['2026-12-29', '2027-01-01', '2027-01-05']) assert.equal(st(d).length, 0, d);
  assert.match(st('2027-01-04')[0].n, /증시는 10시/); assert.match(st('2027-01-04')[0].b, /은행은 평소대로 9시/); console.log('news stockday ok'); }
assert.equal(kv('2026-11-19T09:00').filter(e => e.k === 'stockday').length, 0, 'suneung day opening hours are in the suneung notice, not the new year one');
{ const m = s => kv(s).filter(e => e.k === 'monsoon');
  assert.deepEqual(m('2027-06-19T09:00').map(e => e.sd), ['제주'], 'jeju first'); assert.ok(m('2027-06-23T09:00').some(e => e.sd === '부산') && !m('2027-06-23T09:00').some(e => e.sd === '서울'));
  assert.ok(m('2027-06-25T09:00').some(e => e.sd === '서울' && /장마철 들어서요/.test(e.n))); assert.ok(m('2027-07-26T09:00').some(e => e.sd === '서울' && /끝나 가요/.test(e.n))); assert.equal(m('2027-07-01T09:00').length, 0); console.log('news monsoon ok'); }
// 서해안 사리 물때(7물때식 6~8물): 인천, 경기, 충남, 전북, 전남에 갯벌 고립 조심 한 건씩, 조금 날은 없음 (2026-12-24 음력 16일 7물, 12-16 음력 8일 조금)
{ const s = d => kv(d).filter(e => e.k === 'sari');
  assert.deepEqual(s('2026-12-24T09:00').map(e => e.sd), ['인천', '경기', '충남', '전북', '전남']); assert.match(s('2026-12-24T09:00')[0].b, /물때 7물/);
  assert.equal(s('2026-12-16T09:00').length, 0); assert.ok(!s('2026-12-24T09:00').some(e => e.sd === '부산'));
  const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')), t = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8')).t?.sari ?? J.t?.sari; assert.ok(!t || (en[t[1]] && en[t[2]])); console.log('news sari ok'); }
// 여름 휴가 절정 첫 사흘(7/25~27) 전국 소식 summer, 그 뒤는 없음
{ const a = kv('2027-07-26T09:00').filter(e => e.k === 'summer'), b = kv('2027-08-01T09:00').filter(e => e.k === 'summer'); assert.equal(a.length, 1); assert.equal(b.length, 0); console.log('summer news OK'); }
{ const a = kv('2027-06-06T09:00').filter(e => e.k === 'memorial'), b = kv('2027-06-07T09:00').filter(e => e.k === 'memorial'); assert.equal(a.length, 1); assert.equal(b.length, 0); assert.ok(!a[0].sd); assert.ok(a[0].t - a[0].s <= 5 * 36e5); console.log('memorial news OK'); }
// 프로야구 홈 경기(korea.json ball, 추정): 시즌 안 화~일만, 잠실은 거의 매일, 평일 18:30 시작이면 17시부터, 시즌 밖과 월요일은 없음
{ const g = s => kv(s).filter(e => e.k === 'ball');
  assert.equal(g('2027-06-07T12:00').length, 0, '월요일'); assert.equal(g('2027-12-08T12:00').length, 0, '시즌 밖');
  let n = 0, jam = 0; for (let d = 1; d <= 30; d++) { const ds = `2027-06-${String(d).padStart(2, '0')}T12:00`, a = g(ds); if (new Date(Date.parse(ds + '+09:00')).getUTCDay() === 1) continue; n += a.length; jam += a.some(e => e.n.includes('잠실')); }
  assert.ok(n > 80 && n < 160, 'games in June ' + n); assert.ok(jam >= 20, 'jamsil ' + jam);
  const wd = g('2027-06-09T12:00')[0]; assert.equal((wd.s - Date.parse('2027-06-09T00:00+09:00')) / 36e5, 17); assert.ok(wd.crowd > 2 && wd.x != null && wd.sd);
  const su = g('2027-06-13T12:00')[0]; assert.equal((su.s - Date.parse('2027-06-13T00:00+09:00')) / 36e5, 12.5); console.log('baseball news OK', n); }
// 가을야구(korea.json ball.post, 추정): 10월 4~31일 하루 많아야 한 경기(월요일도), 경기 있는 날 15~30일, 매진 붐빔 2.9, 11월은 없음
{ const g = s => kv(s).filter(e => e.k === 'ball'); let days = 0;
  for (let d = 1; d <= 31; d++) { const a = g(`2027-10-${String(d).padStart(2, '0')}T12:00`); assert.ok(a.length <= 1, 'one game ' + d); if (d < 4) assert.equal(a.filter(e => e.post).length, 0); if (a.length && d >= 4) { days++; assert.ok(a[0].post && (a[0].crowd === 2.9 || a[0].ro)); } }
  assert.ok(days >= 15 && days <= 30, 'postseason days ' + days); assert.equal(g('2027-11-10T12:00').length, 0); console.log('postseason OK', days); }
// 우천 취소: 평년 날씨 모형(climWeek)이 경기 시간에 비를 내면 돔 아닌 구장은 취소 소식(붐빔 없음), 돔은 그대로
{ globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 15, to: 23 }] } };
  const a = kv('2027-06-09T12:00').filter(e => e.k === 'ball'); assert.ok(a.length > 0); for (const e of a) assert.equal(!!e.ro, !e.n.includes('돔'), e.n); assert.ok(a.filter(e => e.ro).every(e => !e.crowd));
  globalThis.__game = { weather: { climWeek: () => [{ wet: false }] } }; assert.ok(kv('2027-06-10T12:00').filter(e => e.k === 'ball').every(e => !e.ro)); delete globalThis.__game; console.log('rain-out OK'); }
// 프로축구(korea.json foot, 추정): 3~11월 토, 일만, 여름은 19시
{ const g = s => kv(s).filter(e => e.k === 'foot'); assert.equal(g('2027-06-09T12:00').length, 0, '평일'); assert.equal(g('2027-12-11T12:00').length, 0, '시즌 밖');
  let n = 0; for (const d of ['2027-04-03', '2027-04-04', '2027-04-10', '2027-04-11', '2027-04-17', '2027-04-18']) n += g(d + 'T12:00').length; assert.ok(n >= 8 && n <= 35, 'april weekend matches ' + n);
  for (const e of g('2027-07-10T12:00')) assert.equal((e.s - Date.parse('2027-07-10T00:00+09:00')) / 36e5, 17.5); console.log('football news OK', n); }
{ const PF = JSON.parse(fs.readFileSync('public/data/phone-feed.json', 'utf8')), EN = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')); for (const k of ['ball', 'foot', 'hall', 'sunrise', 'ski', 'beach']) { assert.ok(PF.n[k]?.length >= 3, k); for (const x of PF.n[k]) assert.ok(EN[x], x); } console.log('sports feed OK'); }
// 겨울 실내 프로 경기(korea.json hall): 10월 중순~4월 초(해 넘김), 여름엔 없음, 평일 19시
{ const g = s => kv(s).filter(e => e.k === 'hall'); assert.equal(g('2027-07-14T12:00').length, 0); let n = 0; for (let d = 6; d <= 12; d++) n += g(`2027-01-${String(d).padStart(2, '0')}T12:00`).length; assert.ok(n >= 10 && n <= 45, 'winter week ' + n);
  for (const e of g('2027-01-13T12:00')) assert.equal((e.s - Date.parse('2027-01-13T00:00+09:00')) / 36e5, 18); assert.ok(g('2027-01-13T12:00').some(e => /농구|배구/.test(e.n))); console.log('indoor leagues OK', n); }
// 새해 해맞이(korea.json fest sunrise-*, 추정): 1월 1일 그 자리 해 뜨기 1.75시간 전부터 뜬 뒤 0.75시간까지(lib/sun-times), 동해안, 제주, 서울 산 일곱 곳, 1월 2일은 없음
{ const g = s => kv(s).filter(e => e.k === 'fest' && e.id.startsWith('fest:sunrise-'));
  const a = g('2027-01-01T06:30'); assert.equal(a.length, 7, 'sunrise spots ' + a.length); for (const e of a) { assert.equal(e.fk, 'sunrise'); const s0 = (e.s - Date.parse('2027-01-01T00:00+09:00')) / 36e5, t0 = (e.t - Date.parse('2027-01-01T00:00+09:00')) / 36e5; assert.ok(s0 > 5.6 && s0 < 6.1 && Math.abs(t0 - s0 - 2.5) < 1e-6, e.id + ' ' + s0 + ' ' + t0); assert.ok(e.crowd >= 2 && e.x != null && e.sd); }
  assert.equal(g('2027-01-02T06:30').length, 0);
  const S = Object.fromEntries(a.map(e => [e.id.split(':')[1], (e.s - Date.parse('2027-01-01T00:00+09:00')) / 36e5 + 1.75])); assert.ok(S['sunrise-ganjeolgot'] < S['sunrise-jeongdongjin'] && S['sunrise-jeongdongjin'] < S['sunrise-achasan'], JSON.stringify(S)); /* 간절곶 7:31, 정동진 7:39, 아차산 7:46 */
  const eve = g('2026-12-31T18:00'); assert.equal(eve.length, 6, 'east coast and jeju sunrise eve spots ' + eve.length);
  assert.ok(eve.every(e => e.id.includes(':eve:') && e.crowd > 1.5 && e.sd !== '서울'), 'sunrise eve arrival excludes Seoul Achasan');
  console.log('new year sunrise OK'); }
// 제야의 종(korea.json fest bell-*, 추정): 12월 31일 22시부터 부산, 대구, 광주(서울 보신각은 events.json)
{ const a = kv('2027-12-31T22:30').filter(e => e.k === 'fest' && /^fest:bell-/.test(e.id)); assert.equal(a.length, 3, 'bells ' + a.length); for (const e of a) assert.ok(e.sd && e.x != null && e.crowd > 2);
  assert.equal(kv('2027-12-30T22:30').filter(e => /^fest:bell-/.test(e.id)).length, 0); console.log('new year bells OK'); }
// 겨울 스키장(korea.json ski, 추정): 12월~3월 10일, 아홉 곳, 쉬는 날 붐빔 2와 길 막힘, 평일은 작은 소식, 설 당일과 여름은 없음
{ const g = s => kv(s).filter(e => e.k === 'ski'); const sat = g('2027-01-09T10:00'), wed = g('2027-01-13T10:00');
  assert.equal(sat.length, 9); assert.ok(sat.every(e => e.crowd === 2 && e.jam > .5 && e.x != null && !e.minor)); assert.ok(wed.every(e => e.crowd < 2 && e.minor));
  assert.equal(g('2027-07-10T10:00').length, 0); assert.equal(g('2027-03-20T10:00').length, 0); assert.equal(g('2027-02-07T10:00').length, 0, '설날'); console.log('ski OK'); }
// 해수욕장(korea.json beach, 추정): 7~8월 열 곳, 쉬는 날 붐빔 2.2와 길 막힘, 평일 작게, 평년 날씨 모형 낮 비면 한산(붐빔 없음), 6월과 9월은 없음
{ const g = s => kv(s).filter(e => e.k === 'beach'); const sat = g('2027-07-17T12:00');
  assert.equal(sat.length, 10); assert.ok(sat.every(e => e.crowd === 2.2 && e.jam > .4 && e.x != null && !e.minor)); assert.ok(g('2027-07-14T12:00').every(e => e.crowd < 2 && e.minor));
  assert.equal(g('2027-06-26T12:00').length, 0); assert.equal(g('2027-09-04T12:00').length, 0);
  globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 11, to: 15 }] } }; assert.ok(g('2027-07-24T12:00').every(e => e.ro && !e.crowd)); delete globalThis.__game; assert.match(fs.readFileSync('public/phone/feed.js', 'utf8'), /filter\(e => e\?\.n && !e\.minor && !e\.ro\)/); console.log('beach OK'); }
// 벚꽃 축제(fest bloom: 그 위도 bloomAt 0.5 이상, 추정; 진해 군항제는 정해진 날짜): 하동이 경주보다 먼저(여의도는 서울 events.json, 진해는 정해진 날짜), 각 축제 한 해 7~12일, 2월과 5월은 없음
{ const days = id => { const out = []; for (let d = 0; d < 80; d++) { const t = Date.parse('2027-03-01T03:00Z') + d * 864e5, ds = new Date(t + 9 * 36e5).toISOString().slice(0, 10) + 'T12:00'; if (kv(ds).some(e => e.id.startsWith('fest:' + id + ':'))) out.push(d); } return out; };
  const gj = days('gyeongju-blossom'), hd = days('hadong-blossom'); for (const a of [gj, hd]) assert.ok(a.length >= 7 && a.length <= 12, 'bloom days ' + a.length);
  assert.ok(hd[0] < gj[0], 'south first ' + hd[0] + ' ' + gj[0]); assert.equal(kv('2027-02-20T12:00').filter(e => /blossom/.test(e.id)).length, 0); assert.equal(kv('2027-05-20T12:00').filter(e => /blossom/.test(e.id)).length, 0); console.log('blossom fests OK', hd[0], gj[0]); }
// 얼음 축제(fest ice): 평년 날씨 모형 지난 이레 평균이 ICE_FEST_C 넘으면 미뤄짐 소식(붐빔 없음), 추우면 그대로
{ const g = () => kv('2027-01-15T12:00').filter(e => e.id.startsWith('fest:hwacheon-ice:'));
  globalThis.__game = { weather: { climWeek: (t, n) => Array.from({ length: n }, () => ({ hi: 5, lo: -3 })) } }; let a = g(); assert.equal(a.length, 1); assert.ok(a[0].ro && !a[0].crowd);
  globalThis.__game = { weather: { climWeek: (t, n) => Array.from({ length: n }, () => ({ hi: -1, lo: -12 })) } }; a = g(); assert.ok(a[0].crowd > 2 && !a[0].ro); delete globalThis.__game;
  assert.ok(g()[0].crowd > 2, 'no weather: as scheduled'); console.log('ice fest OK'); }
{ const cnt = {}; for (let d = 1; d <= 31; d++) for (const e of kv('2027-05-' + String(d).padStart(2, '0') + 'T12:00').filter(e => /^uni:/.test(e.id))) cnt[e.id.split(':')[1]] = (cnt[e.id.split(':')[1]] || 0) + 1;
  assert.equal(Object.keys(cnt).length, KR.uni.st.length); for (const v of Object.values(cnt)) assert.equal(v, KR.uni.len);
  assert.equal(kv('2027-05-08T12:00').filter(e => /^uni:/.test(e.id)).length, 0); assert.equal(kv('2027-06-01T12:00').filter(e => /^uni:/.test(e.id)).length, 0); console.log('uni fests OK', JSON.stringify(cnt).length); }
// 바깥 축제 비: 평년 날씨 모형이 행사 시간에 비를 내면 인파, 정체 FEST_WET 몫(취소는 아님)
{ const U = s => kv(s).filter(e => /^uni:/.test(e.id)), day = '2027-05-' + [...Array(20)].map((_, i) => String(10 + i)).find(d => U('2027-05-' + d + 'T12:00').length) + 'T12:00';
  const dry = U(day); globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 18, to: 22 }] } }; const wet = U(day);
  globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 2, to: 6 }] } }; const morn = U(day); delete globalThis.__game;
  assert.ok(dry.length && wet.every((e, i) => e.wet && e.crowd < dry[i].crowd && e.crowd > 1 && !e.ro), 'rain thins the crowd'); assert.ok(morn.every((e, i) => !e.wet && e.crowd === dry[i].crowd), 'rain before the fest: no change');
  globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 0, to: 24 }] } }; const jw = kv('2027-03-28T12:00').filter(e => /jinhae/.test(e.id)); delete globalThis.__game;
  const jd = kv('2027-03-28T12:00').filter(e => /jinhae/.test(e.id)); assert.ok(jw.length && jw[0].crowd < jd[0].crowd && jw[0].wet); console.log('wet fests OK', dry[0].crowd, wet[0].crowd); }
{ const F = s => kv(s).filter(e => e.k === 'foot'); let d0; for (let d = 1; d < 30 && !d0; d++) { const s = '2027-06-' + String(d).padStart(2, '0') + 'T12:00'; if (F(s).length) d0 = s; }
  const dry = F(d0); globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 0, to: 24 }] } }; const wet = F(d0); delete globalThis.__game;
  assert.ok(wet.every((e, i) => e.wet && !e.ro && e.crowd < dry[i].crowd && e.crowd > 1.8)); console.log('wet football OK', wet[0].crowd); }
{ const S = () => kv('2027-04-05T12:00').filter(e => /^fest:(yeouido|seokchon)/.test(e.id)), dry = S(); globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 0, to: 24 }] } }; const wet = S(); delete globalThis.__game;
  assert.ok(dry.length && wet.every((e, i) => e.wet && e.crowd < dry[i].crowd)); console.log('wet seoul fests OK', dry.length); }
// 잠실: 서울 고정 일정(events.json ballpark)과 전국 프로야구(korea.json ball)가 겹쳐 두 번 붐비지 않게
{ const d = '2027-06-10T12:00'; assert.equal(kv(d).filter(e => /^fest:ballpark/.test(e.id)).length, 0); assert.ok(ev(d).some(e => /^fest:ballpark/.test(e.id)), 'Seoul only: the fixed schedule stays'); console.log('jamsil once OK'); }
// 설, 추석 연휴 사흘 고속도로 통행료 면제 소식(2027 설날 2월 7일: 6~8일)
{ const tf = s => ev(s).filter(e => e.k === 'toll').length; assert.deepEqual(['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09'].map(d => tf(d + 'T12:00')), [0, 1, 1, 1, 0]); console.log('toll-free OK'); }
// 태풍 특보 날(평년 모형 ty >= TY_WARN): 바깥 축제, 대학 축제, 프로축구가 소식에서 빠짐
{ const pick = s => kv(s).filter(e => /^(uni:|kl:|fest:(yeouido|seokchon|jinhae))/.test(e.id)).length, days = ['2027-04-05', '2027-03-28', '2027-05-15', '2027-05-16', '2027-05-22', '2027-06-05', '2027-06-06'].map(d => d + 'T12:00');
  const dry = days.reduce((a, d) => a + pick(d), 0); globalThis.__game = { weather: { climWeek: () => [{ wet: true, from: 0, to: 24, ty: .5 }] } }; const ty = days.reduce((a, d) => a + pick(d), 0); delete globalThis.__game;
  assert.ok(dry > 3 && ty === 0, `typhoon days: ${dry} -> ${ty}`); console.log('typhoon cancels OK', dry); }

// 미세먼지 비상저감조치 소식: weather liveData.planDay가 그날이면 6~21시, 하루 앞이면 17시부터 예고
{ const g0 = globalThis.__game; globalThis.__game = { weather: { liveData: { planDay: '2026-12-16' } } };
  const a = kv('2026-12-16T09:00').filter(e => e.k === 'dplan'), b = kv('2026-12-15T09:00').filter(e => e.k === 'dplan'), c = kv('2026-12-17T09:00').filter(e => e.k === 'dplan');
  assert.equal(a.length, 1); assert.match(a[0].n, /시행 중/); assert.equal(b.length, 1); assert.match(b[0].n, /내일/); assert.equal(c.length, 0);
  globalThis.__game = g0; console.log('news dplan ok'); }
// 비상저감조치 시민 글 (phone-feed n.dplan, n.dplanEve; 예고는 fk)
{ const F = JSON.parse(fs.readFileSync(new URL('../public/data/phone-feed.json', import.meta.url), 'utf8')); assert.ok(F.n.dplan?.length >= 3 && F.n.dplanEve?.length >= 3);
  const g0 = globalThis.__game; globalThis.__game = { weather: { liveData: { planDay: '2026-12-16' } } }; assert.equal(kv('2026-12-15T09:00').find(e => e.k === 'dplan').fk, 'dplanEve'); globalThis.__game = g0; }
// 서울 연말 막차 연장 소식(12/15~31 월~토, 공휴일 빼고)
{ const n = d => kv(d + 'T21:00').filter(e => e.k === 'yeBus'); assert.equal(n('2026-12-16').length, 1); assert.equal(n('2026-12-16')[0].sd, '서울'); assert.equal(n('2026-12-20').length, 0, '일요일'); assert.equal(n('2026-12-25').length, 0, '성탄절'); assert.equal(n('2026-12-10').length, 0); console.log('news yeBus ok'); }
// 실황 강수 용량 반응(Hill, k=1.5 mm/h) 및 평일/주말 상호작용(wxCityFactor)
{ const we1 = wxCityFactor('wxRain', { live: true, precipMm: 1, rest: true });
  const we15 = wxCityFactor('wxRainL', { live: true, precipMm: 15, rest: true });
  const wd1 = wxCityFactor('wxRain', { live: true, precipMm: 1, rest: false });
  const wd15 = wxCityFactor('wxRainL', { live: true, precipMm: 15, rest: false });
  assert.ok(we15 < we1 && we1 < 1, `weekend rain dose: ${we15} < ${we1}`);
  assert.ok(wd15 < wd1 && wd1 < 1, `weekday rain dose: ${wd15} < ${wd1}`);
  assert.ok(we1 < wd1 && we15 < wd15, 'weekday rain elasticity is smaller than weekend');
  assert.ok(wxCityFactor('wxCold', { rest: true }) < wxCityFactor('wxCold', { rest: false }) && wxCityFactor('wxCold', { rest: false }) < 1);
  assert.equal(wxCityFactor('wxDust', { rest: false }), .8);
  console.log('wxCityFactor dose-response OK', { we1, we15, wd1, wd15 }); }
