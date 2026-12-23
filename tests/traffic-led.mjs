// node tests/traffic-led.mjs
import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import { headlamps } from '../public/traffic-ext/headlamps.js';

const root = new T.Group(), night = { value: 1 };
const car = x => ({ active: true, wid: 1.8, len: 4, motion: [0,0,0,0,x,0,0,0,1,0,0] });
for (const low of [true, false]) {
  const batch = headlamps(T, root, low, night);
  assert.equal(root.children.length, 1);
  const [mesh] = root.children, matrix = new T.Matrix4();
  const vehicles = Array.from({ length: 20 }, (_, i) => car(20 - i));
  batch.update(vehicles, 0, 0);
  assert.equal(mesh.count, low ? 4 : 12);
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    assert.equal(matrix.elements[12], i + 1);
    assert.equal(matrix.elements[14], 2);
  }
  const a = car(0);
  a.motion[7] = 1; a.motion[8] = 0; a.motion[9] = Math.PI / 2;
  a._who = 0; a._wr = car(7);
  batch.update([a, { ...car(2), active: false }, car(100)], 0, 0);
  assert.equal(mesh.count, 1);
  mesh.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[12], 2);
  assert.equal(new T.Vector3(0,0,1).applyMatrix4(matrix).x, 5);
  night.value = 0;
  batch.update([a], 0, 0);
  assert.equal(mesh.visible, false);
  night.value = 1;
  batch.dispose();
  assert.equal(root.children.length, 0);
}
console.log('[PASS] Traffic beam batch, distance budget, brake queue, yaw, daylight and cleanup');

// A parked slot can point exactly at the player. Only moving traffic is
// eligible. A queued car keeps its lenses when its wheels stop.
import { InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial } from 'three';
import { readFileSync } from 'node:fs';
const { roadLens } = JSON.parse(readFileSync('public/data/traffic-meta.json', 'utf8'));
const pose = new T.Object3D(), pose2 = new T.Matrix4();
for (const low of [true,false]) {
  const batch = headlamps(T, root, low, night, roadLens, InstancedBufferAttribute);
  const [beam] = root.children, {aHead:H,aTail:L} = beam.geometry.attributes;
  assert.equal(root.children.length, 1);
  assert.equal(beam.material.depthTest, true);
  assert.equal(beam.material.depthWrite, false);
  const g = new T.PlaneGeometry(1,1), mat = new MeshBasicMaterial(), fleet = [];
  for (const [name, lens] of Object.entries(roadLens)) {
    const im = new InstancedMesh(g, mat, lens[3]+1);
    im.name = name;
    im.sigA = new Float32Array(im.count);
    for (let slot = 0; slot < im.count; slot++) {
      const x = 60 + slot;
      pose.position.set(x, 4, -17);
      pose.rotation.set(.08, slot*.38, -.02, 'YXZ'); pose.updateMatrix();
      im.setMatrixAt(slot,pose.matrix);
      im.sigA[slot] = (slot & 7) + 2047/2048;
      fleet.push({ ...car(x), im, slot, wid: lens[7] < 1 ? .75 : 1.8 });
    }
  }
  batch.update(fleet,0,0);
  let i = 0;
  for (const a of fleet) {
    const l = roadLens[a.im.name];
    if (a.slot >= l[3]) continue;
    for (const side of [-1,1]) {
      beam.getMatrixAt(i, pose2);
      a.im.getMatrixAt(a.slot,pose.matrix);
      assert.ok(pose.matrix.equals(pose2), a.im.name + ' lamp follows the exact body matrix');
      for (const [A, k] of [[H,0],[L,4]]) {
        const p = new T.Vector3().fromBufferAttribute(A,i);
        assert.ok(p.distanceTo(new T.Vector3(side*l[k],l[k+1],l[k+2])) < 1e-6, a.im.name);
      }
      assert.equal(H.getW(i),1+(a.slot&7),'retain indicators and braking, ignore steering and wheel phase');
      assert.ok(Math.abs(L.getW(i)-l[7])<1e-6);
      i++;
    }
  }
  assert.equal(i, beam.count);
  assert.ok(i>250);
  const a = fleet.find(a=>a.im.name==='traffic-sedan');
  const other = { ...a, slot: a.slot+1, motion: a.motion.slice() };
  a.motion[4]=12;
  a.im.setMatrixAt(a.slot,new T.Matrix4().makeTranslation(12,0,0));
  batch.update([a, other],0,0);
  assert.equal(beam.count,5);
  assert.equal(H.getW(4),0,'recycled slot switches back to beam');
  other.active=false;
  batch.update([a,other],0,0);
  assert.equal(beam.count,3);
  assert.equal(H.getW(2),0);
  assert.deepEqual(H.updateRanges,[{start:0,count:12}]);
  assert.deepEqual(L.updateRanges,[{start:0,count:8}]);
  a.im.setMatrixAt(a.slot,new T.Matrix4().makeScale(0,0,0));
  batch.update([a],0,0);
  assert.equal(beam.count,0);
  assert.ok(!beam.visible,'removed vehicle cannot leave a bright spot');
  batch.dispose();
  for(const im of new Set(fleet.map(a=>a.im))) im.dispose();
  g.dispose(); mat.dispose();
}
console.log('[PASS] Live lens pairs in the beam draw, real anchors, signal slots, hidden bodies, parking and low quality');

// The streams of lamps beyond the simulated cars: before all other instances, sent once, one light handing over to the next.
{
  const edge = (id, c, L, x) => ({ id, c, L, mx: x, mz: L / 2, x, ys: null });
  const edges = [edge(0, 2, 900, 40), edge(1, 4, 900, 80), edge(2, 1, 700, 120), { ...edge(3, 2, 900, 160), tun: () => 0 }, edge(4, 2, 900, 9000)];
  const road = { edges, eachNear: (x, z, f) => { if (!z && x < 1 && x >= 0) edges.forEach((e, i) => f(i)); }, surfY: () => 7, laneCount: () => 2, laneOffset: (e, l) => l * 3, sampleEdgeAt: (e, [s], out) => { out[0] = e.x; out[1] = s; out[2] = 0; out[3] = 1; } };
  const run = (low, share, to = [0, 0]) => {
    const batch = headlamps(T, root, low, night, roadLens, InstancedBufferAttribute, road), [mesh] = root.children, H = mesh.geometry.attributes.aHead, M = mesh.instanceMatrix;
    const step = (x, z, n = 1, s = share) => { for (let i = 0; i < n; i++) batch.update([car(20)], x, z, 1 / 60, s); };
    step(...to, 80);
    return { batch, mesh, H, M, step, far: () => { let n = 0; while (n < mesh.count && H.getW(n) < 0) n++; return n; } };
  };
  const a = run(false, 1), n = a.far(), P = i => Array.from(a.M.array.subarray(i * 16, i * 16 + 7)), xs = new Set();
  assert.ok(n > 100 && n < 160, 'far lights ' + n); assert.equal(a.mesh.count, n + 1, 'then the beam of the near car'); assert.equal(a.H.getW(n), 0);
  let joined = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, z, , X, Y, Z] = P(i); xs.add(Math.round(x)); assert.ok(y === 7.75 && Y === 7.75 && X === x && Z > z, 'above the road and forward');
    if (i + 1 < n && P(i + 1)[0] === x) { assert.deepEqual([X, Y, Z], P(i + 1).slice(0, 3), 'a light ends where the next one starts'); assert.equal(a.H.getX(i), a.H.getX(i + 1)); assert.equal(a.H.getY(i), a.H.getY(i + 1)); joined++; }
  }
  assert.ok(joined === n - 4); assert.deepEqual([...xs].sort((p, q) => p - q), [37, 40, 117, 120], 'large open roads within reach only: no side street, no tunnel');
  assert.deepEqual(a.M.updateRanges, [{ start: 0, count: (n + 1) * 16 }], 'sent until a picture has them');
  a.mesh.onBeforeRender({ getRenderTarget: () => null, getDrawingBufferSize: v => v.set(1, 1) }, {}); a.step(0, 0);
  assert.deepEqual(a.M.updateRanges, [{ start: n * 16, count: 16 }], 'then only what moves');
  a.step(9000, 0); a.step(9000, 0); assert.equal(a.far(), 0, 'gone at once after a jump to another place');
  a.batch.dispose();
  const calm = run(false, .2); assert.ok(calm.far() < n * .35, 'few at a quiet hour'); calm.batch.dispose();
  // A signal 20 m before the end of the first road: at red a queue behind the stop line, and still one light handing over to the next.
  road.signal = e => (e.id ? null : [20, 42, 14.5, 7]); road.clock = () => 1234;
  const s = run(false, 1), m = s.far(), lane = Array.from({ length: m }, (_, i) => i).filter(i => s.M.array[i * 16] === 40), at = i => { const o = i * 16, z = s.M.array[o + 2]; return z + (s.M.array[o + 6] - z) * .5 ** s.H.getZ(i); };
  assert.ok(Math.abs(m - n) <= 1 && lane.length > 25); assert.equal(s.mesh.material.uniforms.uTime.value, 1234, 'the clock of the signals');
  lane.forEach((i, k) => { assert.deepEqual(Array.from(s.M.array.subarray(i * 16 + 12, i * 16 + 15)), [42, 7, 14.5]); assert.ok(Number.isInteger(s.H.getX(i)) && s.H.getX(i) >= 1 && s.H.getX(i) <= 8, 'whole lights in one green'); if (k) assert.equal(s.M.array[i * 16 + 2], s.M.array[(i - 1) * 16 + 6]); });
  const z = lane.map(at), gaps = z.slice(1).map((v, i) => v - z[i]);
  assert.ok(Math.abs(z.at(-1) - 877) < .5, 'the first car waits at the line ' + z.at(-1)); assert.ok(gaps.every(g => g > 4), 'no two in one place');
  assert.ok(gaps.slice(-12).every(g => g < 11) && Math.max(...gaps) > 20, 'close together in the queue only');
  assert.equal(s.M.array[(m - 1) * 16 + 12], 0, 'no signal, no stop'); s.batch.dispose(); delete road.signal; delete road.clock;
  edges[0].L = edges[2].L = 1e5; edges[0].mz = edges[2].mz = 0;
  const phone = run(true, 1), full = phone.far(); assert.ok(full > 400 && full <= 500, 'phone budget ' + full); phone.batch.dispose();
  assert.equal(root.children.length, 0);
}
console.log('[PASS] Far streams of lamps: places, seamless hand-over, queues at red, hour, reach, budget and uploads');
