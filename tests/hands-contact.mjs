// The player's hands and body in the street: how bodies share a push, who falls, how a hand reaches a thing and lets go, and
// that every park seat tells how high it is (without that the realistic player stood inside the bench).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { massOf, collide, balance, createContact, TOUCH } from '../public/interact/contact.js';
import { createHands, shopUmbrella, spotOf, THINGS, GYM } from '../public/interact/hands.js';
import { streetPropsNear } from '../public/interact/city-interact.js';
import { CONTACT_MOVES } from '../public/people/contact-moves.js';

import { gameDay, setGameDay, savedKey, addDays } from '../public/lib/game-day.js';
import { carryHome, handsFor } from '../public/interact/till.js';
import { goodOf } from '../public/people/goods.js';

const V = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } });
const world = () => {
  const st = { pos: V(), yaw: 0, mode: 'walk', onGround: true, vy: 0, walkPhase: 0, seat: null, doing: null }, velVec = V(), keys = new Set(), npc = { active: [], crowd: [] }, g = { npc, surfaceAt: () => 0, getPerson: () => null };
  const hands = createHands({ st, keys, velVec, coll: null, G: () => g }), contact = createContact({ st, velVec, coll: null, G: () => g });
  Object.assign(g, { hands, contact }); return { st, velVec, keys, npc, g, hands, contact };
};
// A delayed release from one delivery must leave the new load intact.
{
  const { hands, st } = world(), first = { two: true }, next = { two: true };
  hands.carry('carry_thing', { arg: first });
  hands.step(.1);
  assert.equal(st.doing.arg, first);
  hands.carry('carry_thing', { arg: next });
  hands.carry(null, { only: first });
  hands.step(.1);
  assert.equal(st.doing.arg, next);
  hands.carry(null, { only: next });
  hands.step(.1);
  assert.equal(st.doing, null);
}
// Only a paid umbrella travels with its buyer. Opening it must not replace
// a second purchase, use a third hand or restart either item's timer.
{
  const { g, st } = world(), before = savedKey(), storage = globalThis.localStorage;
  const item = '일회용 우산', modes = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json',import.meta.url))).wxItem[item];
  let id = 'a', mode = 'rain', saves = 0;
  const make = () => shopUmbrella({ st, weather: () => ({mode}), G: () => g }, modes, () => id);
  g.manifest = {worldId:'city'};
  g.life = { state: {xp:7}, save(){ saves++; } };
  const service = make(), carry = carryHome(st);
  assert.equal(service.outside(),null);
  service.paid();
  const saved = JSON.stringify(g.life.state);
  const scene = { st, weather: { mode: 'clear' }, G: () => g };
  const direct = shopUmbrella(scene, modes, () => id);
  assert.equal(direct.outside(), null);
  scene.weather = { mode: 'rain' };
  assert.equal(direct.outside()[0].need, 'umbrella');
  scene.weather = undefined;
  assert.equal(direct.outside(), null);
  assert.equal(saves,1);
  const pole = goodOf(item);
  assert.equal(pole.id,'umbrella-closed');
  carry(0,handsFor([pole],''),()=>true);
  const [folded] = st.hands, open = service.outside();
  assert.equal(open[0].do,'umbrella');
  assert.equal(open[0].side,folded.side);
  assert.equal(open[0].need,'umbrella');
  assert.equal(folded.need,'umbrella-closed');
  assert.equal(open,service.outside());
  carry(70);
  carry(0,handsFor([goodOf('소보로빵')],''),()=>true);
  const both = service.outside();
  assert.equal(both.length,2);
  assert.equal(new Set(both.map(h=>h.side)).size,2);
  assert.equal(both.find(h=>h.do!=='umbrella'),st.hands[0]);
  mode='clear';
  assert.equal(service.outside(),null);
  assert.equal(st.hands[1],folded);
  carry(50);
  assert.equal(st.hands.length,1);
  mode='storm';
  assert.equal(service.outside().length,2);
  carry(70);
  assert.equal(st.hands,null);
  assert.equal(service.outside().length,1);
  for (const key of ['bike','home','swimP','seat','doing','inCar']) {
    st[key]={active:true};
    assert.equal(service.outside(),null,key);
    delete st[key];
  }
  st.mode = 'drive'; assert.equal(service.outside(),null); st.mode='walk';
  g.traffic = {riding:true}; assert.equal(service.outside(),null); g.traffic = null;
  mode='snow';
  assert.equal(service.outside().length,1);
  for(const names of [['감자칩','젤리'],[item,item]]){
    st.hands=handsFor(names.map(name=>goodOf(name)),'');
    const pair=service.outside();
    if(names[0]===item) assert.equal(pair.filter(h=>h.do==='umbrella').length,1);
    else assert.equal(pair,null);
  }
  st.hands=handsFor([goodOf('소보로빵')],'bakery');
  assert.equal(service.outside(),null);
  st.hands=null;
  id='b'; assert.equal(service.outside(),null); id='a';
  g.manifest.worldId='other'; assert.equal(service.outside(),null); g.manifest.worldId='city';
  assert.equal(JSON.stringify(g.life.state),saved);
  assert.equal(saves,1);
  g.life.state=JSON.parse(saved);
  assert.equal(make().outside()[0].do,'umbrella');
  delete g.life.state.umbrella;
  assert.equal(service.outside(),null);
  try {
    let slot=JSON.stringify({xp:7}), reads=0;
    globalThis.localStorage={
      getItem(key){assert.equal(key,'seoulworld-rpg.life.v1'); reads++; return slot;},
      setItem(key,s){assert.equal(key,'seoulworld-rpg.life.v1'); slot=s;}
    };
    g.life=null;
    const cold=make();
    assert.equal(cold.outside(),null);
    for(let i=0;i<60;i++) assert.equal(cold.outside(),null);
    assert.equal(reads,1);
    cold.paid();
    assert.equal(slot,saved);
    assert.equal(make().outside().length,1);
    g.life={ state:JSON.parse(slot) };
    assert.equal(cold.outside().length,1);
    setGameDay(addDays(gameDay(),1),true);
    assert.equal(cold.outside(),null);
    g.life=null;
    slot='not-json';
    make().paid();
    assert.equal(slot,'not-json');
  } finally {
    setGameDay(before,true);
    if(storage) globalThis.localStorage=storage;
    else delete globalThis.localStorage;
  }
}

const adult = (o = {}) => ({ x: 0, y: 0, z: .4, yaw: 0, hs0: 0, npc: { age: 40, gender: 'm' }, ...o });

// Two samples of a passing crowd walker at a Busan resume point. The second
// correction looked like a collision even though the player never moved.
for (const hz of [20, 30, 60]) {
  const w = world(), a = { walkBy: true, y: .025 }, dt = 3 / hz;
  for (const [x, z, vx, vz] of [[.1831, -.307, 0, 0], [.16124, -.28536, .05685, .56271], [0, 0, 0, 0]]) {
    a.x = x; a.z = z;
    assert.equal(w.contact.meet(a, dt, vx, vz), 0);
    const step = Math.hypot(a.x - x, a.z - z);
    assert.ok(Math.hypot(a.x, a.z) > Math.hypot(x, z) && step <= 1.3 * dt + 1e-8);
    assert.equal(w.contact.recoil, 0);
    w.contact.walked(1 / hz);
    assert.equal(Math.hypot(w.st.pos.x, w.st.pos.z), 0, 'the idle player keeps the saved position');
  }
  assert.equal(a.shv, undefined);
  // A running citizen or a player walking into the same crowd still makes contact.
  a.walkBy = false; a.x = 0; a.z = .4;
  assert.ok(w.contact.meet(a, dt, 0, -3) > 0 && w.contact.recoil > 0);
  const moving = world();
  moving.velVec.z = 1.4;
  assert.ok(moving.contact.meet({ walkBy: true, x: 0, z: .4 }, dt) > 0 && moving.contact.recoil > 0);
}

// ---- pushes
{
  assert.ok(massOf({ age: 8 }) < massOf({ age: 40, gender: 'f' }) && massOf({ age: 40, gender: 'f' }) < massOf({ age: 40, gender: 'm' }));
  const v = collide(5, 73, 58); assert.ok(Math.abs(v.me * 73 - v.them * 58) < 1e-9, 'what one loses the other gains'); assert.ok(v.them > v.me);
  assert.equal(balance({ age: 10 }), Infinity, 'children never fall'); assert.ok(balance({ age: 80 }) < balance({ age: 30 }));

  const w = world(), a = adult(); w.npc.active.push(a);
  w.velVec.set(0, 0, 1.4); const soft = w.contact.meet(a, 1 / 60); assert.ok(soft > .1 && soft < .5, `walking pace ${soft}`); assert.ok(a.shv && !a.shv.fall); assert.equal(w.hands.reacting, 'bumped');
  const z = a.z; for (let i = 0; i < 90; i++) w.contact.step(1 / 60); assert.ok(a.z - z > .05 && a.z - z < .6, `pushed a step ${a.z - z}`); assert.equal(a.shv, undefined, 'over after a moment');

  const r = world(), b = adult(); r.npc.active.push(b); r.velVec.set(0, 0, 6.5); const hard = r.contact.meet(b, 1 / 60);
  assert.ok(hard > .8 && b.shv.fall && b.kdT > 7, 'a full run knocks an adult over'); r.contact.walked(1 / 60); assert.ok(r.velVec.z < 4, 'and stops the runner');
  const kid = adult({ npc: { age: 9 } }), k = world(); k.velVec.set(0, 0, 6.5); k.contact.meet(kid, 1 / 60); assert.ok(!kid.shv.fall && !kid.kdT, 'a child stays on their feet');

  // a hand up: walks over, reaches, and only the touch starts the rise
  r.velVec.set(0, 0, 0); r.st.pos.z = -.9; for (let i = 0; i < 60; i++) { b.kdT -= 1 / 60; r.contact.step(1 / 60); }
  let up = null; r.contact.help(b).then(ok => { up = ok; }); let touched = -1;
  for (let i = 0; i < 400; i++) { if (r.st.seat) r.st.seat(1 / 60); if (b.shv?.held && touched < 0) { touched = i; assert.ok(b.kdT <= 1.5); } b.kdT = Math.max(0, b.kdT - 1 / 60); r.contact.step(1 / 60); }
  await null; await null; await null; assert.ok(touched > 5, 'the hand needs time to get there'); assert.equal(up, true); assert.equal(r.st.seat, null, 'and lets go');
  const gap = Math.hypot(b.x - r.st.pos.x, b.z - r.st.pos.z); assert.ok(gap < 1.6 && gap >= TOUCH - .1, `close enough to hold a hand, ${gap} m`);
}
// The other hand starts reaching before contact. A cancelled offer
// pulls back on the same side, even on an immediate second attempt.
for (const stop of ['cancel', 'retry', 'away', 'recycle', 'stairs', 'after']) {
  const w = world(), dt = 1 / 60;
  const hit = { t: 1, fall: true, front: true, k: 1 };
  const a = adult({ z: .96, yaw: Math.PI / 2, shv: hit, kdT: 4, _size: .93 });
  w.npc.active.push(a); w.npc.crowd.push(a);
  const advance = () => {
    w.st.seat?.(dt);
    a.kdT = Math.max(0, a.kdT - dt);
    w.contact.step(dt);
  };
  const job = w.contact.help(a);
  for (let i = 0; i < 120 && !(hit.offer?.k > .6); i++) advance();
  const hand = hit.offer;
  assert.ok(hand.k > .6 && hand.k < 1 && !hit.held && !hit.rise);
  assert.ok(Math.abs(hand.x - .46) < .001 && Math.abs(hand.z) < .001);
  assert.equal(hand.side, 'L');
  if (stop === 'after') {
    for (let i = 0; i < 60 && !hit.held; i++) advance();
    assert.ok(hit.held);
    for (let i = 0; i < 6; i++) advance(); // past the short minimum hold in hands.js
  }
  const before = hand.k;
  if (stop === 'away') a.z += 2;
  else if (stop === 'recycle') a.shv = undefined;
  else if (stop === 'stairs') a.y += 2;
  else w.keys.add('KeyW');
  advance();
  assert.equal(w.st.seat, null, stop);
  assert.equal(await job, stop === 'after');
  assert.ok(!hit.held && !hand.live);
  if (stop !== 'recycle') assert.ok(hand.k <= before && hand.k > before - .04);
  if (stop === 'retry') {
    w.keys.clear();
    const retry = w.contact.help(a);
    advance();
    assert.ok(hit.offer.k > before - .09);
    for (let i = 0; i < 260; i++) advance();
    assert.equal(await retry, true);
    assert.ok(!a.shv);
  } else {
    for (let i = 0; i < 45; i++) advance();
    if (stop !== 'recycle') assert.ok(!hit.offer);
    if (stop !== 'after') assert.ok(a.kdT > 1.5);
  }
}
// ---- hands
{
  const w = world(), p = { x: 0, y: 1.1, z: 2 }, seen = []; let done = null;
  w.hands.do('use_at', p, { touch: () => seen.push(w.st.seat.doing.arg.k), hold: .3 }).then(ok => { done = ok; });
  assert.ok(w.hands.busy); assert.equal(w.st.seat.doing, null, 'walks first');
  let t = 0; while (w.st.seat && t < 6) { w.st.seat(1 / 60); t += 1 / 60; } await null;
  assert.ok(seen.length === 1 && seen[0] > .9, 'touch comes once, with the hand on the thing'); assert.equal(done, true); assert.ok(t < 4, `took ${t}`); assert.ok(Math.abs(w.st.pos.z - 1.48) < .1); assert.ok(!w.hands.busy);

  let off = null; w.hands.do('use_at', { x: 0, y: 1, z: 4 }).then(ok => { off = ok; }); w.st.seat(1 / 60); w.keys.add('KeyW'); assert.equal(w.st.seat(1 / 60), false, 'moving always wins'); await null; assert.equal(off, false); assert.equal(w.st.seat, null);
  w.keys.clear(); w.st.mode = 'drive'; assert.equal(await w.hands.do('use_at', p), false); assert.equal(w.hands.react('bow'), false);
  w.st.mode = 'walk'; assert.ok(w.hands.react('bow', { seconds: .5 })); for (let i = 0; i < 40; i++) w.hands.step(1 / 60); assert.equal(w.st.doing, null, 'a passing movement ends by itself');
  w.velVec.set(0, 0, 0); w.st.pos.set(0, 0, 0); w.st.yaw = 0; w.hands.look({ x: 2, z: 0 }); for (let i = 0; i < 60; i++) w.hands.step(1 / 60); assert.ok(Math.abs(w.st.yaw - Math.PI / 2) < .1, 'turns to who is spoken to');
}
// ---- the things themselves
{
  const s = spotOf({ px: 10, pz: 5, y: 1, yaw: Math.PI / 2 }, [0, 1, .5]); assert.ok(Math.abs(s.x - 10.5) < 1e-9 && Math.abs(s.z - 5) < 1e-9 && s.y === 2);
  for (const [k, m] of [...Object.entries(THINGS), ...Object.entries(GYM)]) assert.ok(CONTACT_MOVES.includes(m.do), `${k}: ${m.do}`);
  const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), seats = J.slots.filter(s => s[1] === 'seat');
  assert.ok(seats.length >= 4); for (const s of seats) assert.ok(s[7] > .35 && s[7] < .6, `${s[0]} has no seat height`);
  const m = { name: seats[0][0], count: 1, visible: true, instanceMatrix: { array: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] } }, out = [];
  streetPropsNear(J.slots, n => n === m.name ? m : null, 0, 1, out, 12, 0); assert.equal(out[0].seatHeight, seats[0][7]);
  const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'), names = [...src.matchAll(/^ {2}(?:async )?function (\w+)\(/gm)].map(x => x[1]);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], 'no function is written over by a later one');
}
console.log('hands and contact ok');
