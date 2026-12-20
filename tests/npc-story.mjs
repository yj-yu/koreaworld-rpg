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
for (const [occupation, role] of [['사무직', 'x'], ['가사 도우미', 'x'], ['가사', 'h'], ['은퇴', 'r'], ['전직 바텐더, 현재 구직중', 'u'], ['무직', 'u']]) {
  const citizen = { uuid: occupation, displayName: '시민', age: 44, occupation, anchors: {} };
  assert.equal(ST.facts(citizen, {}).rl, role);
  for (const lv of ['L0', 'L1']) {
    const s = ST.tell(citizen, {}, 'job', lv);
    assert.ok(s && clean(s));
    if (role === 'u') assert.doesNotMatch(s, /은퇴|일은 그만|회사에 다|일터|근무|일이 쉽/);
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
