// 처방전(public/lib/prescription.js): 의원 진료 뒤 3일 동안 어느 약국에서나 한 번, 2026과 2027 약값, 가산, 나이, 의료급여. 실제 가게 카드로도 산다
import { xz as toXZ } from '../public/visit/places.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { RX, rxHas, rxPaid, rxTotal, rxWon } = await import('../public/lib/prescription.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const at = s => Date.parse(s + ':00+09:00'), when = s => ({ h: +s.slice(11, 13), t: at(s) });
const won = (s, age, o) => rxWon(RX.name, { age, ...when(s), ...o });
// 조제료 합계는 보도된 3일분 총조제료와 같다
assert.deepEqual(RX.fee.map(f => f.rest + f.base.reduce((a, b) => a + b)), [7020, 7280]);
// 2026-12-29와 2027-01-05는 화요일, 12-26은 토요일
assert.equal(rxTotal(when('2026-12-29T10:00')), 12237); assert.equal(won('2026-12-29T10:00', 40), 3600); assert.equal(won('2027-01-05T10:00', 40), 3700);
assert.equal(rxTotal(when('2026-12-29T19:00')) - 12237, 520 + 350 + 800, '밤 가산은 세 항목에만');
for (const s of ['2026-12-29T18:00', '2026-12-29T08:00', '2026-12-26T10:00', '2026-12-27T10:00', '2026-12-25T10:00']) assert.equal(won(s, 40), 4100, s);
assert.equal(won('2026-12-29T17:00', 40), 3600);
assert.equal(won('2026-12-29T10:00', 3), 2500); assert.equal(won('2026-12-29T10:00', NaN), 3600);
assert.equal(won('2026-12-29T10:00', 70), 3600); assert.ok(rxTotal(when('2026-12-29T10:00')) > 12000, '65세 이상 정액제 구간 밖');
assert.equal(won('2026-12-26T10:00', 45, { aid: true }), 500); assert.equal(rxWon('소화제', { age: 40 }), null);
// 발급일을 포함해 3일, 한 사람에 한 장, 한 번
assert.ok(!rxHas('a', '2026-12-30')); assert.equal(rxPaid('소화제', 'a', '2026-12-30'), false); assert.ok(!mem.size);
assert.equal(rxPaid(RX.visit, 'a', '2026-12-30'), true);
assert.deepEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'].map(d => rxHas('a', d)), [false, true, true, true, false]);
assert.ok(!rxHas('b', '2026-12-30'));
rxPaid(RX.visit, 'b', '2027-01-01'); rxPaid(RX.name, 'a', '2027-01-01'); assert.ok(!rxHas('a', '2027-01-01') && rxHas('b', '2027-01-01'));
rxPaid(RX.visit, 'c', '2027-02-01'); assert.deepEqual(JSON.parse(mem.get(RX.key)), { c: '2027-02-01' }, '지난 처방전은 지운다');
for (const bad of ['{', '[]', 'null', '{"a":3}']) { mem.set(RX.key, bad); assert.ok(!rxHas('a', '2026-12-30'), bad); }
mem.clear();
// 메뉴와 영어
assert.ok(J.menu.hosp.some(r => r[0] === RX.visit)); assert.deepEqual(J.menu.rx, [[RX.name, 3600, 'heal']]);
for (const s of [RX.name, J.t.rxGot]) assert.ok(en[s], s);

// 실제 카드: 약국에는 처방전이 있을 때만 처방약이 보이고, 산 값만큼 빠지고, 다시 가면 없다
const { createCityInteract } = await import('../public/interact/city-interact.js');
const realNow = Date.now, realTimeout = globalThis.setTimeout, nodes = [], toasts = [];
Date.now = () => at('2026-12-29T14:00');
globalThis.window = globalThis; globalThis.__game = { hour: 14 }; globalThis.fetch = async () => ({ json: async () => J });
globalThis.dispatchEvent = () => true;
const element = () => { const el = { style: {}, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, remove() {}, querySelectorAll: () => [],
  appendChild(e) { e.parentNode = this; this.children.push(e); return e; }, append(...a) { a.forEach(e => this.appendChild(e)); } }; nodes.push(el); return el; };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: element, head: element(), body: element(), addEventListener() {} };
let wallet = 100000, life = { n: { uuid: 'a', age: 40 } }; const be = uuid => { life = { n: { uuid, age: 40 } }; };
const quests = { stats: () => ({ won: wallet }), addWon: n => { wallet += n; } };
const ci = await createCityInteract({ toXZ, st: { mode: 'walk', pos: { x: 0, z: 0 } }, npc: () => ({ life }), toLL: () => [37.5, 127], quests: async () => quests, toast: (...a) => toasts.push(a) });
const visit = async (sk, name) => { nodes.length = 0; await ci.run({ kind: 'shop', sk, name, icon: '+', x: 0, z: 0, cat: 1, inRoom: true }); return nodes.filter(e => e.className === 'ci-row'); };
const labels = rows => rows.map(r => r.children[0].textContent);
const buy = async row => { const w = wallet; row.onclick(); await nodes.find(e => e.className === 'ci-confirm').onclick(); return w - wallet; };
globalThis.setTimeout = () => ({ unref() {} });
const plain = labels(await visit('pharm', '동네약국')); assert.ok(!plain.includes(RX.name)); assert.ok(plain.includes('소화제'));
assert.equal(await buy((await visit('hosp', '동네내과의원')).find(r => r.children[0].textContent === RX.visit)), 5600);
assert.ok(toasts.some(([s, pri]) => s === J.t.rxGot && pri === true), '누른 일의 답으로 알린다');
be('b'); assert.ok(!labels(await visit('pharm', '동네약국')).includes(RX.name), '다른 사람의 처방전');
be('a'); const rows = await visit('pharm', '먼약국'); assert.deepEqual(labels(rows), [RX.name, ...plain]);
assert.equal(await buy(rows[0]), 3600);
assert.deepEqual(labels(await visit('pharm', '먼약국')), plain, '처방전은 한 번');
Date.now = realNow; globalThis.setTimeout = realTimeout;
console.log('prescription OK');
process.exit(0);
