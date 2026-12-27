// Paramedics and the police inside a shop, a station, a train and a bus (public/npc/room-help.js, room-sites.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createRoom } from '../public/npc/room-reacts.js';
import { createHelp, LINES, TIME } from '../public/npc/room-help.js';
import { createCrowd } from '../public/metro/metro-passengers.js';
import { railNetwork } from '../public/metro/intercity.js';
import { railLayout } from '../public/metro/rail-layout.js';
import { siteOf, along, long } from '../public/npc/room-sites.js';
import { casualties as CA } from '../public/life/casualties.js';
import { CITY, FLOOR } from '../public/traffic-ext/bus-interior.js';

const HALLS = ['부산', '울산', '동탄', '전의'];
const dt = 1 / 30, hy = Math.hypot, tick = () => new Promise(ok => setImmediate(ok));
const { calls } = globalThis.T_ = { calls: [] }; // vehicles asked for
function world(kind, info, o = {}) {
  const keys = new Set(), stars = { level: 0, reason: 'x', add(n) { stars.level += n; }, clear() { stars.level = 0; stars.cleared = true; } }, busts = [], health = { get hp() { return CA.hp('player'); }, since: 99 }; CA.setHp('player', 100);
  const st = { pos: new THREE.Vector3(), yaw: 0, camYaw: 0, mode: 'walk', onGround: true, seat: {} }, P = { x: 0, y: 0, z: 0, free: true, speed: 0 }, scene = new THREE.Scene(), all = [];
  const G = globalThis.__game = { THREE, st, keys, toast() {}, cj: { bust: lv => busts.push(lv) }, traffic: { wanted: stars, dispatch: { call(c) { const run = { ag: { motion: [0, 0, 0, 0, c.x + 6, 0, c.z] }, release: r => { run.freed = r; } }; calls.push([c.kind, run]); setTimeout(() => c.onStop(run), 0); return run; } } },
    avatar: { makeDouble: async () => ({ obj: new THREE.Group(), step() {}, dispose() {}, acts: { start: name => ({ g: { name } }), stop() {} } }) } };
  globalThis.__koopFight = { get since() { return health.since; }, hurt(h) { CA.hurt('player', h); } };
  const room = createRoom({ me: () => P, hp: () => health.hp }), M = new THREE.Matrix4(), V = new THREE.Vector3();
  const help = room.help = createHelp({ room, st, P: () => P, G: () => G }), t = { s: 0 };
  const make = () => ({ scene, ...info(t), out: () => { w.out = true; st.seat = null; } }), w = { room, help, st, P, stars, busts, health, all, scene, t, keys };
  w.axes = () => { siteOf(make()).frame(M.elements); return M; };
  w.add = (lx, lz, p = {}) => { const q = { npc: { uuid: 'u' + all.length, age: 35 }, lx, lz, turn: p.turn || 0, mode: 'stand', ...p }; q.lk = { npc: q.npc, hs0: 1000 + all.length * 7919, hM: 1.7 }; all.push(q); return q; };
  w.local = p => V.set(p.x, p.y ?? p._gy ?? 0, p.z).applyMatrix4(M.clone().invert()).clone();
  w.me = { x: 0, z: 0 };
  w.run = async (seconds, each) => {
    for (let s = 0; s < seconds; s += dt) {
      t.s += dt; health.since += dt; o.move?.(t); w.axes(); const yaw = Math.atan2(M.elements[8], M.elements[10]);
      // the player walks by the keys, as the places do it
      if (keys.has('KeyW')) { const a = st.camYaw + Math.PI, k = room.ease(Math.sin(a), Math.cos(a)), b = a - yaw; w.me.x += Math.sin(b) * 2.2 * k * dt; w.me.z += Math.cos(b) * 2.2 * k * dt; P.speed = 2.2 * k; } else P.speed = w.pace || 0;
      V.set(w.me.x, 0, w.me.z).applyMatrix4(M); st.pos.copy(V); Object.assign(P, { x: V.x, y: V.y, z: V.z });
      const pairs = []; for (const q of all) { V.set(q.lx, 0, q.lz).applyMatrix4(M); const a = q.lk; Object.assign(q, { x: V.x, y: V.y, z: V.z }); a.x = q.x; a.z = q.z; a._gy = V.y; a.yaw = yaw + q.turn; a.hdY = 0; a.sit = false; a.ab = 0; pairs.push(q, a); }
      room.step(dt, kind, pairs); help.step(dt, kind, make, o.came); if (each && each() === true) return true; await tick();
    }
    return false;
  };
  w.fell = async (lx = 0, lz = 1) => { const q = w.add(lx, lz); await w.run(.1); room.people.get(q).hp = 1; assert.equal(room.strike(q, 20, 0, 1), 'down'); return q; };
  return w;
}
const crewOf = w => w.help.crew?.list || [], bed = w => { let n = null; w.scene.traverse(o => { if (o.name === 'ambulance-stretcher') n = o; }); return n; };

const SHOP = () => ({ kind: 'shop', o: { x: 100, y: 5, z: -40 }, W: 9, D: 10, solid: [[-4.5, -5, 4.5, -3.2], [-3.4, -1, -2.2, .4], [2, -1.2, 3.2, .2], [1.8, 2, 3, 3]], door: [0, 4.2], call: { x: 100, y: 5, z: -30 } });
// 1. a shop: 119 is rung, the ambulance drives up, two come in by the door with the stretcher, and the patient leaves on it
{
  const w = world('shop', SHOP); w.add(3, -2); w.add(-3, 2); const q = await w.fell(.3, .6), r = w.room.people.get(q); let most = 0, in_ = 0, high = 0, wall = 0, walkIn = 0, path = [];
  assert.ok(await w.run(120, () => {
    const L = crewOf(w).filter(m => m.o.visible); most = Math.max(most, L.length); if (L.length && !in_) in_ = w.t.s; if (bed(w) && r.bed) { high = Math.max(high, r.bed().y - 5); path.push(w.local(r.bed()).z); }
    for (const m of L) { if (Math.abs(m.x) > 4.5 || m.z < -5 || m.z > 5 && Math.abs(m.x) > .8) wall++; if (m.x > -3.3 && m.x < -2.3 && m.z > -.9 && m.z < .3) wall++; } return r.away;
  }), 'taken away'); assert.equal(most, 2); assert.equal(wall, 0, 'nobody through a wall or the furniture'); assert.ok(high > .7, 'up on the stretcher ' + high); assert.ok(path.at(-1) > 3, 'out by the door ' + path.at(-1)); assert.ok(in_ > 8 && in_ < 40, 'comes after ' + in_);
  assert.equal(calls[0][0], 'ambulance'); assert.equal(bed(w), null, 'nothing is left behind'); assert.equal(crewOf(w).length, 0); await w.run(12); assert.deepEqual(calls[0][1].freed, { siren: true }); assert.equal(q.lk.ab, 1);
}
// 2. alone with the victim: nobody rings, they are found later. Leaving ends it and sends the vehicle home
{ const w = world('shop', SHOP); await w.fell(); assert.equal(await w.run(TIME.lone - 1, () => crewOf(w).some(m => m.o.visible)), false); assert.ok(await w.run(60, () => crewOf(w).some(m => m.o.visible))); w.room.end(); assert.equal(crewOf(w).length, 0); assert.equal(w.scene.children.length, 0); for (let i = 0; i < 200; i++) w.help.street(dt); assert.ok(!w.help.busy); }
// 3. the hall of a station with its gates, and a platform
{ const at = { x: 5, y: -5, z: 9, yaw: .7 }, gates = () => ({ kind: 'gates', at, half: 12, gate: 10, landing: 14, mouth: { x: 12, z: 4, side: 1 } }), S = siteOf(gates()), e = S.entry(); assert.ok(e.x < 12 && Math.abs(e.yaw + Math.PI / 2) < .01); assert.equal(S.rail([3, 4], [-4, 5]), null); assert.deepEqual(S.rail([3, 4], [1, 13]).map(p => p[0]), [3, 0, 0, 1]);
  for (const [info, z] of [[gates, 12.6], [() => ({ kind: 'platform', at, wide: 16, deep: 4, seats: [[-11, 0, -8, .8]] }), 2.4]]) { const w = world('station', info); w.add(2, z - .4, { platform: true }); w.me.z = z - .8; const q = await w.fell(0, z); q.platform = true; assert.ok(await w.run(150, () => w.room.people.get(q).away), 'station ' + z); } }
// 3b. a waiting hall of the main line (metro/rail-layout.js): round the seats, shops and columns to somebody lying anywhere, never through them
{ const { stations } = railNetwork({ lat: 37.5665, lon: 126.978, kx: 88000, kz: 111000 }), at = { x: 0, y: 0, z: 0, yaw: 0 };
  for (const name of HALLS) {
    const s = stations.find(s => s.name === name), { plan } = s.hub, half = plan.width / 2, L = railLayout(s, { half, mouths: plan.doors.map(x => ({ x })) }, plan.depth, 0), free = (x, z) => !L.solids.some(([a, b, c, d]) => x > a - .6 && x < c + .6 && z > b - .6 && z < d + .6);
    for (const [fx, fz] of [[-.6, .75], [.5, .5]]) {
      let x = half * fx, z = plan.depth * fz; for (let k = 0; !free(x, z) && k < 400; k++) { x = half * fx + Math.sin(k) * k * .02; z = plan.depth * fz + Math.cos(k) * k * .02; }
      const w = world('station', () => ({ kind: 'gates', at, half, gate: plan.depth, landing: plan.depth + 4, mouth: { x: plan.doors[0], z: 0, side: 0 }, benches: L.solids })); w.add(x + 1, z, { platform: true }); Object.assign(w.me, { x, z: z - .8 }); const q = await w.fell(x, z); let inside = 0;
      assert.ok(await w.run(200, () => { for (const m of crewOf(w)) if (m.o.visible && L.solids.some(([a, b, c, d]) => m.x > a + .1 && m.x < c - .1 && m.z > b + .1 && m.z < d - .1)) inside++; return w.room.people.get(q).away; }), name + ' ' + [x, z].map(v => v.toFixed(1))); assert.equal(inside, 0, name + ' through furniture ' + inside); w.room.end(); } } }
// 4. a train that moves: they get on at a stop, never through closed doors, look after the patient on the way and get off at a later one
{
  const cycle = 40, info = t => ({ kind: 'train', door: x => Math.round(x / 4.8) * 4.8, now: () => ({ at: { x: t.x || 0, y: 0, z: 0, yaw: Math.PI / 2 }, open: t.s % cycle < 9, turned: Math.floor(t.s / cycle) % 3 === 2 }) });
  const w = world('train', info, { move: t => { if (t.s % cycle > 10) t.x = (t.x || 0) + 15 * dt; } }); w.add(3, 0); const q = await w.fell(1.6, .1), r = w.room.people.get(q); let through = 0, seen = 0, far = 0, up = 0, apart = 9;
  const flipped = () => Math.floor(w.t.s / cycle) % 3 === 2; let was = [];
  assert.ok(await w.run(260, () => { const j = w.help.jobs[0]; if (j?.cloth?.visible && ++up > 90) apart = Math.min(apart, hy(j.a.x - j.m.x, j.a.z - j.m.z)); if (flipped()) return r.away; for (const m of crewOf(w)) if (m.o.visible) { seen++; const z = was[m.id]; if (z != null && (z < -1.5) !== (m.z < -1.5) && w.t.s % cycle > 9.2) through++; was[m.id] = m.z; if (m.z > -1.2) far = Math.max(far, Math.abs(m.x)); } return r.away; }), 'off the train'); assert.ok(seen > 30); assert.equal(through, 0); assert.ok(up > 90 && apart > 1.3, 'one carrier at each end ' + apart); assert.ok(far < 6);
}
// 5. a bus: the driver waits at a stop until they are done
{
  let held = 0; const t0 = { open: false }, m4 = new THREE.Matrix4(), info = t => ({ kind: 'bus', matrix: m4.compose(new THREE.Vector3(t.x || 0, .4, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), .5), new THREE.Vector3(1, 1, 1)), K: CITY, sill: FLOOR, open: () => t0.open, hold: () => { held++; } });
  const w = world('bus', info, { move: t => { t0.open = t.s > 20 && t.s < 23 || held > 0 && t.s > 20; if (!t0.open) t.x = (t.x || 0) + 8 * dt; } }); w.add(0, -2); w.me.z = 2.6; const q = await w.fell(0, 1.4), r = w.room.people.get(q);
  assert.ok(await w.run(150, () => r.away), 'off the bus'); assert.ok(held > 100); const n = held; await w.run(2); assert.equal(held, n, 'the bus may go on');
}
// 6. the police. Whoever stands still is held and led out by the door, and custody.js gets them outside
const sites = [['shop', SHOP, 0, 1], ['station', () => ({ kind: 'gates', at: { x: 5, y: -5, z: 9, yaw: .7 }, half: 12, gate: 10, landing: 14, mouth: { x: -12, z: 4, side: -1 } }), 0, 12]];
for (const [kind, info, x, z] of sites) {
  const w = world(kind, info); w.add(3, z - 1); Object.assign(w.me, { x, z }); await w.run(.2); assert.equal(crewOf(w).length, 0); w.stars.add(1); let seen = 0, cuffs = 0; assert.ok(!w.help.sees); await w.run(.1); assert.ok(w.help.sees, 'the stars do not fade meanwhile'); assert.ok(w.help.inside, 'nobody in the street reaches through the wall');
  assert.ok(await w.run(120, () => { seen = Math.max(seen, crewOf(w).filter(m => m.o.visible && m.cop).length); if (w.st.doing?.do === 'cuffed') cuffs++; return w.out; }), kind + ' led out'); assert.equal(seen, 2); assert.ok(cuffs > 30); assert.equal(w.health.hp, 100, 'not a blow for somebody who stands still');
  const e = siteOf(info()).entry(); assert.ok(hy(w.me.x - e.x, w.me.z - e.z) < 1.3, 'by the door'); w.room.end(); assert.ok(!w.help.inside); for (let i = 0; i < 60; i++) w.help.street(dt); assert.deepEqual(w.busts, [1]); assert.ok(w.stars.cleared); assert.equal(w.st.doing, null);
}
// led off a train they stand on the platform, which is another place: from there it goes on up to the street
{ const w = world('train', t => ({ kind: 'train', now: () => ({ at: { x: 0, y: 0, z: 0, yaw: 0 }, open: true, turned: false }), door: x => Math.max(-9.6, Math.min(9.6, Math.round(x / 4.8) * 4.8)) })); w.add(3, 0); w.st.metro = {}; Object.assign(w.me, { x: 1.2, z: 0 }); await w.run(.2); w.stars.add(1); assert.ok(await w.run(160, () => !!w.help.jobs[0]?.lead), 'cuffed aboard'); await w.run(1);
  let out = 0; const plat = () => ({ kind: 'platform', out: () => { out++; w.st.metro = null; } }); for (let i = 0; i < 60; i++) w.help.step(dt, 'station', plat); assert.equal(out, 1); w.help.end(); w.st.seat = null; for (let i = 0; i < 30; i++) w.help.street(dt); assert.deepEqual(w.busts, [1]); assert.ok(w.stars.cleared); }
// 7. who goes on fighting is beaten, but keeps the health a player always keeps inside, and is taken lying down
{ const w = world('shop', SHOP); w.add(3, 2); w.stars.level = 0; await w.run(.2); w.stars.add(2); let low = 100, down = 0; assert.ok(await w.run(160, () => { w.health.since = crewOf(w).some(m => m.o.visible) ? 0 : 99; low = Math.min(low, w.health.hp); if (w.st.doing?.do === 'pinned') down++; return w.out; })); assert.ok(low < 20 && low >= w.room.spare - .01, 'health ' + low); assert.ok(down > 20); }
// 8. an officer can be hit and falls, which counts; a medic too
{ const w = world('shop', SHOP); w.add(3, 2); await w.run(.2); w.stars.add(1); await w.run(100, () => w.help.strikables().length > 0); const o = w.help.strikables()[0], n = w.stars.level; assert.equal(o.kind, 'officer'); let r, k = 0; while ((r = o.hit(24, 0, 1)) === 'hit' && ++k < 20); assert.equal(r, 'down'); assert.ok(w.stars.level > n); await w.run(1); assert.ok(o.ref.down); }
// 9. a passenger beaten down on board stays there when the stations change, everybody else of that stop does not
{
  const box = () => ({ visible: true, position: new THREE.Vector3(), rotation: { y: 0 } }), train = box(), c = createCrowd(train, box(), 9, 0), order = ['a', 'b', 'c', 'd'].map(id => ({ id })), run = { id: 'r', order }, out = [], all = i => { c.update(13, 9, false, run, i); out.length = 0; c.collect(out, { x: 0, z: 0 }); return out; };
  const q = all(0).find(q => q.id.includes('a/in/')); q.held = true; for (const i of [1, 2, 3]) assert.equal(all(i).filter(p => p === q).length, 1, 'still there at stop ' + i);
  assert.ok(!all(3).some(p => p !== q && p.id.includes('a/in/'))); q.held = false; assert.ok(!all(0).includes(q)); }
// 10. the first star comes before this file is loaded: they came in without one, so the police come. Who came in with it and unseen is left alone
for (const [came, n] of [[0, 2], [1, 0]]) { const w = world('shop', SHOP, { came }); w.stars.level = 1; w.add(3, 2); await w.run(4); assert.equal(w.help.jobs.length, n ? 1 : 0); w.room.end(); w.help.end(); }
// 11. lines
{ const L = [[0, 0], [3, 0], [3, 4]]; assert.equal(long(L), 7); assert.deepEqual([along(L, 5).x, along(L, 5).z], [3, 2]); assert.equal(along(L, -1).x, -1); assert.equal(along(L, 8).z, 5); const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url))); for (const l of LINES) assert.ok(en[l], 'English for ' + l); }
console.log('room help ok: shop, station, train, bus, arrest'); process.exit(0);
