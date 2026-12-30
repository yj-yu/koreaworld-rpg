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
// A later date from another save must not expire a different reader's
// suspension. Keep unrelated data intact through a loan, notice and return.
const suspended = JSON.parse(mem.get(LOANS_KEY));
suspended.unfamiliar = { loans: [['other edition',3]], note: { version: 2 } };
suspended.b = { loans: [], stop: '', note: { edition: 4 } };
mem.set(LOANS_KEY, JSON.stringify(suspended));
assert.equal(borrow('b', '가', '2027-01-26'), '2027-02-09');
assert.deepEqual(loansOf('a', '2027-01-18'), { loans: [], stop: '2027-01-21' });
assert.equal(borrow('unfamiliar', '가', '2027-02-01'), null);
assert.equal(newNotices('b', '2027-02-08').length, 1);
assert.equal(giveBack('b', '가', '2027-02-09').n, 1);
assert.deepEqual(JSON.parse(mem.get(LOANS_KEY)), suspended);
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
const { origin } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
const toXZ = (lat, lon) => [(lon - origin.lon) * origin.kx, (origin.lat - lat) * origin.kz];
const ci = await createCityInteract({ toXZ, st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: { tod: 'day' }, npc: () => ({ life }), toLL: () => [37.5, 127], toast: s => toasts.push(s),
  quests: async () => ({ stats: () => ({ won: 1000 }), addWon: () => true }) });
const { SITES } = await import('../public/sites/index.js');
const sites = globalThis.__game.sites?.list;
assert.equal(sites?.length, SITES.length, '모든 장소의 상호작용 모듈을 초기화한다');
assert.ok(sites.every(s => s.at.every(Number.isFinite)), '잘못된 장소 좌표');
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

// A borrower is the citizen who opened this card. An old button may
// neither borrow on another person's account nor hand back their books.
go('2027-01-26', 14);
const cc = '춘천시립도서관', sj = '국립세종도서관';
const choose = async (name, label) => {
  const row = (await visit(name)).find(([text]) => text === label);
  assert.ok(row, label);
  return row[1].onclick;
};
life.n.uuid = 'cc-a';
await press(BORROW, cc); await press(BORROW, cc);
const outdated = [await choose(cc, BORROW), await choose(cc, more), await choose(cc, back)];
go('2027-01-26', 23);
outdated.push(await choose(cc, box));
life.n.uuid = 'cc-b';
assert.ok(borrow('cc-b', cc)); assert.ok(borrow('cc-b', sj));
const frozen = mem.get(LOANS_KEY);
for (const click of outdated) {
  await click();
  assert.equal(mem.get(LOANS_KEY), frozen, '다른 시민의 대출 기록은 건드릴 수 없다');
  assert.ok(en[toasts.at(-1)] && toasts.at(-1).includes('시민'));
}
assert.equal(loansOf('cc-a').loans[0][1], 2);
assert.equal(loansOf('cc-b').loans.length, 2);

// One snapshot for a whole transaction. A broken read used to erase
// another reader's loans when the active card was saved a moment later.
const get = localStorage.getItem;
go('2027-01-26', 21);
for (const label of [BORROW, more, text({ n:1 })(J.t.libReturn)]) {
  const click = await choose(cc, label);
  let reads = 0;
  localStorage.getItem = k => {
    if (k === LOANS_KEY && ++reads === 1) throw new Error('temporary read failure');
    return get(k);
  };
  try { await click(); } finally { localStorage.getItem = get; }
  assert.match(toasts.at(-1), /저장 실패/);
  assert.equal(mem.get(LOANS_KEY), frozen);
}
for (const invalid of ['{', '[]', 'null']) {
  mem.set(LOANS_KEY, invalid);
  assert.equal(borrow('cc-b', cc), null);
  assert.equal(mem.get(LOANS_KEY), invalid);
}
mem.set(LOANS_KEY, frozen);
const once = await choose(cc, BORROW);
let reads = 0;
localStorage.getItem = k => {
  if (k === LOANS_KEY && ++reads > 1) throw new Error('second read');
  return get(k);
};
try { await once(); } finally { localStorage.getItem = get; }
assert.equal(reads, 1);
assert.deepEqual(loansOf('cc-a').loans.map(r => r[1]), [2]);
assert.deepEqual(loansOf('cc-b').loans.map(r => r[1]), [2,1]);

// A card opened at 21:00 cannot issue or renew a book after closing.
// Use the existing closed-shop action so the return box is still usable.
const closed = mem.get(LOANS_KEY);
for (const label of [BORROW, more, ...J.menu.lib.map(r => r[0]).filter(s => s !== BORROW)]) {
  go('2027-01-26', 21);
  const click = await choose(cc, label);
  go('2027-01-26', 23);
  nodes.length=0;
  await click();
  assert.equal(mem.get(LOANS_KEY), closed);
  assert.deepEqual(nodes.filter(e=>e.className==='ci-row').map(e=>e.children[0].textContent), [box]);
}
go('2027-01-26', 21);
const returnBeforeClose = await choose(cc, back);
go('2027-01-26', 23);
await returnBeforeClose();
assert.deepEqual(loansOf('cc-b').loans.map(r=>r[0]), [sj]);
assert.deepEqual(loansOf('cc-a').loans.map(r=>r[1]), [2]);

go('2027-01-27', 14);
life.n.uuid = 'cc-retry';
const write = localStorage.setItem, block = () => { throw new Error('quota'); };
localStorage.setItem = block;
const since = toasts.length;
await press(BORROW, cc);
assert.equal(toasts.length, since+1, '저장에 실패한 대출에 결제 안내가 나오지 않는다');
assert.ok(toasts.at(-1).includes('저장 실패') && en[toasts.at(-1)]);
assert.deepEqual(loansOf('cc-retry').loans, []);
localStorage.setItem = write;
const retry = nodes.filter(e => e.className === 'ci-row' && e.children[0].textContent === BORROW).at(-1);
await retry.onclick();
assert.equal(loansOf('cc-retry').loans[0][1], 1);
const oneBox = text({ n: 1 })(J.t.libBox);
const dueBefore = loansOf('cc-retry').loans[0][2];
localStorage.setItem = block;
assert.match(await press(more, cc), /저장 실패/);
assert.equal(loansOf('cc-retry').loans[0][2], dueBefore);
go('2027-01-27', 23);
assert.deepEqual(await labels(sj), []);
assert.match(await press(oneBox, cc), /저장 실패/);
assert.equal(loansOf('cc-retry').loans.length, 1);
localStorage.setItem = write;
await press(oneBox, cc); assert.deepEqual(loansOf('cc-retry').loans, []);


// Sample both modelled doors from outside, from inside the glass and
// from an upper storey. One desk per doorway, one account per building.
const world = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url)));
const { meta } = JSON.parse(readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url)));
life.n.uuid = 'visitor';
go('2027-01-28', 14);
for (const [id, left, right, front] of [
  ['lib-chuncheon-municipal', -4.9, -.1, -22.6],
  ['lib-national-sejong', -26.25, -21.48, 21.8],
]) {
  const h = world.heroLandmarks.find(e => e.id === id);
  const e = meta.find(e => e.id === id);
  const [x,z] = toXZ(h.lat, h.lon), y = world.landmarkDemY[id], sign = Math.sign(front);
  const [,lat,lon,range,load] = SITES.find(s => s[0] === id);
  assert.deepEqual([lat,lon],[h.lat,h.lon]);
  const entry = { ...e, x,z,y,nearLoaded:false };
  const st = { pos: {y} }, c = Math.cos(e.ry), s = Math.sin(e.ry);
  globalThis.__game.landmarks = { get: key => key === id ? entry : null };
  const desk = (await load()).create({id,st,ground:()=>y});
  const probe = (u,v) => {
    const out = [];
    desk.near(x+c*u+s*v, z+c*v-s*u, out);
    return out;
  };
  const step = front + 2*sign;
  assert.deepEqual(probe(left, step), [], 'unloaded model');
  entry.nearLoaded = true;
  const doors = [left, right].map(u => {
    assert.ok(Math.hypot(u,step) < range);
    const options = probe(u,step);
    assert.equal(options.length,1);
    const [candidate] = options;
    assert.equal(candidate.sk,'lib'); assert.equal(candidate.name,h.name);
    assert.equal(candidate.kind,'shop'); assert.ok(candidate.d <= candidate.r);
    assert.deepEqual(probe(u, front - sign), [], 'inside the wall');
    assert.deepEqual(probe(u, front + 6*sign), [], 'beyond the front steps');
    assert.deepEqual(probe(u, -step), [], 'back facade');
    st.pos.y += 6; assert.deepEqual(probe(u,step), [], 'on the roof'); st.pos.y = y;
    return candidate;
  });
  assert.equal(doors[0].x, doors[1].x);
  assert.equal(doors[0].z, doors[1].z);
  assert.equal(probe(left-8,step).length,0,'beside the doors');
  nodes.length=0;
  await ci.run(doors[0]);
  const tap = async s => {
    const button = nodes.find(e=>e.className==='ci-row' && e.children[0].textContent===s);
    assert.ok(button,s); await button.onclick();
  };
  await tap(BORROW);
  assert.equal(loansOf('visitor').loans[0][0],h.name);
  go('2027-01-28',23);
  nodes.length=0; await ci.run(doors[1]); await tap(oneBox);
  assert.deepEqual(loansOf('visitor').loans,[]);
  go('2027-01-28',14);
}

Date.now = realNow;
console.log('library loans OK');
process.exit(0);
