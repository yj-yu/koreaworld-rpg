// 휴대폰 랜드마크 부품 합치기(src/landmarks/merge-glb.js): 같은 셰이더 부품만 한 메시로, 위치,부품 값은 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeLandmarkGlb, mergeReady } from '../src/landmarks/merge-glb.js';
import { facade } from '../src/surface-highlights.js';

assert.ok(mergeReady(), 'shader hooks found');
const g = new THREE.Group(), mats = new Set();
const box = () => { const b = new THREE.BoxGeometry(1, 1, 1); b.clearGroups(); return b; };
const mk = (r, x, f) => { const m = new THREE.MeshStandardMaterial({ roughness: r, metalness: r / 2 }); if (f) m.onBeforeCompile = facade; mats.add(m); const o = new THREE.Mesh(box(), m); o.position.x = x; g.add(o); return o; };
mk(.3, 0); mk(.6, 3, 1); const t = mk(.9, 6); t.scale.x = -1;
const glow = mk(.5, 9); glow.castShadow = true; // 그림자 설정이 다르면 따로 둔다
const before = new THREE.Box3().setFromObject(g);
assert.equal(mergeLandmarkGlb(g, mats), 2);
assert.equal(g.children.length, 2);
const m = g.children.find(o => o.material.name === 'lm-merged');
assert.deepEqual(m.userData.lmParts.length, 3);
assert.ok(new THREE.Box3().setFromObject(g).equals(before), 'same bounds');
// 부품 번호, 뒤집힌 부품은 감기 방향을 바꿈
const L = m.geometry.attributes.lmI.array;
assert.deepEqual([L[0], L[24], L[48]], [0, 1, 2]);
// All three parts still have a coherent normal after reflection and
// rebasing the index buffer, including triangles beyond the first part.
{
  const { index, attributes: { position, normal } } = m.geometry;
  const read = (a, i) => new THREE.Vector3().fromBufferAttribute(a, index.getX(i));
  for (let i = 0; i < index.count; i += 3) {
    const p = read(position, i);
    const n = read(position, i + 1).sub(p).cross(read(position, i + 2).sub(p)).normalize();
    for (let j = i; j < i + 3; j++) assert.ok(n.dot(read(normal, j)) > .99999);
  }
}
const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
m.material.onBeforeCompile(sh);
for (const s of ['lmT[li]', 'lmTe[li]']) assert.ok(THREE.ShaderChunk.uv_vertex.includes('mapTransform') && sh.vertexShader.includes('#include <uv_vertex>') === false || sh.vertexShader.includes(s), s);
for (const s of ['lmP[li].x', 'lmP[li].y', 'emissive * lmE[li]', 'if (lmP[li].z > .5)']) assert.ok(sh.fragmentShader.includes(s), s);
assert.deepEqual(Array.from(sh.uniforms.lmP.value.slice(0, 12)).map(v => +v.toFixed(3)), [.3, .15, 0, 0, .6, .3, 1, 0, .9, .45, 0, 0]);
assert.equal(mats.size, 2);

// A part with fine triangles for near by merges too. The far set of every part comes first, so one shorter draw still shows it whole.
const group = new THREE.Group(), surfaces = new Set();
const part = (emissive = 0) => {
  const item = new THREE.Mesh(box(), new THREE.MeshStandardMaterial({ emissive }));
  surfaces.add(item.material);
  group.add(item);
  return item;
};
const trim = part(), other = part();
Object.assign(trim.userData, { standardCount: 24, detailWithin: 170 });
// A lit part casts no shadow: it joins the wall that does. A picture part takes the plain ones in, and they skip its picture.
trim.castShadow = trim.receiveShadow = other.castShadow = other.receiveShadow = true;
const lamp = part(0xffffff); lamp.material._em = 2; lamp.position.x = 5;
const picture = part(0xffffff), sheet = new THREE.DataTexture(new Uint8Array(4), 1, 1);
Object.assign(picture.material, { map: sheet, emissiveMap: sheet.clone(), _em: 1 }); picture.material.emissiveMap.channel = 1;
picture.castShadow = picture.receiveShadow = true;
picture.geometry.setAttribute('uv1', picture.geometry.attributes.uv.clone());
trim.material.vertexColors = true;
trim.geometry.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(24 * 3).fill(51), 3, true));
// The merged short grid replaces a private copy, never a part's coordinates.
const sourcePositions = group.children.map(o => o.geometry.attributes.position.array);
const transfer = ArrayBuffer.prototype.transfer, returned = [];
try {
  if (transfer) ArrayBuffer.prototype.transfer = function (n) {
    if (n === 0) returned.push(this.byteLength);
    return transfer.call(this, n);
  };
  assert.equal(mergeLandmarkGlb(group, surfaces), 3);
} finally {
  if (transfer) ArrayBuffer.prototype.transfer = transfer;
}
const [all] = group.children, G = all.geometry, A = G.attributes, row = (a, i) => Array.from({ length: 3 }, (_, k) => a.getComponent(i, k));
assert.ok(sourcePositions.every(a => a.byteLength > 0));
if (transfer) assert.ok(returned.includes(A.position.count * 3 * Float32Array.BYTES_PER_ELEMENT), 'release the float grid after quantization');
assert.equal(group.children.length, 1);
assert.ok(all.castShadow && all.receiveShadow && all.material.map && all.material._em === 2);
assert.deepEqual([all.userData.standardCount, all.userData.detailWithin, G.index.count], [24 + 36 * 3, 170, 36 * 4]);
for (let i = 0; i < G.index.count; i++) assert.equal(A.lmI.getX(G.index.getX(i)), i < 24 ? 0 : i < 132 ? Math.floor((i - 24) / 36) + 1 : 0, 'corner ' + i);
assert.deepEqual(row(A.color, 0).map(v => +v.toFixed(3)), [.2, .2, .2], 'vertex colour kept');
assert.deepEqual(row(A.color, 30), [1, 1, 1], 'white where a part has none');
assert.ok(A.color.array instanceof Uint8Array && A.color.itemSize === 4, 'bytes stay bytes');
assert.ok(A.uv1);
// Short positions on one grid lead back to the places of the parts.
assert.ok(A.position.array instanceof Int16Array);
all.updateMatrix();
for (const [i, x] of [[0, trim.position.x], [48, lamp.position.x]]) {
  const mid = new THREE.Vector3(), q = new THREE.Vector3();
  for (let k = 0; k < 24; k++) mid.add(q.fromBufferAttribute(A.position, i + k).applyMatrix4(all.matrix));
  assert.ok(Math.abs(mid.x / 24 - x) < .001, 'part at its place');
}
const lit = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
all.material.onBeforeCompile(lit);
assert.deepEqual([0, 1, 2, 3].map(k => lit.uniforms.lmP.value[k * 4 + 3]), [1, 1, 1, 0], 'plain parts skip the picture');
assert.deepEqual([0, 1, 2, 3].map(k => lit.uniforms.lmE.value[k * 3]), [0, 0, 1, .5], 'walls stay dark, lights keep their strength');
for (const s of ['mix(sampledDiffuseColor, vec4(1.), lmP[li].w)', 'mix(emissiveColor.rgb, vec3(1.), lmP[li].w)']) assert.ok(lit.fragmentShader.includes(s), s);

// Two pictures, or two distances for the fine triangles, stay apart.
{
  const g = new THREE.Group(), mats = new Set();
  for (const near of [170, 420]) { const o = part(); o.userData = { standardCount: 24, detailWithin: near }; g.add(o); }
  for (let i = 0; i < 2; i++) { const o = part(); o.material.map = new THREE.DataTexture(new Uint8Array(4), 1, 1); g.add(o); }
  assert.equal(mergeLandmarkGlb(g, mats), 2);
  assert.equal(g.children.length, 2);
}
// Parts that other modules find by the name of their material keep it.
{
  const g = new THREE.Group();
  for (const name of ['Plaza_Pave', 'Plaza_Water', 'SquareStone', 'Fountain_Water_Pool', 'Gold_Trim_Ironwork', 'frame', 'windows']) { const o = part(); o.material.name = name; g.add(o); }
  assert.equal(mergeLandmarkGlb(g, new Set()), 1);
  assert.deepEqual(g.children.map(o => o.material.name).slice(0, 5), ['Plaza_Pave', 'Plaza_Water', 'SquareStone', 'Fountain_Water_Pool', 'Gold_Trim_Ironwork']);
}
// Exercise the actual near-model loader. Warming the original scene can link
// programs for materials that are disposed immediately by the merge.
{
  await import('../scripts/lib/world-static.mjs');
  const { localLandmarkFiles } = await import('./helpers/landmark-meshes.mjs');
  const restore = localLandmarkFiles();
  const files = globalThis.fetch;
  globalThis.fetch = async path => {
    const response = await files(path);
    if (path !== 'data/landmarks-meta.json') return response;
    const data = await response.json();
    data.meta = data.meta.filter(m => m.id === 'coex');
    return Response.json(data);
  };
  try {
    const { createLandmarkManager } = await import('../src/landmarks/index.js');
    const { createZeroHitch } = await import('../src/zero-hitch.js');
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const warmed = new Set();
    const renderer = { shadowMap: { enabled: false, never: true }, compileAsync(group) {
      group.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) warmed.add(m); });
    } };
    createZeroHitch({ scene, renderer, camera });
    const lm = createLandmarkManager({ scene, heightAt: () => 12, mergeParts: () => true });
    const site = lm.get('coex');
    await lm.ensureNear(site);
    assert.ok(site.merged > 0 && warmed.size > 0, 'fixture merges several parts');
    assert.ok([...warmed].every(m => site.glbMats.has(m)), 'only linked materials still in use');
    assert.equal(warmed.size, site.glbMats.size);
    // Eviction must return the private slices before three deletes any
    // buffers. Cancelling twice cannot release the same visit twice.
    const saved = globalThis.__koopRest;
    let returns = 0, disposals = 0;
    try {
      globalThis.__koopRest = { ...saved, lay(group) {
        assert.equal(group, site.nearGroup);
        group.traverse(o => o.geometry?.addEventListener('dispose', () => disposals++));
        return Object.assign(() => true, { release() {
          assert.equal(disposals, 0);
          assert.ok(group.children.length);
          returns++;
        } });
      } };
      lm.update(site);
      lm.dispose();
      lm.dispose();
      assert.equal(returns, 1);
      assert.ok(disposals > 0);
    } finally {
      if (saved) globalThis.__koopRest = saved;
      else delete globalThis.__koopRest;
    }

    const cancelled = createLandmarkManager({ scene, heightAt: () => 12, mergeParts: () => true });
    const other = cancelled.get('coex');
    const released = new Set(), pending = [], shared = box();
    renderer.compileAsync = group => {
      // Only the detached merge belongs to this visit. A part from another
      // source can still be in use when shader warm-up finishes.
      group.traverse(o => {
        const g = o.geometry;
        if (g?.attributes.lmI) pending.push(g.index.array, ...Object.values(g.attributes).map(a => a.array));
      });
      group.add(new THREE.Mesh(shared, new THREE.MeshStandardMaterial()));
      group.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) {
        released.add(m);
        m.addEventListener('dispose', () => released.delete(m));
      } });
      assert.ok(released.size > 0);
      cancelled.dispose();
    };
    await cancelled.ensureNear(other);
    assert.equal(released.size, 0, 'cancelled load releases the merged materials');
    assert.ok(pending.length > 3);
    if (transfer) assert.ok(pending.every(a => !a.byteLength), 'release the unpublished merge on cancellation during warm-up');
    assert.ok(shared.index.array.byteLength && shared.attributes.position.array.byteLength);
    assert.ok(!other.nearLoaded && !other.nearObj?.parent && !scene.children.length);

    // Leave while the old renderer is still compiling, return to the
    // same place, then let the first visit finish after its replacement.
    // A distance check alone would now accept the old model.
    const again = createLandmarkManager({ scene, heightAt: () => 12, mergeParts: () => true });
    const place = again.get('coex');
    let entered, resume;
    const stalled = new Promise(resolve => { entered = resolve; });
    const hold = new Promise(resolve => { resume = resolve; });
    const buffers = group => {
      const out = [];
      group.traverse(({ geometry: g }) => {
        if (g?.attributes.lmI) out.push(g.index.array, ...Object.values(g.attributes).map(a => a.array));
      });
      return out;
    };
    let compiles = 0;
    renderer.compileAsync = group => {
      if (++compiles > 1) return;
      entered(buffers(group));
      return hold;
    };
    const earlier = again.ensureNear(place);
    try {
      const old = await Promise.race([stalled, earlier.then(() => null)]);
      assert.ok(old?.length && old.every(view => view.byteLength), 'first visit reached shader warm-up');
      const gen = place.nearGen;
      again.update({ x: place.x + 30000, z: place.z });
      assert.ok(place.nearGen > gen && !place.nearPromise, 'far enough to evict the pending visit');
      const next = again.ensureNear(place), live = place.nearPromise;
      await next;
      again.update(place);
      assert.ok(place.nearLoaded && compiles === 2);
      const model = place.nearGroup, parts = [...model.children], active = buffers(model);
      const linked = new Set(place.glbMats);
      let disposed = 0;
      for (const mat of linked) mat.addEventListener('dispose', () => disposed++);
      assert.ok(parts.length && linked.size && active.length);
      resume();
      await earlier;
      assert.equal(disposed, 0, 'late cleanup must not dispose the new materials');
      assert.equal(place.nearPromise, live);
      assert.ok(place.nearLoaded && place.nearGroup === model && model.parent);
      assert.equal(model.children.length, parts.length);
      assert.ok(parts.every((part, i) => model.children[i] === part), 'no duplicate from the old visit');
      assert.ok(active.every(view => view.byteLength), 'the replacement stays readable');
      if (transfer) assert.ok(old.every(view => !view.byteLength), 'only discard the unpublished merge');
    } finally {
      resume();
      await earlier;
      again.dispose();
    }
    assert.equal(scene.children.length, 0);
  } finally { restore(); }
}
// A piece at a time (mergeSteps, mergeLandmarkGlbSoft): the same mesh, number for number, as the merge in one go, and the frame comes back
// inside a large part (a palace hall of 160,000 vertices was 134 ms in one piece on arrival).
{
  const { mergeSteps, mergeLandmarkGlbSoft, pendingMerge } = await import('../src/landmarks/merge-glb.js');
  const scene = () => {
    let seed = 3; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296, g = new THREE.Group(), mats = new Set();
    for (let k = 0; k < 4; k++) {
      const n = 9000 + k * 7000, geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, () => rnd() * 40 - 20), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: n * 3 }, () => rnd() * 254 - 127 | 0), 3, true));
      if (k % 2) geo.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from({ length: n * 3 }, () => rnd() * 255 | 0), 3, true));
      geo.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: 3 * (5000 + k * 3000) }, () => rnd() * n | 0), 1));
      const m = new THREE.MeshStandardMaterial({ roughness: rnd(), vertexColors: !!(k % 2) }); mats.add(m);
      const o = new THREE.Mesh(geo, m); o.name = 'p' + k; o.position.x = k * 5; if (k === 2) o.rotation.y = 0.4; if (k === 0) o.userData.standardCount = 3000;
      g.add(o);
    }
    return [g, mats];
  };
  const dump = g => g.children.map(o => [o.name, o.userData, o.position.toArray(), o.scale.toArray(), o.geometry.boundingSphere?.radius, o.geometry.index?.array, Object.entries(o.geometry.attributes).map(([k, a]) => [k, a.itemSize, a.normalized, a.array])]);
  const [a, ma] = scene(), [b, mb] = scene(), [c, mc] = scene();
  const whole = mergeLandmarkGlb(a, ma), it = mergeSteps(b, mb); let steps = 0, r; while (!(r = it.next()).done) steps++;
  assert.equal(whole, 3); assert.equal(r.value, whole); assert.deepEqual(dump(b), dump(a), 'in steps: the same mesh'); assert.equal(mb.size, ma.size);
  const verts = a.children[0].geometry.attributes.position.count;
  assert.ok(steps >= 3 * Math.floor(verts / 4096), `the frame comes back inside the vertex loops (${steps} steps for ${verts} vertices)`);
  assert.equal(await mergeLandmarkGlbSoft(c, mc), whole); assert.deepEqual(dump(c), dump(a), 'after frames: the same mesh');
  // Interrupt the same large merge before it starts and partway through
  // its first mesh. The source still belongs to the loader in each case.
  for (const stop of [0, 5]) {
    const [model, materials] = scene(), originals = structuredClone(dump(model));
    let checks = 0;
    const visit = pendingMerge(() => checks++ < stop);
    await mergeLandmarkGlbSoft(model, materials, visit);
    assert.equal(checks, stop + 1, 'stop at the next hand-off');
    if (transfer) assert.equal(visit.arrays.length > 0, !!stop);
    else assert.equal(visit.arrays, null);
    visit.discard();
    if (transfer) assert.ok(visit.arrays.every(a => !a.byteLength));
    assert.deepEqual(dump(model), originals);
    for (const o of model.children) assert.ok(o.geometry.attributes.position.array.byteLength && o.geometry.index.array.byteLength);
  }
  // The first pair has merged by the time we leave during the second
  // pair. Its old materials no longer have meshes to dispose of them.
  const half = new THREE.Group(), materials = new Set(), retired = [];
  for (const color of [0xff0000, 0xff0000, 0x00ff00, 0x00ff00]) {
    const mat = new THREE.MeshStandardMaterial({ color });
    mat.addEventListener('dispose', () => retired.push(mat));
    materials.add(mat);
    half.add(new THREE.Mesh(box(), mat));
  }
  const visit = pendingMerge(() => half.children.length === 4);
  await mergeLandmarkGlbSoft(half, materials, visit);
  visit.discard();
  assert.equal(half.children.length, 3, 'only the first pair was merged');
  assert.equal(new Set(retired).size, 2, 'retire replaced materials on early exit');
  assert.deepEqual(materials, new Set(half.children.map(o => o.material)));
  assert.ok(fs.readFileSync('src/landmarks/index.js', 'utf8').includes('await MM.mergeLandmarkGlbSoft(parts, gMats, visit)'), 'the manager merges a model nobody draws yet a piece at a time');
}
console.log('landmark merge ok');
