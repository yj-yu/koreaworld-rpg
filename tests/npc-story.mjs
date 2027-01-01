#!/usr/bin/env node
// 시민 자기 이야기 (public/npc/npc-story.js): 생활 시뮬 시민의 상태에서만 이야기하고, 정치 이야기는 돌리고, 금지 문장부호가 없다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create as createSim } from '../public/npc/npc-sim.js';
import { create } from '../public/npc/npc-story.js';

const J = JSON.parse(fs.readFileSync('public/data/npc/stories.json', 'utf8'));
const raw = fs.readFileSync('public/data/citizens/capacity.bin'), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const dongs = JSON.parse(fs.readFileSync('public/data/seoul-dongs.json', 'utf8'));
const econBase = JSON.parse(fs.readFileSync('public/data/economy/base.json', 'utf8'));
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), toLL = (x, z) => [37.5665 - z / 110950, 126.978 + x / kx];
const pool = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens.slice(0, 30);
const tiles = []; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) tiles.push([-2 + dx, 1 + dz]);
const S = createSim(buf, { dongs, toLL, econ: false, econBase }); S.prep(tiles, 12.5, false);
const people = Array.from({ length: 40 }, (_, s) => S.who(-2, 1, s, 12.5, false, pool)?.npc).filter(Boolean);
assert.ok(people.length >= 20, 'sim citizens available');

const news = { active: [{ k: 'fest', n: '동네 가을 음악회', p: 2 }, { k: 'post', n: '구청 새 정책 발표', p: 3 }] };
const ST = create(J, { now: () => 12.5, game: () => ({ news }), hobby: () => '산책' });
const BAD = [0x2014, 0x2013, 0xB7].map(c => String.fromCharCode(c));
const clean = s => BAD.every(b => !s.includes(b)) && !/\{|\}|undefined|null|NaN/.test(s);

// A previous job does not imply retirement. A paid helper is not a homemaker.
for (const [occupation, role] of [['사무직', 'x'], ['가사 도우미', 'x'], ['가사', 'h'], ['은퇴', 'r'], ['전직 바텐더, 현재 구직중', 'j'], ['무직', 'j']]) {
  const citizen = { uuid: occupation, displayName: '시민', age: 44, occupation, anchors: {} };
  assert.equal(ST.facts(citizen, {}).rl, role);
  for (const lv of ['L0', 'L1']) {
    const s = ST.tell(citizen, {}, 'job', lv);
    assert.ok(s && clean(s));
    if (role === 'j') assert.doesNotMatch(s, /은퇴|일은 그만|회사에 다|일터|근무|일이 쉽/);
  }
}
// 55세 위 무직은 은퇴를 단정하지 않고 공통 이야기만(u)
for (const occupation of ['무직', '전직 바텐더, 현재 구직중']) {
  const citizen = { uuid: occupation + '60', displayName: '시민', age: 60, occupation, anchors: {} };
  assert.equal(ST.facts(citizen, {}).rl, 'u');
  for (const lv of ['L0', 'L1']) {
    const s = ST.tell(citizen, {}, 'job', lv);
    assert.ok(s && clean(s));
    assert.doesNotMatch(s, /은퇴|일은 그만|회사에 다|일터|근무|일이 쉽/);
  }
}
assert.equal(ST.facts({ age: 72, occupation: '영업 사원' }, {}).rl, 'x');

// 1. 의도 분류
const cases = { '오늘 하루 어떠셨어요?': 'day', '무슨 일 하세요?': 'job', '어디 사세요?': 'home', '가족이랑 같이 사세요?': 'fam', '요즘 별일 없어요?': 'recent', '사는 얘기 좀 들려주세요': 'all', '대통령 어떻게 생각해요?': 'pol', '이번 선거 누구 찍을 거예요?': 'pol', '안녕하세요': null };
for (const [t, k] of Object.entries(cases)) assert.equal(ST.intent(t), k, t);

// 2. 모든 주제, 두 말투에서 빈칸 없는 문장
let jobHits = 0, homeHits = 0, n = 0;
for (const p of people) for (const lv of ['L0', 'L1']) for (const tp of ['day', 'job', 'home', 'fam', 'recent', 'all', 'pol']) {
  const s = ST.tell(p, { activity: 'lunch_local', weather: 'clear', todHour: 12.5 }, tp, lv); n++;
  assert.ok(s.length > 4 && s.length < 400, tp + ': ' + s);
  assert.ok(clean(s), 'clean text: ' + s);
  assert.ok(!/정책|선거|정당/.test(s), 'no politics: ' + s);
  if (tp === 'job' && p.sim.work && s.includes(p.sim.work)) jobHits++;
  if (tp === 'home' && s.includes(p.sim.home)) homeHits++;
}
// 3. 사실에 근거: 일 이야기는 시뮬 일터 동을, 동네 이야기는 시뮬 집 동을 말한다
assert.ok(jobHits > 0, 'job stories name the simulated workplace');
assert.ok(homeHits > 0, 'home stories name the simulated home');
// 4. 브라우저 AI용 사실 목록: 이름, 나이, 집, 정치 금지 규칙, 정책 소식은 빼고 축제 소식은 넣는다
const w = people.find(p => p.sim.role === 0 && p.sim.work) || people[0], ft = ST.factText(w, { activity: 'lunch_local', todHour: 12.5 });
assert.ok(ft.includes(w.displayName) && ft.includes(w.sim.home) && ft.includes(J.facts.rule), ft);
assert.ok(ft.includes('가을 음악회') && !ft.includes('정책 발표'), 'news filter: ' + ft);
assert.ok(clean(ft), ft);
// 5. 같은 시민에게 같은 주제를 되물으면 다른 문장이 나온다
const a1 = ST.tell(w, { activity: 'lunch_local', todHour: 12.5 }, 'job', 'L1'), a2 = ST.tell(w, { activity: 'lunch_local', todHour: 12.5 }, 'job', 'L1');
assert.notEqual(a1, a2, 'no immediate repeat');
// 6. 문장 모음 자체에도 금지 문장부호가 없다
// One schedule key covers all three meals. Check before, during and after
// the meal in both registers, and keep the source plan unchanged.
for (const lv of ['L0','L1']) for (const [t,label] of [[8,'아침'],[12,'점심'],[18.5,'저녁']]) {
  const plan = [[t,t+.5,'lunch_local','work']], n = {...w,plan};
  for (const m of [-.5,.25,.75]) {
    const s = ST.tell(n,{activity:m===.25?'lunch_local':'park_leisure',todHour:t+m},'day',lv);
    assert.ok(s.includes(label),s);
    if (label !== '점심') assert.ok(!s.includes('점심'),s);
  }
  assert.equal(plan[0][2],'lunch_local');
}
for (const [t,label] of [[9.75,'아침'],[15.75,'점심']]) {
  const n = {...w,plan:[[t,t+.5,'lunch_local','work']]};
  const s = ST.tell(n,{activity:'lunch_local',todHour:t+.3},'day','L1');
  assert.ok(s.includes(label),s);
}
assert.ok(BAD.every(b => !JSON.stringify(J).includes(b)), 'stories.json clean');
console.log(`npc-story ok: ${people.length} citizens, ${n} stories. e.g. ${ST.tell(w, { activity: 'lunch_local', todHour: 12.5 }, 'all', 'L1')}`);
// 7. 22차 비평: 영어 화면의 시민 이야기가 낱말마다 로마자로 읽혀('Juro ... Jinaeyo', 'Pyeonhagin Gakkmeun') 나왔다.
//    모든 주제, 두 말투, 세 시각의 이야기가 문장마다 영어로 옮겨지고, 괄호 속 긴 한국어 원문이 남지 않아야 한다.
{
  const vm = await import('node:vm');
  const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
  vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
  await win.__i18n.enable();
  const ROM = /\b(Juro|Jinaeyo|Geuraedo|Gakkmeun|Pyeonhagin)\b|\b[a-z]+(yo|eyo)\b/, LONG = /\([^()]*[가-힣][^()]{12,}\)/;
  const bad = [];
  for (const h of [8.25, 12.5, 19.75]) for (const p of people.slice(0, 24)) for (const lv of ['L0', 'L1']) for (const tp of ['day', 'job', 'home', 'fam', 'recent', 'all', 'mind']) {
    const s = ST.tell(p, { activity: h < 10 ? 'commute_transit' : h < 16 ? 'lunch_local' : 'park_leisure', weather: 'clear', todHour: h }, tp, lv), e = win.__i18n.tr(s);
    if (ROM.test(e) || LONG.test(e)) bad.push(tp + ' ' + lv + ': ' + s + '\n   => ' + e);
  }
  assert.ok(!bad.length, bad.length + ' citizen stories are not English:\n' + bad.slice(0, 8).join('\n'));
  // 짧은 답(brief): 한두 문장, 되물으면 다른 사실
  for (const p of people.slice(0, 6)) for (const tp of ['day', 'all']) {
    const r = [0, 1, 2].map(() => ST.brief(p, { activity: 'lunch_local', weather: 'clear', todHour: 12.5 }, tp, 'L1'));
    assert.ok(r.every(x => x && x.split(/ {2,}/).length <= 2), tp + ' brief is one or two lines: ' + r.join(' / '));
    assert.ok(new Set(r).size >= 2, tp + ' brief varies on repeat: ' + r.join(' / '));
    for (const x of r) { const e = win.__i18n.tr(x); assert.ok(!ROM.test(e) && !/[가-힣]/.test(e.replace(/\([^()]*\)/g, '')), 'brief english: ' + e); }
  }
}
console.log('npc story english ok');
// 8. 23차 비평: 대화가 그 사람과 어긋났다 (27세 무직이 '은퇴하고 나니', 구직자가 '일이 잘 풀려서', 'former Bartender, Being a now job hunting',
//    세 사람 모두 '10시 반쯤', 신림과 강남이 모두 '명동 성탄 거리', '근처' 단골이 2 ~ 3 km, 'Live as Bangjae-myeon')
{
  const vm = await import('node:vm');
  const { varyDay } = await import('../public/npc/work-day.js');
  const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
  vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
  await win.__i18n.enable();
  const rt = JSON.parse(fs.readFileSync('public/data/npc/routines.json', 'utf8'));
  const named = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens.map(c => ({ ...c, anchors: JSON.parse(JSON.stringify(c.anchors)) }));
  for (const c of named) c.plan = varyDay(rt.plans?.[c.uuid], c);
  const kx2 = 111320 * Math.cos(37.5665 * Math.PI / 180), xz = (la, lo) => [(lo - 126.978) * kx2, -(la - 37.5665) * 110950];
  const S2 = create(J, { now: () => 17.9, game: () => ({ news: { active: [] } }), hobby: () => '등산', xz });
  const idle = named.filter(c => /무직|구직/.test(c.occupation) && c.age < 55);
  assert.ok(idle.length >= 10, 'job seekers in the named pool');
  const ROM2 = /\b[a-z]+ [A-Z][a-z]+,? Being a\b/;
  for (const c of idle) for (const lv of ['L0', 'L1']) for (const tp of ['job', 'all', 'day', 'mind', 'recent']) for (let k = 0; k < 3; k++) {
    const s = S2.tell(c, { activity: 'park_leisure', weather: 'clear', todHour: 17.9 }, tp, lv), e = win.__i18n.tr(s);
    assert.ok(!/은퇴/.test(s) && !/retir/i.test(e), 'job seeker under 55 never retired: ' + c.age + ' ' + c.occupation + ' ' + e);
    assert.ok(!/일이 잘 풀려/.test(s) && !/Work went well/.test(e), 'job seeker work went well: ' + e);
    assert.ok(!ROM2.test(e), 'broken job phrase: ' + e);
  }
  // 전직이 있는 구직자는 한 줄로 ('I used to work as a bartender, and now I'm job hunting.')
  const bt = idle.find(c => /전직 .+, 현재 구직중/.test(c.occupation)), jobs = [0, 1, 2, 3, 4, 5].map(() => win.__i18n.tr(S2.tell(bt, { todHour: 12 }, 'job', 'L1'))).join(' ');
  assert.match(jobs, /I used to work as an? [a-z]/, jobs);
  // 일하지 않는 사람들의 '오늘' 답은 저마다 자기 일과 시각 (모두 10:30이 아니다)
  const times = new Set();
  for (const c of idle.slice(0, 12)) { const last = c.plan.filter(r => r[2] !== 'home_rest' && r[1] <= 17.9).at(-1); if (last) times.add(last[0]); }
  assert.ok(times.size >= 3, 'idle citizens leave at different times: ' + [...times].join(','));
  // 단골이 1 km 밖이면 거리를 말한다
  const far = named.find(c => { const h = c.anchors.home, l = c.anchors.leisure; return l && Math.hypot((l.lat - h.lat) * 111, (l.lon - h.lon) * 88) > 1.5; });
  for (let k = 0; k < 8; k++) { const s = S2.tell(far, { todHour: 12 }, 'home', 'L1'); if (s.includes(far.anchors.leisure.label)) assert.match(s, /\d(\.\d)?km/, 'far favourite states the distance: ' + s); }
  // 소식은 그 사람 집 가까운 것 (시민 위치를 모를 때 집 자리로)
  const hm = idle[0].anchors.home, [hx, hz] = xz(hm.lat, hm.lon);
  const S3 = create(J, { now: () => 15, xz, game: () => ({ news: { active: [{ k: 'fest', n: '먼 곳 축제', p: 2, x: hx + 9000, z: hz }, { k: 'fest', n: '우리 동네 축제', p: 2, x: hx + 600, z: hz }] } }) });
  assert.equal(S3.facts(idle[0], { todHour: 15 }).ev?.n, '우리 동네 축제');
  const S4 = create(J, { now: () => 15, xz, game: () => ({ news: { active: [{ k: 'fest', n: '먼 곳 축제', p: 2, x: hx + 9000, z: hz }] } }) });
  assert.equal(S4.facts(idle[0], { todHour: 15 }).ev, null, 'no far-away news as local talk');
  // '살아보기' 단추와 이름표는 같은 사람 이름 로마자, 취미는 문장 가운데서 소문자
  for (const nm of ['방재면', '최유리', '김민서', '구재구']) assert.equal(win.__i18n.tr(nm + ' 씨로 살아보기'), 'Live as ' + win.__i18n.person(nm));
  assert.equal(win.__i18n.tr('최유리 씨는 요즘 잘 지내나.'), 'I wonder how Choi Yuri is doing these days.');
  console.log('npc story consistency ok: ' + idle.length + ' job seekers, ' + times.size + ' outing times');
}
// 9. 24차 비평: 가족과 사는데 '집에 말할 사람이 없어서', 소식 뒤에 'Nothing much', 아버지와 둘이 사는 22세의 어린이집 걱정,
//    대학 이름만 대는 '근처 맛집이나 산책길', 편부모를 'single parent'로
{
  const vm = await import('node:vm');
  const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
  vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
  await win.__i18n.enable();
  const named = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens;
  const lonely = { t: { sit: 'lonely', emoji: '' }, p: { jeong: 40, nunchi: 40, free: 3, ls: 5 }, r: {} };
  const L = create(J, { now: () => 15, game: () => ({ news: { active: [] } }), psy: () => lonely });
  const fam = [...named.filter(c => c.family_type && !/혼자|1인/.test(c.family_type)).slice(0, 30), ...people.filter(p => !/1인/.test(p.family_type || ''))];
  let lonelyN = 0;
  for (const c of fam) for (const lv of ['L0', 'L1']) for (const tp of ['mind', 'recent', 'all']) for (let k = 0; k < 4; k++) {
    const s = L.tell(c, { todHour: 15 }, tp, lv), e = win.__i18n.tr(s);
    if (/외로|말 걸어|속 얘기/.test(s)) lonelyN++;
    assert.ok(!/(이야기|얘기)할 사람이 없|하루 종일 말 한마디/.test(s) && !/no one to talk to at home|without saying a word/.test(e), 'lives with others: ' + c.family_type + ' ' + e);
  }
  assert.ok(lonelyN > 0, 'lonely people with family still say they feel lonely');
  // 소식 한 줄을 말했으면 '별일 없어요'를 덧붙이지 않는다
  const NW = create(J, { now: () => 15, game: () => ({ news: { active: [{ k: 'fest', n: '동네 가을 음악회', p: 2 }] } }) });
  for (const c of [...people, ...named.slice(0, 40)]) for (const lv of ['L0', 'L1']) for (let k = 0; k < 3; k++) {
    const s = NW.tell(c, { todHour: 15 }, 'recent', lv), e = win.__i18n.tr(s);
    if (/음악회/.test(s)) assert.ok(!/별일/.test(s) && !/Nothing much/i.test(e), 'news and nothing much in one answer: ' + e);
  }
  // 어린이집 걱정은 어린 자녀를 키울 만한 사람만 (28 ~ 49세, 식구 셋 이상, 가구 글이 있으면 자녀)
  const care = { publicSeatsPerChild: 0.1, floodLow: 0, heatUncovered: 0 };
  const C = create(J, { now: () => 15, game: () => ({ news: { active: [] }, social: { near: () => care } }) });
  let careN = 0;
  for (const c of [...named, ...people]) {
    if (!c.anchors?.home) continue;
    const lab = C.facts(c, { todHour: 15 }).lab;
    if (lab?.k !== 'care') continue;
    careN++;
    assert.ok(c.age >= 28 && c.age < 50, 'daycare talk from ' + c.age + ' ' + c.family_type);
    assert.ok(!c.family_type || /\d인/.test(c.family_type) || /자녀|아이/.test(c.family_type), 'daycare talk without children: ' + c.family_type);
  }
  assert.ok(careN > 0, 'parents still talk about daycare');
  // '근처 맛집이나 산책길': 학교는 교정 산책으로 (outing.js), 편부모는 'one of my parents'
  const { outingTurn } = await import('../public/npc/outing.js');
  const uni = { label: '서울대학교 관악캠퍼스', key: 'u', kind: 'first', lat: 37.46, lon: 126.95 };
  const ans = outingTurn('근처에 자주 가시는 맛집이나 산책길 있어요?', false, { first: uni }, null, '근처에 자주 가시는 맛집이나 산책길 있어요?');
  assert.match(win.__i18n.tr(ans.line), /walk around the .+ campus/, ans.line);
  assert.equal(win.__i18n.tr('청운동에 살아요. 배우자, 편부모랑 같이 살고 있어요.'), 'I live in Cheongun-dong, with my spouse and one of my parents.');
  console.log('npc story r24 ok: ' + fam.length + ' citizens living with others, ' + careN + ' daycare talkers');
}
// 10. 25차 비평: '근처 맛집이나 산책길'에 1.3 ~ 3 km 명소와 'Tap Directions above'(없는 단추), '동네 살기 어때요?'에 동네 평가 0,
//     68세 무직의 일 질문에 'Nothing much', 다음 일정 시각
{
  const vm = await import('node:vm');
  const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
  const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
  vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
  await win.__i18n.enable();
  const tr = s => win.__i18n.tr(s);
  const { outingTurn, nearbyAnswer, NEAR_M } = await import('../public/npc/outing.js');
  const { setParks, parkFor } = await import('../public/npc/leisure-places.js');
  setParks(JSON.parse(fs.readFileSync('public/data/npc/parks.json', 'utf8')).parks);
  const named = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json', 'utf8')).citizens.filter(c => c.anchors?.home?.lat != null);
  const Q = '근처에 자주 가시는 맛집이나 산책길 있어요?';
  const far = { label: '서울대학교 관악캠퍼스', key: 'u', kind: 'first', lat: 37.46, lon: 126.95 };
  // 50명: 자기 집 앞에서 물었을 때 실제 공원 자료(parks.json)로 1 km 안 공원, 식당은 사람마다 0 ~ 1.6 km (가게 자료는 브라우저 청크라 여기서는 거리만 흉내)
  let local = 0, n50 = 0;
  for (const c of named.slice(0, 50)) {
    const h = c.anchors.home, k = parkFor(h, NEAR_M, c.uuid), hs = [...c.uuid].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7);
    const park = k && { label: k.label, d: Math.max(0, Math.hypot((k.lat - h.lat) * 111e3, (k.lon - h.lon) * 88.4e3) - k.r) };
    const eat = hs % 3 ? { label: '동네김밥', d: hs % 1600 } : null, stopD = 1300 + hs % 1700;
    const ans = outingTurn(Q, false, { first: far }, null, Q, false, null, { eat, park, stopD });
    const e = tr(ans.line);
    n50++;
    assert.doesNotMatch(e, /Tap Directions|길안내/, e);
    assert.ok(!/[가-힣]/.test(e.replace(/\([^)]*\)/g, '')), 'English only: ' + e);
    if (/I often eat at|For a walk/.test(e)) {
      local++;
      const m = e.match(/about (\d+)(m|\.\d km)/); assert.ok(m && m[2] === 'm' && +m[1] <= 1000, 'nearby means within 1 km: ' + e);
    } else assert.match(e, /nowhere I go often within 1 km.*\d\.\d km away, a bit of a trip/, e);
  }
  assert.ok(local / n50 >= .8, `nearby restaurant or park answers ${local}/${n50}`);
  // 1 km 넘는 좋아하는 곳만 있으면 '근처'라 하지 않고 거리와 '조금 멀다'
  assert.match(tr(nearbyAnswer(far, { stopD: 2800 })), /nowhere I go often within 1 km of here\. I like .+, but it’s 2\.8 km away, a bit of a trip\./);
  assert.equal(tr(nearbyAnswer(null, {})), 'There’s nowhere I go often within 1 km of here.');
  // 근처 자료가 없을 때(예전 길)에도 없는 단추를 말하지 않는다
  assert.doesNotMatch(tr(outingTurn(Q, false, { first: far }, null, Q).line), /Tap Directions/);
  // '이 동네 살기 어때요?': 동네 평가 한 줄 (아파트 단지, 골목, 출퇴근, 단골, 동네 사정, 무난)
  const ST2 = create(J, { now: () => 15, game: () => ({ news: { active: [] } }) });
  const AREA = new Set([...Object.values(J.p.area).flat(), ...Object.values(J.c.area).flat()].map(s => s.split('{')[0]));
  const ppl = [...named.slice(0, 40), ...people];
  for (const c of ppl) for (const lv of ['L0', 'L1']) {
    const s = ST2.tell(c, { todHour: 15 }, 'home', lv), e = tr(s);
    assert.ok([...AREA].some(a => s.includes(a)), 'area judgement: ' + s);
    assert.doesNotMatch(e, /apartment complex, with|alley, with|I live in .+ (?:apartment complex|alley)\b/, e);
  }
  // 68세 무직, 은퇴: 일 질문에 처지를 말한다 ('Nothing much' 아님)
  for (const occupation of ['무직', '은퇴', '해당없음']) for (const lv of ['L0', 'L1']) {
    const c = { uuid: 'old' + occupation, displayName: '권명희', age: 68, occupation, anchors: {} };
    const e = tr(ST2.tell(c, {}, 'job', lv));
    assert.doesNotMatch(e, /Nothing much/, e);
    assert.match(e, /work|retire|job/i, e);
  }
  // 다음 일정 시각은 지금보다 뒤, 영어는 24시간 (저녁 9시 반 > 21:30)
  assert.equal(tr('이따 ' + ST2.tK(21.5) + '쯤엔 집에 들어갈 거예요.'), 'Later around 21:30 I\'ll head home.');
  for (const c of people) for (const h of [8, 11.8, 15, 20]) {
    const v = ST2.facts(c, { todHour: h });
    if (v.nx) assert.ok(v.nx[0] > h, 'next plan after now');
  }
  console.log(`npc story r25 ok: nearby ${local}/${n50}, ${ppl.length} area answers`);
}
