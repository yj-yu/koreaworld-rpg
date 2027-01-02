// Standing on cars and climbing up onto them: the heights match the vehicle models, feet stay on the metal while the car drives,
// turns and brakes, steep glass is slippery, and what can be climbed from the ground.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bake, source } from '../scripts/bake-car-tops.mjs';
import { TOPS } from '../public/carjack/car-tops.js';
import { topAt, topOf, spot, ledge, createStanding, MOST, LEAST } from '../public/carjack/car-climb.js';
import { createVault, mountPath } from '../public/interact/vault.js';
import { CONTACT_MOVES } from '../public/people/contact-moves.js';

assert.equal(fs.readFileSync(new URL('../public/carjack/car-tops.js', import.meta.url), 'utf8'), source(await bake()), 'heights are those of the models (node scripts/bake-car-tops.mjs)');
const near = (a, b, e, why) => assert.ok(Math.abs(a - b) < e, `${why}: ${a} instead of ${b}`);
near(topAt('sedan_c', 1.8, 0, 2.355, .91), .86, .06, 'bonnet'); near(topAt('sedan_c', -.4, 0, 2.355, .91), 1.41, .03, 'roof'); assert.ok(topAt('sedan_c', -.4, .9, 2.355, .91) < 1, 'below the window');
assert.ok(Number.isNaN(topAt('nothing', 0, 0, 2, 1))); for (const id in TOPS) assert.ok(TOPS[id].every(h => h > 40 && h < 340), id);

const V = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; }, copy(o) { this.set(o.x, o.y, o.z); } });
const car = (model = 'sedan_c', hl = 2.355, hw = .9125) => ({ who: {}, x: 0, y: 0, z: 0, yaw: 0, hl, hw, h: 1.5, vx: 0, vz: 0, model, pitch: 0 });
const DT = 1 / 60;
// one frame as src/walking.js does it (walk, fall), then the car
function world(c, a, s, y) {
  const st = { pos: V(), vy: 0, onGround: false, yaw: 0, camYaw: 0 }, P = st.pos, S = createStanding({ P, st }); Object.assign(P, spot(c, a, s)); P.y = y; let was = 'over';
  const step = (vx = 0, vz = 0, jump = false) => { P.x += vx * DT; P.z += vz * DT; if (jump && st.onGround) { st.vy = 7; st.onGround = false; } st.vy -= 20 * DT; P.y += st.vy * DT; if (P.y <= 0) { P.y = 0; st.vy = 0; st.onGround = true; } else if (st.onGround && st.vy <= 0) st.onGround = false;
    S.begin(); was = S.step(c, DT); const off = S.end(DT); return { at: was, off }; };
  return { st, P, S, step };
}
const drive = (c, v, turn = 0) => { c.yaw += turn * DT; c.vx = Math.sin(c.yaw) * v; c.vz = Math.cos(c.yaw) * v; c.x += c.vx * DT; c.z += c.vz * DT; };
{ // a fall onto the bonnet ends on the bonnet, not on a box 1.5 m high
  const c = car(), w = world(c, 1.8, 0, 1.3); for (let i = 0; i < 60; i++) w.step(); near(w.P.y, topOf(c, 1.8, 0), .001, 'on the bonnet'); assert.ok(w.st.onGround && w.S.on);
  let last = w.P.y; for (let i = 0; i < 90; i++) { w.step(0, -1.4); assert.ok(Math.abs(w.P.y - last) < .04, `no jolt on the windscreen ${w.P.y - last}`); last = w.P.y; } near(w.P.y, 1.41, .03, 'walked up to the roof');
}
// A long downward step can straddle a roof. Starting alongside the car,
// jumping into its side and being below a parked car are different contacts.
for (const a of [-.4, 1.75]) {
  const c = car(), h = topOf(c, a, 0);
  for (const [from, to, vy, want] of [
    [h + .1, h - .4, -10, 'on'], [h - .1, h - .4, -6, 'beside'],
    [h - .6, h - .4, 4, 'beside'], [h + .6, h + .1, -10, 'over'],
  ]) {
    const w = world(c, a, 0, to);
    w.st.vy = vy;
    w.S.begin(from, -vy);
    assert.equal(w.S.step(c, .05), want);
    near(w.P.y, want === 'on' ? h : to, 1e-6, 'only land from above');
    w.P.y = h - .4; w.st.vy = -2;
    w.S.begin();
    assert.equal(w.S.step(car(), .05), 'beside', 'a step without a fall starts fresh');
  }
}
for (const turn of [-.21, .21, 1]) {
  const c = car();
  c.yaw = Math.sign(turn) * Math.PI - turn / 2;
  const w = world(c, -.4, 0, topOf(c, -.4, 0));
  w.S.put(c, -.4, 0);
  w.st.yaw = 1.3; w.st.camYaw = -.64;
  c.yaw += turn - Math.sign(turn) * 2 * Math.PI;
  assert.equal(w.step().at, 'on');
  const change = Math.abs(turn) < .5 ? turn : 0;
  near(w.st.camYaw, -.64 + change, 1e-6, 'camera across the heading boundary');
  near(w.st.yaw, 1.3 + change, 1e-6, 'body across the heading boundary');
  near(w.S.on.a, -.4, 1e-6, 'feet stay on the same patch');
}
{ // a steady turn takes the feet along, a hard stop does not
  const c = car(), w = world(c, -.4, 0, 1.45); for (let i = 0; i < 30; i++) w.step(); let v = 0; for (; v < 9; v += 2 * DT) { drive(c, v, .1); w.step(); } for (let i = 0; i < 300; i++) { drive(c, v, .3); w.step(); }
  assert.ok(w.S.on, 'still up there'); near(w.S.on.a, -.4, .08, 'place'); near(w.S.on.s, 0, .1, 'place'); near(w.st.yaw, c.yaw, .02, 'turned with it'); assert.ok(Math.hypot(w.st.carried.x, w.st.carried.z) > 10, 'the legs learn that the car did it');
  let slid = 0, off = 0; for (; v > 0; v -= 11 * DT) { drive(c, Math.max(0, v)); const r = w.step(); if (w.S.on) slid = w.S.on.a; off ||= r.off; } assert.ok(slid > .8, `slides forward when it brakes hard (${slid})`);
}
{ // a car that the traffic moves only every other frame carries just as well
  const c = car(), w = world(c, -.4, .1, 1.45); for (let i = 0; i < 30; i++) w.step(); for (let i = 0; i < 600; i++) { if (i % 2) { drive(c, 10, .1); drive(c, 10, .1); } w.step(); } assert.ok(w.S.on, 'still up there'); near(w.S.on.a, -.4, .02, 'place'); near(w.S.on.s, .1, .02, 'place');
}
{ // whoever jumps off a moving car keeps its speed
  const c = car(), w = world(c, -.4, 0, 1.45); for (let i = 0; i < 200; i++) { drive(c, 8); w.step(); } const z = w.P.z; let r = { off: 0 }, n = 0; drive(c, 8); w.step(3, 0, true); while (!r.off && n++ < 200) { drive(c, 8); r = w.step(3, 0); }
  near(r.off, 8, .1, 'speed at the ground'); assert.ok(w.P.z - z > 4, 'flew on');
}
{ // the edge of the roof is slippery and leads down, and the box of a truck is a wall
  const c = car(), w = world(c, -.4, .72, 1.5); for (let i = 0; i < 90; i++) w.step(); assert.ok(!w.S.on && w.P.y < .01 && Math.abs(w.P.x) > .9, `slid off (${w.P.x}, ${w.P.y})`);
  const t = car('truck_1t', 2.565, .875), v = world(t, 1.6, 0, 2.2); for (let i = 0; i < 120; i++) v.step(0, i > 20 ? -1.4 : 0); assert.ok(v.P.y < 2.1 && v.S.on, `stays on the cab (${v.P.y})`);
}
{ // nobody is lifted up from the ground, and nobody stands on a scooter
  const c = car(), w = world(c, 2.5, 0, 0); w.st.onGround = true; assert.equal(w.step().at, 'beside'); assert.equal(w.P.y, 0); const m = car('scooter_125', .95, .35), s = world(m, 0, 0, .9); assert.equal(s.step().at, 'beside');
}
// ---- climbing up
const from = (c, a, s, da, ds) => { const P = V(); Object.assign(P, spot(c, a, s)); return ledge(c, P, -ds, da, .9); };
{
  const c = car(); let l = from(c, 3, 0, -1, 0); assert.ok(l && l.a > 1.4 && l.rise > .7 && l.rise < .9, 'bonnet'); l = from(c, -.3, 1.5, 0, -1); assert.ok(l && Math.abs(l.s) < .72 && l.rise > 1.3, 'roof from the side');
  assert.equal(from(c, 3, 0, 1, 0), null, 'looks away'); assert.equal(from(c, 5, 0, -1, 0), null, 'too far'); assert.equal(from(car('suv_c', 2.32, .93), 0, 1.5, 0, -1), null, 'the roof of an SUV is too high'); assert.ok(from(car('suv_c', 2.32, .93), 2.9, 0, -1, 0), 'its bonnet is not');
  assert.equal(from(car('shuttle', 5.5, 1.25), 0, 1.9, 0, -1), null, 'a bus'); for (const id in TOPS) { const x = car(id, 2.4, .92), q = from(x, 3, 0, -1, 0); if (q) assert.ok(q.rise >= LEAST && q.rise <= MOST, id); }
}
for (const high of [0, 1]) { let p = mountPath(0, high); assert.ok(p.on === 0 && p.up === 0); for (let i = 1; i <= 100; i++) { const q = mountPath(i / 100, high); assert.ok(q.on >= p.on && q.up >= p.up && q.up - p.up < .06); p = q; } assert.ok(Math.abs(p.on - 1) + Math.abs(p.up - 1) < 1e-9); }
{ // in play: a jump at the bonnet becomes the climb, and it ends on the metal
  const c = car(), st = { mode: 'walk', pos: V(0, 0, 3), yaw: Math.PI, onGround: true, vy: 0 }, keys = new Set(['Space']), velVec = V(); let stood = 0;
  const v = createVault({ st, keys, velVec, coll: { push() {} }, G: () => ({ surfaceAt: () => 0, cj: { ledgeAt: (dx, dz, r) => { const l = ledge(c, st.pos, dx, dz, r); return l && { ...l, now(o) { spot(c, l.a, l.s, o); o.y = topOf(c, l.a, l.s); return o; }, stand() { stood++; } }; } } }) });
  v.step(); st.vy = 6; st.onGround = false; assert.ok(v.step() && st.seat && !keys.has('Space')); assert.equal(st.seat.doing.do, 'climb_on'); let n = 0; while (st.seat && n++ < 300) st.seat(DT);
  assert.ok(n > 40 && n < 110 && stood === 1, `${n} frames`); near(st.pos.y, topOf(c, st.pos.z, 0), .001, 'stands on it'); assert.ok(CONTACT_MOVES.includes('climb_on') && CONTACT_MOVES.includes('balance'));
}
console.log('car climb ok');
