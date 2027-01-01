// 치과(public/lib/dental-copay.js): 2026과 2027 값, 치과병원, 나이, 의료급여, 가산, 한 해 한 번 스케일링, 레진 나이. 실제 가게 카드로도 산다
import { xz as toXZ } from '../public/visit/places.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { DENT, FEES, OUT, SCALE_KEY, dentalShown, dentalWon, scaleLeft, scalePaid } = await import('../public/lib/dental-copay.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const at = s => Date.parse(s + ':00+09:00');
const won = (name, when, age, o = {}, shop = '바른치과의원@1,2') => dentalWon(name, shop, { age, h: +when.slice(11, 13), t: at(when), ...o });
const TUE = '2026-12-29T10:00', NEXT = '2027-01-05T10:00';
// 초진 진찰료 + 전악 치석제거 = 60,780원의 30 %
assert.equal(FEES[0].exam + FEES[0].scale, 60780);
assert.deepEqual([DENT.scale, DENT.fill, DENT.resin].map(n => won(n, TUE, 40)), [18200, 10400, 24300]);
assert.deepEqual([DENT.scale, DENT.fill, DENT.resin].map(n => won(n, NEXT, 40)), [18700, 10800, 24900]);
assert.equal(won(DENT.scale, '2027-01-01T00:00', 40, { h: 12, day: 'wd' }), 18700, '새해부터');
assert.equal(won(DENT.scale, TUE, 70), 18200, '총진료비가 2만 5천 원을 넘어 65세 정액제 밖');
assert.equal(won(DENT.scale, TUE, NaN), 18200, '나이를 모르면 어른');
assert.equal(won(DENT.fill, TUE, 5), 7300);
for (const w of ['2026-12-26T10:00', '2026-12-27T10:00', '2026-12-29T19:00']) assert.equal(won(DENT.scale, w, 40), 19400, w);
for (const n of ['서울대학교치과병원', '강남치과병원@3,4', '한빛 치과 병원']) assert.equal(won(DENT.scale, TUE, 40, {}, n), 24300, n);
assert.equal(won(DENT.scale, TUE, 40, {}, '병원앞치과'), 18200);
assert.deepEqual([won(DENT.fill, TUE, 45, { aid: true }), won(DENT.fill, TUE, 45, { aid: true }, '강남치과병원')], [1000, 1500]);
assert.equal(won(DENT.resinOut, TUE, 45, { aid: true }), 100000, '비급여는 의료급여도 전액');
assert.equal(dentalWon('진료 받기 (본인부담금)', '', { age: 40 }), null);
// 스케일링: 만 19세 이상, 한 사람이 한 해에 한 번, 1월 1일에 다시
assert.ok(!scaleLeft('a', 18, '2026-12-30') && scaleLeft('a', 19, '2026-12-30') && scaleLeft('a', NaN, '2026-12-30'));
assert.equal(scalePaid(DENT.scaleOut, 'a', '2026-12-30'), false); assert.ok(!mem.size);
assert.ok(scalePaid(DENT.scale, 'a', '2026-12-30'));
assert.deepEqual(['2026-12-31', '2027-01-01'].map(d => scaleLeft('a', 40, d)), [false, true]); assert.ok(scaleLeft('b', 40, '2026-12-31'));
scalePaid(DENT.scale, 'b', '2027-01-01'); assert.deepEqual(JSON.parse(mem.get(SCALE_KEY)), { b: 2027 }, '지난해 기록은 지운다');
for (const bad of ['{', '[]', 'null']) { mem.set(SCALE_KEY, bad); assert.ok(scaleLeft('a', 40, '2026-12-30'), bad); }
mem.clear();
// 레진: 6~12세, 2027년 1월부터 13세까지. 건강보험 줄과 비급여 줄은 늘 하나만 보인다
const covered = (age, d) => dentalShown(DENT.resin, 'a', age, d);
assert.deepEqual([5, 6, 12, 13, 14, 40, NaN].map(a => covered(a, '2026-12-31')), [false, true, true, false, false, false, false]);
assert.deepEqual([12, 13, 14].map(a => covered(a, '2027-01-01')), [true, true, false]);
for (const age of [3, 9, 13, 18, 19, 70, NaN]) for (const d of ['2026-12-31', '2027-01-01']) {
  assert.notEqual(covered(age, d), dentalShown(DENT.resinOut, 'a', age, d)); assert.notEqual(dentalShown(DENT.scale, 'a', age, d), dentalShown(DENT.scaleOut, 'a', age, d));
}
assert.ok(dentalShown('소화제', 'a', 40));
// 메뉴 이름과 기본값, 영어
assert.deepEqual(J.menu.dent.map(r => r[0]).sort(), Object.values(DENT).sort());
for (const [n, w] of J.menu.dent) { assert.equal(w, OUT[n] ?? won(n, TUE, 40), n); assert.ok(en[n], n); }
assert.ok(en[J.t.scaleUsed]);

// 실제 카드: 건강보험 스케일링을 받으면 그해에는 비급여 줄로 바뀌고, 새해에 돌아온다
const { createCityInteract } = await import('../public/interact/city-interact.js');
const realNow = Date.now, nodes = [], toasts = []; let now = at('2026-12-29T14:00');
Date.now = () => now;
globalThis.window = globalThis; globalThis.__game = { hour: 14 }; globalThis.fetch = async () => ({ json: async () => J });
globalThis.dispatchEvent = () => true;
const element = () => { const el = { style: {}, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, remove() {}, querySelectorAll: () => [],
  appendChild(e) { e.parentNode = this; this.children.push(e); return e; }, append(...a) { a.forEach(e => this.appendChild(e)); } }; nodes.push(el); return el; };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: element, head: element(), body: element(), addEventListener() {} };
let wallet = 200000, life; const be = (uuid, age) => { life = { n: { uuid, age } }; };
const ci = await createCityInteract({ toXZ, st: { mode: 'walk', pos: { x: 0, z: 0 } }, npc: () => ({ life }), toLL: () => [37.5, 127], toast: (...a) => toasts.push(a),
  quests: async () => ({ stats: () => ({ won: wallet }), addWon: n => { wallet += n; } }) });
const visit = async () => { nodes.length = 0; await ci.run({ kind: 'shop', sk: 'hosp', name: '바른치과의원', icon: '+', x: 0, z: 0, cat: 1, inRoom: true }); return nodes.filter(e => e.className === 'ci-row'); };
const label = r => r.children[0].textContent, labels = rows => rows.map(label);
const buy = async name => { const w = wallet; (await visit()).find(r => label(r) === name).onclick(); await nodes.find(e => e.className === 'ci-confirm').onclick(); return w - wallet; };
globalThis.setTimeout = () => ({ unref() {} });
be('a', 40); assert.deepEqual(labels(await visit()), [DENT.scale, DENT.fill, DENT.resinOut]);
assert.equal(await buy(DENT.scale), 18200); assert.ok(toasts.some(([s, pri]) => s === J.t.scaleUsed && pri === true));
assert.deepEqual(labels(await visit()), [DENT.fill, DENT.scaleOut, DENT.resinOut]); assert.equal(await buy(DENT.scaleOut), 65000);
be('b', 40); assert.ok(labels(await visit()).includes(DENT.scale), '다른 사람은 그대로');
be('c', 13); assert.deepEqual(labels(await visit()), [DENT.fill, DENT.scaleOut, DENT.resinOut]);
now = at('2027-01-05T14:00');
assert.deepEqual(labels(await visit()), [DENT.fill, DENT.scaleOut, DENT.resin]); assert.equal(await buy(DENT.resin), 24900);
be('a', 41); assert.ok(labels(await visit()).includes(DENT.scale), '새해에 다시');
Date.now = realNow;
console.log('dental-copay OK');
process.exit(0);
