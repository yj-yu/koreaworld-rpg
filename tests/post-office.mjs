// 우체국(lib/post-rates.js, lib/mail-log.js, interact/post-office.js): 요금, 근무일로 세는 배달 날짜, 등기 조회, 우체통. 실제 가게 카드로도 부친다
import { xz as toXZ } from '../public/visit/places.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { POST, acceptDay, dueDay, postKind, postWon } = await import('../public/lib/post-rates.js');
const { KEEP, MAIL_KEY, MAX, logMail, mailOf, newlyDelivered } = await import('../public/lib/mail-log.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const at = s => Date.parse(s + ':00+09:00'), due = (id, day, h = 12, sido) => dueDay(POST.find(p => p.id === id), { day, h, sido });

// 메뉴와 요금표, 영어가 서로 맞는다
assert.deepEqual(J.menu.post, POST.map(p => [p.name, p.won])); for (const p of POST) { assert.ok(en[p.name], p.name); if (p.track) assert.ok(en[p.track], p.track); }
for (const k of ['post', 'postSent', 'postTrack', 'postWay', 'postDone']) assert.ok(en[J.t[k]], k);
const box = J.slots.find(s => s[0] === 'seoul-postbox'); assert.ok(box[5].includes(POST.find(p => p.id === 'card').won + '원') && en[box[5]], '우체통 이름표의 값');
assert.equal(postWon('소포 보내기 (등기, 3 kg 이하)', '제주'), 6500); assert.equal(postWon('소포 보내기 (등기, 3 kg 이하)', '부산'), 4000);
assert.equal(postWon('편지 보내기 (등기)', '제주'), 2900); assert.equal(postWon('소화제'), null);

// 2026-12-28 월요일: 익일특급은 화요일, 등기는 목요일, 보통우편은 1월 1일과 주말을 건너 4일 월요일
assert.deepEqual(['express', 'reg', 'letter', 'box', 'box3'].map(k => due(k, '2026-12-28')), ['2026-12-29', '2026-12-31', '2027-01-04', '2027-01-04', '2026-12-29']);
assert.equal(due('express', '2026-12-28', 12, '제주'), '2026-12-30'); assert.equal(due('box3', '2026-12-28', 12, '제주'), '2026-12-29');
// 금요일 익일특급은 월요일, 마감 뒤면 화요일. 토요일 밤 우체통은 월요일에 접수
assert.equal(due('express', '2027-01-08'), '2027-01-11'); assert.equal(due('express', '2027-01-08', 17), '2027-01-12');
assert.equal(acceptDay('2026-12-26', 22), '2026-12-28'); assert.equal(due('card', '2026-12-26', 22), '2027-01-04');
// 설 연휴(2027-02-06 토 ~ 02-09 대체공휴일)
assert.equal(due('express', '2027-02-05'), '2027-02-10');

// 기록: 한 사람 여섯 건, 배달 알림은 오후에 한 번, 2주 뒤 지움, 깨진 저장은 버림
for (let i = 0; i < MAX + 2; i++) logMail('a', 'reg', '2026-12-31', '2026-12-28');
assert.equal(mailOf('a', '2026-12-28').length, MAX); assert.deepEqual(mailOf('b', '2026-12-28'), []);
assert.equal(newlyDelivered('a', 13, '2026-12-31').length, 0); assert.equal(newlyDelivered('a', 14, '2026-12-31').length, MAX); assert.equal(newlyDelivered('a', 15, '2026-12-31').length, 0);
assert.equal(mailOf('a', '2027-01-14').length, MAX); assert.equal(KEEP, 14); assert.equal(mailOf('a', '2027-01-15').length, 0);
logMail('b', 'box3', '2027-01-18', '2027-01-15'); assert.deepEqual(JSON.parse(mem.get(MAIL_KEY)), { b: [['box3', '2027-01-18', 0]] });
for (const bad of ['{', '[]', 'null', '{"a":7}', '{"a":[["letter","2026-12-31",0],["reg","x",0],null]}']) { mem.set(MAIL_KEY, bad); assert.deepEqual(mailOf('a', '2026-12-28'), [], bad); }
mem.clear();

// 실제 카드와 우체통
const { createCityInteract } = await import('../public/interact/city-interact.js');
const realNow = Date.now, nodes = [], toasts = [], ticks = []; let now = at('2026-12-28T14:00');
Date.now = () => now;
globalThis.setTimeout = () => ({ unref() {} }); globalThis.setInterval = f => { ticks.push(f); return { unref() {} }; };
globalThis.window = globalThis; globalThis.__game = { hour: 14 }; globalThis.fetch = async () => ({ json: async () => J }); globalThis.dispatchEvent = () => true;
const element = () => { const el = { style: {}, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, remove() {}, querySelectorAll: () => [],
  appendChild(e) { e.parentNode = this; this.children.push(e); return e; }, append(...a) { a.forEach(e => this.appendChild(e)); } }; nodes.push(el); return el; };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: element, head: element(), body: element(), addEventListener() {} };
let wallet = 10000; const life = { n: { uuid: 'a', age: 40 } };
const ci = await createCityInteract({ toXZ, st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: { tod: 'day' }, npc: () => ({ life }), toLL: () => [37.5, 127], toast: s => toasts.push(s),
  quests: async () => ({ stats: () => ({ won: wallet }), addWon: n => { if (wallet + n < 0) return false; wallet += n; } }) });
const visit = async () => { nodes.length = 0; await ci.run({ kind: 'shop', sk: 'bank', name: '마포우체국', icon: '🏦', x: 0, z: 0, cat: 4, inRoom: true }); return nodes.filter(e => e.className === 'ci-row'); };
const buy = async name => { const w = wallet; (await visit()).find(r => r.children[0].textContent === name).onclick(); await nodes.find(e => e.className === 'ci-confirm').onclick(); return w - wallet; };
const subs = async () => { await visit(); return nodes.filter(e => e.className === 'ci-sub').map(e => e.textContent); };
const before = await subs();
assert.equal(await buy('편지 보내기 (등기)'), 2900); assert.equal(toasts.at(-1), J.t.postTrack.replace('{d}', '12월 31일 (목)'));
assert.equal(await buy('편지 보내기 (보통우편)'), 500); assert.equal(toasts.at(-1), J.t.postSent.replace('{d}', '1월 4일 (월)'));
const line = k => J.t[k].replace('{s}', postKind('편지 보내기 (등기)').track).replace('{d}', '12월 31일 (목)');
assert.deepEqual(await subs(), [...before, line('postWay')], '보통우편은 조회되지 않는다');
await ci.run({ kind: 'post', x: 0, z: 0, label: box[5], icon: '📮' }); assert.equal(wallet, 10000 - 2900 - 500 - 470); assert.equal(toasts.at(-1), J.t.post.replace('{d}', '1월 4일 (월)'));
now = at('2026-12-31T15:00'); globalThis.__game.hour = 15; const n = toasts.length; for (let i = 0; i < 2; i++) ticks.forEach(f => f());
assert.deepEqual(toasts.slice(n), [line('postDone')], '배달 알림은 한 번'); assert.deepEqual(await subs(), [...before, line('postDone')]);
wallet = 100; await ci.run({ kind: 'post', x: 0, z: 0, label: box[5], icon: '📮' }); assert.equal(wallet, 100); assert.ok(!toasts.at(-1).includes('도착'), '돈이 모자라면 부치지 못한다');
Date.now = realNow;
console.log('post office OK');
process.exit(0);
