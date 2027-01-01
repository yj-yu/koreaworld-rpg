// 예방접종(public/lib/vaccine-rules.js, vaccine-log.js): 태어난 해별 무료 대상, 2027년 확대, 절기, 접종 간격. 실제 병원 카드로도 맞는다
import { xz as toXZ } from '../public/visit/places.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { VAX, VAX_WON, courseOf, seasonStart, vaccineWon } = await import('../public/lib/vaccine-rules.js');
const { VAX_KEY, vaccinePaid, vaccinePrice, vaccineShown } = await import('../public/lib/vaccine-log.js');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
const DEC = '2026-12-29', JAN = '2027-01-05', W = VAX_WON;
const row = (id, day, ages, o) => ages.map(age => vaccineWon(id, day, { age, ...o }));

// 독감: 2012년생부터와 1961년생까지. 해가 바뀌어도 같은 사람이 같은 절기에 무료
assert.deepEqual(row('flu', DEC, [3, 14, 15, 40, 64, 65]), [0, 0, W.flu, W.flu, W.flu, 0]);
assert.deepEqual(row('flu', JAN, [15, 16, 65, 66]), [0, W.flu, W.flu, 0]);
assert.deepEqual(row('flu', '2027-10-20', [15, 16]), [0, W.flu], '2027-2028절기는 15세까지');
assert.deepEqual(row('flu', '2026-09-25', [10, 70]), [0, W.flu], '어르신은 10월부터');
assert.deepEqual(['2026-09-20', '2026-09-21', '2027-04-30', '2027-05-01'].map(d => seasonStart('flu', d)), [null, '2026-09-21', '2026-09-21', null]);
assert.equal(vaccineWon('flu', DEC), W.flu, '나이를 모르면 어른');
// 65세 이상
assert.deepEqual(row('covid', DEC, [64, 65]), [null, 0]); assert.deepEqual(row('covid', '2027-06-30', [66]), [0]); assert.deepEqual(row('covid', '2027-07-01', [66]), [null]);
assert.deepEqual(row('pneumo', DEC, [64, 65]), [null, 0]);
// HPV: 2026년과 2027년
const girl = { female: true };
assert.deepEqual(row('hpv', DEC, [11, 12, 18, 19, 26, 27], girl), [null, 0, 0, W.hpv, W.hpv, null]);
assert.deepEqual(row('hpv', DEC, [19, 27, 28], { ...girl, aid: true }), [0, 0, null]);
assert.deepEqual(row('hpv', DEC, [12, 13, 26, 27]), [0, W.hpv, W.hpv, null]);
assert.deepEqual(row('hpv', JAN, [12, 19, 26, 28], girl), [0, 0, 0, null]); assert.deepEqual(row('hpv', JAN, [13, 14]), [0, W.hpv]);
// 그 밖
assert.deepEqual(row('zoster', DEC, [49, 50]), [null, W.zoster]); assert.deepEqual(row('tdap', DEC, [18, 19]), [null, W.tdap]);
assert.deepEqual(row('child', DEC, [2, 3, 4, 6, 7, 11, 12, 13]), [0, null, 0, 0, null, 0, 0, null]);
for (const id of ['covid', 'pneumo', 'hpv', 'zoster', 'child']) assert.equal(vaccineWon(id, DEC), null, id);

// 횟수와 간격
const take = (id, who, day) => { assert.ok(vaccineShown(VAX[id], who, day), id + day); return vaccinePaid(VAX[id], who, day).next; };
const leapPatient = { id: 'leap', age: 30 };
assert.equal(take('tdap', leapPatient, '2028-02-29'), '2038-03-01');
assert.equal(vaccineShown(VAX.tdap, leapPatient, '2038-02-28'), false);
assert.equal(vaccineShown(VAX.tdap, leapPatient, '2038-03-01'), true);
const old = { id: 'old', age: 70 };
assert.equal(take('flu', old, DEC), '2027-09-21'); assert.ok(!vaccineShown(VAX.flu, old, JAN)); assert.ok(vaccineShown(VAX.flu, old, '2027-10-20'));
assert.equal(take('pneumo', old, DEC), null); assert.ok(!vaccineShown(VAX.pneumo, { ...old, age: 71 }, JAN), '평생 한 번');
assert.equal(take('zoster', old, DEC), '2027-02-27'); assert.ok(!vaccineShown(VAX.zoster, old, '2027-02-26')); assert.equal(take('zoster', old, '2027-02-27'), null);
assert.ok(vaccineShown(VAX.flu, { id: 'other', age: 70 }, DEC), '사람마다 따로');
const teen = { id: 'teen', age: 14, female: true };
assert.equal(take('hpv', teen, DEC), '2027-06-27'); assert.equal(take('hpv', { ...teen, age: 15 }, '2027-06-27'), null, '15세 전에 시작하면 두 번');
const late = { id: 'late', age: 16, female: true };
assert.equal(take('hpv', late, '2026-05-01'), '2026-06-30'); assert.equal(take('hpv', late, '2026-06-30'), '2026-10-28'); assert.equal(take('hpv', late, '2026-10-28'), null);
assert.equal(courseOf('hpv', 14).doses, 2);
assert.equal(take('tdap', { id: 'x', age: 30 }, DEC), '2036-12-29'); assert.equal(take('child', { id: 'k', age: 5 }, DEC), '2027-01-01');
assert.ok(vaccineShown('소화제', old, DEC)); assert.equal(vaccinePaid('소화제', old, DEC), null); assert.equal(vaccinePrice('소화제', old, DEC), null);
for (const bad of ['{', '[]', 'null', '{"old":7}', '{"old":{"flu":[1]}}', '{"old":{"flu":[1,"x","y"]}}']) { mem.set(VAX_KEY, bad); assert.ok(vaccineShown(VAX.flu, old, DEC), bad); assert.ok(vaccinePaid(VAX.flu, old, DEC), bad); }
mem.clear();

// 메뉴 이름, 기본값, 영어
const menu = Object.fromEntries(J.menu.hosp);
for (const [id, name] of Object.entries(VAX)) { assert.equal(menu[name], VAX_WON[id] ?? 0, name); assert.ok(en[name], name); }
assert.equal(J.menu.er.find(r => r[0] === VAX.flu)[1], VAX_WON.flu);
for (const k of ['shotNext', 'shotDone']) assert.ok(en[J.t[k]], k);

// 실제 카드
const { createCityInteract } = await import('../public/interact/city-interact.js');
const nodes = [], toasts = [], realNow = Date.now; let now = Date.parse('2026-12-29T14:00:00+09:00');
Date.now = () => now;
globalThis.window = globalThis; globalThis.__game = { hour: 14 }; globalThis.fetch = async () => ({ json: async () => J });
globalThis.dispatchEvent = () => true;
const element = () => { const el = { style: {}, children: [], dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, remove() {}, querySelectorAll: () => [],
  appendChild(e) { e.parentNode = this; this.children.push(e); return e; }, append(...a) { a.forEach(e => this.appendChild(e)); } }; nodes.push(el); return el; };
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: element, head: element(), body: element(), addEventListener() {} };
let wallet = 500000, life = { n: { uuid: 'a', age: 67, sex: '여자' } };
const ci = await createCityInteract({ toXZ, st: { mode: 'walk', pos: { x: 0, z: 0 } }, npc: () => ({ life }), toLL: () => [37.5, 127], toast: s => toasts.push(s),
  quests: async () => ({ stats: () => ({ won: wallet }), addWon: n => { wallet += n; } }) });
const label = r => r.children[0].textContent, shots = Object.values(VAX);
const visit = async () => { nodes.length = 0; await ci.run({ kind: 'shop', sk: 'hosp', name: '연세내과의원', icon: '+', x: 0, z: 0, cat: 1, inRoom: true }); return nodes.filter(e => e.className === 'ci-row'); };
const offered = async () => (await visit()).map(label).filter(n => shots.includes(n));
const buy = async name => { const w = wallet; (await visit()).find(r => label(r) === name).onclick(); await nodes.find(e => e.className === 'ci-confirm')?.onclick?.(); await new Promise(setImmediate); return w - wallet; };
globalThis.setTimeout = () => ({ unref() {} });
assert.deepEqual(await offered(), [VAX.flu, VAX.covid, VAX.pneumo, VAX.zoster, VAX.tdap]);
assert.equal(await buy(VAX.flu), 0); assert.ok(toasts.includes(J.t.shotNext.replace('{d}', '2027-09-21')), toasts.join());
assert.equal(await buy(VAX.pneumo), 0); assert.ok(toasts.includes(J.t.shotDone));
assert.equal(await buy(VAX.zoster), VAX_WON.zoster);
assert.deepEqual(await offered(), [VAX.covid, VAX.tdap]);
life = { n: { uuid: 'b', age: 22, sex: '여자' } };
assert.deepEqual(await offered(), [VAX.flu, VAX.hpv, VAX.tdap]); assert.equal(await buy(VAX.flu), VAX_WON.flu);
now = Date.parse('2027-01-05T14:00:00+09:00'); assert.equal(await buy(VAX.hpv), 0, '2027년부터 26세 여성까지 무료');
Date.now = realNow;
console.log('vaccines OK');
process.exit(0);
