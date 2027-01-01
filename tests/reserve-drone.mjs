// 드론 체험(public/visit/reserve/drone*.js): 조종과 문 통과, 착륙, 드론의 길과 레이저 판정, 점수, 그리는 양.
// The drone part: flying, gates and landing, the ways of the target drones, the laser, points and what it costs to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as C from '../public/visit/reserve/drone-core.js';
import { buildCourse } from '../public/visit/reserve/drone.js';

const none = { up: 0, turn: 0, ahead: 0, side: 0 }, c = x => Math.max(-1, Math.min(1, x));
{ const s = C.createFlight(); for (let i = 0; i < 100; i++) C.fly(s, { ...none, ahead: 1 }, .05); assert.equal(s.a, C.PAD[0], 'on the ground it stays'); for (let i = 0; i < 2200 && !s.over; i++) C.fly(s, none, .05); assert.ok(s.over && C.flightScore(s) === 0, 'time runs out'); }
function pilot(turned) { // a careful pilot goes through the gates, whichever way the drone looks
  const s = C.createFlight(); let n = 0; s.yaw = turned; while (!s.over && n++ < 9000) { const g = C.GATES[s.gate], t = C.turns[s.gate], k = g && Math.hypot(s.a - g[0], s.r - g[1]) < 2 ? 1.2 : -1.2, to = g ? [g[0] + Math.cos(t) * k, g[1] + Math.sin(t) * k, g[2]] : [...C.PAD, Math.hypot(s.a - C.PAD[0], s.r - C.PAD[1]) < .5 ? -1 : 2.5], a = to[0] - s.a, r = to[1] - s.r, m = Math.cos(s.yaw), q = Math.sin(s.yaw); C.fly(s, { up: c(to[2] - s.y), turn: 0, ahead: c((a * m + r * q) * .5), side: c((r * m - a * q) * .5) }, 1 / 60); } return s; }
for (const y of [0, .8, -2.5]) { const s = pilot(y); assert.equal(s.gate, 3, `turned ${y}`); assert.ok(s.landed < 1.1 && C.flightScore(s) >= 95, `${s.landed} m from the middle`); }
for (let seed = 0; seed < 80; seed++) {
  const w = C.createWatch(seed); let most = 0, n = 0, wait = 0; while (!w.over && n++ < 4000) { w.step(.05); const on = w.list.filter(q => q.state === 'on' || q.state === 'hit'); most = Math.max(most, on.length); for (const q of on) if (q.state === 'on') assert.ok(q.y > 10 && Math.abs(Math.atan2(q.r, q.a)) < 1.2 && Math.atan2(q.y, Math.hypot(q.a, q.r)) < .98, `drone out of sight: ${q.a} ${q.r} ${q.y}`);
    if (seed % 2 && (wait -= .05) < 0) { const q = on.find(q => q.state === 'on'); if (q) { const v = [q.a, q.r, q.y - 1.55], l = Math.hypot(...v); assert.equal(w.shoot([0, 0, 1.55], v.map(x => x / l)), q); wait = 1; } } }
  assert.ok(w.over && w.t < 90 && most <= 4, `${w.t} s, ${most} at a time`); assert.equal(w.down, seed % 2 ? C.TARGETS : 0); if (seed % 2) assert.ok(C.judge(pilot(0), w).score > 95);
}
{ const w = C.createWatch(1); w.step(.05); for (let i = 0; i < C.ROUNDS; i++) assert.equal(w.shoot([0, 0, 1.5], [0, 0, 1]), false); assert.equal(w.shoot([0, 0, 1.5], [0, 0, 1]), null); w.step(.05); assert.ok(w.over, 'no rounds left'); }
const K = buildCourse(THREE, (a, r, y = 0) => ({ x: r, y, z: a }), 0); let n = 0; K.group.traverse(o => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); assert.ok(n < 8000 && K.group.children.length === 3, `${n} triangles`);
K.drone(0, { x: 0, y: 5, z: 9, yaw: 0, spin: true }); K.drone(1, { x: 0, y: 5, z: 9, yaw: 0, hit: true }); K.next(1); K.step(.1); K.dispose(); { // the start spot of the site: level, inside the fence, nothing solid within 6 m of the way and 28 m ahead
  const { PLAN, walls } = await import('../public/visit/reserve/grounds/plan.js'), d = PLAN.doors.drone, T = PLAN.town, fx = Math.sin(d.yaw), fz = Math.cos(d.yaw), boxes = walls(PLAN).filter(w => w.low < T.level + 8);
  for (let a = 0; a <= 28; a += .5) for (let r = -6; r <= 6; r += .5) {
    const x = d.x + fx * a - fz * r, z = d.z + fz * a + fx * r; assert(x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1, 'drone course leaves the level yard');
    for (const w of boxes) { const xs = w.pts.filter((_, i) => i % 2 === 0), zs = w.pts.filter((_, i) => i % 2); assert(x < Math.min(...xs) || x > Math.max(...xs) || z < Math.min(...zs) || z > Math.max(...zs), `${w.what} in the drone course`); }
  }
}
console.log(`reserve drone ok: gates, landing, ten targets, points, ${Math.round(n)} triangles`);
