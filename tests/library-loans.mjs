// 도서관(lib/library-rules.js, lib/book-loans.js, interact/library-desk.js): 권수, 반납일, 미루기, 연체 정지, 알림. 실제 도서관 카드로도 빌리고 돌려준다
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { LOAN } = await import('../public/lib/library-rules.js');
const { LOANS_KEY, borrow, extend, giveBack, loansOf, newNotices } = await import('../public/lib/book-loans.js');
const { BORROW } = await import('../public/interact/library-desk.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
assert.ok(J.menu.lib.some(([name, won]) => name === BORROW && won === 0), '메뉴 이름이 바뀌면 기록되지 않는다');
for (const k of Object.keys(J.t).filter(k => k.startsWith('lib'))) {
  const slots = s => [...s.matchAll(/\{\w+\}/g)].map(String).sort();
  assert.ok(en[J.t[k]], k); assert.deepEqual(slots(en[J.t[k]]), slots(J.t[k]), k);
}

// 빌린 날을 넣어 15일. 한 도서관 5권, 모두 30권
assert.equal(borrow('a', '가', '2026-12-28'), '2027-01-11');
for (let i = 1; i < LOAN.EACH; i++) assert.ok(borrow('a', '가', '2026-12-28'));
assert.equal(borrow('a', '가', '2026-12-28'), null); assert.deepEqual(loansOf('a', '2026-12-28').loans, [['가', 5, '2027-01-11', 0, 0]]);
for (const s of '나다라마바') for (let i = 0; i < 5; i++) assert.ok(borrow('a', s, '2026-12-29'));
assert.equal(borrow('a', '사', '2026-12-29'), null, '30권'); assert.ok(borrow('b', '가', '2026-12-29'), '다른 사람');
mem.clear();

// 미루기는 한 번, 연체 전까지. 알림은 하루 전과 연체 뒤에 한 번씩
borrow('a', '가', '2026-12-28'); borrow('a', '나', '2026-12-30');
assert.equal(newNotices('a', '2027-01-09').length, 0);
assert.deepEqual(newNotices('a', '2027-01-10').map(r => r[0]), ['가']); assert.equal(newNotices('a', '2027-01-11').length, 0);
assert.equal(extend('a', '가', '2027-01-11'), '2027-01-18'); assert.equal(extend('a', '가', '2027-01-11'), null);
assert.equal(newNotices('a', '2027-01-17').length, 2); // '가'는 새 반납일 하루 전, '나'는 연체
assert.equal(extend('a', '나', '2027-01-17'), null); assert.equal(borrow('a', '다', '2027-01-17'), null, '연체 중에는 다른 도서관도');
// 나흘 늦으면 나흘 정지, 빌린 도서관에서만 받는다
assert.equal(giveBack('a', '다', '2027-01-17'), null); assert.deepEqual(giveBack('a', '나', '2027-01-17'), { n: 1, late: 4, stop: '2027-01-21' });
assert.deepEqual(giveBack('a', '가', '2027-01-18'), { n: 1, late: 0, stop: '2027-01-21' });
assert.equal(borrow('a', '다', '2027-01-20'), null); assert.ok(borrow('a', '다', '2027-01-21'));
for (const bad of ['{', '[]', 'null', '{"a":7}', '{"a":{"loans":[["가",9,"2027-01-01",0,0],["가",1,"x",0,0],null],"stop":4}}']) { mem.set(LOANS_KEY, bad); assert.deepEqual(loansOf('a', '2026-12-28'), { loans: [], stop: '' }, bad); }
mem.clear();

// 실제 카드. 2026-12-29 화요일
const { createCityInteract } = await import('../public/interact/city-interact.js');
const at = s => Date.parse(s + ':00+09:00'), realNow = Date.now, nodes = [], toasts = [], ticks = []; let now;
Date.now = () => now;
const go = (day, h) => { now = at(day + 'T' + String(h).padStart(2, '0') + ':00'); globalThis.__game.hour = h; };
globalThis.setTimeout = () => ({ unref() {} }); globalThis.setInterval = f => { ticks.push(f); return { unref() {} }; };
globalThis.window = globalThis; globalThis.__game = {}; globalThis.fetch = async () => ({ json: async () => J }); globalThis.dispatchEvent = () => true;
go('2026-12-29', 14);
const element = () => { const el = { style: {}, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, remove() {}, querySelectorAll: () => [],
  appendChild(e) { e.parentNode = this; this.children.push(e); return e; }, append(...a) { a.forEach(e => this.appendChild(e)); } }; nodes.push(el); return el; };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: element, head: element(), body: element(), addEventListener() {} };
const life = { n: { uuid: 'a', age: 40 } };
const ci = await createCityInteract({ st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: { tod: 'day' }, npc: () => ({ life }), toLL: () => [37.5, 127], toast: s => toasts.push(s),
  quests: async () => ({ stats: () => ({ won: 1000 }), addWon: () => true }) });
const LIB = '시험구립도서관', text = o => (s => Object.entries(o).reduce((a, [k, v]) => a.replace('{' + k + '}', v), s));
const visit = async (name = LIB) => { nodes.length = 0; await ci.run({ kind: 'shop', sk: 'lib', name, icon: '📚', x: 0, z: 0, cat: 5 }); return nodes.filter(e => e.className === 'ci-row').map(e => [e.children[0].textContent, e]); };
const press = async (label, name) => { const row = (await visit(name)).find(([s]) => s === label); assert.ok(row, label); await row[1].onclick(); return toasts.at(-1); };
const labels = async name => (await visit(name)).map(([s]) => s), subs = () => nodes.filter(e => e.className === 'ci-sub').map(e => e.textContent);
const back = text({ n: 2 })(J.t.libReturn), more = text({ n: 7 })(J.t.libMore), box = text({ n: 2 })(J.t.libBox);
assert.deepEqual(await labels(), [...J.menu.lib.map(r => r[0]), J.t.libAsk], '빌린 책이 없으면 예전과 같은 줄');
for (let i = 0; i < 2; i++) assert.equal(await press(BORROW), text({ d: '1월 12일 (화)' })(J.t.libGot));
assert.ok((await labels()).includes(back)); assert.ok(subs().includes(text({ s: LIB, n: 2, d: '1월 12일 (화)' })(J.t.libLoan)));
assert.ok(!(await labels('다른구립도서관')).includes(back), '빌린 도서관에서만 돌려준다');
assert.equal(await press(more), text({ d: '1월 19일 (화)' })(J.t.libMoreOk)); assert.ok(!(await labels()).includes(more));
go('2027-01-22', 14); const n = toasts.length; for (let i = 0; i < 2; i++) ticks.forEach(f => f());
assert.deepEqual(toasts.slice(n), [text({ s: LIB, n: 2 })(J.t.libLateTell)], '연체 알림은 한 번');
assert.equal(await press(BORROW, '다른구립도서관'), J.t.libNo_late);
// 밤에는 문을 닫았지만 반납함은 쓸 수 있다
go('2027-01-22', 23); assert.deepEqual(await labels(), [box]);
assert.equal(await press(box), text({ n: 2, k: 3, d: '1월 25일 (월)' })(J.t.libLateBack)); assert.deepEqual(await labels(), []);
go('2027-01-23', 14); assert.equal(await press(BORROW), text({ d: '1월 25일 (월)' })(J.t.libNo_stop));
Date.now = realNow;
console.log('library loans OK');
process.exit(0);
