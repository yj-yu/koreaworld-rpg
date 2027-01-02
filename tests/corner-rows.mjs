// Landmark parts are read straight from their arrays while they are joined into one mesh (src/landmarks/merge-glb.js) and set on the
// ground (public/props/landmark-ground.js). Every number has to be the one three would have given, whatever the file stores.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { bounds, boundsOf, copyRow, cornerPage, orderOf, rowOf } from '../public/lib/corner-rows.js';
import { mergeSteps } from '../src/landmarks/merge-glb.js';

let seed = 7;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const same = (a, b, what) => { assert.equal(a.length, b.length, what); for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) assert.fail(`${what}: number ${i} is ${a[i]}, three says ${b[i]}`); };
const byThree = (a, n, size, none = 0) => { const out = new Float64Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) out[i * size + c] = c < a.itemSize ? a.getComponent(i, c) : none; return out; };

// Only share corners whose eleven Float32 values agree. A later
// building has its own transform even if all local coordinates match.
{
  const wall = () => ({
    count: 6, pos: [1,0,0, 1,1,0, 0,1,0, 1,0,0, 0,1,0, 0,0,0],
    nor: Array(6).fill([0,0,1]).flat(), col: Array(18).fill(.75),
    uv: [0,0, 1,0, 1,1, 0,0, 1,1, 0,1],
  });
  const indices = source => {
    const page = cornerPage(1, () => {}), row = {};
    page.add(row, source);
    return [...page.index([row])];
  };
  const q = wall();
  q.pos[9] += Number.EPSILON;
  assert.deepEqual(indices(q), [0, 1, 2, 0, 2, 3]);
  for (const [key, size] of [['pos', 3], ['nor', 3], ['uv', 2], ['col', 3]]) {
    const seam = wall();
    seam[key][3 * size + 1] = key === 'col' ? .8 : -0;
    assert.deepEqual(indices(seam), [0, 1, 2, 3, 2, 4], key);
  }

  // Check a partial column copy followed by cancellation. No source
  // belongs to the page, each temporary buffer gets returned once.
  const dropped = new Set();
  const pair = cornerPage(2, a => { assert.ok(!dropped.has(a)); dropped.add(a); });
  pair.add({}, q);
  pair.add({}, wall());
  assert.equal(pair.vertices, 8);
  const positions = pair.column(0, 3);
  pair.discard();
  assert.equal(dropped.size, 5);
  assert.ok(!dropped.has(positions));
  assert.deepEqual(positions.subarray(12), positions.subarray(0, 12));

  // 65535 is reserved for primitive restart when drawing with shorts.
  const count = 65532, pos = new Float32Array(count * 3), zero = new Float32Array(count * 3);
  for (let j = 0; j < count; j++) pos[3 * j] = j;
  for (const size of [65535, 65536]) {
    const page = cornerPage(2, () => {}), rows = [{}, {}];
    page.add(rows[0], { count, pos, nor: zero, col: zero, uv: zero });
    page.add(rows[1], { ...wall(), count: size === 65535 ? 3 : 6 });
    const ix = page.index(rows);
    assert.equal(page.vertices, size);
    assert.equal(ix.BYTES_PER_ELEMENT, size === 65535 ? 2 : 4);
    assert.equal(rows[1].start, count * ix.BYTES_PER_ELEMENT);
    assert.deepEqual([...ix.subarray(count)], [0, 1, 2, 0, 2, 3].slice(0, rows[1].count).map(i => count + i));
  }
}

// 1. Every kind of number, plain and woven into one buffer with others, as it is and as a share of the largest
const KINDS = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array];
let kinds = 0;
for (const Kind of KINDS) for (const normalized of [false, true]) for (const woven of [false, true]) {
  const n = 300, stride = 5, bits = 8 * Kind.BYTES_PER_ELEMENT, row = new Kind(n * (woven ? stride : 3));
  for (let i = 0; i < row.length; i++) row[i] = Kind === Float32Array ? random() * 90 - 40 : Math.floor(random() * 2 ** bits) - (Kind.name[0] === 'I' ? 2 ** (bits - 1) : 0);
  if (Kind.name[0] === 'I') row[woven ? 2 : 0] = -(2 ** (bits - 1)); // one step beyond -1
  const a = woven ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(row, stride), 3, 2, normalized) : new THREE.BufferAttribute(row, 3, normalized);
  const what = `${Kind.name}${normalized ? ' as shares' : ''}${woven ? ' woven' : ''}`;
  for (const size of [2, 3, 4]) {
    const out = new Float64Array(n * size);
    copyRow(a, 0, 100, size, out, 0, .5); copyRow(a, 100, n, size, out, 100 * size, .5);
    same(out, byThree(a, n, size, .5), `${what}, ${size} each`);
  }
  kinds++;
}
// Half floats keep their own reader
const half = new THREE.Float16BufferAttribute(Uint16Array.from({ length: 30 }, () => THREE.DataUtils.toHalfFloat(random() * 9)), 3), read = new Float32Array(30);
assert.equal(rowOf(half), null); copyRow(half, 0, 10, 3, read); same(read, Float32Array.from(byThree(half, 10, 3)), 'half floats');
const list = new THREE.BufferAttribute(new Uint16Array([2, 1, 0]), 1);
assert.equal(orderOf(list), list.array); assert.equal(orderOf(null), null); assert.equal(orderOf(half), null);

// 2. The box and the ball are those of three, in one go and in slices
for (const n of [0, 1, 777, 40000]) {
  const g = new THREE.BufferGeometry(), row = Float32Array.from({ length: n * 3 }, () => random() * 300 - 20);
  g.setAttribute('position', new THREE.BufferAttribute(row, 3)); g.computeBoundingBox(); g.computeBoundingSphere();
  const it = boundsOf(row, n, 3); let r, steps = 0; do { r = it.next(); steps++; } while (!r.done);
  for (const b of [r.value, bounds(row, n, 3)]) {
    same(b.min, g.boundingBox.min.toArray(), 'box'); same(b.max, g.boundingBox.max.toArray(), 'box');
    same(b.center, g.boundingSphere.center.toArray(), 'middle'); assert.equal(b.radius, g.boundingSphere.radius, 'ball');
  }
  if (n === 40000) assert.ok(steps > 5, `${steps} slices`);
}

// 3. Parts as landmark files hold them: positions in shorts, normals in bytes, moved, turned, mirrored and squeezed
const group = new THREE.Group(), mats = new Set(), parts = [];
const part = (n, turn) => {
  const g = new THREE.BufferGeometry(), pos = Int16Array.from({ length: n * 4 }, () => random() * 65535 - 32768), nor = new Int8Array(n * 4), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) v.set(random() - .5, random() - .5, random() - .5).normalize().multiplyScalar(127).toArray(nor, i * 4);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(pos, 4), 3, 0, true));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(nor, 4), 3, 0, true));
  g.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: n * 3 }, () => random() * n), 1));
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: random() })); turn(o); o.updateMatrix(); mats.add(o.material); group.add(o); parts.push(o);
};
part(5000, o => o.scale.setScalar(40)); part(9001, o => { o.rotation.set(.3, 1, -.2); o.scale.set(9, 30, 4); o.position.set(7, 1, -60); }); part(4096, o => { o.scale.set(-5, 5, 5); o.position.x = 80; });
const P = [], N = [], I = [], v = new THREE.Vector3(); let from = 0;
for (const { geometry: { attributes: { position, normal }, index }, matrix } of parts) {
  const turn = new THREE.Matrix3().getNormalMatrix(matrix), mirrored = matrix.determinant() < 0;
  for (let i = 0; i < position.count; i++) { P.push(...v.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray()); N.push(...v.fromBufferAttribute(normal, i).applyMatrix3(turn).toArray()); }
  for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => from + index.getX(i + k)); I.push(a, ...(mirrored ? [c, b] : [b, c])); }
  from += position.count;
}
const it = mergeSteps(group, mats); let r, steps = 0, longest = 0;
do { const t = performance.now(); r = it.next(); longest = Math.max(longest, performance.now() - t); steps++; } while (!r.done);
assert.equal(r.value, 2); assert.equal(group.children.length, 1);
const { geometry } = group.children[0], want = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
want.computeBoundingBox(); want.computeBoundingSphere();
same(geometry.attributes.position.array, Float32Array.from(P), 'joined corners'); same(geometry.attributes.normal.array, Float32Array.from(N), 'joined normals'); same(geometry.index.array, Uint16Array.from(I), 'joined triangles');
assert.ok(geometry.boundingBox.equals(want.boundingBox) && geometry.boundingSphere.equals(want.boundingSphere), 'joined bounds');
assert.ok(steps > 15, `the frame gets its turn back ${steps} times`);
console.log(`PASS corner-rows (${kinds} kinds of rows, ${P.length / 3} corners joined in ${steps} steps)`);
