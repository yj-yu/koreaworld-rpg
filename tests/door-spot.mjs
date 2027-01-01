// 타고 내리고 빼앗는 자리(public/carjack/door-spot.js): 거리의 모든 차종에서 사람이 실제 운전석 문 앞에 서고, 버스는 오른쪽 앞문으로 드나든다.
// Where people get in, get out and pull a driver out: at the real driver's door of every street model, and at the front door of every bus.
// Run: node tests/door-spot.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { loadTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { CABS, along, busGate, climb, createGate, places, streetDoor } from '../public/carjack/door-spot.js';
import { CABIN } from '../public/carjack/occupants.js';
import { FORMS } from '../public/traffic-ext/bus-forms.js';
import { COACH_GATE, GATES, mine, setForm } from '../public/traffic-ext/bus-doors.js';

globalThis.fetch = async f => new Response(fs.readFileSync(String(f).replace(/^\/?/, 'public/')));
await loadTrafficPack('models/traffic-pack.fmb');
const DOORS = JSON.parse(fs.readFileSync('public/data/traffic-parts.json')).doors, specs = WORLD_STATIC.fleetSpecs;
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} / ${b}`);

// ---- 여닫이문: 문짝은 실제 삼각형에서 잰다 ----
let n = 0;
for (const [key, info] of Object.entries(DOORS)) {
  const [model, fin] = key.split(':'), geo = parkedGeometry(model, /^\d+$/.test(fin) ? +fin : fin); assert.ok(geo?.attributes.position, key);
  geo.computeBoundingBox(); const B = geo.boundingBox, hl = B.max.z, hw = B.max.x, d = streetDoor(geo, info), seat = (CABS[key] || CABIN[model])?.seats?.[0];
  assert.ok(d.hinge > d.rear && d.hinge - d.rear > .6 && d.hinge - d.rear < 1.6, `${key} 문 폭 ${d.hinge - d.rear}`);
  const p = places({ door: d, hl, hw, seat }), inside = z => z > d.rear && z < d.hinge;
  assert.equal(p.side, 1); assert.ok(inside(p.sill[0]) && inside(p.reach[0]), `${key} 문턱이 열린 문 안에 있다`);
  assert.ok(p.stance[0] < d.rear && p.stance[0] > d.rear - .5, `${key} 열리는 문짝에 부딪히지 않게 바로 뒤에 선다`);
  assert.ok(p.stance[1] > hw + .3 && p.stance[1] < hw + .9 && p.drop[1] > hw + .5, `${key} 차체 바깥, 손이 닿는 거리`);
  near(p.out[0], (d.hinge + d.rear) / 2, .6, `${key} 문 앞으로 내린다`);
  if (seat) { near(p.seat[0], (d.hinge + d.rear) / 2, .75, `${key} 좌석은 문 옆`); assert.ok(p.seat[1] > .2 && p.seat[1] < hw, `${key} 왼쪽 좌석`); }
  if (/^truck_1t:(tow|dump|container|mixer|crane)$/.test(key)) assert.ok(CABS[key], `${key} 제 좌석표`);
  n++;
}
assert.ok(n >= 20);

// ---- 버스: 오른쪽 앞문, 기사는 왼쪽 앞자리 ----
const city = busGate({ kind: 'blueBus', isBus: true, len: 10.995 }), coach = busGate({ kind: 'coach', hw: true, len: 11.88 }), own = busGate(null);
for (const [name, g, hl, len] of [['city', city, 5.5, 11], ['coach', coach, 6, 12], ['own', own, 5.5, 11], ...Object.values(FORMS).map(F => { const ag = { kind: 'blueBus', isBus: true, len: F.len }; setForm(ag, F); const g = busGate(ag); assert.ok(g.cab, F.name + ' 제 좌석표'); return [F.name, g, F.len / 2, F.len]; })]) {
  const p = places({ gate: g, hl, hw: 1.25, seat: g.cab ? CABS[g.cab].seats[0] : null });
  assert.equal(p.side, -1, name); assert.ok(g.z > len * .25, `${name} 앞문은 앞쪽에 있다`);
  for (const k of ['stance', 'sill', 'reach', 'out']) near(p[k][0], g.z, g.w / 2, `${name} ${k}`);
  assert.ok(p.stance[1] < -1.25 && p.sill[1] > -1.25 && p.sill[1] < 0 && p.seat[1] > .3, name);
}
near(city.z, (GATES[0][0] + GATES[0][1]) / 2, .02, '시내버스 앞문'); near(coach.z, (COACH_GATE[0] + COACH_GATE[1]) / 2, .02, '고속버스 앞문');
assert.ok(city.fold && !coach.fold && coach.plug, '시내버스는 접이문, 고속버스는 밀어 여는 문');
for (const k of ['metro', 'double', 'village']) assert.ok(FORMS[k] && CABS[k], k);

// ---- 길과 발판 ----
assert.deepEqual(along([{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }], .75), { x: 2, z: 1 }); assert.deepEqual(along([{ x: 1, z: 1 }], .5), { x: 1, z: 1 });
assert.equal(climb(1), 0); assert.equal(climb(-.5), 1); assert.ok(climb(0) > 0 && climb(0) < 1);

// ---- 문을 그리는 쪽: 고속버스는 유리문 한 장, 시내버스는 거리 버스의 접이문 ----
const root = new THREE.Group(), gate = createGate(THREE);
gate.set(coach, .6, { root }); const o = root.getObjectByName('carjack-gate'); assert.ok(o, '문간이 보인다');
const hole = o.children[0].position; near(hole.z, coach.z, .01, '문간은 앞문 자리'); assert.ok(hole.x < -1.2, '모델 좌표의 오른쪽');
gate.set(coach, 0, { root }); assert.ok(!root.getObjectByName('carjack-gate'), '닫으면 치운다');
const skin = new THREE.Mesh(); gate.set(city, 1, { root, skin, fine: true }); assert.ok(mine.at === skin && mine.open === 1); gate.shut(); assert.equal(mine.at, null);
console.log(`[PASS] door spots: ${n} street doors, city bus, coach and own bus`);
