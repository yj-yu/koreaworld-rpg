// node tests/traffic-led.mjs
import assert from 'node:assert/strict';
import { InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial } from 'three';
import * as T from '../src/three-ns.js';
import { headlamps } from '../public/traffic-ext/headlamps.js';

const root = new T.Group(), night = { value: 1 };
const car = x => ({ active: true, wid: 1.8, len: 4, motion: [0,0,0,0,x,0,0,0,1,0,0] });
// A beam is cut across into strips that follow the road: strips[first] of car i starts at i * n.
const STRIPS = low => low ? 5 : 8, REACH = low => low ? 20 : 26;
for (const low of [true, false]) {
  // A road with a dip and a rise ahead, and a crossfall. It counts how often it is asked.
  let asked = 0;
  const height = (x, z) => .4 * Math.sin(z / 5) + .02 * x, road = { edges: [], eachNear() {}, surfY: (e, x, z) => { asked++; return height(x, z); } };
  const batch = headlamps(T, root, low, night, {}, InstancedBufferAttribute, road);
  assert.equal(root.children.length, 1);
  const [mesh] = root.children, matrix = new T.Matrix4(), n = STRIPS(low), cars = low ? 4 : 12, { aHead: H, aTail: L } = mesh.geometry.attributes;
  const vehicles = Array.from({ length: 20 }, (_, i) => car(i % 2 ? 5 * (i + 1) / 2 : -5 * i / 2)); // side by side, out of each other's light
  batch.update(vehicles, 0, 0);
  assert.equal(mesh.count, cars * n);
  for (let i = 0; i < cars; i++) {
    mesh.getMatrixAt(i * n, matrix);
    assert.equal(Math.abs(matrix.elements[12]), 5 * Math.ceil(i / 2), 'the nearest cars'); assert.equal(matrix.elements[14], 2, 'from the nose');
    assert.equal(matrix.elements[5], 1); assert.equal(matrix.elements[1], 0, 'level: neither the pitch of the car nor its roll tilts the light');
  }
  for (let f = 0; f < 60; f++) batch.update(vehicles, 0, 0);
  const known = asked; batch.update(vehicles, 0, 0); assert.equal(asked, known, 'the same road is asked for once');
  for (let i = 0; i < cars * n; i++) {
    mesh.getMatrixAt(i, matrix); assert.equal(H.getW(i), 0);
    const X = matrix.elements[12], s0 = H.getX(i), s1 = H.getY(i);
    assert.ok(Math.abs(s0 - REACH(low) * (i % n) / n) < 1e-4 && s1 > s0);
    for (const [s, l, r] of [[s0, L.getX(i), L.getZ(i)], [s1, L.getY(i), L.getW(i)]]) for (const e of [-.5, .5]) {
      const x = X + e * (1.3 + .24 * s), y = matrix.elements[13] + r + (l - r) * (.5 + .5 * e);
      assert.ok(Math.abs(y - .03 - height(x, 2 + s)) < .05, 'on the road at ' + s + ' m: ' + (y - height(x, 2 + s)));
    }
    if (i % n) { assert.ok(Math.abs(L.getX(i) - L.getY(i - 1)) < 1e-6 && Math.abs(L.getZ(i) - L.getW(i - 1)) < 1e-6, 'no gap between two strips'); assert.equal(s0, H.getY(i - 1)); }
  }
  batch.dispose();

  // The car in front takes the light, followed or only standing there. Cars beside it and far off do not.
  const flat = headlamps(T, root, low, night, {}, InstancedBufferAttribute), [m2] = root.children, K = m2.geometry.attributes.aHead, stop = () => Math.floor(K.getZ(0)) / 8;
  const turned = (x, z = 0) => ({ ...car(x), motion: [0,0,0,0,x,0,z,1,0,Math.PI/2,0] });
  const a = turned(0);
  a._who = 0; a._wr = turned(7);
  flat.update([a, { ...car(2), active: false }, car(100)], 0, 0);
  assert.equal(m2.count, n); m2.getMatrixAt(0, matrix);
  assert.equal(matrix.elements[12], 2); assert.equal(stop(), 3, 'to the rear of the car it follows');
  assert.ok(new T.Vector3(0,0,1).applyMatrix4(matrix).x === 3 && new T.Vector3(1,0,0).applyMatrix4(matrix).z === -1, 'ahead and to the left');
  delete a._wr; flat.update([a], 0, 0); assert.equal(stop(), REACH(low));
  flat.update([a, turned(12)], 0, 0); assert.equal(stop(), 8, 'any car in the light');
  flat.update([a, turned(12, 4)], 0, 0); assert.equal(stop(), REACH(low), 'not the one in the next lane');
  // It comes up with distance instead of switching on.
  const gain = x => { flat.update([car(x)], 0, 0); return m2.visible ? K.getZ(0) % 1 : 0; }, edge = low ? 36 : 65;
  assert.ok(gain(5) > .98 && gain(edge * .9) > .3 && gain(edge * .9) < .7 && gain(edge * .999) < .1 && gain(edge + 1) === 0);
  night.value = 0;
  flat.update([a], 0, 0);
  assert.equal(m2.visible, false);
  night.value = 1;
  flat.dispose();
  assert.equal(root.children.length, 0);
}
console.log('[PASS] Traffic beam batch, distance budget, brake queue, yaw, daylight and cleanup');

// A parked slot can point exactly at the player. Only moving traffic is
// eligible, the extra cars of a busy street like all others. A queued car keeps its lenses when its wheels stop.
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
    const im = new InstancedMesh(g, mat, lens[3]+3); // the last three stand for extra cars, whose slots lie after the parked ones
    im.name = name;
    im.sigA = new Float32Array(im.count);
    for (let slot = 0; slot < im.count; slot++) {
      const x = 80 + slot;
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
    if (!l[7]) continue; // a machine without lamps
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
  assert.equal(beam.count,4+STRIPS(low));
  assert.equal(H.getW(4),0,'recycled slot switches back to beam');
  other.active=false;
  batch.update([a,other],0,0);
  assert.equal(beam.count,2+STRIPS(low));
  assert.equal(H.getW(2),0);
  assert.deepEqual(H.updateRanges,[{start:0,count:4*(2+STRIPS(low))}]);
  assert.deepEqual(L.updateRanges,[{start:0,count:4*(2+STRIPS(low))}]);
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
  assert.ok(n > 100 && n < 160, 'far lights ' + n); assert.equal(a.mesh.count, n + 8, 'then the beam of the near car'); assert.equal(a.H.getW(n), 0);
  let joined = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, z, , X, Y, Z] = P(i); xs.add(Math.round(x)); assert.ok(y === 7.75 && Y === 7.75 && X === x && Z > z, 'above the road and forward');
    if (i + 1 < n && P(i + 1)[0] === x) { assert.deepEqual([X, Y, Z], P(i + 1).slice(0, 3), 'a light ends where the next one starts'); assert.equal(a.H.getX(i), a.H.getX(i + 1)); assert.equal(a.H.getY(i), a.H.getY(i + 1)); joined++; }
  }
  assert.ok(joined === n - 4); assert.deepEqual([...xs].sort((p, q) => p - q), [37, 40, 117, 120], 'large open roads within reach only: no side street, no tunnel');
  assert.deepEqual(a.M.updateRanges, [{ start: 0, count: (n + 8) * 16 }], 'sent until a picture has them');
  a.mesh.onBeforeRender({ getRenderTarget: () => null, getDrawingBufferSize: v => v.set(1, 1) }, {}); a.step(0, 0);
  assert.deepEqual(a.M.updateRanges, [{ start: n * 16, count: 8 * 16 }], 'then only what moves');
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
