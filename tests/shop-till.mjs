// The till, the shelf and the queue of a shop (public/interact/till.js, shop-crew.js, shop-floor.js): a purchase is short, a press
// hurries it, a step back before the payment calls it off and no money goes without goods; customers stand in line, not in
// each other, and make room for the player.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : t[k] ?? (() => {})), set: (t, k, v) => ((t[k] = v), true) });
const el = () => ({ getContext: () => ctx, style: {}, remove() {}, width: 0, height: 0 });
globalThis.document = { createElement: el, body: { appendChild() {} }, baseURI: 'http://localhost/' };
globalThis.innerWidth = 960; globalThis.innerHeight = 600;
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const { hotShelf, marketShelves, regularAt } = await import('../public/interact/market-stock.js');
marketShelves(J);
// A shop selling appliances or stationery can also end in 'mart'.
// The goods on the street and the trade inside must agree.
{
  const { shopTrades } = await import('../public/interact/city-interact.js');
  const { tradeOf: display } = await import('../public/props/shop-fronts.js');
  const { tradeOf } = shopTrades(J);
  for (const [name, kind, goods] of [
    ['우리마트', 'mart', 0], ['문구마트', 'stat', 3], ['전자마트', 'elec', -1],
    ['하이마트', 'elec', -1], ['종합가구마트', 'furn', -1], ['생활가전마트', 'elec', -1],
    ['공구마트', 'hard', -1], ['역앞복권마트', 'lotto', -1], ['구름펫마트', 'pet', -1]
  ]) {
    assert.equal(tradeOf([0, 0, 0, name, 1]).k, kind, name);
    assert.equal(display(name, 1), goods, name);
  }
}

const { buildInterior } = await import('../public/interact/interiors.js');
const { shopPeople } = await import('../public/interact/shop-people.js');
const { createCrew } = await import('../public/interact/shop-crew.js');
const { createTill, handsFor, carryHome } = await import('../public/interact/till.js');
const { tillOf, standsOf, queueOf, blocked, staffOnly } = await import('../public/interact/shop-floor.js');
const { goodOf } = await import('../public/people/goods.js');
const { gesture } = await import('../public/people/gestures.js');
const { HELD } = await import('../public/people/props.js');
const { hypot } = Math, fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''), tick = () => new Promise(r => setImmediate(r));
const roomOf = kind => { const r = buildInterior(THREE, kind, '가게', J.menu[kind], kind, { real: true }); new THREE.Scene().add(r.group); r.group.position.set(100, 20, 200); return r; };

// Meat shops that serve a set meal keep the grill shop's saved chair positions.
for (const low of [true, false]) for (const name of ['족발', '보쌈', '갈비탕']) {
  const room = buildInterior(THREE, 'rest', name, [], 'meat', { real: true, low });
  assert.equal(room.seats.length, 28, name);
  assert.ok(room.seats.every(s => s[3] === .455), name);
  room.dispose();
}

// The till drives straight ahead when the player pays a table bill. Leave this aisle open
// from the door and from the left edge of the payment prompt, for both graphics settings.
for (const low of [true, false]) {
  const room = buildInterior(THREE, 'rest', '버거', [], 'burger', { real: true, low });
  const F = tillOf(room);
  for (const [x, z] of [room.door, [1.12, F.z]]) for (let i = 0; i <= 40; i++) {
    assert.ok(!blocked(room, x + (F.x - x) * i / 40, z + (F.z - z) * i / 40, .30), 'kiosk blocks the till');
  }
  room.dispose();
}

for (const [sk, looks] of [
  ['stat', ['pen-pack', 'book-shut', 'storage-box']],
  ['mart', ['noodle-bag', 'carton', 'lunchbox', 'apple-bag', 'rice-sack', 'egg-tray']]
]) assert.deepEqual(J.display[sk].map(n => goodOf(n).id), looks);

// The small stand is restocked only after payment. Remember one product, not
// a price or a basket, for each of a few recently visited branches.
for (const kind of ['mart','stat']) for (const [name] of J.menu[kind]) assert.ok(HELD[goodOf(name).id], name);
assert.equal(goodOf('우유 1L').use, null, 'carry a sealed carton home');
assert.equal(goodOf('바나나 우유').use, 'sip');
for (const sk of ['stat', 'mart']) {
  const shop = { sk, name: '골목 가게', x: 50, z: -12 };
  assert.equal(J.rooms[sk], sk);
  let writes = 0;
  const G = { manifest: { worldId: '서울' }, life: { state: {}, save() { writes++; } } };
  const actor = { n: { uuid: 'a' } }, other = { n: { uuid: 'b' } };
  const visit = (at = shop, who = actor) => regularAt(G, who, at, J);
  const spawn = low => buildInterior(THREE, sk, shop.name, J.menu[sk], sk, { shop, real: true, low, pick: visit().pick });
  const room = spawn(false);
  assert.equal(typeof room.openFront, 'function', 'street window and door by the counter');
  const shelves = J.shelf[sk];
  assert.equal(visit().pick, -1);
  assert.equal(writes, 0);
  assert.deepEqual([...new Set(room.spots.map(s => s[4]))].sort(), shelves.map((_, i) => i));
  assert.ok(room.spots.every(s => s[1] < 1 && !blocked(room, s[0], s[1], .27)));
  assert.equal(room.spots.length, standsOf(room).length);
  for (const [item, [row]] of shelves) {
    assert.ok(row && row[1] > 0);
    assert.equal(row, J.menu[sk].find(([v]) => v === item));
  }
  visit().paid(['없는 물건']);
  assert.equal(writes, 0);
  for (const [i, [name]] of shelves.entries()) {
    visit().paid([name, shelves[0][0]]);
    visit().paid([name]);
    assert.equal(writes, i + 1);
    const stored = JSON.parse(JSON.stringify(G.life.state));
    assert.equal(stored.shopPicks.length, 1);
    assert.equal(stored.shopPicks[0][1], name);
    G.life.state = stored;
    assert.equal(visit().pick, i);
    const next = spawn(true);
    // The stock can change its height. The walkable floor stays put.
    const footprint = r => r.solid.map(box => box.slice(0, 4));
    assert.deepEqual(footprint(next), footprint(room));
    assert.deepEqual(next.counter, room.counter);
    assert.deepEqual(next.door, room.door);
    assert.deepEqual(next.spots.slice(0, -1), room.spots);
    const [x, z, kind, , pick] = next.spots.at(-1);
    assert.equal(pick, i);
    assert.equal(kind, 'shelf');
    assert.ok(z > 1 && !blocked(next, x, z, .27));
    assert.equal(next.spots.length, standsOf(next).length);
    assert.equal(visit({ ...shop, x: 51 }).pick, -1);
    assert.equal(visit(shop, other).pick, -1);
    assert.equal(visit(shop, null).pick, -1);
    next.dispose();
  }
  room.dispose();
  const stale = visit();
  G.manifest.worldId = '제주';
  assert.equal(visit().pick, -1);
  stale.paid([shelves[0][0]]);
  assert.equal(writes, shelves.length);
  G.life.state.shopPicks = [1, null, {}, ['a'], ['a', 1]];
  assert.equal(visit().pick, -1);
  for (let x = 0; x < 10; x++) visit({ ...shop, x }).paid([shelves[0][0]]);
  assert.equal(G.life.state.shopPicks.length, 8);
  assert.equal(visit({ ...shop, x: 1 }).pick, -1);
  assert.equal(visit({ ...shop, x: 2 }).pick, 0);
}

// 1. Every shelf shop: somewhere to pay, to browse and to queue, all of it on free floor
for (const kind of ['stat', 'mart', 'conv', 'pharm', 'bakery', 'book', 'flower', 'cafe']) {
  const room = roomOf(kind), F = tillOf(room), Q = queueOf(room), S = standsOf(room);
  assert.ok(F.post && F.clerk, kind + ' has somebody at the till'); assert.ok((F.post[0] - F.x) * F.n[0] + (F.post[1] - F.z) * F.n[1] > .7, kind + ': the clerk stands across the counter');
  assert.ok(Q.length >= 3, `${kind} has a line (${Q.length})`); for (const [i, a] of Q.entries()) for (const b of Q.slice(i + 1)) assert.ok(hypot(a.x - b.x, a.z - b.z) > .6, kind + ': nobody queues inside somebody');
  if (kind !== 'cafe') assert.ok(S.length >= 2, `${kind} has shelves to look at (${S.length})`); for (const s of S) assert.ok(!blocked(room, s.x, s.z, .15), kind + ': customers stand on the floor');
}
// Anchors a room gives win over the guesses, also a till given at the height of its screen
{ const room = roomOf('conv'); room.till = { x: -2.2, y: 1.3, z: 3.0, yaw: 0 }; room.shelves = [[1.18, 0, Math.PI / 2]]; const F = tillOf(room); assert.deepEqual(F.screen, [-2.2, 3.0]); assert.equal(F.screenY, 1.3); assert.ok(F.y < 1.12); assert.equal(standsOf(room).length, 1); }

// 2. Everything on a shelf or a counter has a shape that fits a hand; every hand entry is a movement and a prop that exist
for (const [kind, shelves] of Object.entries(J.shelf)) if (Array.isArray(shelves)) for (const [, items] of shelves) for (const [name] of items) { const g = goodOf(name); assert.ok(HELD[g.id], name + ' -> ' + g.id); for (const h of [...handsFor([g], kind), ...handsFor([g, g], kind), ...handsFor([g, g, g], kind), ...handsFor([g], kind, true)]) assert.ok(gesture(h.do) && HELD[h.need], name + ': ' + h.do + ' ' + h.need); }

// Identical purchases still need different animation keys. An older item
// expires independently, and the next player never inherits either hand.
{
  const st = {mode:'walk'}, carry = carryHome(st), bag = handsFor([goodOf('감자칩')], '', true);
  let who = 1;
  const me = () => who === 1;
  carry(0,bag,me);
  carry(35);
  carry(0,bag,me);
  assert.equal(new Set(st.hands.map(h=>h.side)).size,2);
  assert.equal(new Set(st.hands.map(h=>h.key)).size,2);
  carry(85);
  assert.equal(st.hands.length,1);
  const pair = handsFor([goodOf('소보로빵'),goodOf('젤리')],'');
  carry(0,pair,me);
  assert.deepEqual(st.hands.map(h=>h.need),pair.map(h=>h.need));
  carry(35);
  assert.equal(st.hands.length,2);
  who = 2;
  carry(0,bag,me);
  assert.equal(st.hands,null);
  assert.equal(bag[0].side,'L');
}

// 3. The errand itself, on a clock of its own
function counter(kind, wallet = 1e5, room = roomOf(kind)) {
  const F = tillOf(room), said = [], beeps = [], w = { won: wallet, basket: [], taken: 0 }, st = { yaw: 0, camYaw: 0 }, crew = { F, cmd: null, busy: false, say: t => said.push(t), brew() {} };
  const till = createTill({ THREE, layer: 5, room, kind, st, heatable: name => J.waterMenu.some(row => row[4] === name), crew: () => crew, basket: () => w.basket, T: J.t, tr: s => s, fmt, sfx: k => beeps.push(k), toast() {}, buzz() {}, poke() {}, serve(n) { w.served = n; } });
  const pay = n => async () => { if (w.won < n) return false; w.won -= n; return true; };
  let x = F.x + .5, z = F.z - F.n[1] * .4; const run = async (sec, on) => { let t = 0; for (; t < sec; t += 1 / 60) { const go = till.update(1 / 60, x, z, w.seated); if (go) { x += Math.sin(go.yaw) * Math.min(go.d, 2.2 / 60); z += Math.cos(go.yaw) * Math.min(go.d, 2.2 / 60); } await tick(); if (on?.(t) === false) break; } return t; };
  return { room, F, till, w, st, crew, said, beeps, pay, run, at: () => [x, z] };
}
// Hold a conversation on the approach, then step up to the machine.
{
  const { mealSpot } = await import('../public/interact/city-interact.js');
  const talk = { kind: 'talk', d: .03 }, tap = { sk: 'water', d: .76, r: 1.2 };
  const seat = { kind: 'seat', d: .516, r: 1.1 };
  const offer = (ready, ...items) => {
    const out = [talk, ...items].map(c => ({ ...c }));
    mealSpot(out, ready);
    return out.sort((a, b) => (a.low || 0) - (b.low || 0) || a.d - b.d)[0];
  };
  assert.equal(offer(false, tap).kind, 'talk');
  assert.equal(offer(false, { ...tap, d: .07 }, seat).sk, 'water');
  assert.equal(offer(true, tap, seat).kind, 'seat');
  assert.equal(offer(true, seat, { ...seat, d: .09 }).d, .09);
  assert.equal(offer(true, tap).kind, 'talk');
  assert.equal(offer(false, seat).kind, 'talk');
}
// The till sells packets. Hot water is not a second sale. Even after
// one more visit there is one cup under the tap and one meal at a seat.
{
  const c = counter('conv'), item = '컵라면';
  c.w.basket = [[item, 1800]];
  let ok = null;
  c.till.sale({ items: c.w.basket.slice(), confirm: async () => {
    if (!await c.pay(1800)()) return false;
    c.w.basket = []; return true;
  } }).then(done => { ok = done; });
  await c.run(12, () => ok === null);
  assert.equal(ok, true);
  await c.run(28);
  assert.equal(c.till.hands?.[0].need, 'cup-noodle', 'no bites from a sealed cup');
  assert.equal(c.w.won, 98200);
  const street = c.till.leave(), next = counter('conv');
  next.st.hands = street;
  await next.run(.05);
  assert.equal(next.till.hands[0].need, 'cup-noodle');
  next.till.opened(item);
  await next.run(.05);
  assert.equal(next.till.hands, null);
  assert.equal(next.st.hands, null);

  let time = 60000;
  const shop = { clockId: 'same', groundFloor: true }, other = { ...shop, clockId: 'other' };
  const state = {};
  const shelf = (sv = state, at = shop, who = 'a', world = 'seoul') =>
    hotShelf(sv, world, who, at, J.waterMenu, () => time);
  const first = shelf(), second = shelf(state, other);
  assert.equal(first.prepare(item), false);
  first.paid([item, '물', item, '도시락']);
  assert.equal(first.left(item), 2);
  assert.equal(first.left('물'), 0);
  assert.equal(shelf(state, shop, 'b').left(item), 0);
  assert.equal(shelf(state, shop, 'a', 'other').left(item), 0);
  assert.equal(second.prepare(item), true);
  assert.equal(first.left(item), 1);
  assert.equal(second.prepare('도시락'), false);
  assert.equal(first.current(), undefined, 'a hot cup waits only at its own branch');
  assert.equal(shelf(state, { ...other, groundFloor: false, floorY: 4 }).current(), undefined);
  assert.equal(shelf(state, other, 'b').current(), undefined);
  const old = second.current().dish;
  time += 3999;
  assert.equal(second.eat(old), false);
  assert(first.prepare('도시락'));
  time++;
  const restored = JSON.parse(JSON.stringify(state)), again = shelf(restored, other);
  const { dish, ready } = again.current();
  assert.equal(ready, true);
  assert.equal(again.eat(old), false);
  assert.equal(again.eat(dish, () => false), false, 'a failed save cannot grant an extra meal');
  assert.equal(again.current().dish, dish);
  assert.equal(again.eat(dish), true);
  assert.equal(again.eat(dish), false);
  assert.equal(again.left(item), 1);
  assert.equal(shelf(restored).current().ready, false);
  time += 86400000;
  assert.equal(shelf(restored).current(), undefined);
  assert(again.prepare(item));
  time += 4000;
  assert(again.eat(again.current().dish));
  assert.equal(restored.snacks, undefined);
  assert.equal(shelf({ snacks: { world:'seoul', actor:'a', cold:{ [item]:-1 } } }).prepare(item), false);

  const room = c.room, meal = () => room.group.children.filter(m => m.name.startsWith('counter-meal'));
  for (const [,,,,name] of J.waterMenu) {
    room.hotMeal(name, false);
    const tray = meal()[0];
    assert.equal(meal().length, 1);
    assert.equal(tray.position.y, name === item ? .955 : .933);
    let released = 0;
    tray.geometry.addEventListener('dispose', () => released++);
    room.hotMeal(name, true);
    assert.equal(released, 1);
    const served = meal()[0], seat = { x: 2.1, z: 4.62, yaw: 0 };
    room.hotMeal(name, true, seat);
    const count = room.group.children.length;
    room.serve(seat.x, seat.z, 0, name);
    assert.equal(room.group.children.length, count);
    assert.deepEqual(meal(), [served]);
    assert.equal(served.position.y, 1.025);
    served.geometry.computeBoundingBox();
    assert(Math.abs(served.geometry.boundingBox.min.y) < .002);
    room.hotMeal();
    assert.equal(meal().length, 0);
  }
  next.till.leave(); next.room.dispose(); room.dispose();
}
const shop = async (n, during) => { const c = counter('conv'); c.w.basket = Array.from({ length: n }, () => ['감자칩', 1700]); let ok = null; c.till.sale({ items: c.w.basket.slice(), confirm: b => c.pay(1700 * n + b)().then(r => { if (r) c.w.basket = []; return r; }) }).then(r => { ok = r; }); c.time = await c.run(20, t => { during?.(c, t); return ok === null; }); await c.run(.05); c.ok = ok; return c; };
{
  const one = await shop(1), many = await shop(6), fast = await shop(6, (c, t) => { if (t > .2 && Math.round(t * 60) % 12 === 0 && c.till.prompt?.icon !== '🛍️') c.till.press(); });
  assert.equal(one.ok, true); assert.ok(one.time < 5, `one thing takes ${one.time.toFixed(1)} s`); assert.ok(many.ok && many.time < 8, `six things take ${many.time.toFixed(1)} s`); assert.ok(fast.ok && fast.time < many.time * .62, `hurried ${fast.time.toFixed(1)} s`);
  assert.equal(many.beeps.filter(b => b === 'beep').length, 6, 'one beep for each thing'); assert.equal(many.w.won, 1e5 - 6 * 1700, 'no bag unless asked for'); assert.ok(many.said.includes('봉투 필요하세요?') && many.said.includes('카드 앞에 꽂아 주세요'));
  assert.ok(hypot(one.at()[0] - one.F.x, one.at()[1] - one.F.z) < .1, 'steps up to the till'); assert.equal(one.till.hands.length, 1); assert.equal(one.till.meshes.length, 0, 'the counter is clear again');
  const bag = await shop(2, c => { if (c.till.prompt?.icon === '🛍️') c.till.press(); }); assert.equal(bag.w.won, 1e5 - 3400 - 100); assert.equal(bag.till.hands[0].need, 'grocery-bag');
  const off = await shop(3, (c, t) => { if (t > 1) c.till.moved(); }); assert.equal(off.ok, false); assert.equal(off.w.won, 1e5, 'a step back costs nothing'); assert.equal(off.w.basket.length, 3); assert.equal(off.till.hands[0].need, 'shop-basket', 'the goods are back in the basket');
  let after = 0; const go = await shop(3, c => { if (c.w.won < 1e5) { after++; c.till.moved(); } }); assert.equal(go.ok, true); assert.ok(after < 50, 'walking off after the payment ends it at once');
  const poor = counter('conv', 100); poor.w.basket = [['젤리', 1200]]; let ok = null; poor.till.sale({ items: poor.w.basket.slice(), confirm: poor.pay(1200) }).then(r => { ok = r; }); await poor.run(9, () => ok === null); assert.equal(ok, false); assert.equal(poor.w.basket.length, 1); assert.equal(poor.till.busy, false);
  // Walking away from a second basket must still take the previous purchase home.
  one.w.basket.push(['젤리', 1200]);
  await one.run(.1);
  const next = one.till.sale({ items: one.w.basket.slice(), confirm: one.pay(1200) });
  one.till.moved();
  assert.equal(await next, false);
  assert.equal(one.w.won, 1e5 - 1700);
  assert.deepEqual(one.till.leave(), handsFor([goodOf('감자칩')], ''));
}
// Pay twice without leaving. Only the two batches that were handed over count.
{
  const c = await shop(1);
  c.w.basket.push(['젤리',1200]);
  const ok = c.till.sale({items:c.w.basket.slice(),confirm:async()=>{
    if (!await c.pay(1200)()) return false;
    c.w.basket = [];
    return true;
  }});
  await c.run(12);
  assert.equal(await ok,true);
  assert.equal(c.w.won,1e5-1700-1200);
  const hands = handsFor([goodOf('젤리'),goodOf('감자칩')],'');
  assert.deepEqual(c.till.hands,hands);
  assert.deepEqual(c.till.leave(),hands);
}

// Finishing the last bite must not turn the previous purchase into a drink.
{
  const c = await shop(1);
  c.st.hands = handsFor([goodOf('소보로빵')], '');
  const before = structuredClone(c.st.hands);
  await c.run(40, () => c.till.carried.length > 0);
  assert.equal(c.till.carried.length, 0);
  assert.deepEqual(c.st.hands, before);
  assert.deepEqual(c.till.hands, before);
  assert.equal(c.till.leave(), null);
}

// 4. A drink: made after it is paid, called out, picked up, carried or put on the table; paid drinks are never lost
{
  const order = async () => { const c = counter('cafe'); let ok = null; c.till.cafe({ name: '아메리카노', price: 3500, confirm: c.pay(3500), taken: () => c.w.taken++ }).then(r => { ok = r; }); await c.run(12, () => ok === null); assert.equal(ok, true); assert.ok(c.till.pending); assert.equal(c.till.hands[0].need, 'pager'); return c; };
  const c = await order(), wait = await c.run(12, () => !c.till.order.ready); assert.ok(wait > 3 && wait < 9, `ready after ${wait.toFixed(1)} s`); assert.ok(c.beeps.includes('steam') && c.beeps.includes('buzz')); assert.ok(c.said.at(-1).includes('아메리카노')); assert.equal(c.till.meshes.length, 1, 'the cup stands on the counter');
  // The pickup sign (cafe.js atlas cell 5,5,2,.5) must be visible below the cup actually handed over.
  c.room.group.updateMatrixWorld(true);
  const cup = c.till.meshes[0].position, from = new THREE.Vector3(cup.x, .8, c.F.z).add(c.room.group.position);
  const ray = new THREE.Raycaster(from, new THREE.Vector3(0, 0, -1), 0, 1);
  ray.layers.set(5);
  const uv = ray.intersectObject(c.room.group)[0]?.uv;
  assert.ok(uv && Math.abs(uv.x * 8 - 6) < .1 && Math.abs((1 - uv.y) * 8 - 5.25) < .1, 'pickup sign away from the cup');
  c.till.pickup(); await c.run(2); assert.equal(c.w.taken, 1); assert.equal(c.till.hands[0].need, 'cup'); c.w.seated = true; await c.run(.2); assert.equal(c.w.served, '아메리카노'); assert.equal(c.till.hands, null);
  const d = await order(), out = d.till.leave(); assert.equal(d.w.taken, 1, 'handed over at the door'); assert.equal(out[0].need, 'cup'); assert.equal(d.till.leave(), null);
}

// Leave on the payment prompt (null), during the card animation or during handover.
for (const [kind, delay] of [['cafe', null], ['cafe', .1], ['cafe', .5], ['bakery', .1], ['bakery', .5]]) {
  const price = kind === 'cafe' ? 3500 : 1800;
  const c = counter(kind, price, { group: new THREE.Group(), W: 9, D: 10, solid: [], counter: [0, -2.4] });
  const confirm = c.pay(price);
  const paid = kind === 'cafe'
    ? c.till.cafe({ name: '아메리카노', price, confirm, taken: () => c.w.taken++, seated: () => assert.fail('takeaway is not a table visit') })
    : c.till.sale({ items: [['소보로빵', price]], confirm });
  await c.run(8, () => c.till.prompt?.icon !== '💳');
  assert.equal(c.till.prompt?.icon, '💳');
  if (delay !== null) {
    await c.run(2, () => c.w.won > 0);
    await c.run(delay);
  }
  assert.equal(c.till.busy, true);
  const out = c.till.leave();
  assert.equal(out?.[0]?.need, delay === null ? undefined : kind === 'cafe' ? 'cup' : 'bun');
  assert.equal(await paid, delay !== null);
  assert.equal(c.w.won, delay === null ? price : 0);
  assert.equal(c.till.leave(), null);
  assert.equal(c.w.taken, delay !== null && kind === 'cafe' ? 1 : 0);
}

// A customer is waiting while the previous drink is made. Finish the
// round trip before handing it over, without snapping back to the till.
for (const hz of [15,30,60,120]) {
  const room = roomOf('cafe'), F = tillOf(room), [x,z] = F.post;
  const p = { role:'staff', x, z, yaw:F.yaw, q:{} };
  const crew = createCrew({ room, kind:'cafe', O:room.group.position, P:[p], J, T:J.t,
    tr:s=>s, say:()=>{}, occ:()=>0 });
  crew.brew(6);
  let prep = 0, away = 0;
  for (let i=0; i<6*hz; i++) {
    const before = [p.x,p.z];
    crew.update(1/hz,F.x,F.z);
    assert.ok(hypot(p.x-before[0], p.z-before[1]) <= 1.3/hz + 1e-8);
    if (p.task==='prep') prep++;
    away = Math.max(away,hypot(p.x-x,p.z-z));
  }
  assert.ok(prep >= hz && away > 1.5, 'prepare the drink at the machine');
  assert.ok(hypot(p.x-x,p.z-z)<.04, 'return to the waiting customer at '+hz+' Hz');
}

// 5. A shop at noon for three minutes: people browse, take, queue and pay; nobody stands in anybody; they make room
{
  const citizens = Array.from({ length: 160 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 20 + (i * 7) % 50, sex: i % 2 ? '남자' : '여자', plan: [] }));
  for (const kind of ['conv', 'cafe']) {
    const room = roomOf(kind), N = { pool: () => citizens, citizens, meshes: [], guests: [], nearAv: { ownShade: true } };
    const sp = shopPeople({ G: {}, N, room, O: room.group.position, name: '가게', kind, sk: kind, J: { ...J, crowd: { ...J.crowd, [kind]: [[0, 24, .9]], def: [[0, 24, .9]] } }, hourNow: () => 12.5, T: J.t, fmt, THREE, LAYER: 5, low: false, dayMul: 1 });
    const F = sp.crew.F, seen = new Set(), tasks = new Set(); let close = 0, frames = 0, paid = 0, was = false;
    for (let i = 0; i < 5400; i++) {
      sp.update(1 / 30, 2, 2.6); if (i % 4 === 0) await tick(); const L = sp.info().list; for (const r of L) { seen.add(r[3]); assert.ok(Number.isFinite(r[5]) && Number.isFinite(r[6]), 'a place on the floor'); }
      for (const q of N.guests) if (q.task) tasks.add(q.task); if (sp.crew.busy !== was) { was = sp.crew.busy; paid += +was; }
      const S = L.filter(r => r[2] === 'cust' && r[4] === 'stand'); for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { frames++; if (hypot(S[a][5] - S[b][5], S[a][6] - S[b][6]) < .3) close++; }
    }
    assert.ok(seen.has('queue') && seen.has('out') && (kind === 'cafe' || seen.has('browse')), kind + ' states: ' + [...seen]); assert.ok(paid >= 3, `${kind}: ${paid} customers were served`); assert.ok(close < frames * .02, `${kind}: standing in each other ${close}/${frames}`);
    assert.ok(tasks.size >= 3, kind + ' work seen: ' + [...tasks]);
    // The player walks up to the counter: the place is given up and the clerk stands across and looks over
    for (let i = 0; i < 300; i++) { sp.update(1 / 30, F.x, F.z); if (i % 4 === 0) await tick(); }
    const near = sp.info().list.filter(r => r[2] === 'cust' && r[4] === 'stand' && hypot(r[5] - F.x, r[6] - F.z) < .45); assert.equal(near.length, 0, kind + ': nobody stands where the player stands');
    for (let i = 0; i < 120 && !(sp.crew.brewing > 0) && hypot(sp.crew.keeper.x - F.post[0], sp.crew.keeper.z - F.post[1]) >= .2; i++) sp.update(1 / 30, F.x, F.z); // on the way back from the coffee machine
    const k = sp.crew.keeper; assert.ok(sp.crew.brewing > 0 || hypot(k.x - F.post[0], k.z - F.post[1]) < .2, kind + ': the clerk is at the till'); sp.dispose();
  }
}
// 6. Behind the counter is for the staff, and the strip never covers a place for customers
for (const kind of ['conv', 'pharm', 'bakery', 'book', 'flower', 'cafe', 'laundry', 'cloth', 'hair', 'photo']) {
  const room = roomOf(kind), F = tillOf(room), off = (x, z, what) => assert.ok(!staffOnly(F, x, z), `${kind}: ${what} is open to customers`);
  assert.ok(staffOnly(F, ...F.post), kind + ': the clerk stands behind the counter'); off(F.x, F.z, 'the till'); off(...room.door, 'the door');
  for (const s of standsOf(room)) off(s.x, s.z, 'a shelf'); for (const s of queueOf(room)) off(s.x, s.z, 'the line'); for (const [x, z, k] of room.spots) off(x, z, k); for (const [x, z] of room.seats) off(x, z, 'a seat');
}
// 7. Who comes later queues: the player stands behind the others, moves up and pays when it is their turn
{
  const citizens = Array.from({ length: 160 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 20 + (i * 7) % 50, sex: i % 2 ? '남자' : '여자', plan: [] }));
  const room = roomOf('conv'), N = { pool: () => citizens, citizens, meshes: [], guests: [], nearAv: { ownShade: true } }, st = { yaw: 0, camYaw: 0 };
  const sp = shopPeople({ G: {}, N, room, O: room.group.position, name: '가게', kind: 'conv', sk: 'conv', J: { ...J, crowd: { ...J.crowd, conv: [[0, 24, .9]], def: [[0, 24, .9]] } }, hourNow: () => 12.5, T: J.t, fmt, THREE, LAYER: 5, low: false, dayMul: 1 });
  const crew = sp.crew, F = crew.F; let x = 2, z = 2.6, basket = [['감자칩', 1700]], paidAt = -1, ok = null, clock = 0, most = 0; const labels = new Set();
  const till = createTill({ THREE, layer: 5, room, kind: 'conv', st, crew: () => crew, basket: () => basket, T: J.t, tr: s => s, fmt, sfx() {}, toast() {}, buzz() {}, poke() {}, serve() {} });
  const frame = async () => { sp.update(1 / 30, x, z); const go = till.update(1 / 30, x, z, false); if (go) { x += Math.sin(go.yaw) * Math.min(go.d, 2.2 / 30); z += Math.cos(go.yaw) * Math.min(go.d, 2.2 / 30); } await tick(); clock += 1 / 30; };
  for (let i = 0; i < 9000 && crew.waiting < 2; i++) await frame(); const before = crew.waiting; assert.ok(before >= 2, 'a line has formed');
  const t0 = clock; till.sale({ items: basket.slice(), confirm: async () => { assert.equal(crew.ahead, 0, 'nobody is passed over'); paidAt = clock; basket = []; return true; } }).then(r => { ok = r; });
  while (ok === null && clock - t0 < 60) { await frame(); most = Math.max(most, crew.ahead); if (till.prompt?.icon === '🧍') labels.add(till.prompt.label); }
  assert.equal(ok, true); assert.equal(most, before); assert.ok(labels.size >= 2, [...labels].join()); assert.ok(paidAt - t0 < 35, `the turn comes after ${(paidAt - t0).toFixed(1)} s`);
  do { x = 2; z = 2.6; await frame(); } while (crew.waiting < 2 && clock < 600); till.sale({ items: [['젤리', 1200]], confirm: async () => true }).then(r => { ok = r; }); await frame(); assert.equal(crew.join(), false, 'the player already has a place in the line'); till.moved(); for (let i = 0; i < 6; i++) await frame(); assert.equal(ok, false, 'walking off leaves the line');
  assert.ok(crew.join(), 'the player has no place in the line any more'); crew.quit(); // both not by the number waiting: another shopper may join the line in these frames
  sp.dispose();
}
console.log('shop-till ok');
