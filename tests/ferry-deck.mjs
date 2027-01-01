// 카페리에 차를 싣고 갑판을 다니는 일(public/traffic-ext/ferries.js, moving-solids.js SHAPES.carFerry):
// 1) 부두 경사로와 내린 램프로 갑판까지 턱 없이 이어지고, 항해 중에는 선 램프가 끝을 막는다
// 2) 세워 둔 플레이어 차가 바다를 건너는 동안 갑판의 같은 자리에 있고, 다른 차는 그 자리를 피해 선다
// 3) 사람이 차량 갑판에서 계단으로 객실, 위층 갑판까지 걸어가고 난간과 벽에 막힌다
// 4) 길이 막히면 배가 기다리고, 비워 둔 차는 선원이 옮긴다. 두고 떠난 차는 부두에 남는다
// 5) 운항 시간이 끝나도 바다 위의 배는 부두까지 간다
// Run: node tests/ferry-deck.mjs
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import * as F from '../public/traffic-ext/ferries.js';

const V3 = THREE.Vector3, coll = new ChunkCollider(), said = [], GY = 2.2, KM = 1e6;
const st = { mode: 'drive', yaw: 0, camYaw: 0, pos: new V3(), car: { pos: new V3(KM, 0, KM), yaw: 0, pitch: 0, roll: 0, speed: 0 } };
let R = null;
// 부두는 땅(GY), 배가 다니는 곳은 물(0): 배 가운데에서 24 m 넘게 떨어진 부두 쪽만 땅
const quay = (x, z) => ['a', 'b'].some(e => { if (!R) return true; const E = R[e], dx = E.land[0] - E.c[0], dz = E.land[1] - E.c[1], L = Math.hypot(dx, dz); return ((x - E.c[0]) * dx + (z - E.c[1]) * dz) / L > 26 && Math.hypot(x - E.c[0], z - E.c[1]) < 200; });
const G = globalThis.__game = { hour: 13, weekday: 2, st, toast: m => said.push(m), fleet: { currentSpec: { length: 4.7, width: 1.85 }, pose() {} }, streamer: { collider: coll, hasTerrainAt: () => true }, heightAt: (x, z) => (quay(x, z) ? GY : 0), coverAt: () => 3 };
const scene = new THREE.Scene(), fe = F.createFerries({ THREE, scene, assetUrl: p => p });
for (let k = 0; k < 60 && !fe.routes.length; k++) await new Promise(r => setTimeout(r, 20));
R = fe.routes[0]; const S = coll.solids ||= (await import('../public/traffic-ext/moving-solids.js')).solidsOf(coll), T = R.T.T, cycle = 2 * (F.DWELL + T);
const P = st.pos; P.set(R.a.land[0], GY, R.a.land[1]);
const go = (s, dt = .1) => { for (let i = Math.round(s / dt); i-- > 0;) fe.update(dt, st.mode === 'walk' ? P : st.car.pos.x < KM ? st.car.pos : P); };
go(.1); const B = () => S.list.find(b => b.cars && b.on), body = B(); assert.ok(body, 'the hull is solid');
const local = p => { const dx = p.x - body.x, dz = p.z - body.z; return [dx * body.fz - dz * body.fx, p.y - body.y, dx * body.fx + dz * body.fz]; };
const put = (p, s, up, a) => { S.place(body, [s, up, a], p); return p; };
// 정박한 뒤 s초로 시각을 옮긴다(배가 멀리 뛰면 아무도 싣지 않는다)
const dock = s => { const q = fe.state(0), now = q.at === 'a' ? F.DWELL - q.left : q.at === 'b' ? F.DWELL + T + F.DWELL - q.left : null; assert.notEqual(now, null); R.off += s - now; go(.1); assert.equal(fe.state(0).at, 'a'); };
{ let n = 0; while (fe.state(0).at !== 'a' && n++ < 400) { R.off += 5; go(.1); } }

// 1) 경사로, 램프, 갑판
dock(60);
{
  let last = null, steep = 0;
  for (let a = 36; a > 10; a -= .25) { const q = put({}, -1.85, 0, a), y = coll.surfaceAt(q.x, q.z, 3, 1); if (last != null) { steep = Math.max(steep, Math.abs(y - last)); } last = y; }
  assert.ok(steep < .12, `step of ${steep.toFixed(2)} m on the way aboard`); assert.ok(Math.abs(last - body.y - F.DECK_Y) < .02, 'the deck');
  const q = put({}, -1.85, F.DECK_Y, -19.5); assert.ok(coll.push(q, .35, q.y + .5), 'the seaward ramp stands up and closes the deck');
}
// 2) 배를 타고 건넌다
dock(100); put(st.car.pos, -3.1, F.DECK_Y, -8.4); st.car.yaw = Math.atan2(body.fx, body.fz); go(.5);
assert.ok(said.some(m => m.includes('차를 실었')), 'told that the vehicle is aboard');
const seat = local(st.car.pos), yaw0 = st.car.yaw - Math.atan2(body.fx, body.fz);
let clash = 0, most = 0, sailed = 0;
for (let n = 0; n < 9000 && !(sailed && fe.state(0).at === 'b'); n++) {
  go(.1); if (!fe.state(0).at) sailed++;
  const mine = local(st.car.pos); most = Math.max(most, fe.stats.aboard[0]);
  for (const p of body.cars.parts) { const c = [0, 1].map(k => p.pts.reduce((v, q) => v + q[k], 0) / 4); if (Math.abs(c[0] - mine[0]) < 1.7 && Math.abs(c[1] - mine[2]) < 4.4) clash++; }
}
assert.equal(fe.state(0).at, 'b'); assert.equal(clash, 0, 'no street car in the place of the player'); assert.ok(most >= 5, `others aboard: ${most}`);
local(st.car.pos).forEach((v, k) => assert.ok(Math.abs(v - seat[k]) < .02, `the vehicle stays put: ${local(st.car.pos)} from ${seat}`));
{ const d = st.car.yaw - Math.atan2(body.fx, body.fz) - yaw0; assert.ok(Math.abs(Math.sin(d)) < 1e-6, 'and turns with the ferry'); }
assert.ok(said.some(m => m.includes('떠나요')) && said.some(m => m.includes('곧 도착')) && said.some(m => m.startsWith('도착했')), 'announcements');
// 4) 운전석을 비운 차가 뒤차를 막으면 시각표가 멈추고, 선원이 부두로 옮긴다
{
  st.mode = 'walk'; put(P, 1.2, F.DECK_Y, 4); put(st.car.pos, -1.85, F.DECK_Y, -15); go(20); const w = R.wait, left = fe.state(0).left; assert.ok(w > 1, 'waits'); go(3); assert.ok(Math.abs(fe.state(0).left - left) < 1e-6, 'the timetable stands still');
  go(30); const c = st.car.pos; assert.ok(Math.hypot(c.x - R.b.land[0], c.z - R.b.land[1]) < 90 && Math.abs(c.y - GY) < .01, 'put ashore'); assert.ok(said.some(m => m.includes('부두로 옮')));
}
// 3) 걸어서 위층까지. 목표로 곧장 걷고 벽은 밀어낸다
const walk = (s, a, n = 700) => { for (let i = 0; i < n; i++) { const q = put({}, s, 0, a), dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < .1) break; const v = Math.min(d, 1.4 / 30); P.x += dx / d * v; P.z += dz / d * v; coll.push(P, .35, P.y + .5); P.y = coll.surfaceAt(P.x, P.z, P.y, 1.2); if (i % 3 === 0) go(.1); } return local(P); };
const near = (p, s, y, a, m) => assert.ok(Math.abs(p[0] - s) < .3 && Math.abs(p[1] - y) < .1 && Math.abs(p[2] - a) < .3, `${m}: ${p.map(v => v.toFixed(2))}`);
walk(1.2, 11.5); walk(4.72, 10.5); near(walk(4.72, 5.8), 4.72, 3.89, 5.8, 'up the stairs'); walk(3.9, 5.7);
near(walk(3.9, 0), 3.9, 3.89, 0, 'into the saloon'); { const p = walk(1, 0, 200); assert.ok(p[0] > 2.7 && p[1] < 4.5, 'the saloon wall holds ' + p); }
walk(3.9, 0); near(walk(3.9, -5.8), 3.9, 3.89, -5.8, 'out at the other end'); walk(2.75, -9); near(walk(2.75, -5.2), 2.75, 6.2, -5.2, 'up to the sun deck'); walk(4, -5.2); { const p = walk(4, -12, 300); assert.ok(p[2] > -6 && p[1] > 6, 'the rail holds ' + p); }
walk(2.75, -5.2); walk(2.75, -8.9); walk(4.72, -9); near(walk(4.72, -13.4), 4.72, F.DECK_Y, -13.4, 'down to the car deck'); { const p = walk(9, -13.4, 200); assert.ok(p[0] < 5.3, 'the bulwark holds ' + p); }
// 갑판에 두고 멀리 가면 차는 부두에 남는다
// The deck borrows street buffers. Replacing traffic or leaving the coast
// releases its own instances and geometry, without releasing shared buffers.
const street = new THREE.Group();
street.name = 'seoul-ai-traffic';
const model = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), 1);
model.name = 'traffic-sedan-lo';
street.add(model);
scene.add(street);
const { index, attributes: { position } } = model.geometry;
let sharedDisposals = 0;
for (const shared of [model, model.geometry, model.material]) shared.addEventListener('dispose', () => sharedDisposals++);
function watchDeck() {
  go(.1);
  const [batch] = fe.cars.meshes;
  assert.ok(batch && fe.cars.drawn > 0);
  assert.equal(batch.geometry.index, index);
  assert.equal(batch.geometry.attributes.position, position);
  let instances = 0, geometries = 0;
  batch.addEventListener('dispose', () => instances++);
  batch.geometry.addEventListener('dispose', ({ target }) => {
    assert.equal(target.index, null);
    assert.deepEqual(Object.keys(target.attributes).sort(), ['aPool', 'aSig']);
    geometries++;
  });
  return () => {
    assert.equal(batch.parent, null);
    assert.deepEqual([instances, geometries, sharedDisposals], [1, 1, 0]);
    assert.equal(model.geometry.index, index);
    assert.equal(model.geometry.attributes.position, position);
  };
}
const replaced = watchDeck();
scene.remove(street);
const newStreet = new THREE.Group();
newStreet.name = street.name;
newStreet.add(model);
scene.add(newStreet);
const unloaded = watchDeck();
replaced();
put(st.car.pos, -3.1, F.DECK_Y, 14); go(.2); assert.equal(st.deckCar, true); P.set(KM, 0, KM); go(.2); { const c = st.car.pos; assert.ok(Math.hypot(c.x - R.a.land[0], c.z - R.a.land[1]) < 90, 'left ashore'); assert.equal(st.deckCar, false); }
unloaded();
assert.equal(fe.cars.meshes.length, 0);
assert.equal(fe.cars.drawn, 0);
// 5) 운항이 끝나도 가던 길은 간다
st.mode = 'drive'; st.car.pos.set(KM, 0, KM); P.set(R.a.land[0], GY, R.a.land[1]); go(.2); { let n = 0; while (fe.state(0).at && n++ < 700) { R.off += 2; go(.1); } }
G.hour = 23; go(5); assert.equal(fe.state(0).at, null, 'still under way'); { let n = 0; while (fe.state(0).on && n++ < 4000) { R.off += 2; go(.1); } } assert.equal(fe.state(0).at, 'a'); assert.equal(fe.stats.cars, 0);
assert.ok(fe.cars.meshes.length, 'the next visit rebuilds the deck and retains it through empty intervals');
// A new map may be live by the time the old scene is torn down.
const instances = fe.meshes.filter(mesh => mesh.isInstancedMesh);
assert.equal(instances.length, 3);
const events = new Map();
for (const obj of [...instances, ...fe.meshes.map(mesh => mesh.geometry)]) {
  events.set(obj, 0);
  obj.addEventListener('dispose', () => events.set(obj, events.get(obj) + 1));
}
assert.ok(S.list.length > 0);
G.streamer.collider = new ChunkCollider();
const replacement = F.createFerries({ THREE, scene, assetUrl: p => p });
fe.dispose(); assert.equal(S.list.length, 0, 'solids removed');
fe.dispose();
fe.update(.1, P);
assert.equal(S.list.length, 0);
assert.equal(G.ferries, replacement);
assert.ok([...events.values()].every(count => count === 1), 'release each instance and active geometry once');
replacement.dispose();
assert.equal(G.ferries, undefined);
console.log(`ferry deck: ramp, ride (${most} others aboard), stairs, crew, end of service OK`);
process.exit(0);
