// 예비군 훈련장 접수장(public/visit/reserve): 세 곳을 차례로 갈 수 있는지, 사람들의 자리, 옷, 그리는 양.
// Reserve training centre, check-in hall: the way round the three stops, where people stand, their clothes, what it costs to draw.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { STOPS } from '../public/visit/reserve/reception.js';
import { HALL, buildReception } from '../public/visit/reserve/hall-build.js';
import { reservist, staff, putOn, takeOff, PLAYER } from '../public/visit/reserve/uniform.js';
import { findPath } from '../public/traffic-ext/emergency-crew.js';
import { inside } from '../public/life/stay-room.js';
import * as look from '../public/avatar/look.js';

const pen = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : t[k] ?? (() => {}), set: (t, k, v) => (t[k] = v, true) });
const page = { createElement: () => ({ getContext: () => pen }) };
const R = buildReception(THREE, { title: '훈련장', D: page }); let triangles = 0; R.group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; });
assert.ok(triangles < 30000, `${triangles} triangles`); assert.ok(R.group.children.length <= 8, `${R.group.children.length} draws`);
const wall = (x, z) => Math.abs(x) > HALL.W / 2 - .28 || Math.abs(z) > HALL.D / 2 - .28 || inside(R.solid, x, z, .28);
const reach = (from, to) => { const p = findPath(from, to, wall, { cell: .2, margin: 4, limit: 20000 })?.at(-1); return p && Math.hypot(p[0] - to[0], p[1] - to[1]) < .5; };
let at = [HALL.door[0], HALL.door[1] - .3]; assert.deepEqual(STOPS.map(s => s.id), ['id', 'watch', 'kiosk']);
for (const s of STOPS) { const to = s.at.slice(0, 2); assert.ok(!wall(...to), `${s.id}: 서는 자리가 막혔다`); assert.ok(reach(at, to), `${s.id}까지 길이 없다`); at = to; }
assert.ok(reach(at, HALL.door), '단말기에서 문까지');
for (const d of HALL.desks) assert.ok(inside(R.solid, d.x, d.z, 0), '창구는 막혀 있다');
// 계급장이나 표지 없이, 조교는 붉은 모자
for (const id of ['a', 'b', 'c', 'd']) {
  const a = reservist(look, id), b = staff(look, id); for (const q of [a, b]) { assert.equal(q.opts.gear.outfit.pattern['jacket-field'], 'camo'); assert.ok(!q.opts.gear.chest); assert.ok(q.opts.age >= 21 && q.opts.age < 40); }
  assert.match(b.opts.gear.outfit.props[0], /^cap #7a1f22/);
}
{ const st = {}; assert.ok(putOn(st)); assert.equal(st.costume, PLAYER); takeOff(st); assert.equal(st.costume, null); const own = { id: 'hanbok' }; st.costume = own; assert.equal(putOn(st), false); takeOff(st); assert.equal(st.costume, own, '빌려 입은 다른 옷은 그대로'); }
R.dispose(); console.log(`reserve reception ok: ${triangles} triangles`);
