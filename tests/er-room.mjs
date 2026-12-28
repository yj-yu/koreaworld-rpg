// 응급실(public/life/er-room.js, er-build.js): 병원비, 침대와 통로, 삼각형 수.
// Emergency room: the bill, the way from the bed past the cashier to the door, and what the room costs to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createEr, SERIOUS, feeOf, settle, WEAR } from '../public/life/er-room.js';
import { buildEr, BEDS, DOOR, DESK, W, D } from '../public/life/er-build.js';
import { findPath } from '../public/traffic-ext/emergency-crew.js';
import { inside } from '../public/life/stay-room.js';
import * as look from '../public/avatar/look.js';

// A mobile resident may be outside the district pool. Older records can
// still be identified by the roster, but never by name or a reused slot.
{
  const er = createEr(), a = { name: '병원 A' }, b = { name: '병원 B' };
  const guest = { uuid: 'visit', name: '한별' }, local = { uuid: 'home', name: '한별' };
  const before = globalThis.__game;
  let scans = 0;
  try {
    globalThis.__game = { npc: { who: id => id === guest.uuid ? guest : null, pool: () => { scans++; return [local]; } } };
    const entry = { who: 'citizen', key: guest.uuid };
    er.admit(entry, a);
    assert.equal(er.ward[0].npc, guest);
    assert.equal(er.ward[0].name, guest.name);
    assert.equal(scans, 0, 'no district search for a known resident');
    er.admit({ ...entry, key: local.uuid, citizen: guest }, a);
    assert.equal(er.ward[1].npc, local);
    assert.equal(scans, 1);
    er.admit({ ...entry, citizen: guest }, b);
    assert.deepEqual(er.ward.map(w => [w.id, w.base]), [[local.uuid, a.name], [guest.uuid, b.name]]);
    er.admit({ who: 'walker', key: guest.uuid, citizen: guest }, a);
    assert.equal(er.ward.at(-1).npc, null);
    er.admit({ who: 'player', key: 'player' }, a);
    assert.equal(er.ward.length, 3);
  } finally {
    if (before === undefined) delete globalThis.__game;
    else globalThis.__game = before;
  }
}

// 병원비: 등급마다 다르고, 모자라면 나라가 먼저 내고 남는다. 빚은 다음에 함께 낸다
{ const fee = o => [1, 2, 3, 4, undefined, '지역응급의료센터'].map(grade => feeOf({ grade, name: '병원' }, o));
  assert.deepEqual(fee({ sick: true, hp: 100 }), [130000, 60000, 40000, 40000, 40000, 60000], '실려 온 사람');
  assert.deepEqual(fee({ hp: SERIOUS }), [220000, 100000, 40000, 40000, 40000, 100000], '걸어 들어온 가벼운 증상'); assert.deepEqual(fee({ hp: SERIOUS - 1 }), fee({ sick: true })); }
assert.deepEqual(settle(100000, 60000), { pay: 60000, owe: 0 }); assert.deepEqual(settle(25000, 60000), { pay: 25000, owe: 35000 }); assert.deepEqual(settle(0, 60000, 35000), { pay: 0, owe: 95000 }); assert.deepEqual(settle(1e6, 60000, 35000), { pay: 95000, owe: 0 });

const x = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
const page = { createElement: () => ({ getContext: () => x }) }, R = buildEr(THREE, { full: [4, 6], mine: 1, name: '병원', D: page });
assert.ok(R.triangles() < 60000, `${R.triangles()} triangles`); assert.ok(R.group.children.length <= 5, '그리기 다섯 번');
const wall = (a, b) => Math.abs(a) > W / 2 - .28 || Math.abs(b) > D / 2 - .28 || inside(R.solid, a, b, .28), end = (from, to) => findPath(from, to, wall, { cell: .2, margin: 4, limit: 20000 })?.at(-1);
const pay = [DESK.x, DESK.z - .75];
for (const b of BEDS) { const s = [b.x - b.head * .3, b.z + .86]; assert.ok(!wall(...s), '침대 옆에 설 자리'); const p = end(s, pay); assert.ok(p && Math.hypot(p[0] - pay[0], p[1] - pay[1]) < .5, `침대 ${b.x}, ${b.z}에서 수납 창구까지`); }
{ const p = end(pay, DOOR); assert.ok(Math.hypot(p[0] - DOOR[0], p[1] - DOOR[1]) < .5, '수납 창구에서 문까지'); }
for (let i = 0; i < BEDS.length; i++) for (let k = i + 1; k < BEDS.length; k++) if (BEDS[i].head === BEDS[k].head) assert.ok(Math.abs(BEDS[i].z - BEDS[k].z) - .84 > 1.5, '병상 사이 1.5 m');
for (const k in WEAR) for (const id of ['a', 'b', 'c', 'd']) { const { profile, opts } = WEAR[k](look, id); assert.ok(profile.top && opts.gear.chest.includes('name')); }
R.dispose();

// 카드의 둘째 버튼: E는 내고 나가기, Q는 그냥 나가기. 둘째가 없는 카드에서는 Q가 아무 일도 하지 않는다
{
  const node = () => { const n = { dataset: {}, style: {}, on: {}, addEventListener: (t, f) => { n.on[t] = f; } }; return n; }, keys = [];
  const spans = [node(), node()], buttons = spans.map(t => Object.assign(node(), { querySelector: () => t })), a = node(), b = node();
  const box = Object.assign(node(), { setAttribute() {}, querySelector: q => ({ button: buttons[0], '.alt': buttons[1], strong: a, p: b })[q] });
  globalThis.document = { body: { append() {} }, head: { append() {} }, activeElement: null, createElement: t => t === 'div' ? box : node() }; globalThis.addEventListener = (t, f) => { if (t === 'keydown') keys.push(f); };
  const { card } = await import('../public/life/carried.js'), hit = code => { for (const f of keys) f({ code, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }); }; let L = '';
  card.show({ title: 'a', button: 'pay', onPress: () => { L += 'E'; }, alt: { button: 'run', run: () => { L += 'Q'; } } }); hit('KeyE'); hit('KeyQ'); hit('KeyW'); assert.equal(L, 'EQ'); assert.equal(buttons[1].hidden, false); assert.equal(spans[1].textContent, 'run');
  card.show({ title: 'b', button: 'pay', onPress: () => { L += 'E'; } }); hit('KeyQ'); assert.equal(L, 'EQ'); assert.equal(buttons[1].hidden, true); card.hide(); hit('KeyE'); hit('KeyQ'); assert.equal(L, 'EQ');
  delete globalThis.document; delete globalThis.addEventListener;
}
console.log('emergency room ok: bill, way out, size, second button');
