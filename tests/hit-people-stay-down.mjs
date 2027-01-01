// 차에 치인 거리의 사람들: 시속 22 km(STREET)부터는 구급차가 올 때까지 누워 있고, 살짝 치이면 일어나 걷는다.
// People hit by a car (npc/ambient-crowd.js, traffic-ext/road-effects.js): from STREET on they stay down until the ambulance has been.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';
import { GAIT } from '../public/npc/ambient-events.js';
import { casualties as CA, harmOf, STREET, FLOOR } from '../public/life/casualties.js';
import { roadEffects } from '../public/traffic-ext/road-effects.js';

assert.ok(STREET < FLOOR); assert.ok(harmOf(STREET, 40, STREET) >= 100 && harmOf(STREET - .2, 40, STREET) < 100 && harmOf(STREET - .5, 70, STREET) >= 100);

// ---- 이름 없는 행인 ----
const chain = pts => { const l = Math.hypot(pts[2] - pts[0], pts[3] - pts[1]); return { p: pts, u: [0, l], l, c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, x: (pts[0] + pts[2]) / 2, z: (pts[1] + pts[3]) / 2, n0: [], n1: [] }; };
const DT = 1 / 30;
function crowd(speed) {
  const sim = createAmbientSim(12, ambRand(7)), hits = new Map(); let aim = null;
  const env = { nets: [{ chs: [chain([0, 0, 60, 0])] }], px: 30, pz: 0, ok: () => true, density: () => .2, seen: () => true, ground: () => 0, car: {}, pairs: .9,
    pedestrianHit: p => aim != null && Math.hypot(p.x - sim.x[aim], p.z - sim.z[aim]) < .01 && !hits.has(aim) ? { vx: 0, vz: speed, vy: 3, spin: 3, harm: speed } : null,
    injure(i, fall, S) {
      hits.set(i, fall); const key = 'walker-' + S.seed[i]; if (CA.hurt(key, harmOf(fall.harm, 40, STREET)) > 0) return;
      fall.down = CA.collapse({ who: 'walker', key, pos: () => ({ x: S.x[i], y: S.y[i], z: S.z[i], yaw: S.yaw[i] }), onUp: () => { fall.down = fall.lost = null; }, onAway: () => { fall.down = fall.lost = null; S.board(i); } });
      fall.lost = () => { fall.down = null; CA.drop(key); };
    } };
  const run = sec => { for (let t = 0; t < sec; t += DT) { sim.frame(DT, env); CA.step(DT); } };
  run(4); aim = [...Array(12).keys()].find(i => sim.ch[i] && sim.fade[i] >= 1 && Math.abs(sim.x[i] - 30) < 12); assert.ok(aim >= 0); run(DT);
  assert.ok(sim.falls.has(aim), 'hit'); env.car = null; return { sim, env, run, i: aim, seed: sim.seed[aim] };
}
{ // 시속 14 km: 넘어졌다가 일어나 걸어간다
  const w = crowd(4); w.run(2); assert.equal(w.sim.gait[w.i], GAIT.LIE); assert.equal(CA.list.length, 0); w.run(5);
  assert.ok(!w.sim.falls.has(w.i)); const x = w.sim.x[w.i]; w.run(5); assert.equal(w.sim.seed[w.i], w.seed); assert.ok(Math.abs(w.sim.x[w.i] - x) > .5, 'walks on'); assert.ok(w.sim.gait[w.i] >= 0);
}
{ // 시속 29 km: 누워 있고, 들것에 실려 가면 거리에서 사라진다
  const w = crowd(8), e = CA.list[0]; assert.equal(e?.who, 'walker'); w.run(120); assert.equal(CA.list[0], e); assert.equal(e.state, 'down'); assert.equal(w.sim.gait[w.i], GAIT.LIE); assert.equal(w.sim.seed[w.i], w.seed);
  assert.equal(e.x, w.sim.x[w.i]); assert.ok(Math.hypot(e.x - 30, e.z) < 60 && w.sim.mate[w.i] < 0);
  assert.ok(CA.claim(e.id, 'a') && CA.treat(e.id, 'a') && CA.place(e.id, 'a', { x: 5, y: .8, z: 6, yaw: 1 })); w.run(.2);
  assert.ok(Math.abs(w.sim.x[w.i] - 5) < 1e-5 && Math.abs(w.sim.y[w.i] - .8) < 1e-5 && w.sim.falls.get(w.i).bed, 'on the stretcher');
  CA.finish(e.id, 'a', { away: true }); assert.equal(w.sim.ch[w.i], null); assert.ok(!w.sim.falls.size); assert.equal(CA.list.length, 0);
}
{ // 치료받고 일어나면 다시 걷고, 플레이어가 멀리 가 버리면 목록에서도 빠진다
  const w = crowd(8), e = CA.list[0]; CA.claim(e.id, 'a'); CA.treat(e.id, 'a'); CA.finish(e.id, 'a'); w.run(8); assert.ok(!w.sim.falls.size && w.sim.ch[w.i]);
  const f = crowd(8), g = CA.list[0]; f.env.px = 5000; f.run(.2); assert.equal(g.state, 'gone'); assert.equal(CA.list.length, 0);
}

// ---- 자전거 탄 사람 ----
function rider(speed) {
  const scene = new THREE.Scene(), o = new THREE.Group(), log = []; o.visible = true;
  const n = { o, pose: Object.assign(() => log.push('pose'), { release: () => log.push('release') }), d: { away: 'sit', step() {}, still() {}, acts: { start: name => { log.push(name); return { g: { name } }; } } } };
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1); mesh.geometry.setAttribute('aTurn', new THREE.InstancedBufferAttribute(new Float32Array(2), 2));
  const r = { on: true, person: n }; mesh.cyclists = [r];
  const fx = roadEffects({ THREE, scene }, () => 0, () => false), run = s => { for (let t = 0; t < s; t += 1 / 60) { r.down -= 1 / 60; fx.update(1 / 60); CA.step(1 / 60); } };
  fx.bicycle({ mesh, slot: 0, x: 0, y: .1, z: 0, yaw: 0 }, { vx: 0, vz: speed, vy: 3, spin: 3 }, { vx: 0, vz: 4 }, speed); return { fx, run, r, n, scene, log };
}
{
  const a = rider(4); assert.equal(CA.list.length, 0); a.run(6); assert.ok(!a.n.thrown);
  const b = rider(9), e = CA.list[0]; assert.equal(e?.who, 'driver'); b.run(90); assert.ok(b.n.thrown && b.n.o.visible && b.r.down > 0, 'rider and saddle wait'); assert.ok(b.log.includes('knocked_down')); assert.ok(Math.abs(b.n.o.rotation.x) < 1e-9);
  assert.ok(b.scene.getObjectByName('road-impact-debris'), 'the bicycle lies there too'); CA.claim(e.id, 'a'); CA.finish(e.id, 'a', { away: true }); b.run(.1); assert.ok(!b.n.thrown && !b.n.o.visible && b.r.down <= 2 && b.n.d.away === 'sit'); assert.deepEqual(b.log.slice(-2), ['release', 'pose']);
  const c = rider(9); c.fx.dispose(); assert.equal(CA.list.length, 0);
}
console.log('hit people stay down ok');
