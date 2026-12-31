// Inspect the actual draw as well as the source tile slots used by the flight
// gate. Compare to an independent per-building box test, not the coarse groups.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { buildHLODMesh } from '../src/streamer.js';
import { encodeHLOD } from '../src/chunk-format.js';

const scene = new T.Scene(), cam = new T.PerspectiveCamera(65, .54, .3, 24000);
const buf = fs.readFileSync('public/chunks/hlod.bin');
let chained = 0;
scene.onBeforeRender = () => { chained++; };
const { mesh, setChunkMasked } = buildHLODMesh(scene, Uint8Array.from(buf).buffer);
const [draw] = scene.children;
assert.equal(scene.children.length, 1);
assert.equal(draw.material, mesh.material);
assert.equal(draw.geometry, mesh.geometry);
assert.ok(mesh.count > 20000);
const a = mesh.instanceMatrix.array, b = draw.instanceMatrix.array;
const colors = mesh.instanceColor.array, palette = draw.instanceColor.array;
const m = new T.Matrix4(), box = new T.Box3(), frustum = new T.Frustum();
mesh.geometry.computeBoundingBox();
const local = mesh.geometry.boundingBox;
const initial = a.slice();
function check(x, y, z, yaw, pitch, aspect = .54) {
  cam.position.set(x, y, z);
  cam.rotation.set(pitch, yaw, 0, 'YXZ');
  cam.aspect = aspect;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const start = chained;
  scene.onBeforeRender(null, scene, cam);
  assert.equal(chained, start + 1);
  frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  let k = 0, visible = 0;
  for (let i = 0; i < mesh.count; i++) {
    const u = i * 16, v = k * 16;
    const present = k < draw.count && a[u + 12] === b[v + 12] && a[u + 14] === b[v + 14];
    box.copy(local).applyMatrix4(m.fromArray(initial, u));
    if (frustum.intersectsBox(box)) {
      assert.ok(present, 'lost a facade at ' + [x, y, z, yaw, i]);
      visible++;
    }
    if (!present) continue;
    for (let d = 0; d < 16; d++) assert.equal(b[v + d], a[u + d]);
    for (let d = 0; d < 3; d++) assert.equal(palette[k * 3 + d], colors[i * 3 + d]);
    k++;
  }
  assert.equal(k, draw.count, 'no stale, duplicated or unordered slots');
  assert.ok(visible > 0);
  assert.ok(draw.count < mesh.count * .7, 'kept too many off-camera blocks');
  draw.instanceMatrix.clearUpdateRanges();
  draw.instanceColor.clearUpdateRanges();
  return k;
}
const count = check(0, 280, 0, 0, -.1);
check(.002, 280, 0, .00001, -.1);
assert.equal(draw.instanceMatrix.version, 1, 'a tiny head movement must reuse the previous upload');
assert.equal(draw.instanceColor.version, 1);
for (const a of [draw.instanceMatrix, draw.instanceColor]) assert.equal(a.usage, T.DynamicDrawUsage);
for (const turn of [1.1, 3.12, -.03, .75, -.75, 0]) check(0, 280, 0, turn, -.1);
for (let tx = -2; tx < 3; tx++) for (let tz = -5; tz < 2; tz++) setChunkMasked(tx, tz, true);
const v = draw.instanceColor.version;
check(0, 280, 0, 0, -.1);
assert.equal(draw.instanceColor.version, v, 'tile masks should only update matrices');
assert.ok(b.subarray(0, draw.count * 16).some((q, i) => i % 16 === 5 && !q));
check(-2230, 62, 9331, 1.28, -.145, 1.76);
check(137, 730, 400, 2.33, -.52, 1.76);
check(-8000, 1530, -2432, -2.52, -1.18);
for (let tx = -2; tx < 3; tx++) for (let tz = -5; tz < 2; tz++) setChunkMasked(tx, tz, false);
assert.deepEqual(initial, a);
// Return and reuse storage in different orders, including buildings that
// stay partly masked through each pass. Preserve the exact float matrices.
for (const dir of [1, -1]) {
  for (let tx = -5; tx < 5; tx++) for (let tz = -3; tz < 4; tz++) {
    setChunkMasked(tx * dir, tz, true);
    setChunkMasked((tx - 3) * dir, tz, false);
  }
  check(0, 280, 0, dir * 1.2, -.12);
  for (let tz = 3; tz >= -3; tz--) for (let tx = 4; tx >= 2; tx--)
    setChunkMasked(tx * dir, tz, false);
  assert.deepEqual(initial, a);
}
check(0, 280, 0, 0, -.1);
scene.onBeforeRender(null, scene, new T.ArrayCamera());
assert.equal(draw.count, mesh.count);
assert.deepEqual(b, a);
assert.deepEqual(palette, colors);

// A mask near each end of a visible city should not resend the district
// between them. Replay only the advertised upload ranges into a mock GPU.
{
  const city = new T.Scene(), eye = new T.PerspectiveCamera(73, 2, .25, 24000);
  const rows = Array.from({length:768}, (_,i) => ({
    cx:(i<16 ? -1250 : i>=752 ? 1250 : 125) + i%13, cz:20+(i%29)*8,
    w:7, d:9, h:30+i%11, yaw:.04*(i%6), r:171,g:168,b:179,kind:i%7
  }));
  const h = buildHLODMesh(city,encodeHLOD(rows)), page = city.children[0];
  const attr = page.instanceMatrix, gpu = new Float32Array(attr.array.length);
  eye.position.set(0,800,3800); eye.lookAt(0,0,0); eye.updateMatrixWorld();
  const submit = () => {
    city.onBeforeRender({isWebGPURenderer:true},city,eye);
    assert.equal(page.count,rows.length);
    const sent = attr.updateRanges.slice();
    for (const {start,count} of sent) gpu.set(attr.array.subarray(start,start+count),start);
    attr.clearUpdateRanges();
    assert.deepEqual(gpu,h.mesh.instanceMatrix.array);
    return sent;
  };
  h.setChunkMasked(0,0,true);
  submit();
  const color = page.instanceColor.version;
  for (const hide of [true,false]) {
    h.setChunkMasked(2,0,hide);
    h.setChunkMasked(-3,0,hide);
    const r = submit();
    assert.equal(r.length,2);
    assert.equal(r[0].count+r[1].count,32*16);
    assert.equal(page.instanceColor.version,color);
    assert.equal(submit().length,0);
  }
  h.setChunkMasked(0,0,false);
  submit();
}

// Several pages of hidden blocks, followed by non-LIFO reuse. Exercise
// rotated bases in both halves of each page through the actual skyline draw.
const dense = new T.Scene(), towers = Array.from({length:810}, (_,i) => ({
  cx:(i % 3)*500+15+(i%19)*24, cz:20+(i%17)*25, w:9, d:12, h:40+i%34,
  yaw:(i%27-13)*.09, r:120, g:140, b:166, kind:i%7
}));
const district = buildHLODMesh(dense, encodeHLOD(towers)), start = district.mesh.instanceMatrix.array.slice();
for (const [tx, hide] of [[0,true],[1,true],[2,true],[1,false],[0,false],[1,true],[2,false],[0,true],[0,false],[1,false]]) {
  district.setChunkMasked(tx,0,hide);
  dense.onBeforeRender({isWebGPURenderer:true},dense,new T.ArrayCamera());
  const page = dense.children[0];
  for (const a of [page.instanceMatrix, page.instanceColor]) {
    assert.notEqual(a.usage, T.DynamicDrawUsage, 'WebGPU uploads only changed skyline slots');
    assert.equal(a.keepsArray, true);
  }
  const mat = dense.children[0].instanceMatrix.array;
  for (let i=0; i<towers.length; i++) for (const k of [0,2,5,8,10]) {
    const j=i*16+k;
    assert.equal(mat[j], district.isMasked(i%3,0)?0:start[j]);
  }
}
assert.deepEqual(district.mesh.instanceMatrix.array, start);

// What the buildings in front hide is left out, only for the picture on screen, and comes back at once.
{
  const all = check(0, 2, 0, 0, 0), asked = [];
  globalThis.__koopHorizon = { box: (...b) => { asked.push(b); return b[5] < -3000; } };
  check(0, 2, 0, 0, 0); assert.equal(asked.length, 0, 'mirrors and shadows see everything');
  cam.userData.main = true; scene.onBeforeRender(null, scene, cam);
  assert.ok(draw.count > 0 && draw.count < all, `${draw.count} of ${all} left`);
  for (let k = 0; k < draw.count; k++) assert.ok(b[k * 16 + 14] > -3000 - 1800, 'a run that is hidden whole');
  delete globalThis.__koopHorizon; assert.equal(check(0, 2, 0, 0, 0) > 0, true); cam.userData.main = false;
}
// A rotated tower spans the tile boundary. Clearing one of the two tiles
// must not expose the duplicate in a slot that survived a camera turn.
const s = new T.Scene(), h = buildHLODMesh(s, encodeHLOD([
  { cx: 499, cz: -30, w: 22, d: 13, h: 109, yaw: .78, r: 127, g: 82, b: 52, kind: 3 },
]));
cam.position.set(499, 12, 0);
cam.rotation.set(0, 0, 0);
cam.updateMatrixWorld();
for (const [tx, hide, masked] of [[0,true,true], [1,true,true], [0,false,true], [0,false,true], [1,false,false]]) {
  h.setChunkMasked(tx, -1, hide);
  s.onBeforeRender(null, s, cam);
  assert.equal(s.children[0].count, 1);
  assert.equal(s.children[0].instanceMatrix.array[5] === 0, masked);
}
console.log('[PASS] Seoul skyline, portrait ' + count + '/' + mesh.count + ' instances, 1 draw. Masks, turns, height and colour preserved.');

// By day the plain box stands in for the ringed one: same outline, no underside, whole triangles facing out.
{
  const { skylineBox } = await import('../src/skyline-view.js');
  const g = skylineBox(), P = g.attributes.position, at = i => new T.Vector3().fromBufferAttribute(P, g.index.array[i]);
  const area = (from, to) => { const n = [0, 0, 0, 0, 0, 0]; for (let i = from; i < to; i += 3) { const a = at(i), c = at(i + 1).sub(a).cross(at(i + 2).sub(a)).multiplyScalar(.5); c.toArray().forEach((v, k) => { n[k * 2 + (v < 0)] += Math.abs(v); }); } return n.map(v => +v.toFixed(6)); };
  assert.deepEqual(area(0, 30), [1, 1, 1, 0, 1, 1], 'plain box');
  assert.deepEqual(area(24, g.index.count), [1, 1, 1, 0, 1, 1], 'ringed box');
  assert.deepEqual([g.drawRange.start, g.drawRange.count], [0, 30]);
}

// Four towers leave the corners of their shared box empty. The old sphere
// reached a side plane 500 m away. Keep the east tower at a grazing angle.
{
  const city = new T.Scene(), eye = new T.OrthographicCamera(-50, 50, 50, -50, .1, 5000);
  const rows = [[-400, 0], [400, 0], [0, 400], [0, -400]].map(([cx, cz]) =>
    ({ cx, cz, w: 10, d: 10, h: 20, yaw: Math.PI / 4, r: 127, g: 82, b: 52, kind: 1 }));
  buildHLODMesh(city, encodeHLOD(rows));
  for (const [x, expected] of [[550, 0], [456, rows.length]]) {
    eye.position.set(x, 10, 1000);
    eye.updateMatrixWorld();
    city.onBeforeRender(null, city, eye);
    assert.equal(city.children[0].count, expected, 'rotated tower group at x=' + x);
  }
}
