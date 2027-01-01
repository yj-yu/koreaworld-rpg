// 인게임 스마트폰 계약: phone.json 문구 키, 앱 목록, 요금표가 public/phone/phone.js와 맞는지 확인
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { familyOf } from '../public/god/body.js';
import { DUTY } from '../public/quests/shift.js';

const J = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8'));
const src = fs.readFileSync('public/phone/phone.js', 'utf8');
const used = new Set([...src.matchAll(/\bT\.(\w+)/g)].map(m => m[1]).concat([...src.matchAll(/\bf\('(\w+)'/g)].map(m => m[1])));
for (const k of used) assert.ok(k in J.t, `phone.json t.${k} missing`);
const appIds = J.apps.map(a => a[0]);
assert.equal(appIds.find(id => !J.dock.includes(id)), 'psy', 'personality test available before delayed playlog starts');
assert.equal(appIds.filter(id => id === 'psy').length, 1);
const block = src.slice(src.indexOf('const APPS = {'), src.indexOf('function render()'));
const defined = [...block.matchAll(/^ {4}(\w+): \[/gm)].map(m => m[1]);
assert.deepEqual([...appIds].sort(), [...defined].sort(), 'phone.json apps and APPS must match');
for (const k of ['sub', 'bus', 'bike', 'taxi', 'gift']) assert.ok(Number.isInteger(J.fare[k]) && J.fare[k] > 0, `fare.${k}`);
assert.equal(J.dir.length, 8);
assert.ok(J.talk.length >= 8 && J.dialTalk.length >= 2);
assert.equal(J.talk.length, J.callHours.length);
for (let h = 0; h < 24; h++)
  assert.ok(J.callHours.filter(([a,b]) => h >= a && h < b).length >= 2, 'avoid repeating the previous topic at ' + h);
assert.equal(new Set(J.talk.map(t => t[0])).size, J.talk.length);
for (const turn of [...J.talk, ...J.dialTalk]) {
  assert.equal(turn.length, 5, 'opening and two answer/reaction pairs');
  assert.equal(new Set(turn).size, 5);
  assert.ok(turn.every(t => t.trim() && !t.includes('{p}')), 'ordinary calls need no meeting place');
}
for (const [k] of J.t.jobs) assert.ok(['taxi', 'delivery', ...DUTY].includes(k), `job kind ${k}`);
// 이전 저장에 배우자가 있어도 현재 집에 함께 사는 가족만 문자를 보낸다.
{
  const sent = [], sv = { fam: [{ k: 'sp', l: '아내' }] };
  const n = { age: 46, sex: '남자', family_type: '혼자 거주', marital_status: '사별' };
  const ctx = { sv, J, BD: { familyOf }, G: { npc: { life: { n }, simH: 12 } }, call: null, window: {},
    F: Math.floor, fmt: s => s, f: (k, v) => v.n, msg: from => sent.push(from), remember() {}, toast() {}, refresh() {} };
  const send = vm.runInNewContext(src.slice(src.indexOf('const famText ='), src.indexOf('sv.nextF =')) + 'famText', ctx);
  send();
  assert.deepEqual(sent, []);
  n.marital_status = '배우자있음';
  n.family_type = '자녀와 거주 (배우자 별거)';
  send();
  assert.deepEqual(sent, ['첫째']);
  n.family_type = '배우자와 거주';
  send();
  assert.deepEqual(sent, ['첫째', '아내']);
}

// Household members already knew the resident. Their incoming messages
// can open the same conversation, but can't pay a first contact reward.
{
  const me = { uuid: 'r:7', age: 46, sex: '남자', family_type: '배우자와 거주', marital_status: '배우자있음' };
  const spouse = { uuid: 'r:7:fam:sp0', displayName: '가족', fam: { of: me.uuid, k: 'sp' } };
  const other = { uuid: 'r:8:fam:sp0', displayName: '이웃', fam: { of: 'r:8', k: 'sp' } };
  const sv = { ct: [] }, rewards = [], texts = [], sent = [];
  const npc = { life: { n: me }, simH: 12, citizens: [other, spouse], aff: () => 1,
    who: u => u && (u === spouse.uuid ? spouse : { uuid: u, displayName: u }),
    incoming: (u, t) => texts.push([u, t]) };
  const ctx = { sv, J, BD: { familyOf }, G: { npc }, window: {}, call: null, appointment: null, trip: null,
    gameHour: () => 12, open: true, F: Math.floor, fmt: s => s, f: () => '', won: String, T: J.t,
    data: { q: { addWon: w => rewards.push(w) } }, spot: () => null, msg: (_, t, u) => { if (u) sent.push([u, t]); },
    save() {}, toast() {}, refresh() {} };
  const part = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  const phone = vm.runInNewContext([
    'Math.random = () => 0;',
    part('sv.cnt ||= {}', 'const speak ='),
    part('const remember =', 'const drawChat ='),
    part('const contact =', 'sv.nextC ='),
    part('const famText =', 'sv.nextF ='),
    '({ famText, contact, remember, achCheck })',
  ].join('\n'), ctx);
  phone.famText();
  assert.equal(texts[0][0], spouse.uuid);
  assert.deepEqual(sent, texts);
  assert.equal(sv.ct[0].u, spouse.uuid);
  assert.deepEqual(rewards, []);
  // An older slot has no relationship marker. Keep its thread on
  // reload, without sending a generic follow-up on top of family news.
  sv.ct = [{ u: spouse.uuid }];
  phone.achCheck();
  phone.contact();
  assert.equal(sent.length, 1);
  assert.deepEqual(rewards, []);
  phone.remember(spouse.uuid, '답장');
  sv.ct.push({ u: 'known', r: 'f' });
  phone.contact();
  assert.equal(sent[1][0], 'known');
  assert.equal(sent[1][1], J.relT.f[0]);
  assert.deepEqual(rewards, []);
  const bonus = id => J.ach.find(row => row[0] === id).at(-1);
  phone.remember('new1', '안녕');
  phone.remember('new1', '또 만나요');
  assert.deepEqual(rewards, [bonus('talk1')]);
  for (let i = 2; i <= 4; i++) phone.remember('new' + i, '안녕');
  assert.deepEqual(rewards, [bonus('talk1')]);
  phone.remember('new5', '안녕');
  phone.famText();
  phone.achCheck();
  assert.deepEqual(rewards, [bonus('talk1'), bonus('talk5')]);
}

// 메인 진입 코드에는 폰 지연 로드 한 줄만 있어야 한다 (부팅 JS 예산)
const main = fs.readFileSync('src/main.js', 'utf8');
assert.ok(main.includes("new URL('phone/phone.js', D.baseURI)"), 'phone must stay an out-of-bundle lazy import');
assert.ok(!/^import [^;]*phone/m.test(src) && !/^import /m.test(src), 'public/phone/phone.js must not import bundled modules');
console.log(`[PASS] phone: ${appIds.length} apps, ${used.size} text keys`);
