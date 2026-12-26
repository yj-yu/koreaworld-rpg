// 1인칭 운전석(public/carjack/driver-cabins.js, driver-gauges.js): 실제 차 모델에서 보닛과 거울을 골라 쓰는지, 모든 계기판이 속도를 먼저 쓰는지.
// 차마다 시야, 핸들이 계기를 가리지 않는 것, 겹치는 실내가 없는 것은 carjack.mjs가 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../src/three-ns.js';
const pub = new URL('../public/', import.meta.url), read = p => fs.readFileSync(new URL(p, pub));
globalThis.fetch = async u => new Response(read(String(u).replace('fleet-core', 'fleet-pack')));
const blank = () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}), set: () => true });
globalThis.document = { baseURI: pub.href, getElementById: () => null, createElement: () => ({ getContext: blank }) };
const { create, loadFleetPack } = await import('../src/fleet/models.js'), { setFleetSpecs } = await import('../src/fleet/specs.js');
const { CABINS, createCabin, outside } = await import('../public/carjack/driver-cabins.js'), { FACE_NAMES, createCluster, revs } = await import('../public/carjack/driver-gauges.js');
const { fleetSpecs } = JSON.parse(read('data/world-static.json')); setFleetSpecs(fleetSpecs); await loadFleetPack('models/fleet-pack.fmb');

let seen = 0;
for (const [id, , length, width, height, , , kind] of fleetSpecs.filter(r => CABINS[r[0]])) {
  const root = new T.Group(), model = create(id), sp = { kind, length, width, height }; model.rotation.y = Math.PI; root.add(model); root.position.set(300, 4, -200); root.rotation.y = 1; root.updateMatrixWorld(true);
  const seat = model.userData.seats[0], cabin = createCabin(T, document, id, sp, seat), view = outside(T, model, root, cabin.design, sp, seat[2]), v = new T.Vector3(); let hood = 0, left = 0, right = 0, tris = 0;
  for (const m of view) {
    const P = m.geometry.attributes.position, I = m.geometry.index; tris += I.count / 3; assert.equal(P, m.userData.of.geometry.attributes.position, 'vertices are shared, not copied');
    for (let i = 0; i < I.count; i++) { v.fromBufferAttribute(P, I.getX(i)).applyMatrix4(m.matrix); if (Math.abs(v.x) < width * .3) hood++; else if (v.y > cabin.design.sill - .2) v.x < 0 ? left++ : right++; }
  }
  assert.ok(tris < 6000 && view.length <= 6, id + ' outside ' + tris);
  if (kind === 'car' && id !== 'truck_1t') assert.ok(hood > 20, id + ' sees its bonnet');
  assert.ok(left > 10 && right > 10, id + ' has both mirrors ' + left + ' ' + right);
  cabin.step({ car: { speed: 10, fuel: 20, tank: 50 }, night: 1 }); const dark = cabin.grp.children[0].material.color.r; for (let i = 0; i < 40; i++) cabin.step({ car: { speed: 10 } }); assert.ok(dark < .5 && cabin.grp.children[0].material.color.r > .95, id + ' trim is dark at night');
  root.add(cabin.grp); cabin.dispose(); assert.ok(!cabin.grp.parent); seen++;
}
{ // 길에서 빼앗은 차는 교통 차의 인스턴스 그림을 입는다: 색과 자리를 그대로 물려받는다
  const root = new T.Group(), body = create('sedan_c').getObjectByName('body'), im = new T.InstancedMesh(body.geometry, body.material, 1); im.setMatrixAt(0, new T.Matrix4()); im.setColorAt(0, new T.Color(1, 0, 0)); im.rotation.y = Math.PI; root.add(im);
  const sp = { kind: 'car', length: 4.71, width: 1.825, height: 1.42 }, [m] = outside(T, im, root, createCabin(T, document, 'sedan_c', sp, [.438, .454, .318]).design, sp, .318);
  assert.ok(m.isInstancedMesh && m.instanceColor === im.instanceColor && m.instanceMatrix === im.instanceMatrix && m.geometry.index.count > 60);
}
assert.equal(seen, fleetSpecs.filter(r => r[7] === 'car' || r[7] === 'bus').length, 'every road vehicle has its own cabin');
for (const style of FACE_NAMES) {
  const words = [], pen = new Proxy({ fillText: t => words.push(t) }, { get: (o, k) => o[k] || (() => {}), set: () => true }), g = createCluster({ getContext: () => pen }, 512, 192, style, { on: '#fff', top: 200 });
  const r = { kmh: 87, level: .5, rpm: revs(87), air: .8, clock: '12:00' };
  assert.ok(g.paint(r) && words[0] === 87 && words.includes('D'), style); assert.ok(!g.paint(r), style + ' is not redrawn for the same speed');
  words.length = 0; g.paint({ ...r, kmh: -6 }); assert.ok(words[0] === 6 && words.includes('R'), style);
}
console.log('[PASS] driver cabins:', seen, 'vehicles with bonnet, mirrors and night trim,', FACE_NAMES.length, 'instrument styles');
