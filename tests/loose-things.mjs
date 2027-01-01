// Things that lie about: weight, rolling, throwing into bins and hoops, picking up and carrying, and what people do about it.
import assert from 'node:assert/strict';
import { KINDS, lob, move, hoop, shapes, createLoose } from '../public/interact/loose.js';
import { createHands, GYM } from '../public/interact/hands.js';
import { CONTACT_MOVES } from '../public/people/contact-moves.js';
import { footing } from '../public/people/feet.js';
import { addTread, treadAt, propTreadAt, treadsOf, flightsOf, rows } from '../public/people/treads.js';
import { decodeRoadStructures } from '../public/lib/road-structures.js';
import fs from 'node:fs';

const flat = () => 0, thing = (kind, more) => ({ kind, x: 0, y: KINDS[kind].r, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, dir: 0, lie: 1, awake: true, still: 0, down: true, ...more });
const run = (o, s, ground = flat, push = null) => { let hits = 0; for (let i = 0; i < s * 60; i++) if (o.awake && move(o, 1 / 60, ground, push) > .9) hits++; return hits; };
// ---- weight
for (const kind in KINDS) {
  const o = thing(kind, { y: 1.5, down: false }); assert.ok(run(o, 14) >= 1, `${kind} is heard landing`); assert.ok(!o.awake && Math.abs(o.y - KINDS[kind].r) < 1e-6, `${kind} comes to rest on the ground, ${o.y}`);
  const r = thing(kind, { vx: 3 }); run(r, 30); assert.ok(!r.awake && r.x > .5 && r.x < 25, `${kind} rolls ${r.x} m`);
}
{
  const o = thing('basketball', { y: 1.8, down: false }); let top = 0, up = false; for (let i = 0; i < 90; i++) { move(o, 1 / 60, flat); if (o.vy > 0) up = true; if (up) top = Math.max(top, o.y); } assert.ok(top > .8 && top < 1.35, `a basketball let go at 1.8 m comes back to 1.2 to 1.4 m by the rules, here ${top}`);
  const hill = thing('football', { y: KINDS.football.r }); run(hill, 2, x => -.15 * x); assert.ok(hill.x > .5, 'rolls downhill');
  const wall = thing('football', { vx: 4 }); run(wall, 1, flat, p => { if (p.x > 1) p.x = 1; }); assert.ok(wall.x < 1.001 && wall.vx < 0, 'bounces off a wall');
  const kerb = thing('can', { vx: 2 }); run(kerb, 3, x => (x > .5 ? .18 : 0)); assert.ok(kerb.x < .52 && kerb.y < .1, 'a kerb stops a can');
  const fast = thing('football', { vx: 25, vy: 1, down: false }); for (let i = 0; i < 6; i++) move(fast, .05, flat, p => { if (p.x > 2 && p.x < 2.3) p.x = 2; }); assert.ok(fast.x < 2.01, 'nothing flies through a wall in one frame');
}
// ---- throws
for (const [kind, d, h, up] of [['can', 3, .84, .3], ['bottle', 5, .84, .3], ['basketball', 4.2, 3.05, .72], ['basketball', 6.75, 3.05, .72]]) {
  const o = thing(kind, { y: 1.6, down: false }), v = lob(o, { x: d, y: h, z: 0 }, up, KINDS[kind].air); o.vx = v.x; o.vy = v.y; o.vz = v.z; const n = Math.round(v.T * 240); for (let i = 0; i < n; i++) move(o, v.T / n, flat); assert.ok(Math.hypot(o.x - d, o.y - h) < .08, `${kind} over ${d} m misses by ${Math.hypot(o.x - d, o.y - h)}`);
}
{
  const H = { x: 0, y: 3.05, z: 0, fx: 1, fz: 0 }, at = (x, z) => { const o = thing('basketball', { x, y: 3.0, z, vy: -3 }); return hoop(o, { x, y: 3.1, z }, H); };
  assert.equal(at(0, 0), 'in'); assert.equal(at(.25, 0), 'rim'); assert.equal(at(0, .5), '');
  const b = thing('basketball', { x: .3, y: 3.4, vx: 4 }); assert.equal(hoop(b, { x: .2, y: 3.4, z: 0 }, H), 'board'); assert.ok(b.vx < 0);
}
for (const [kind, forms] of Object.entries(shapes())) for (const f of forms) { const n = f.p.length / 3; assert.ok(n < 1200 && f.N.length === f.p.length && f.c.length === f.p.length && f.ix.every(i => i < n), kind); assert.ok(f.p.every((v, i) => Math.abs(v) < .13 && Number.isFinite(f.N[i])), kind); }
// ---- hands, bins and feet
const world = () => {
  const vec = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }), st = { mode: 'walk', pos: vec(), yaw: 0, camYaw: Math.PI, camPitch: 0, onGround: true, walkPhase: 0, seat: null, doing: null }, velVec = vec(), keys = new Set(), G = () => ({ surfaceAt: flat, npc: { active: w.people } });
  const bin = { name: 'park-litter-bin-illustrative-service-hinges', count: 1, instanceMatrix: { array: [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 4, 1] } }, hands = createHands({ st, keys, velVec, G });
  const w = { st, velVec, keys, hands, people: [], said: [], loose: null, coll: {} }; w.loose = createLoose({ st, coll: w.coll, g: { velVec, toast: s => w.said.push(s) }, hands, find: n => (n === bin.name ? bin : null), T: { toss: 'toss', bin: 'bin', shoot: 'shoot', scored: 'in' }, G });
  w.go = s => { for (let i = 0; i < s * 60; i++) { st.seat?.(1 / 60); hands.step(1 / 60); w.loose.step(1 / 60); } }; w.offer = () => { const out = []; w.loose.near(st.pos.x, st.pos.z, out); return out[0]; }; return w;
};
{
  const w = world(), can = w.loose.add('can', 0, 0, .7); w.go(.5); assert.equal(w.offer().kind, 'loose'); const p = w.loose.pick(can); w.go(3); await p;
  assert.equal(w.loose.held, can); assert.equal(w.st.doing.do, 'carry_thing', 'stays in the hand'); assert.equal(w.offer().label, 'bin', 'a bin ahead is what the throw is for');
  assert.ok(w.hands.react('bow', { seconds: .4 })); w.go(1); assert.equal(w.st.doing.do, 'carry_thing', 'and comes back after another movement');
  const random = Math.random; Math.random = () => .5; w.loose.toss(); w.go(2); Math.random = random; assert.equal(w.loose.held, null); assert.ok(!w.loose.all.includes(can), 'the can is in the bin'); assert.equal(w.st.doing, null);

  const b = w.loose.add('football', 0, 0, w.st.pos.z + .7); w.go(.5); w.velVec.set(0, 0, 3); for (let i = 0; i < 30; i++) { w.st.pos.z += 3 / 60; w.loose.step(1 / 60); } assert.ok(b.vz > 2 && b.z > w.st.pos.z, 'a foot kicks it ahead');
  w.velVec.set(0, 0, 0); const who = { x: b.x, y: 0, z: b.z + 1.2, yaw: 0 }; w.people.push(who); b.vz = 9; b.vy = 1; b.y = .5; w.go(.3); assert.ok(who.shv && !who.shv.fall && who.shv.hard <= .5, 'a ball nudges somebody, and nobody falls'); assert.ok(b.vz < 0);

  const c = w.loose.add('basketball', w.st.pos.x, 0, w.st.pos.z + .6); w.go(1); void w.loose.pick(c); w.go(.1); w.keys.add('KeyW'); w.go(.2); assert.ok(!w.loose.held, 'walking off before the touch leaves it'); w.keys.clear(); for (let i = 0; i < 6; i++) await null; w.go(1); const q = w.loose.pick(c); w.go(3); await q; assert.equal(w.loose.held, c); w.st.mode = 'drive'; w.go(.1); assert.equal(w.loose.held, null, 'nothing is held at the wheel');
}
// ---- a kick, and somebody else's box or bag
{
  const wait = async (w, s) => { for (let i = 0; i < s * 60; i++) { w.go(1 / 60); await null; } };
  const w = world(), b = w.loose.add('football', 0, 0, .8); await wait(w, .5); void w.loose.pick(b); await wait(w, 2); assert.equal(w.loose.held, null, 'a football is kicked, not picked up'); assert.ok(b.z > 6 && Math.abs(b.x) < 2, `and goes where the camera looks, ${b.z}`); assert.equal(w.st.seat, null);
  const r = world(), c = r.loose.add('football', 0, 0, 1.0); await wait(r, .3); r.velVec.set(0, 0, 5); void r.loose.pick(c); assert.equal(r.st.doing.do, 'kick_ball', 'on the run the kick is taken in the stride'); r.st.pos.z = .6; await wait(r, .3); assert.ok(Math.hypot(c.vx, c.vz) > 11, 'and is harder'); assert.ok(!r.loose.busy);
  const mesh = () => { const v = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }); return { position: v(), rotation: v(), parent: {}, visible: true }; };
  const h = world(), box = mesh(), size = { w: .5, h: .36, d: .38 }; box.position.set(0, .19, 1.2); let up = false; h.loose.lift(box, size).then(() => { up = true; }); await wait(h, .2); assert.ok(!h.loose.load, 'walks up to it first'); await wait(h, 4); assert.ok(up && h.loose.load === box); assert.equal(h.st.doing.do, 'carry_box'); assert.ok(box.position.y > .9 && box.position.y < 1.4); assert.equal(h.offer(), undefined, 'no other thing is offered with full arms');
  h.st.pos.z += 5; await wait(h, .1); assert.ok(Math.abs(box.position.z - h.st.pos.z) < .6, 'it comes along'); void h.loose.put({ x: 0, y: 0, z: h.st.pos.z + .7 }, .2); await wait(h, 4); assert.equal(h.loose.load, null); assert.ok(Math.abs(box.position.y - .19) < .01 && box.rotation.y === .2); assert.equal(h.st.doing, null);
  const bag = mesh(); await h.loose.lift(bag, { w: .3, h: .24, d: .13, bag: 1 }, true); await wait(h, .1); assert.equal(h.st.doing.do, 'carry_bag'); bag.parent = null; await wait(h, .1); assert.equal(h.loose.load, null, 'a thing that is taken away leaves the hands');
  const q = world(), late = mesh(); late.position.set(0, .19, 1.2); const p = q.loose.lift(late, size); await wait(q, .1); q.keys.add('KeyW'); await wait(q, .2); await p; assert.equal(q.loose.load, late, 'a story never hangs on a lift that was cut short');
}
for (const m of ['pick_up', 'carry_thing', 'toss', 'sit_up', 'carry_box', 'carry_bag', 'kick_ball']) assert.ok(CONTACT_MOVES.includes(m)); assert.ok(GYM['park-situp-bench'].seat);
// ---- feet on ground that is not level
{
  const legs = [0, 1].map(i => ({ f: i * 24, t: i * 24 + 12, up: 0, tip: 0 })), W = new Float64Array(48), put = (i, x, z) => { W[i * 24 + 3] = x; W[i * 24 + 11] = z; W[i * 24 + 15] = x; W[i * 24 + 23] = z + .13; }, settle = g => { for (const l of legs) l.up = l.tip = 0; let d = 0; for (let i = 0; i < 90; i++) d = footing(legs, W, 1 / 60, 0, 0, 0, g, d, 1); return d; };
  put(0, .1, 0); put(1, -.1, 0); let d = settle(flat); assert.ok(Math.abs(d) < 1e-6 && !legs[0].up && !legs[0].tip, 'level ground changes nothing');
  assert.equal(propTreadAt(undefined, 0, 0, .15), .15, 'stand on a low pallet');
  const deck = {top: (x, z) => x < 0 ? -Infinity : 2.7 + z * .05};
  assert.equal(propTreadAt(deck, -.1, 0, 2.7), 2.7, 'a foot hanging over the lip');
  assert.ok(Math.abs(propTreadAt(deck, .1, .2, 2.7) - 2.71) < 1e-6, 'toe on a sloping sheet');
  d = settle((x, z) => z * .3); assert.ok(legs.every(l => l.tip > .25 && l.tip < .33), 'soles follow the slope'); d = settle(x => x * .4); assert.ok(Math.abs(d + .04) < .005 && Math.abs(legs[0].up - .08) < .01 && legs[1].up < .005, 'across a slope the upper knee bends');
  put(0, .1, .3); d = settle((x, z) => (z > .2 ? .16 : 0)); assert.ok(Math.abs(legs[0].up - .16) < .01 && Math.abs(d) < .01 && Math.abs(legs[0].tip) < .01, 'one foot on the step'); d = settle((x, z) => (z > .2 ? -3 : 0)); assert.ok(Math.abs(d) < .01, 'a foot over an edge does not pull the body down');
}
// ---- a box that stands there
{
  const v = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } }), size = { w: .5, h: .36, d: .38 }, put = (w, x, z) => { const m = { position: v(x, .19, z), rotation: v(), parent: {}, visible: true }; w.loose.solid(m, size); return m; };
  const walk = (w, speed, s) => { for (let i = 0; i < s * 60; i++) { w.velVec.set(0, 0, speed); w.st.pos.z += speed / 60; w.loose.block(w.st.pos, .26, true); w.loose.step(1 / 60); } w.velVec.set(0, 0, 0); };
  const w = world(), m = put(w, 0, 1); walk(w, 1.4, 1); assert.ok(m.position.z - w.st.pos.z > .44, `the body stays outside, ${m.position.z - w.st.pos.z}`); assert.ok(m.position.z > 1.1, 'and shoves it along'); assert.ok(w.st.pos.z < 1.2, 'slower than without it');
  const z = m.position.z; w.go(1); assert.ok(m.position.z - z < .2, 'it stops by itself'); const b = { x: .1, y: 0, z: m.position.z - .2 }; w.loose.block(b); assert.ok(b.z < m.position.z - .4, 'somebody else is kept out too'); const z2 = m.position.z; w.go(.2); assert.equal(m.position.z, z2, 'without moving it');
  const over = { x: 0, y: .5, z: z2 }; w.loose.block(over); assert.equal(over.z, z2, 'a jump goes over'); const other = { x: 0, y: 5, z: z2 }; w.loose.block(other); assert.equal(other.z, z2);
  const r = world(), n = put(r, 0, 1); walk(r, 5, .4); assert.equal(r.st.doing?.do, 'bumped', 'running into it throws the body forward'); const side = world(), k = put(side, .2, 1); walk(side, 1.4, .8); assert.ok(k.rotation.y > .05, 'hit off the middle it turns');
  const { ChunkCollider } = await import('../src/streamer.js');
  const c = new ChunkCollider(), top = (p, limit = 1) => c.footingAt(p, 0, limit);
  c.parcelTop = w.coll.parcelTop;
  assert.equal(top(m.position), .37, 'on top after the parcel slid');
  assert.equal(top(m.position, .36), -Infinity, 'above the feet');
  assert.equal(top({x:0,z:1}), -Infinity, 'nothing at its old spot');
  const p = {x:.22, y:.37, z:m.position.z};
  assert.equal(top(p), .37);
  w.loose.block(p, .26, true); assert.equal(p.x, .22, 'standing pushes neither the walker nor the box');
  m.rotation.y = Math.PI / 2;
  assert.equal(top(p), -Infinity, 'the long axis turned');
  m.visible = false;
  assert.equal(top(m.position), -Infinity, 'hidden');
  m.visible = true;
  void r.loose.lift(n, size, true); const free = { x: n.position.x, y: 0, z: n.position.z }, was = free.z; r.loose.block(free); assert.equal(free.z, was, 'a carried box stops nobody'); m.parent = null; w.go(.1); const gone = { x: 0, y: 0, z: z2 }; w.loose.block(gone); assert.equal(gone.z, z2, 'nor one that is gone');
  assert.equal(top(m.position), -Infinity, 'removed');
  c.parcelTop = r.coll.parcelTop;
  assert.equal(top(n.position), -Infinity, 'carried');
}
// ---- the single steps of stairs
{
  treadsOf({ P: [[0, 0], [3, 0]], Y: [2, .5], w: 2 }); assert.equal(rows.length, 10); assert.ok(Math.abs(treadAt(.15, 0, 2) - 1.945) < 1e-6); assert.equal(treadAt(.02, .5, 2), treadAt(.28, -.5, 2), 'level across one step'); assert.ok(treadAt(.5, 0, 2) < treadAt(.2, 0, 2) - .1); assert.ok(Number.isNaN(treadAt(.15, 1.2, 2))); assert.ok(Number.isNaN(treadAt(.15, 0, 9)));
  for (let i = 0; i < 6100; i++) addTread(1000 + i, 0, 1, 0, .15, 1, 0); assert.equal(rows.length, 6000, 'the list does not grow'); assert.ok(Number.isNaN(treadAt(.15, 0, 2))); assert.equal(treadAt(7099, 0, 0), 0); globalThis.__koopTreads.push([-500, 0, 1, 0, .15, 1, 3]); assert.equal(treadAt(-500, .5, 3), 3, 'steps left by a hill walk are found'); assert.equal(globalThis.__koopTreads.length, 0);
  const b = fs.readFileSync(new URL('../public/data/road-structures.bin', import.meta.url)), F = flightsOf(decodeRoadStructures(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); assert.ok(F.length > 150 && F.every(f => f.P.length === f.Y.length && f.w > 1), `${F.length} flights`);
  // Visit both sides of the search boundary, then the bridge itself.
  // Compare the ring after several wraps with a scan in original file order.
  const live = await import('../public/people/treads.js?bridges');
  await live.loadStairs('data:application/octet-stream;base64,' + b.toString('base64'));
  const expected = []; let total = 0;
  for (const { P: [[x, z]] } of F) for (const dx of [-120, 119.9, 0]) {
    live.treadAt(0, 1e6, 0); // leave the 64 m square before the next query
    live.treadAt(x + dx, z, 0);
    for (const f of F) if (Math.hypot(f.P[0][0] - (x + dx), f.P[0][1] - z) < 120 && !(total - f.at < 5700)) {
      f.at = total;
      treadsOf(f, (...r) => { expected[total++ % 6000] = r; });
    }
  }
  assert.ok(total > 6000);
  assert.deepEqual(live.rows, expected);
}
console.log('loose things ok');
