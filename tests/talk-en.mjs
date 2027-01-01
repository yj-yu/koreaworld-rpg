// 31차 비평: 영어로 쓴 질문('Do you have family nearby?')은 뜻을 못 알아듣고 'you mean "Do you have fa"?'로 잘라 되물었다.
//   가족 문자('What time are you coming home?')는 눌러도 아무 일이 없었고, 같은 시민의 직업이 'Local resident'와 'Unemployed'로 엇갈렸다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { enAsk, enIntent, qEcho } from '../public/npc/en-intent.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const T = J('public/data/npc/templates.json'), S = J('public/data/npc/stories.json'), en = J('public/i18n/en.json');
const CI = T.ci.order.map(k => [k, RegExp(T.ci.re[k], 'i')]), ST = S.order.map(k => [k, RegExp(S.re[k], 'i')]);
const ci = t => CI.find(([, r]) => r.test(t))?.[0], st = t => ST.find(([, r]) => r.test(t))?.[0];
// npc-ui.js의 차례: 이야기 의도(stories.json)가 있으면 그것, 없으면 대화 의도(templates.json ci)
const intentOf = t => { const k = enAsk(t) || t; return st(k) || ci(k); };

const cases = [
  ['Do you have family?', 'fam'], ['Do you have family nearby?', 'fam'], ['Do you live with your parents?', 'fam'], ['Are you married?', 'fam'],
  ['Are you hungry?', 'eat'], ['Have you eaten lunch?', 'eat'], ['Any good restaurants here?', 'eat'],
  ['How is the weather?', 'wx'], ["Is it cold today?", 'wx'], ['Will it rain?', 'wx'],
  ['What do you do for work?', 'job'], ['What is your job?', 'job'], ['Where do you work?', 'job'],
  ['Where do you live?', 'home'], ['Do you live around here?', 'home'], ['How is your neighborhood?', 'home'],
  ['Hello!', 'hi'], ['Hi there', 'hi'], ['Good morning', 'hi'],
  ['How are you?', 'how'], ['Thank you', 'thx'], ['Bye, see you', 'bye'], ['How was your day?', 'day'], ['What are your hobbies?', 'hobby'],
];
// 대화 칩(한국어 원문)과 같은 뜻의 한국어 문장
const ko = { fam: '가족이랑 같이 사세요?', job: '무슨 일 하세요?', home: '어디 사세요?', eat: '밥 먹었어요?', wx: '날씨 어때요?', hi: '안녕하세요', day: '오늘 하루 어떠셨어요?' };
const want = { job: 'job', fam: 'fam', home: 'home', eat: 'eat', wx: 'wx', hi: 'hi', how: 'how', thx: 'thx', bye: 'bye', day: 'day', hobby: 'hobby' };
let echo = 0;
for (const [q, k] of cases) {
  assert.equal(enIntent(q), k, q);
  const it = intentOf(q);
  assert.equal(it, want[k], `${q} -> ${it}`);
  assert.notEqual(it, 'q', q + ' fell to the echo bucket');
  if (it === 'q') echo++;
  if (ko[k]) assert.equal(intentOf(ko[k]), it, `${q}: same intent as the Korean sentence ${ko[k]}`);
}
assert.equal(echo, 0);
// 칩 원문(templates ui.st)은 그대로 같은 의도
assert.equal(st(T.ui.st[3]), 'fam'); assert.equal(st(T.ui.st[1]), 'job');
// 한국어 입력은 영어 표를 거치지 않는다
assert.equal(enAsk('가족 있어요?'), null); assert.equal(enAsk('12345'), null);

// 되묻기: 낱말 가운데서 자르지 않는다
assert.equal(qEcho('Do you have fa'), 'Do you have fa', 'short text stays whole');
const long = 'Do you know where the nearest subway station entrance is';
const e = qEcho(long);
assert.ok(e.endsWith('...') && long.startsWith(e.slice(0, -3)), e);
assert.ok(long[e.length - 3] === ' ', 'cut at a word boundary: ' + e);
assert.equal(qEcho('Supercalifragilisticexpialidociousword'), '', 'one long token: drop the echo');
for (let n = 10; n < long.length; n++) { const x = qEcho(long.slice(0, n)); if (x.endsWith('...')) assert.equal(long[x.length - 3], ' ', x); }
assert.ok(T.ci.p.q.some(t => !t.includes('{q}')), 'there are echo-free answers to fall back on');

const ui = src('public/npc/npc-ui.js');
assert.match(ui, /globalThis\.__i18n\?\.tr\?\.\(k\) === s\) \|\| enAsk\(s\) \|\| s;/, 'koOf maps English to the same Korean intent');
assert.match(ui, /q: qEcho\(u\) \}/, 'the echo is cut at word boundaries');
assert.doesNotMatch(ui, /\.slice\(0, 14\) \}/, 'no 14 character cut');
assert.doesNotMatch(ui, /\?\.t\?\.slice\(0,18\)/, 'no 18 character cut of the last topic');
// 가족 문자: 그 사람 uuid를 달아 눌러서 대화방(답 칩, 전화)으로, 대화방에 그 문자가 보이고 답하면 사람 욕구가 찬다(koop:act talk)
const ph = src('public/phone/phone.js');
assert.match(ph, /msg\(f\('famFrom', \{ n: nm \}\), t, fc\?\.uuid\)/, 'family text carries the sender');
assert.match(ph, /npc\?\.incoming\?\.\(fc\.uuid, t\)/, 'family text appears in the chat');
assert.match(ph, /openChat\(x\.u, String\(x\.u\)\.includes\(':fam:'\)\)/, 'tapping a message opens the chat');
assert.match(ph, /class="ph-dial" data-k=\$\{A\(\(\) => startCall\(chatU, 'out'\)\)\}/, 'the chat has Call');
assert.match(ph, /String\(u\)\.includes\(':fam:'\) && J\.qrF \|\| J\.qr/, 'family reply chips');
for (const k of J('public/data/phone.json').qrF) assert.ok(en[k], 'en.json ' + k);
assert.match(src('public/npc/npc.js'), /incoming: \(u, t\) => \{/);
assert.match(ui, /dispatchEvent\(new CustomEvent\('koop:act', \{ detail: \{ fx: 'talk', u: n\.uuid/, 'a reply counts as talking (social need)');
// 직업 글: 사람 창(occOf)과 폰 목록이 같은 함수
assert.match(src('public/npc/npc.js'), /occ: n => n \? occOf\(n\) : ''/);
assert.equal((ph.match(/jobOf\(n\)/g) || []).length, 5, 'every phone list uses the same job text');
assert.doesNotMatch(ph, /esc\(n\.occupation/, 'no raw occupation in the phone');
assert.equal(en['동네 주민'], 'Local resident');
console.log('talk-en ok', cases.length, 'English questions');
