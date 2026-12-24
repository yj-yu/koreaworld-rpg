// 휴대폰 랜드마크 부품 합치기(src/landmarks/merge-glb.js): 같은 셰이더 부품만 한 메시로, 위치,부품 값은 그대로
import assert from 'node:assert/strict';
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

// Keep optional indices on their own mesh, even while it is fully drawn.
// The next city update must still be able to shorten just this part.
const group = new THREE.Group();
const surfaces = new Set();
const part = () => {
  const item = new THREE.Mesh(box(), new THREE.MeshStandardMaterial());
  surfaces.add(item.material);
  group.add(item);
  return item;
};
const trim = part();
trim.userData.standardCount = 24;
part();
part();
assert.equal(mergeLandmarkGlb(group, surfaces), 1);
assert.equal(trim.parent, group);
assert.equal(group.children.length, 2);
assert.ok(surfaces.has(trim.material));
trim.geometry.setDrawRange(0, trim.userData.standardCount);
assert.equal(trim.geometry.drawRange.count, 24);
assert.equal(group.children.find(o => o !== trim).geometry.drawRange.count, Infinity);
console.log('landmark merge ok');
