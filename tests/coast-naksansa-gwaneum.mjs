// 낙산사 해수관음상. 워커가 보낸 단일면을 실제 장면과 충돌기에 붙여 앞뒤를 확인한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { survey, assemble } from '../public/coast/assemble.js';
import { install } from '../public/coast/attach.js';

const kit = new URL('../src/props/scenery-kit.js', import.meta.url).href;
const origin = { lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950 };
const x = (128.62847-origin.lon)*origin.kx, z = (origin.lat-38.12649)*origin.kz;
const site = { id:'naksansa-gwaneum', x, z, origin };
const { points } = await survey(site);
assert.deepEqual(points[0], [x,z]);
assert.equal(points.length, 17);
const scene = new THREE.Scene(), collider = new ChunkCollider();
// 청크 (291,-125)의 내장 빠름, 내장 상세, 공개 빠름, 공개 상세 순서.
const terrain = [
  [2.56,2.534,2.522,2.511,2.494,2.488,2.492,2.507,2.529,2.557,2.584,2.608,2.616,2.606,2.59,2.571,2.551],
  [2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.6,2.603,2.615,2.619,2.616,2.606,2.6,2.6,2.6],
  [63.227,63.78,63.69,63.546,63.391,63.211,63.026,62.806,62.66,62.614,62.68,62.835,63.064,63.313,63.532,63.695,63.782],
  [63.951,63.906,63.91,63.904,63.868,63.845,63.835,63.821,63.83,63.858,63.894,63.948,63.984,63.975,63.953,63.929,63.912],
];

for (const heights of terrain) {
  const { value:data } = await assemble(kit, site, heights);
  const { y, pos, colors, normals, indices } = data;
  assert.ok(indices.length/3 <= 9500 && pos.every(Number.isFinite));
  assert.ok([pos,colors,normals,indices].reduce((n,a) => n+a.byteLength,0) <= 650000);
  assert.ok(indices.every(i => i*3 < pos.length));
  assert.equal(normals.length, pos.length);
  assert.equal(colors.length, pos.length);
  let bottom = Infinity, top = -Infinity;
  for (let i=0; i<pos.length; i+=3) {
    bottom = Math.min(bottom, pos[i+1]);
    top = Math.max(top, pos[i+1]);
    assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])-127) < 1);
  }
  assert.ok(y+bottom < Math.min(...heights) && y+.48 > Math.max(...heights));
  assert.ok(Math.abs(top-4.53-16) < .02);
  const leave = install(THREE, scene, { st:{}, streamer:{collider} }, site, data);
  scene.updateMatrixWorld();
  assert.equal(scene.children.length, 1);
  const [mesh] = scene.children;
  assert.ok(mesh.material.side === THREE.FrontSide && !mesh.material.map && mesh.material.vertexColors);
  const front = new THREE.Vector3(Math.sin(.743),0,Math.cos(.743));
  const right = new THREE.Vector3(front.z,0,-front.x);
  function depth(u, h, side=1) {
    const eye = new THREE.Vector3(x,y+h,z).addScaledVector(right,u).addScaledVector(front,9*side);
    const ray = new THREE.Raycaster(eye,front.clone().multiplyScalar(-side));
    return 9-ray.intersectObject(mesh)[0].distance;
  }
  assert.ok(depth(0,17.96)>1.4 && depth(0,17.96,-1)>.9, '코와 뒷머리');
  assert.ok(depth(-.3,15.22)>1.9 && depth(.38,14.02)>2.1, '오른손과 정병');
  assert.ok(depth(0,20.1)>.8 && Math.abs(depth(0,20.1,-1)+.68)<.08, '보관의 앞뒤');
  for (let i=1; i<points.length; i++) {
    const [X,Z] = points[i], p = new THREE.Vector3(x+.93*(X-x),heights[i],z+.93*(Z-z));
    assert.ok(collider.push(p,.35,p.y+.5));
    assert.ok(Math.hypot(p.x-x,p.z-z)>4.84);
    p.set(x+1.15*(X-x),heights[i],z+1.15*(Z-z));
    assert.ok(!collider.push(p,.35,p.y+.5), '기단 둘레 보행');
  }
  leave();
  assert.equal(scene.children.length, 0);
  assert.equal(collider.extra.length, 0);
}
console.log('낙산사 해수관음상 단일면과 기단 보행 확인');
