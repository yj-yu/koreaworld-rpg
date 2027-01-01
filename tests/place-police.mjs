// Who answers where (public/npc/place-police.js), and how they come: guards first, railway police at the next stop, officers on the platform (room-help.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createRoom } from '../public/npc/room-reacts.js';
import { createHelp, TIME } from '../public/npc/room-help.js';
import { answers, byRail, UNITS, GUARDS, LINES, HANDOVER, WEAR } from '../public/npc/place-police.js';
import { siteOf } from '../public/npc/room-sites.js';
import { casualties as CA } from '../public/life/casualties.js';
import { lookFrom } from '../public/people/wardrobe.js';
import * as look from '../public/avatar/look.js';

// 1. the agencies
const of = w => { const a = answers(w); return [a.unit.key, a.guard?.key || '']; };
assert.deepEqual(of({ type: 'rail', line: 'K1', station: '부산' }), ['rail', '']);
for (const [line, station, rail] of [['1', '종로3가', 0], ['1', '서울역', 0], ['1', '수원', 1], ['1', '신도림', 1], ['2', '강남', 0], ['3', '대화', 1], ['3', '교대', 0], ['4', '금정', 1], ['4', '사당', 0], ['경의중앙', '홍대입구', 1], ['수인분당', '판교', 1], ['신분당', '판교', 0], ['9', '당산', 0]]) assert.equal(byRail(line, station), !!rail, line + ' ' + station);
for (const [code, key] of [['ICN', 'incheon'], ['GMP', 'airport'], ['CJU', 'airport'], ['PUS', 'airport'], ['KWJ', 'street']]) assert.deepEqual(of({ type: 'airport', code }), [key, 'airport']);
assert.deepEqual(of({ type: 'store' }), ['street', 'store']); assert.deepEqual(of({ type: 'hospital' }), ['street', 'hospital']); assert.deepEqual(of(null), ['street', '']);
assert.equal(answers({ type: 'metro', line: '2', station: '강남', moving: true }).guard, null, 'nobody of the operator appears aboard a moving train');
const names = JSON.parse(readFileSync('public/data/subway-stations.json')).stations.filter(s => s.lines.includes('2')).map(s => s.name), some = names.filter(n => answers({ type: 'metro', line: '2', station: n }).guard).length;
assert.ok(some > names.length * .2 && some < names.length * .6, 'a 보안관 at some stations ' + some + '/' + names.length);
// 2. the clothes exist in the wardrobe and tell them apart
{ const seen = new Set(); for (const k of ['officer', ...Object.values(GUARDS).map(g => g.wear), 'rail']) { const d = WEAR[k](look, 'who-1'), l = lookFrom(d.profile, d.opts); assert.ok(l.wear.length >= 2 && l.props.length, k); seen.add(l.wear.map(w => w.name + w.tint).join()); } assert.equal(seen.size, 6); }
const en = JSON.parse(readFileSync('public/i18n/en.json')); for (const l of LINES) assert.ok(en[l], 'English for ' + l);

// 3. in a place
const dt = 1 / 30, tick = () => new Promise(ok => setImmediate(ok));
function world(kind, infos) {
  const keys = new Set(), toasts = [], stars = { level: 0, add(n) { stars.level += n; }, clear() { stars.level = 0; } }, busts = []; CA.setHp('player', 100);
  const st = { pos: new THREE.Vector3(), yaw: 0, camYaw: 0, mode: 'walk', onGround: true, seat: {} }, P = { x: 0, y: 0, z: 0, free: true, speed: 0 }, scene = new THREE.Scene(), calls = [];
  const G = globalThis.__game = { THREE, st, keys, toast: m => toasts.push(m), cj: { bust: lv => busts.push(lv) }, traffic: { wanted: stars, dispatch: { call(c) { calls.push(c.kind); const run = { ag: { motion: [0, 0, 0, 0, c.x + 6, 0, c.z] }, release() {} }; setTimeout(() => c.onStop(run), 0); return run; } } },
    avatar: { makeDouble: async () => ({ obj: new THREE.Group(), step() {}, dispose() {}, acts: { start: name => ({ g: { name } }), stop() {} } }) } };
  globalThis.__koopFight = { since: 99, hurt(h) { CA.hurt('player', h); } };
  const room = createRoom({ me: () => P, hp: () => CA.hp('player') }), M = new THREE.Matrix4(), V = new THREE.Vector3(), help = room.help = createHelp({ room, st, P: () => P, G: () => G });
  const w = { room, help, st, P, stars, busts, toasts, scene, calls, kind, t: 0, me: { x: 0, y: 0, z: 0 } };
  const make = () => ({ scene, ...infos[w.kind](w), out: () => { w.out = true; st.seat = null; } });
  w.crew = () => (help.crew?.list || []).filter(m => m.o.visible);
  w.run = async (s, each) => { for (let u = 0; u < s; u += dt) { w.t += dt; siteOf(make()).frame(M.elements); const yaw = Math.atan2(M.elements[8], M.elements[10]);
    if (keys.has('KeyW')) { const a = st.camYaw + Math.PI, k = room.ease(Math.sin(a), Math.cos(a)); w.me.x += Math.sin(a - yaw) * 2.2 * k * dt; w.me.z += Math.cos(a - yaw) * 2.2 * k * dt; }
    st.pos.copy(V.set(w.me.x, w.me.y, w.me.z).applyMatrix4(M)); Object.assign(P, { x: V.x, y: V.y, z: V.z }); room.step(dt, w.kind, []); help.step(dt, w.kind, make); if (each && each() === true) return true; await tick(); } return false; };
  return w;
}
const HALL = where => ({ kind: 'terminal', where, at: { x: 50, y: 3, z: 9, yaw: .6 }, hit: (x, z) => Math.abs(x) > 40 || Math.abs(z) > 20, level: (x, z, y) => [0, 8].find(h => Math.abs(h - y) < .6) ?? null, me: () => ({ y: world.now.me.y, look: [0, 1] }) });
const start = (kind, infos) => world.now = world(kind, infos);
// an airport: guards take hold first, without cuffs, and wait. The airport police take over, no patrol car is called
{ const w = start('airport', { airport: () => HALL({ type: 'airport', code: 'GMP' }) }); await w.run(.2); w.stars.add(1); let first = 0, early = 0, cuffs = 0;
  assert.ok(await w.run(120, () => { const L = w.crew(), cop = L.some(m => m.cop); if (L.length && !first) { first = w.t; assert.ok(L.every(m => m.guard && !m.cop)); } if (!cop && w.st.doing?.do?.startsWith('cuffed')) early++; if (!cop && w.help.jobs[0]?.SU?.secured) cuffs++; assert.ok(cop || !w.help.jobs[0]?.lead); return w.out; }), 'led out');
  assert.ok(first > GUARDS.airport.after - 1 && first < GUARDS.airport.after + 4, 'guards after ' + first); assert.equal(early, 0); assert.ok(cuffs > 60, 'held until the police are there ' + cuffs); assert.deepEqual(w.calls, []); assert.equal(CA.hp('player'), 100);
  w.room.end(); for (let i = 0; i < 60; i++) w.help.street(dt); assert.deepEqual(w.busts, [1]); assert.ok(!w.toasts.includes(HANDOVER)); }
// up the stairs: they come after the player. Out of the building: the ordinary police go on
{ const w = start('airport', { airport: () => HALL({ type: 'airport', code: 'ICN' }) }); await w.run(.2); w.stars.add(1); await w.run(60, () => w.crew().length > 0); w.me.y = 8; w.me.x = 5; assert.ok(await w.run(20, () => w.crew().some(m => m.y > 7)), 'on the upper floor'); w.room.end(); for (let i = 0; i < 20; i++) w.help.street(dt); assert.ok(w.toasts.includes(HANDOVER)); assert.equal(w.crew().length, 0); assert.equal(w.stars.level, 1); }
// round a wide pillar: whoever comes finds the way
{ const w = start('airport', { airport: () => { const h = HALL({ type: 'airport', code: 'ICN' }); return { ...h, hit: (x, z) => h.hit(x, z) || Math.abs(x - 5) < 2 && z > -20 && z < 0 }; } }); await w.run(.2); w.stars.add(1); await w.run(20, () => w.crew().length > 1); w.me.x = 10; w.me.z = -13;
  assert.ok(await w.run(20, () => { for (const m of w.crew()) assert.ok(!(Math.abs(m.x - 5) < 1.8 && m.z < -.2), 'not through the pillar'); return w.crew().filter(m => Math.hypot(m.x - 10, m.z + 13) < 3.2).length > 1; }), 'round the pillar ' + w.crew().map(m => [m.x | 0, m.z | 0])); w.room.end(); for (let i = 0; i < 20; i++) w.help.street(dt); }
// a department store: its guards, then a patrol car
{ const w = start('shop', { shop: () => ({ kind: 'shop', where: { type: 'store' }, o: { x: 0, y: 0, z: 0 }, W: 12, D: 12, solid: [], door: [0, 5.5], call: { x: 0, y: 0, z: 9 } }) }); await w.run(.2); w.stars.add(1); assert.ok(await w.run(120, () => w.out)); assert.deepEqual(w.calls, ['police']); }
// a train: nobody aboard between stations, whatever happens. They get on where it stops next
const cycle = 60, train = where => w => ({ kind: 'train', where, door: x => Math.max(-9.6, Math.min(9.6, Math.round(x / 4.8) * 4.8)), now: () => ({ at: { x: Math.floor(w.t / cycle) * 900, y: 0, z: 0, yaw: 0 }, open: w.t % cycle < 9, turned: false }) });
{ const w = start('train', { train: train({ type: 'rail', line: 'K1', station: '대전', moving: true }) }); w.st.metro = {}; await w.run(12); w.stars.add(1); let seen = 0; assert.ok(await w.run(200, () => { const L = w.crew(); if (L.length && !seen) { seen = w.t; assert.ok(w.t % cycle < 9.5, 'only at a stop ' + w.t % cycle); assert.equal(w.help.jobs[0].unit, UNITS.rail); } return w.help.jobs[0]?.lead; }), 'cuffed'); assert.ok(seen > cycle && seen < cycle + 9.5, 'the very next stop ' + seen); assert.ok(w.toasts.some(t => t.includes('철도경찰'))); w.room.end(); }
// off the train at that stop: the same officers are on the platform at once
{ const plat = () => ({ kind: 'platform', where: { type: 'rail', line: 'K1', station: '대전' }, at: { x: 900, y: 0, z: -6, yaw: 0 }, wide: 16, deep: 4.4 }), w = start('train', { train: train({ type: 'rail', line: 'K1', station: '대전', moving: true }), station: plat }); w.st.metro = {}; await w.run(12); w.stars.add(1); w.me.x = 9; assert.ok(await w.run(200, () => w.crew().length > 0));
  w.kind = 'station'; Object.assign(w.me, { x: 6, z: 3.8 }); assert.ok(await w.run(TIME.seen + 2, () => w.crew().length > 0), 'waiting there'); assert.ok(w.crew()[0].x > 7, 'where they stood ' + w.crew()[0].x); w.room.end(); }
// down from the hall to the platform: they follow
{ const at = { x: 0, y: 0, z: 0, yaw: 0 }, w = start('station', { station: w => w.low ? { kind: 'platform', where: { type: 'metro', line: '2', station: '강남' }, at, wide: 16, deep: 4.4 } : { kind: 'gates', where: { type: 'metro', line: '2', station: '강남' }, at, half: 12, gate: 10, landing: 14, mouth: { x: 12, z: 4, side: 1 } } }); w.me.z = 5; w.me.x = -9; await w.run(.2); w.stars.add(1); assert.ok(await w.run(80, () => w.crew().some(m => m.cop))); w.low = true; w.me.z = 3; await w.run(1); assert.equal(w.help.site?.kind, 'platform'); assert.ok(await w.run(20, () => w.crew().some(m => m.cop)), 'down the stairs too'); w.room.end(); }
console.log('place police ok'); process.exit(0);
