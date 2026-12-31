// Riding a Jeju horse at Gasi-ri: the gaits by their footfalls, the folding of a leg, what the reins do, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { personDouble, rigs } from './helpers/person-double.mjs';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import { gesture } from '../public/people/gestures.js';
import { VOICES } from '../public/visit/east/sound.js';
import * as R from '../public/visit/east/horse/plan.js';
import { createGait, turnAt, WALK, TROT, CANTER, GALLOP } from '../public/visit/east/horse/gait.js';

assert.equal(PLACES.filter(p => p.id === 'horse').length, 1); assert.ok(gesture('horse'), 'the pose of a rider'); assert.ok(VOICES.includes('hoof'));
// the code that the gaits come from is MIT: its notice stays beside the file and in NOTICE
assert.match(fs.readFileSync(new URL('../public/visit/east/horse/LICENSE-MIT.txt', import.meta.url), 'utf8'), /MIT License[\s\S]*Ibrahim Sultan[\s\S]*Permission is hereby granted/); assert.match(fs.readFileSync(new URL('../NOTICE', import.meta.url), 'utf8'), /somewhere-for-you[\s\S]*MIT License/);
assert.ok(R.running(9, false, false) && R.running(17.9, false, false) && !R.running(18, false, false) && !R.running(8.9, false, false) && !R.running(12, true, false) && !R.running(12, false, true));
assert.ok(R.COURSES.track.won === 12000 && R.COURSES.field.won === 50000 && R.COURSES.track.gait < R.COURSES.field.gait && R.COURSES.track.reach < R.COURSES.field.reach);

// ---- the gaits: each is chosen at its speed, with its own beats, and a hoof that stands does not slide
const near = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 1 - d) < .01; }, P = R.PONY, order = g => [0, 1, 2, 3].sort((a, b) => g.offset(a) - g.offset(b)), run = (g, v, s, turn = 0) => { let falls = 0; for (let t = 0; t < s; t += .02) falls += g.step(.02, v, turn).falls; return falls; };
{ const g = createGait(P.speeds, P.H); run(g, 0, 2); assert.equal(g.gait, 0); assert.ok(g.move < .01); const ph = g.phase; run(g, 0, 1); assert.ok(Math.abs(g.phase - ph) < .02, 'a standing horse does not step');
  for (const [v, gait, table] of [[P.speeds[0], 0, WALK], [P.speeds[1], 1, TROT], [P.speeds[2], 2, CANTER], [P.speeds[3], 3, GALLOP]]) {
    const before = g.falls; const falls = run(g, v, 6); assert.equal(g.gait, gait, `gait at ${v} m/s`); assert.ok(g.w[gait] > .98); assert.ok(Math.abs(g.duty - table.duty) < .01);
    for (let i = 0; i < 4; i++) assert.ok(near(g.offset(i), table.off[i]), `offset of leg ${i} in gait ${gait}`);
    // four hooves strike in every stride
    assert.ok(Math.abs(falls / 6 / g.freq - 4) < .35, `${(falls / 6 / g.freq).toFixed(2)} strikes a stride`); assert.ok(g.freq > .8 && g.freq < 3.2);
    // while a hoof stands it goes back under the body as fast as the body goes ahead
    let slid = 0, n = 0; const L = {}; for (let k = 0; k < 200; k++) { const a = g.leg(0, .36, L), z0 = a.dz, st = a.stance; g.step(.005, v); const b = g.leg(0, .36, L); if (st && b.stance) { slid += Math.abs((b.dz - z0) + v * .005); n++; } assert.ok(b.lift >= 0 && b.lift < .4 && (!b.stance || b.lift === 0)); }
    if (gait < 2) assert.ok(slid / n < .0015, `gait ${gait}: a standing hoof slides ${(slid / n * 1000).toFixed(2)} mm in a step`);
  }
  // the walk: hind left, fore left, hind right, fore right; the trot: diagonals together
  const w = createGait(P.speeds, P.H); run(w, P.speeds[0], 4); { const o = order(w), k = o.indexOf(2); assert.deepEqual([0, 1, 2, 3].map(i => o[(k + i) % 4]), [2, 0, 3, 1]); } const t = createGait(P.speeds, P.H); run(t, P.speeds[1], 4); assert.ok(near(t.offset(0), t.offset(3)) && near(t.offset(1), t.offset(2)) && !near(t.offset(0), t.offset(1)));
  // between two gaits it stays in the one it is in
  const h = createGait(P.speeds, P.H), mid = (P.speeds[0] + P.speeds[1]) / 2; run(h, mid, 3); assert.equal(h.gait, 0); run(h, P.speeds[1], 3); run(h, mid, 3); assert.equal(h.gait, 1);
  // backing is a walk; the other lead swaps the sides of the canter
  run(h, -1, 3); assert.equal(h.gait, 0); assert.ok(h.leg(0, .36).dz * 0 === 0); const c = createGait(P.speeds, P.H); run(c, P.speeds[2], 4); const left = c.offset(0); for (let i = 0; i < 400; i++) c.step(.02, P.speeds[2], 0, -1); assert.equal(c.lead, -1); assert.ok(near(c.offset(1), left));
  // the body: the trot bobs twice a stride, the head is still at the trot and nods at the walk
  const B = {}; let hi = 0, nodT = 0, nodW = 0; for (let i = 0; i < 300; i++) { t.step(.01, P.speeds[1]); t.body(B); hi = Math.max(hi, Math.abs(B.bob)); nodT = Math.max(nodT, Math.abs(B.nod)); w.step(.01, P.speeds[0]); nodW = Math.max(nodW, Math.abs(w.body({}).nod)); } assert.ok(hi > .012 && hi < .03); assert.ok(nodT < .005 && nodW > .04);
  assert.ok(turnAt(1.4) > turnAt(10) && turnAt(0) < turnAt(1.4) && turnAt(10) > .5); }
// ---- a leg: the hoof comes to where it is asked, the knee ahead of the line and the hock behind it
for (const [L, fore] of [[P.fore, true], [P.hind, false]]) for (const [ty, tz] of [[-L.y, 0], [-L.y + .15, .2], [-L.y + .06, -.15], [-L.y + .25, -.1]]) {
  const [a1, a2, ky, kz] = R.bend(L.a, L.b, ty, tz, fore), hy = ky - L.b * Math.cos(a2), hz = kz - L.b * Math.sin(a2); assert.ok(Math.hypot(hy - ty, hz - tz) < 1e-6, 'the hoof is where it was asked');
  const cross = tz * ky - ty * kz; assert.ok(fore ? cross >= -1e-9 : cross <= 1e-9, 'the joint folds the right way'); }
assert.ok(R.bend(.35, .37, -2, 0, true).every(Number.isFinite), 'a hoof out of reach');

// ---- the reins: one gait for each asking, no more than the ticket allows, no further than it reaches, never into a wall
{ const open = () => true, track = R.COURSES.track, field = R.COURSES.field, m = R.createMount(0, 0, 0, [0, 0]); const go = (s, turn, ask, free = open, c = field) => { for (let t = 0; t < s; t += .05) m.step(.05, turn, ask, free, c); };
  go(1, 0, 0); assert.equal(m.v, 0); m.step(.05, 0, 1, open, field); assert.equal(m.want, 1); go(.5, 0, 1); assert.equal(m.want, 1, 'held only a moment'); go(3, 0, 0); assert.ok(Math.abs(m.v - P.speeds[0]) < 1e-9);
  go(.1, 0, 0); m.step(.05, 0, 1, open, field); go(4, 0, 0); assert.ok(Math.abs(m.v - P.speeds[1]) < 1e-9); go(3, 0, 1); assert.equal(m.want, 3); go(4, 0, 0); assert.ok(Math.abs(m.v - P.speeds[2]) < 1e-9, 'canter is the most');
  assert.ok(m.z > 20 && Math.abs(m.x) < 1e-6 && m.far > 20); const y = m.yaw; go(1, 1, 0); assert.ok(m.yaw > y + .5 && m.x > 0, 'left is +x'); go(6, 0, -1); assert.equal(m.v, 0);
  const t = R.createMount(0, 0, 0, [0, 0]); let edge = false; for (let i = 0; i < 1500; i++) { t.step(.05, 0, i < 40 ? 1 : 0, open, track); edge ||= t.note === 'far'; } assert.ok(edge && t.want === 0 && t.v === 0, 'stopped at the edge'); assert.ok(Math.hypot(t.x, t.z) <= track.reach + .5); assert.ok(t.top <= P.speeds[1] + 1e-9, 'no canter on the track');
  t.step(.05, 0, 1, open, track); t.step(.05, 0, 0, open, track); for (let i = 0; i < 20 && t.note !== 'far'; i++) t.step(.05, 0, 0, open, track); assert.equal(t.note, 'far'); for (let i = 0; i < 60; i++) t.step(.05, 1, 0, open, track); for (let i = 0; i < 100; i++) t.step(.05, 0, i < 2 ? 1 : 0, open, track); assert.ok(Math.hypot(t.x, t.z) < track.reach - 5, 'turned round, it goes again');
  const wall = R.createMount(0, 0, 0, [0, 0]); let note = ''; for (let i = 0; i < 200; i++) { wall.step(.05, 0, i ? 0 : 1, (x, z) => z < 6, field); note ||= wall.note; } assert.equal(note, 'balk'); assert.ok(wall.z < 6 && wall.v === 0);
  // let go far out, it walks home and stands
  const a = R.createMount(40, 30, 1, [0, 0]); a.auto = true; let home = false; for (let i = 0; i < 1500 && !home; i++) { a.step(.05, 0, 0, open, field); home = a.note === 'home'; assert.ok(a.v <= P.speeds[0] + 1e-9); } assert.ok(home && Math.hypot(a.x, a.z) < 3 && !a.auto); }

// ---- the module: built, light, a ticket at the board, ridden out and back, the horse home again, put away
const [, lat, lon, reach, load] = EAST.find(e => e[0] === 'horse'), w = await visit('horse', load, lat, lon, {}); assert.ok(reach >= 600);
w.set(2026, 10, 10, 13).run(10);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 3000, `${tri} triangles`); assert.ok(mb <= .32, `${mb} MB`); assert.equal(w.P.herd.length, 3);
const bones = () => w.mesh().skeleton.boneMatrices; assert.ok(bones().every(Number.isFinite), 'bones'); assert.ok(bones().some(v => v !== 0));
// A tap and E share the first action. Secondary choices must still use their own price.
const prompt = () => w.offers()[0];
w.K.onFoot = () => w.G.st.mode === 'walk' && !w.G.st.seat && !w.G.st.metro;
w.go(w.P.spot.x + 1, w.P.spot.z);
const [track, field] = w.offers(); assert.equal(track.icon, '🎫'); assert.equal(field.icon, '🎫');
assert.match(track.label, /12,000/); assert.match(field.label, /50,000/);
w.go(w.P.spot.x - 35, w.P.spot.z); const board = w.P.destination();
assert.equal(board.label, track.label); assert.equal(board.x, w.P.spot.x); assert.equal(board.z, w.P.spot.z);
await field.run(); assert.equal(w.won, 1e6); w.go(board.x, board.z);
w.G.st.mode = 'drive'; await field.run(); assert.equal(w.won, 1e6); w.G.st.mode = 'walk';
const charge = w.K.pay;
w.K.pay = async (won, valid) => { await Promise.resolve(); return valid() && charge(won); };
const pending = field.run(); w.G.weather.mode = 'rain'; await pending; assert.equal(w.won, 1e6);
assert.equal(prompt()?.icon, '🐴'); w.G.weather.mode = 'clear';
const real = document.createElement, made = []; document.createElement = () => { const e = { style: {}, textContent: '', remove() { e.gone = true; } }; made.push(e); return e; };
await Promise.all([w.offers()[1].run(), track.run()]); assert.equal(w.P.destination(), null); assert.equal(w.won, 1e6 - 50000); const r = w.P.me; assert.ok(r && w.G.st.seat, 'in the saddle'); assert.equal(w.G.st.seat.doing.do, 'horse');
w.G.keys = new Set(); const sit = s => { for (let t = 0; t < s && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } }, m = r.h.m, from = [m.x, m.z];
for (let i = 0; i < 3; i++) {
  sit(.2); prompt()?.run();
  assert.ok(w.P.me === r && w.G.st.seat, 'a repeated tap cannot dismount a new rider');
}
sit(.2);
assert.equal(w.offers().length, 1, 'standing, one can get off');
const leave = prompt();
// At the actual saddle, compare the player's skeleton to the horse's moving trunk in metres.
const normal = w.G.getPerson;
for (const [rig, body, heightM] of [['man', 'm', 1.74], ['man', 'm', 1.42], ['woman', 'f', 2.1], ['child', 'm', 1]]) {
  const p = personDouble({ body, heightM }, { rig }), scale = p.obj.scale.y, actor = w.G.st.seat.doing;
  p.obj.name = 'seoul-quaternius-avatar'; w.G.getPerson = () => p.obj;
  p.acts.start(actor.do, { arg: actor.arg });
  for (let i = 0; i < 10; i++) { sit(.05); p.step(.05); }
  p.obj.position.copy(w.pos); p.obj.rotation.y = m.yaw; p.obj.updateMatrixWorld(true);
  const frame = new Matrix4().fromArray(bones(), r.h.b * 16), at = (x, y, z) => new Vector3(x, y, z).applyMatrix4(frame).add(w.mesh().position);
  const joint = n => p.joints[n].getWorldPosition(new Vector3()), hips = joint('Hips').sub(at(0, 1.19, -.04));
  assert.ok(Math.hypot(hips.x, hips.z) < .01 && hips.y > .025 && hips.y < .12, 'hips over the saddle at ' + heightM + ' m');
  const info = rigs[rig], sole = info.bodyY - info.bones.Body.p[1] + .037 * info.marks.size;
  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1, ball = joint('Toe.' + side);
    ball.y -= sole * scale;
    if (rig !== 'child') assert.ok(ball.distanceTo(at(sign * .3, .64, 0)) < .015, 'ball of the boot on the tread');
    assert.ok(joint('Foot.' + side).distanceTo(joint('UpperLeg.' + side)) < .91 * info.leg * scale, 'no straightened leg');
  }
  p.dispose();
}
w.G.getPerson = normal;
// turn away from the rail first, then ask twice
w.G.keys.add('KeyA'); sit(2.5); w.G.keys.clear(); w.G.keys.add('KeyW'); sit(.1); w.G.keys.clear(); sit(3); assert.ok(Math.abs(m.v - P.speeds[0]) < 1e-6 || m.note, 'walking'); assert.equal(w.offers().length, 0, 'not from a moving horse');
w.G.keys.add('KeyW'); sit(.1); w.G.keys.clear(); sit(4); assert.equal(r.h.g.gait, m.v > 2 ? 1 : 0); assert.ok(Math.hypot(w.pos.x - m.x, w.pos.z - m.z) < .5, 'the rider is on the horse'); assert.ok(/\d|서 있음/.test(made[0].textContent), made[0].textContent);
assert.ok(bones().every(Number.isFinite)); leave.run(); assert.equal(w.P.me, r, 'no stale dismount at speed'); assert.ok(m.far > 5, `${m.far.toFixed(0)} m ridden`); assert.ok(w.G.st.seat.doing.arg.saddle > 1.1);
w.G.keys.add('KeyS'); sit(4); w.G.keys.clear(); assert.equal(m.v, 0); const off = w.offers(); assert.equal(off.length, 1); off[0].run(); assert.equal(w.P.me, null); assert.equal(w.G.st.seat, null); assert.ok(made[0].gone); assert.ok(/내렸습니다|처음으로/.test(w.said.at(-1)), w.said.at(-1));
assert.ok(Math.hypot(w.pos.x - m.x, w.pos.z - m.z) > .5 && Math.hypot(w.pos.x - m.x, w.pos.z - m.z) < 1.5, 'set down beside it');
// the horse goes home alone (or is put back once nobody looks), and can be ridden again
assert.ok(m.auto || m.stuck); w.go(w.pos.x + 60, w.pos.z).run(90); assert.ok(Math.hypot(m.x - from[0], m.z - from[1]) < 3.5, 'home again'); assert.ok(!m.auto && !m.stuck);
// a jump on the map during a ride lets go and takes no second fare; nothing in the evening or in rain
w.go(w.P.spot.x + 1, w.P.spot.z); assert.deepEqual(w.P.destination(), board); await prompt().run(); leave.run(); assert.equal(w.won, 1e6 - 62000); assert.ok(w.P.me);
sit(1); leave.run(); assert.ok(w.P.me, 'an old dismount cannot end a later ride');
const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.me, null); assert.equal(w.G.st.pos.x, far);
w.go(w.P.spot.x + 1, w.P.spot.z); const won = w.won; w.set(2026, 10, 10, 20).run(1); assert.equal(prompt()?.icon, '🐴'); prompt().run(); assert.ok(/태우지 않습니다/.test(w.said.at(-1))); assert.equal(w.won, won);
w.set(2026, 10, 10, 13).run(1); w.won = 100; await prompt().run(); assert.ok(/모자랍니다/.test(w.said.at(-1))); assert.equal(w.P.me, null);
// Start from the app pin. Losing proximity during checkout cancels even if the counter is still on screen.
w.won = 12000; w.go(...w.K.xz(lat, lon));
let close = true;
w.G.st.activityTrip = { id: w.P.K.place.id, name: '승마', close: () => close };
const [rideShort, rideLong] = w.offers(); assert.ok(rideShort.quick && rideLong.quick);
assert.equal(rideShort.label, track.label); assert.equal(rideLong.label, field.label);
const checkout = rideShort.run(); close = false; await checkout;
assert.equal(w.won, 12000); assert.equal(w.P.me, null);
close = true; await prompt().run(); assert.equal(w.won, 0); assert.equal(w.P.me.kind, 'track');
w.G.st.seat(.05); assert.ok(Math.hypot(w.pos.x - w.P.me.h.m.x, w.pos.z - w.P.me.h.m.z) < .5);
sit(.2); prompt()?.run(); assert.ok(w.P.me && w.G.st.seat, 'same protection at the app pin');
// Choosing the same app pin again starts a new visit, even by the rail.
const pin = w.K.xz(lat, lon);
assert.ok(Math.hypot(w.pos.x - pin[0], w.pos.z - pin[1]) < 40);
w.go(...pin); w.G.st.tpFrom = [...pin];
assert.equal(w.G.st.seat(.05), false);
assert.equal(w.P.me, null); assert.equal(w.G.st.seat, null);
assert.deepEqual([w.pos.x, w.pos.z], pin);
w.won = 12000; await prompt().run(); assert.ok(w.P.me); w.G.st.seat(.05);
const destination = w.pos.x + 9000; w.go(destination, w.pos.z).run(1);
assert.equal(w.pos.x, destination); assert.equal(w.P.destination(), null); assert.equal(w.shown.size, 0, 'put away'); w.P.dispose(); document.createElement = real;
console.log('visit-east-horse ok:', tri, 'triangles');
