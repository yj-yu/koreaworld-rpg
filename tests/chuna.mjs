// 한의원 추나(public/lib/chuna.js): 2026과 2027 값, 나이, 의료급여, 가산, 한 해 20번. 실제 가게 카드로도 산다
import { xz as toXZ } from '../public/visit/places.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { CHUNA, CHUNA_FEES, CHUNA_KEY, chunaPaid, chunaShown, chunaUsed, chunaWon } = await import('../public/lib/chuna.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const at = s => Date.parse(s + ':00+09:00');
const won = (when, age, o = {}, name = CHUNA.in) => chunaWon(name, { age, h: +when.slice(11, 13), t: at(when), ...o });
const TUE = '2026-12-29T10:00', NEXT = '2027-01-05T10:00';
// 점수 x 종별가산 x 단가
for (const [i, unit] of [104.3, 107.3].entries()) assert.ok(Math.abs(CHUNA_FEES[i].fee - 219.5 * 1.15 * unit) < 10);
// 진찰료 30 % + 추나 50 %: 4,758 + 13,165, 새해 4,992 + 13,545
assert.equal(won(TUE, 40), 17900); assert.equal(won(NEXT, 40), 18500); assert.equal(won(TUE, NaN), 17900, '나이를 모르면 어른');
assert.equal(won('2027-01-01T00:00', 40, { h: 12, day: 'wd' }), 18500, '새해부터');
assert.equal(won('2026-12-26T10:00', 40), 19300, '토요일 가산은 진찰료에만');
assert.equal(won(TUE, 70), 14700, '65세: 진찰료 몫만 10 % 구간'); assert.equal(won(TUE, 3), 16400);
assert.equal(won(TUE, 45, { aid: true }), 8800, '의료급여 1,000원 + 30 %');
assert.equal(won(TUE, 40, {}, CHUNA.out), 44700); assert.equal(won(TUE, 40, {}, '침 치료 (본인부담금)'), null);
// 한 사람이 한 해 20번, 1월 1일에 다시
for (let i = 1; i <= 20; i++) { assert.ok(chunaShown(CHUNA.in, 'a', '2026-12-30')); assert.equal(chunaPaid(CHUNA.in, 'a', '2026-12-30'), 20 - i); }
assert.deepEqual([CHUNA.in, CHUNA.out, '소화제'].map(n => chunaShown(n, 'a', '2026-12-31')), [false, true, true]);
assert.deepEqual([CHUNA.in, CHUNA.out].map(n => chunaShown(n, 'b', '2026-12-31')), [true, false]);
assert.equal(chunaPaid(CHUNA.out, 'b', '2026-12-31'), null); assert.equal(chunaUsed('b', '2026-12-31'), 0);
assert.ok(chunaShown(CHUNA.in, 'a', '2027-01-01'));
assert.equal(chunaPaid(CHUNA.in, 'b', '2027-01-01'), 19); assert.deepEqual(JSON.parse(mem.get(CHUNA_KEY)), { b: [2027, 1] }, '지난해 기록은 지운다');
for (const bad of ['{', '[]', 'null', '{"a":7}', '{"a":[2026,"x"]}']) { mem.set(CHUNA_KEY, bad); assert.ok(chunaShown(CHUNA.in, 'a', '2026-12-30'), bad); }
mem.clear();
// 메뉴 이름과 기본값, 영어
assert.deepEqual(J.menu.kmed.slice(1).map(r => r[0]), Object.values(CHUNA));
for (const [n, w] of J.menu.kmed.slice(1)) { assert.equal(w, won(TUE, 40, {}, n), n); assert.ok(en[n], n); }
for (const k of ['chunaLeft', 'chunaOut']) assert.ok(en[J.t[k]], k);

// 실제 카드: 19번 받은 사람이 한 번 더 받으면 비급여 줄로 바뀌고, 새해에 돌아온다
const { createCityInteract } = await import('../public/interact/city-interact.js');
const realNow = Date.now, nodes = [], toasts = []; let now = at('2026-12-29T14:00');
Date.now = () => now;
globalThis.window = globalThis; globalThis.__game = { hour: 14 }; globalThis.fetch = async () => ({ json: async () => J });
globalThis.dispatchEvent = () => true;
const element = () => { const el = { style: {}, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, remove() {}, querySelectorAll: () => [],
  appendChild(e) { e.parentNode = this; this.children.push(e); return e; }, append(...a) { a.forEach(e => this.appendChild(e)); } }; nodes.push(el); return el; };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: element, head: element(), body: element(), addEventListener() {} };
let wallet = 200000; const life = { n: { uuid: 'a', age: 40 } };
const ci = await createCityInteract({ toXZ, st: { mode: 'walk', pos: { x: 0, z: 0 } }, npc: () => ({ life }), toLL: () => [37.5, 127], toast: s => toasts.push(s),
  quests: async () => ({ stats: () => ({ won: wallet }), addWon: n => { wallet += n; } }) });
const visit = async () => { nodes.length = 0; await ci.run({ kind: 'shop', sk: 'hosp', name: '바른한의원', icon: '+', x: 0, z: 0, cat: 1, inRoom: true }); return nodes.filter(e => e.className === 'ci-row'); };
const label = r => r.children[0].textContent, buy = async name => { const w = wallet; (await visit()).find(r => label(r) === name).onclick(); await nodes.find(e => e.className === 'ci-confirm').onclick(); return w - wallet; };
globalThis.setTimeout = () => ({ unref() {} });
mem.set(CHUNA_KEY, '{"a":[2026,18]}');
assert.equal(await buy(CHUNA.in), 17900); assert.ok(toasts.includes(J.t.chunaLeft.replace('{n}', 1)), toasts.join());
assert.equal(await buy(CHUNA.in), 17900); assert.ok(toasts.includes(J.t.chunaOut));
const rows = (await visit()).map(label); assert.ok(rows.includes(CHUNA.out) && !rows.includes(CHUNA.in));
assert.equal(await buy(CHUNA.out), 44700); assert.equal(chunaUsed('a'), 20);
now = at('2027-01-05T14:00'); assert.equal(await buy(CHUNA.in), 18500);
Date.now = realNow;
console.log('chuna OK');
process.exit(0);
