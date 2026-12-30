// People inside a bus, a station, a train, a shop: bumped into, run past, hit, and who rings 112 (public/npc/room-reacts.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRoom, createRoomHost, FEEL, LINES } from '../public/npc/room-reacts.js';
import { brave } from '../public/npc/street-reacts.js';
import { createWitness, TALK } from '../public/life/witness.js';

const dt = 1 / 60, hy = Math.hypot;
// frame: a train or a bus that moves and turns. Everything else is in its own axes.
function world(kind = 'shop', { drive = false } = {}) {
  const P = { x: 0, y: 0, z: 0, free: true, speed: 0, lx: 0, lz: 0 }, all = [], said = [], deeds = [], F = { t: 0, x: 0, z: 0, yaw: 0 }, health = { hp: 100, blows: 0, quiet: 99 };
  const room = createRoom({ me: () => P, hp: () => health.hp, quiet: () => health.quiet, hurt: h => { health.hp -= h; health.blows++; }, deed: (id, k) => deeds.push([id, k]), bubble: (o, at) => { if (at && o.last !== o.say) { o.last = o.say; said.push(o.say); } } });
  const add = (lx, lz, o = {}) => { const { age = 35, hs0 = 1000 + all.length * 7919, mode = 'stand', yaw = 0, ...q0 } = o, q = { npc: { uuid: 'u' + all.length, age }, lx, lz, turn: yaw, mode, ...q0 }; q.lk = { npc: q.npc, hs0, hM: 1.7 }; all.push(q); return q; };
  const put = (o, lx, lz) => { const c = Math.cos(F.yaw), s = Math.sin(F.yaw); o.x = F.x + lx * c + lz * s; o.z = F.z + lz * c - lx * s; };
  function run(seconds, vx = 0, vz = 0, each) {
    for (let t = 0; t < seconds; t += dt) {
      F.t += dt; health.quiet += dt; if (drive) { F.yaw = Math.sin(F.t * .4) * .8; F.x += Math.sin(F.yaw) * 14 * dt; F.z += Math.cos(F.yaw) * 14 * dt; }
      const k = room.ease(vx * Math.cos(F.yaw) + vz * Math.sin(F.yaw), vz * Math.cos(F.yaw) - vx * Math.sin(F.yaw)); P.lx += vx * dt * k; P.lz += vz * dt * k; P.speed = hy(vx, vz); put(P, P.lx, P.lz);
      const pairs = []; for (const q of all) { put(q, q.lx, q.lz); const a = q.lk; a.x = q.x; a.z = q.z; a._gy = 0; a.yaw = F.yaw + q.turn; a.hdY = q.hdY; a.sit = q.mode === 'sit'; a.st = a.sit ? { seatHeight: .45 } : null; a.murmur = ''; a.gaitMode = q.mode === 'walk' ? 1 : 0; pairs.push(q, a); }
      room.step(dt, kind, pairs); each?.(t);
    }
  }
  const punch = (q, harm = 12) => { health.quiet = 0; const s = room.strikables().find(p => p.ref === q); if (!s) return false; const d = hy(s.x - P.x, s.z - P.z) || 1; return s.hit(harm, (s.x - P.x) / d, (s.z - P.z) / d); };
  return { room, P, all, said, deeds, health, add, run, punch, F };
}
const seedOf = (want, age = 35) => { for (let i = 1; ; i++) if (brave(i, age) === want) return i; };

// 1. a bus that drives and turns: nobody who stands still in it is bumped by the driving alone
{ const w = world('bus', { drive: true }); for (let i = 0; i < 8; i++) w.add(.5 * (i % 2 ? 1 : -1), i * .5 - 1.6, { mode: i % 3 ? 'sit' : 'stand' }); w.run(12); assert.deepEqual(w.said, []); assert.ok(w.all.every(q => !q.lk.shv && !q.lk.hdY)); }
// 2. walked into: they stagger away, look round, say something, and the player gets past
for (const drive of [false, true]) {
  const w = world('train', { drive }), q = w.add(0, 1.5, { yaw: Math.PI, hs0: 5 }); let shoved = 0, head = 0, off = 0; w.run(4, 0, 1.95, () => { if (q.lk.shv) shoved = q.lk.shv.hard; head = Math.max(head, Math.abs(q.lk.hdY || 0)); off = Math.max(off, hy(q.lk.x - q.x, q.lk.z - q.z)); });
  assert.ok(shoved > .2, 'staggers'); assert.ok(off > .05 && off < .3, 'a small step ' + off); assert.ok(head > .3, 'turns the head'); assert.equal(w.said.length, 1, w.said.join()); assert.ok(w.P.lz > 4, 'nobody blocks the way for good: ' + w.P.lz);
  w.run(3); assert.ok(hy(q.lk.x - q.x, q.lk.z - q.z) < .01 && !q.lk.shv, 'back in place');
}
// 3. again and again: they lose patience and shake their head. Seated people have their own words
{ const w = world('shop'), q = w.add(0, 1, { hs0: 8 }); for (let i = 0; i < 3; i++) { w.run(.7, 0, 2.2); w.run(1.6, 0, -2.2); w.P.lz = 0; w.run(.4); } assert.ok(w.said.some(l => /밀|일부러/.test(l)), w.said.join()); assert.equal(q.lk.act?.name, 'shake_head'); }
// 4. somebody walks into a player who stands still: they are the one to say sorry
{ const w = world('station'), q = w.add(0, 2, { mode: 'walk', hs0: 3 }); for (let i = 0; i < 90; i++) { q.lz -= 1.2 * dt; w.run(dt * .9); } assert.equal(w.said.length, 1); assert.match(w.said[0], /죄송|지나/); }
// 5. walking by says nothing, running by turns heads, a few speak, and the staff ask the player to stop. Not all at once
{
  const go = v => { const w = world('shop'); for (let i = 0; i < 9; i++) w.add(1.1 * (i % 2 ? 1 : -1), i * 1.5, { mode: i % 3 ? 'sit' : 'stand' }); w.add(3, 5, { duty: 'staff' }); let turned = 0; for (let k = 0; k < 3; k++) { w.P.lz = -1; w.run(13 / v, 0, v, () => { turned = Math.max(turned, w.all.filter(q => Math.abs(q.lk.hdY || 0) > .3).length); }); } return { w, turned }; };
  const walk = go(2), ran = go(3.6); assert.equal(walk.w.said.length, 0); assert.ok(walk.turned === 0); assert.ok(ran.turned >= 3, 'heads turn ' + ran.turned); assert.ok(ran.w.said.some(l => /손님, 매장/.test(l)), ran.w.said.join()); assert.ok(ran.w.said.length >= 2 && ran.w.said.length < 8, ran.w.said.join());
}
// 6. a fist. The timid cover their head and would rather leave, the brave hit back, but never below what a player keeps indoors
{ const w = world('train'), q = w.add(0, 1, { hs0: seedOf(false) }), far = w.add(1, 3), kid = w.add(.6, .8, { age: 15 }); w.run(.1); assert.equal(w.punch(kid), false, 'nobody under 19'); assert.equal(w.punch(q), 'hit'); w.run(.1); assert.equal(q.lk.act.name, 'cover_head'); assert.ok(q.held && q.scared); assert.ok(w.said.length && w.deeds.some(d => d[0] === 'u0')); w.run(2); assert.ok(Math.abs(far.lk.hdY) + Math.abs(far.lk.yaw) > .3, 'the others look'); assert.ok(w.said.length > 1); w.run(6); assert.ok(!q.held && !q.lk.act, 'and it passes'); }
{ const w = world('bus', { drive: true }), q = w.add(0, 1, { hs0: seedOf(true) }); w.run(.1); w.punch(q); let near = 9; for (let i = 0; i < 40; i++) { w.health.quiet = 0; w.run(1, 0, 0, () => { near = Math.min(near, hy(q.lk.x - w.P.x, q.lk.z - w.P.z)); }); } assert.ok(w.health.blows > 5); assert.ok(w.health.hp >= FEEL.spare - 1e-9 && w.health.hp < 40, 'stops in time ' + w.health.hp); assert.ok(near > .7); w.run(3); assert.ok(!q.held); }
// 6b. in a moving train the others go on facing the one who was hit, not the place in the tunnel where it happened
{ const w = world('train', { drive: true }), q = w.add(0, 1, { hs0: seedOf(false) }), o = w.add(-1.5, 2.5, { yaw: 2.2 }); w.run(.1); w.punch(q); w.run(3); const a = o.lk, d = Math.atan2(q.lk.x - a.x, q.lk.z - a.z) - a.yaw - a.hdY; assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < .15, 'looks at the victim ' + d); }
// 7. beaten to the floor: they stay there, on the floor of the moving bus, also from a seat. A seated person never fights from the seat
{
  const w = world('bus', { drive: true }), q = w.add(.8, .4, { mode: 'sit', hs0: seedOf(true) }), by = w.add(0, 2); w.run(.1); let r, n = 0; while ((r = w.punch(q, 14)) === 'hit') { n++; w.run(.5); assert.equal(q.lk.act.name, 'cover_head'); } assert.equal(r, 'down'); assert.ok(n > 4 && n < 9); w.run(20); assert.ok(q.held && q.lk.kdT > 1 && !q.lk.sit && !q.lk.st);
  assert.ok(hy(q.lk.x - q.x, q.lk.z - q.z) < .8); assert.equal(w.punch(q), false, 'not somebody on the floor'); assert.ok(w.deeds.some(d => d[1] === 'x')); assert.ok(w.said.some(l => /쓰러|괜찮으|못 일어/.test(l)), w.said.join()); assert.ok(by);
}
// 8. the driver at the wheel is hit like anybody else, never hits back, and the bus is told to brake (q.held). It counts as a graver crime
{ const w = world('bus', { drive: true }), q = w.add(0, 1, { driver: true, duty: true, mode: 'sit', hs0: seedOf(true) }); w.run(.1); assert.ok(w.room.strikables()[0].grave); assert.equal(w.punch(q), 'hit'); w.run(.2); assert.equal(q.held, true); assert.equal(q.lk.act.name, 'cover_head'); assert.ok(w.said.some(l => /운전|세웁/.test(l)), w.said.join()); w.run(8); assert.ok(!q.held && !q.lk.act, 'and back at the wheel'); }
// 8b. behind bars nobody is reached. At home the grown-ups are hit too, and never hit back
{ const w = world('home'), q = w.add(0, 1, { hs0: seedOf(true) }), kid = w.add(.5, 1, { age: 12 }); w.run(.1); assert.equal(w.punch(kid), false); assert.equal(w.punch(q), 'hit'); w.run(.2); assert.equal(q.lk.act.name, 'cover_head'); }
// 9. the report: somebody of the room rings 112 and stays on the telephone, and it counts only when they have finished. Alone with the victim nobody does
{
  const W = createWitness({ casualties: () => null, wear: () => null, events: () => null, fires: () => [] }), w = world('train'), v = w.add(0, 1, { hs0: seedOf(false) }); w.add(1, 4, { hs0: 9 }); w.add(-1, 5, { hs0: 14 }); w.run(.1); w.punch(v); let done = null, phones = 0, t = 0;
  W.watch((p, see, c) => w.room.caller(w.P, see, c)); W.call({ id: 'a', kind: 'assault', to: 112, x: 0, y: 0, z: 0, see: 40, alone: 30, done: c => { done = [c, t]; } });
  for (; t < 12 && !done; t += dt) { W.watch((p, see, c) => w.room.caller(w.P, see, c)); W.step(dt); w.run(dt * .9); phones = Math.max(phones, w.all.filter(q => q.lk.act?.name === 'call').length); }
  assert.ok(done?.[0] && done[1] > TALK, 'after the call ' + done); assert.equal(phones, 1); assert.ok(w.said.some(l => /112/.test(l))); w.run(.5); assert.ok(w.all.every(q => q.lk.act?.name !== 'call'), 'the phone goes away');
  const lone = world('shop'), u = lone.add(0, 1, { hs0: seedOf(false) }); lone.run(.1); lone.punch(u); assert.equal(lone.room.caller(lone.P, 40, {}), null);
}
// 10. leaving ends it: no bubble stays behind. The street is no room, a home neither
{
  let air; const shown = new Set(), st = { pos: { x: 0, y: 0, z: 0 }, mode: 'walk', seat: Object.assign(() => true, { walks: () => true }) }, ids = [];
  const H = createRoomHost({ st, CA: { of: () => null, hp: () => 100 }, G: () => ({ cj: { pace: 2 }, streamer: { collider: { airport: air } } }), bubble: (o, at) => { at ? shown.add(o) : shown.delete(o); }, deed() {}, witness: { watch: f => ids.push(f) }, find: () => null });
  const q = { id: 'a', npc: { uuid: 'a', age: 30 }, mode: 'stand' }, a = { npc: q.npc, hs0: 3, hM: 1.7 }, frame = (indoors, z) => { Object.assign(a, { x: 0, z: z ?? 1, yaw: 0, _gy: 0, hdY: 0 }); H.frame(dt, null, indoors, [q, a]); };
  frame(true); assert.equal(H.kind, 'shop'); assert.ok(H.fists()); assert.equal(H.strikables().length, 1); for (let z = 1; z > .3; z -= .03) frame(true, z); assert.equal(shown.size, 1); st.seat.walks = () => false; frame(true); assert.ok(!H.fists(), 'not from a chair');
  frame(false); assert.equal(H.kind, ''); assert.equal(shown.size, 0); q.inside = 'home'; st.seat.walks = () => true; frame(true); assert.equal(H.kind, 'home'); assert.ok(H.fists());
  // an airport is a room of its own; an emergency room too, once the player is out of bed
  q.inside = ''; st.seat = null; st.hallEye = true; air = { inside: true }; frame(false); assert.equal(H.kind, 'airport'); assert.ok(H.fists()); st.hallEye = false; frame(false); assert.equal(H.kind, '');
  st.stay = { crew: {}, pose: () => ({}) }; frame(false); assert.equal(H.kind, 'stay'); assert.ok(!H.fists(), 'not from the bed'); st.stay.pose = null; frame(false); assert.ok(H.fists()); st.stay.barred = () => true; assert.equal(H.strikables().length, 0);
}
// 11. out of doors: the seller of a stall and the queue of a shop (collider.outdoorVisitors). Hit across the counter, down until the ambulance takes them; nobody minds running there
{
  const hp = {}, falls = [], CA = { of: () => null, hp: k => hp[k] ?? 100, hurt: () => 0, collapse: o => { const e = { ...o, bed: null }; falls.push(e); return e; }, drop() {} };
  const st = { pos: { x: 0, y: 0, z: 0 }, mode: 'walk' }, said = [], H = createRoomHost({ st, CA, G: () => ({ cj: { pace: 5 } }), bubble: (o, at) => { if (at) said.push(o.say); }, deed() {}, witness: { watch() {} }, find: () => null });
  const q = { id: 'cook', uid: 'cook', npc: { uuid: 'cook', age: 45 }, mode: 'stand' }, kid = { id: 'kid', npc: { uuid: 'kid', age: 9 }, mode: 'stand' }, a = { npc: q.npc, hs0: seedOf(false), hM: 1.6 }, b = { npc: kid.npc, hs0: 5, hM: 1.3 };
  const frame = () => { if (!falls.length) Object.assign(a, { x: 0, z: 1.6, yaw: Math.PI, _gy: 0, hdY: 0 }); Object.assign(b, { x: 1, z: 1, yaw: 0, _gy: 0, hdY: 0 }); H.frame(dt, null, false, [q, a, kid, b], true); }, offer = () => { const L = []; H.yard.offer(p => L.push(p)); return L; };
  for (let i = 0; i < 90; i++) frame(); assert.equal(H.kind, '', 'the street is still no room'); assert.deepEqual(said, [], 'nobody tells the player not to run'); assert.deepEqual(offer().map(p => p.ref), [q]); assert.ok(offer()[0].reach > 1.5);
  let r, n = 0; while ((r = offer()[0].hit(14, 0, 1)) === 'hit' && ++n < 12) frame(); assert.equal(r, 'down'); assert.equal(falls.length, 1); frame(); assert.ok(a.kdT > 0); assert.equal(offer().length, 0);
  falls[0].onAway(); frame(); assert.equal(a.ab, 1, 'their place stays empty'); H.frame(dt, null, false, [], true); assert.equal(H.yard.kind, ''); assert.ok(!a.ab);
}
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')); for (const l of LINES) assert.ok(en[l], 'English for ' + l);
console.log('room reactions ok: bump, running, fists, the floor, 112, leaving');
