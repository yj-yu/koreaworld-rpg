// Gyeongam-dong: the track keeps clear of every wall of the map, a walk on the rail is measured, a dalgona wants the right moment three times.
import assert from 'node:assert/strict';
import { ChunkCollider, pushWalker, walkSupport } from '../src/streamer.js';
import { game, mapped, open, sound } from './visit-west-kit.mjs';
import * as R from '../public/visit/west/gyeongam/rules.js';
import { STAND, STORY } from '../public/visit/west/gyeongam/build.js';
import { create } from '../public/visit/west/gyeongam/index.js';

assert.ok(R.LENGTH > 240 && R.LENGTH < 500); let narrow = 9; for (let s = 0; s <= R.LENGTH; s += 2) { const p = R.at(s), m = await mapped(p.x, p.z, 5); narrow = Math.min(narrow, m.clear); assert.ok(m.clear > R.GAUGE / 2 + .04, `${s} m: wall ${m.clear.toFixed(2)} m from the middle`); const f = R.find(p.x, p.z); assert.ok(Math.abs(f.s - s) < .01 && Math.abs(f.off) < .01); }
for (const q of [STAND, STORY]) { const p = R.at(q.s, q.off), m = await mapped(p.x, p.z, 5); assert.ok(m.clear > .1, `${JSON.stringify(q)} ${m.clear}`); } { const p = R.at(50, .7); assert.ok(R.find(p.x, p.z).off > .69 && p.z > R.at(50).z, 'positive is south'); }
// the rail
{ const w = R.createRailWalk(); let got = null; for (let s = 0; s < 12; s += .1) w.step(.07, { s, off: .72 }); assert.ok(Math.abs(w.metres - 11.9) < .2); w.step(.1, { s: 12, off: .3 }); w.step(.1, { s: 12.1, off: .7 }); assert.ok(w.metres > 11, 'a short wobble is forgiven'); for (let i = 0; i < 6; i++) got = w.step(.1, { s: 12, off: 0 }) || got; assert.equal(got, 'off'); assert.equal(w.metres, 0); }
// the sweet: at(seconds) for soda, press and stamp
const make = (soda, press, stamp) => { const d = R.createDalgona(), log = []; for (let t = 0, p = 0, last = 0; t < 60 && d.part !== 'done' && d.part !== 'lost'; t += .05) { const was = d.part; d.step(.05); if (was !== d.part) { last = t; } if (d.part === 'melt' && t >= soda || d.part === 'cool' && t - last >= press || d.part === 'flat' && t - last >= stamp) { if (d.next()) { log.push(d.part); last = t; } } p++; } return d; };
const clear = (R.MELT - 60) / 16; assert.equal(make(clear + .3, 2, 1).stars, 3); assert.equal(make(clear - 1, 2, 1).why, 'gritty'); assert.equal(make(clear + 1.6, 2, 1).why, 'bitter'); assert.equal(make(clear + .3, .4, 1).why, 'sticky'); assert.equal(make(clear + .3, 7, 1).why, 'cracked'); assert.equal(make(99, 1, 1).part, 'lost');
let time = 0; for (let t = 0; t < 14; t += .02) if (make(t, 2, 1).stars === 3) time += .02; assert.ok(time > .8 && time < 2.5, `${time.toFixed(2)} s for the soda`);

const map = (await mapped(-21470, 175874, 140)).buildings.map(b => { const P = b.pts, X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1); return { pts: P, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: b.h }; }), spot = R.at(100);
const g = game({ x: spot.x, z: spot.z, hour: 14 }); const coll = g.streamer.collider = new ChunkCollider(() => 0);
coll.byChunk = new Map([['-44,351', map], ['-43,351', map]]); const v = await open('gyeongam', create), S = v.it.c.spots; assert.equal(v.it.people.list.length, 8); v.run(20); for (const q of v.it.people.list) assert.ok(Math.abs(R.find(q.x, q.z).off) < 2.3, 'people stay in the lane');
assert.match(v.destination().label, /달고나 만들기/);
// Contact uses the real streamed walls and the visit's rotated footprints.
function top({ x, z }, expected, name) {
  const st = { pos: { x, y: expected + .05, z }, onGround: false };
  const y = walkSupport(coll, st, x, z, 0, 0, -Infinity);
  assert.ok(Math.abs(y - expected) < .001, name + ' rests at ' + y);
}
for (const s of [2.5, 32.5, 92.5, 182.5, 237.5]) {
  top(R.at(s), 0, 'between the two rails');
  for (const side of [-1, 1]) {
    const p = R.at(s, side * R.GAUGE / 2);
    top(p, .148, 'rail ' + side + ' at ' + s);
    top(R.at(s, side * (R.GAUGE / 2 - .09)), 0, 'beside a rail');
    // The nearest bench leaves .89 m to its contact point. Cross the
    // .718 m rail without asking the walker to pass through that bench.
    const from = R.at(s, side * .2), to = R.at(s, side * .84);
    const pos = { x: to.x, z: to.z, y: 0 };
    pushWalker(coll, { pos, onGround: true }, from.x, from.z, .64);
    assert.ok(Math.hypot(pos.x - to.x, pos.z - to.z) < .001, 'a normal step crosses a rail');
  }
}
top(R.at(6, 2.11), .45, 'bench');
top(R.at(6, -1.85), .76, 'shop table');
top(R.at(9.22, -1.95), .24, 'plant tub');
const start = R.at(237.2, -.5), end = R.at(237.2, -1.41);
for (const y of [0, .52]) {
  const pos = { x: end.x, z: end.z, y };
  pushWalker(coll, { pos, onGround: y === 0 }, start.x, start.z, .91);
  const off = Math.abs(R.find(pos.x, pos.z).off);
  if (y === 0) assert.ok(off > .8 && off < .94, 'walk over the rail, stop at the bench');
  else assert.ok(Math.abs(off - 1.41) < .01, 'clear the seat while jumping');
}
top(S.stand, .54, 'dalgona counter');
top(R.at(STAND.s - .55, STAND.off), .745, 'briquette stove');
top(R.at(STAND.s + .1, STAND.off + .62), .28, 'stool');
const guest = { ...S.guest, y: 0 };
pushWalker(coll, { pos: guest, onGround: true }, guest.x, guest.z, 0);
assert.ok(Math.hypot(guest.x - S.guest.x, guest.z - S.guest.z) < .001, 'clear place for the hands to stand');
const events = [];
g.life = { act: kind => events.push(kind) };
v.go(S.guest.x, S.guest.z);
await v.press('달고나 만들기');
assert.deepEqual(events, [], 'starting a sweet gives no fun yet');
assert.match(v.destination().label, /소다/); v.run(clear + .3); await v.press('소다'); v.run(1.8); v.run(2.2); await v.press('누르기'); v.run(.8); await v.press('별'); assert.ok(g.said.at(-1).includes('대장'), g.said.at(-1)); v.run(6);
assert.deepEqual(events, ['fun'], 'the stamped sweet is complete');
for (let s = 60; s < 95; s += .25) {
  const p = R.at(s, .72);
  g.st.pos.set(p.x, Math.max(0, coll.footingAt(p, 0, .2)), p.z);
  v.run(.1);
  if (s === 69) assert.equal(events.length, 1, 'under ten metres');
  if (s === 71) assert.deepEqual(events, ['fun', 'fun'], 'fun at the first rail milestone, while still balancing');
}
const q = R.at(95, 0);
g.st.pos.set(q.x, 0, q.z);
v.run(1);
assert.ok(globalThis.__god.s.visit.gyeongam.rail >= 30, 'the rail walk is kept');
assert.deepEqual(events, ['fun', 'fun'], 'no second payout for 30 metres or stepping off');
// Read the same cues as the visitor. Keep old buttons while changing the
// temperature, the serving, the person and the position of the hand.
{
  const candy = () => v.offers().find(o => o.icon === '🍬');
  const here = () => v.go(S.guest.x, S.guest.z);
  const away = () => v.go(S.guest.x + 9, S.guest.z);
  await new Promise(resolve => setImmediate(resolve)); // settle the earlier rail record
  const record = globalThis.__god.s.visit.gyeongam.rail;
  assert.equal(g.purse.xp, 60 + 10 + Math.min(60, record), 'first sweet plus the rail record only');
  here();
  const bill = g.purse.won, xp = g.purse.xp, start = candy();
  await Promise.all([start.run(), start.run()]);
  await start.run();
  assert.equal(g.purse.won, bill - R.PRICE);
  const soda = candy();
  assert.equal(soda.label, '소다는 잠시 후');
  v.run(6.9);
  assert.match(candy().label, /덜 녹음/);
  v.run(1.1);
  assert.equal(v.destination().label, '지금 소다 넣기');
  v.run(1.4);
  assert.match(candy().label, /진해짐/);
  v.run(2);
  await soda.run();
  await start.run();
  assert.equal(g.purse.won, bill - R.PRICE, 'a burnt sweet cannot charge again');
  assert.notEqual(candy().s, start.s, 'a held purchase belongs to the previous serving');

  await candy().run();
  v.run(8);
  assert.notEqual(candy().s, soda.s);
  await soda.run();
  const ready = candy();
  assert.equal(ready.label, '지금 소다 넣기');
  away();
  await ready.run();
  here();
  assert.equal(candy().s, ready.s);
  await ready.run();
  const foam = candy();
  await ready.run();
  assert.equal(candy().label, '부풀어 오르는 중');

  // Read the real staged props, including the frame when the recipe
  // changes from foam to cooling on the tray.
  const stage = v.it.c.stage, put = stage.put, path = [];
  stage.put = function (key, ...args) {
    if (key === 'foam') path.push(args.slice(0, 3));
    return put.call(this, key, ...args);
  };
  try { v.run(1.9, 1 / 60); } finally { stage.put = put; }
  assert.ok(path.length >= 110);
  const gap = (a, b) => Math.hypot(...a.map((p, i) => p - b[i]));
  assert.ok(gap(path[0], path.at(-1)) > .85);
  for (let i = 1; i < path.length; i++) assert.ok(gap(path[i], path[i - 1]) < .08, 'pour without jumping');
  assert.notEqual(candy().s, foam.s);
  await foam.run();
  assert.match(candy().label, /뜨거움/);
  v.run(1.8);
  assert.equal(v.destination().label, '지금 누르기');
  const press = candy();
  await press.run(); await press.run();
  assert.equal(candy().label, '별 모양 찍기');
  const stamp = candy();
  v.run(4.1);
  assert.match(candy().label, /굳은/);
  g.npc = { life: { n: { uuid: 'next-customer' } } };
  await stamp.run();
  v.run(1 / 60, 1 / 60);
  assert.match(candy().label, /달고나 만들기/);
  assert.equal(g.purse.xp, xp, 'another citizen cannot finish or collect this sweet');

  const hand = g.hands.do;
  g.hands.do = async (...args) => { away(); return hand(...args); };
  await candy().run();
  here();
  g.hands.do = hand;
  const pending = candy();
  g.hour = 18;
  await pending.run();
  g.hour = 14;
  assert.equal(g.purse.won, bill - 2 * R.PRICE, 'no charge out of reach or after closing');
  await candy().run();
  v.run(8); await candy().run();
  v.run(3.7); await candy().run();
  v.run(.15);
  const last = candy();
  await last.run(); await last.run();
  assert.equal(v.it.destination(), null, 'no trip to the distant story board while admiring the star');
  const shown = new Map();
  stage.put = function (key, ...args) {
    shown.set(key, args);
    return put.call(this, key, ...args);
  };
  try {
    v.run(.14, 1 / 60);
    assert.ok(shown.has('press') && !shown.has('star'), 'finish pressing even after a fast stamp');
    const low = shown.get('press')[1];
    v.run(.35, 1 / 60);
    assert.ok(shown.has('star') && shown.get('sweet'));
    assert.ok(shown.get('sweet')[1] < low && low - shown.get('sweet')[1] < .02);
  } finally { stage.put = put; }
  v.go(S.story.x, S.story.z);
  assert.ok(v.offers().some(o => /철길 이야기/.test(o.label)), 'the story remains available at its board');
  here();
  assert.equal(g.purse.won, bill - 3 * R.PRICE);
  assert.equal(g.purse.xp - xp, 26, 'one repeat reward, including after a double stamp');
  v.run(6);
  await candy().run();
  v.run(8); await candy().run();
  v.run(3.7); await candy().run();
  v.run(4.2); await candy().run();
  await new Promise(resolve => setImmediate(resolve)); // the quest wallet resolves after the stamp
  assert.match(g.said.at(-1), /누른 뒤 바로/);
  assert.equal(g.purse.xp - xp, 26 + 19, 'the late stamp earns the original two-star repeat reward');
  // Follow the same rail straight out of the stall, through the five seconds
  // of admiring the stamp and beyond the quick-move radius.
  function follow(sign) {
    const past = g.said.length;
    for (let j = 1; j <= 255; j++) {
      const p = R.at(STAND.s + sign * j / 10, -R.GAUGE / 2);
      v.go(p.x, p.z);
      v.run(.05, .05);
      if (Math.hypot(p.x - S.guest.x, p.z - S.guest.z) > 1.6)
        assert.equal(v.it.destination(), null, 'the last purchase must not pull the walker back to the stand');
    }
    return g.said.slice(past);
  }
  const billAfter = g.purse.won;
  const off = () => { v.go(S.story.x, S.story.z); v.run(.6); };
  assert.ok(!follow(-1).some(line => /철길 이야기/.test(line)), 'no false cue towards the other end');
  off();
  const ahead = follow(1);
  assert.equal(ahead.filter(line => /철길 이야기/.test(line)).length, 1, 'one direction cue while balancing');
  for (const side of [-1, 1]) {
    const p = R.at(STORY.s, side * R.GAUGE / 2);
    v.go(p.x, p.z);
    await v.press('철길 이야기');
    assert.match(g.said.at(-1), /2008/, 'read from either rail');
  }
  off();
  assert.ok(!follow(1).some(line => /철길 이야기/.test(line)), 'one clue per sweet even after stepping off');
  off();
  here();
  assert.match(v.destination().label, /달고나 만들기/, 'walking back still allows a second try');
  away();
  assert.equal(g.purse.won, billAfter);
  const buyer = g.npc;
  g.npc = null;
  assert.match(v.destination().label, /달고나 만들기/, 'a new citizen gets the ordinary directions');
  g.npc = buyer;
  g.st.tpFrom = {};
  assert.match(v.destination().label, /달고나 만들기/, 'a fresh trip restores the directions');
  g.npc = null;
  v.run(6);
}
sound(v, 'gyeongam');
console.log(`visit-west-gyeongam ok: ${R.LENGTH.toFixed(0)} m, walls from ${narrow.toFixed(2)} m, ${v.triangles} triangles`);
